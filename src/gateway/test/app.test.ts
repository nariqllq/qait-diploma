import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { SYSTEM_PROMPT } from '../../review-service/src/prompt.ts';
import type { LLMProvider } from '../../review-service/src/types.ts';
import { createApp, type AppOptions } from '../src/app.ts';
import { connectGemini, type Connection } from '../src/connect.ts';
import { parsePullUrl } from '../src/github.ts';
import { translate } from '../src/messages.ts';
import { loadSamples } from '../src/samples.ts';
import { RunStore, type Run } from '../src/store.ts';

const nullCheck = loadSamples().find((s) => s.id === 'missing-null-check')!;
const answer = JSON.stringify({
  findings: [{
    type: 'null-handling', severity: 'high', title: 'Crash', explanation: 'user may be null', suggestion: null,
    confidence: 0.9, file: 'src/profile.ts', startLine: 5, endLine: 5,
  }],
});

function fakeModel(reply: () => string): LLMProvider & { calls: number } {
  return {
    name: 'gemini', model: 'fake', external: true, calls: 0,
    async generate() {
      this.calls++;
      return { text: reply(), inputTokens: 10, outputTokens: 5 };
    },
  };
}

async function start(t: TestContext, { provider, cleanError = (text) => text, ...options }: Omit<AppOptions, 'connection'> & Partial<Connection> = {}) {
  const server = createApp(provider ? { ...options, connection: { provider, cleanError } } : options).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const { port } = server.address() as AddressInfo;
  const call = async (method: string, path: string, body?: unknown, lang = 'ru') => {
    const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
      method,
      headers: { 'Accept-Language': lang, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: (await response.json()) as any };
  };
  const finished = async (id: number): Promise<Run> => {
    for (let i = 0; i < 100; i++) {
      const { body } = await call('GET', `/runs/${id}`);
      if (body.status !== 'running') return body;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error('The run did not finish');
  };
  return { port, call, finished };
}

test('without a key a sample shows the saved answer and says so', async (t) => {
  const { call } = await start(t);
  assert.equal((await call('GET', '/info')).body.live, null);
  const { status, body } = await call('POST', '/runs', { sample: 'missing-null-check', mode: 'saved' });
  assert.equal(status, 201);
  assert.equal(body.mode, 'saved');
  assert.match(body.answerDate, /^2026-12-27/);
  assert.deepEqual(body.known, { total: 1, found: 1 });
  assert.equal((await call('POST', '/runs', { sample: 'sql-injection', mode: 'live', approved: true })).status, 400);
  assert.equal((await call('POST', '/runs', { diff: nullCheck.diff, mode: 'saved' })).status, 400);
});

test('a live review calls the model and lists the run', async (t) => {
  const provider = fakeModel(() => answer);
  const { call, finished } = await start(t, { provider });
  const created = await call('POST', '/runs', { diff: nullCheck.diff, mode: 'live', approved: true });
  const run = await finished(created.body.id);
  assert.equal(run.status, 'completed');
  assert.equal(run.findings[0]?.title, 'Crash');
  assert.equal(provider.calls, 1);
  assert.equal((await call('GET', '/runs')).body.length, 1);
});

test('nothing is sent without approval (FR-P5)', async (t) => {
  const provider = fakeModel(() => answer);
  const { call } = await start(t, { provider });
  const { status, body } = await call('POST', '/runs', { diff: nullCheck.diff, mode: 'live' });
  assert.equal(status, 400);
  assert.match(body.error, /разрешите отправку/);
  assert.equal(provider.calls, 0);
});

test('a provider failure ends as failed, with the key removed', async (t) => {
  const provider = fakeModel(() => { throw new Error('bad key SECRET'); });
  const { call, finished } = await start(t, { provider, cleanError: (text) => text.replace('SECRET', '[key]') });
  const { body } = await call('POST', '/runs', { diff: nullCheck.diff, mode: 'live', approved: true });
  const run = await finished(body.id);
  assert.equal(run.status, 'failed');
  assert.equal(run.error, 'bad key [key]');
});

test('a label is saved and can be removed; unknown labels are refused (FR-R3)', async (t) => {
  const { call } = await start(t);
  const { body } = await call('POST', '/runs', { sample: 'sql-injection', mode: 'saved' });
  const path = `/runs/${body.id}/findings/0`;
  await call('PATCH', path, { label: 'confirmed' });
  assert.equal((await call('GET', `/runs/${body.id}`)).body.findings[0].label, 'confirmed');
  assert.equal((await call('PATCH', path, { label: 'nonsense' })).status, 400);
  await call('PATCH', path, { label: null });
  assert.equal((await call('GET', `/runs/${body.id}`)).body.findings[0].label, undefined);
  assert.equal((await call('PATCH', `/runs/${body.id}/findings/9`, { label: 'fixed' })).status, 404);
});

test('a public pull request is read from GitHub only', async (t) => {
  assert.equal(parsePullUrl('https://github.com/a/b/pull/7/files')?.url, 'https://github.com/a/b/pull/7');
  for (const bad of ['http://github.com/a/b/pull/7', 'https://github.com.evil.test/a/b/pull/7', 'https://localhost/a/b/pull/7', 'x']) {
    assert.equal(parsePullUrl(bad), undefined);
  }
  const requested: string[] = [];
  const fakeFetch = (async (url: string) => {
    requested.push(url);
    return new Response(nullCheck.diff);
  }) as unknown as typeof fetch;
  const { call } = await start(t, { provider: fakeModel(() => answer), fetch: fakeFetch });
  const { body } = await call('POST', '/runs', { pullUrl: 'https://github.com/a/b/pull/7', mode: 'live', approved: true });
  assert.equal(body.title, 'a/b #7');
  assert.deepEqual(requested, ['https://github.com/a/b/pull/7.diff']);
});

test('secrets are not kept in the history', async (t) => {
  const token = `ghp_${'a'.repeat(36)}`;
  const diff = nullCheck.diff.replace('return user.name.trim();', `return "${token}";`);
  const { call } = await start(t, { provider: fakeModel(() => answer) });
  const { body } = await call('POST', '/runs', { diff, mode: 'live', approved: true });
  const text = JSON.stringify(body.files);
  assert.ok(!text.includes(token));
  assert.ok(text.includes('[REDACTED]'));
});

test('text that is not a diff and other hosts are refused', async (t) => {
  const { port, call } = await start(t, { provider: fakeModel(() => answer) });
  assert.equal((await call('POST', '/runs', { diff: 'hello', mode: 'live', approved: true })).status, 400);
  const status = await new Promise((resolve, reject) => {
    request({ host: '127.0.0.1', port, path: '/api/info', headers: { Host: 'evil.test' } }, (r) => {
      r.resume();
      resolve(r.statusCode);
    }).on('error', reject).end();
  });
  assert.equal(status, 403);
});

test('history survives a restart; an interrupted review becomes failed', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'qait-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, 'runs.json');
  new RunStore(path).add({
    title: 'x', source: 'diff', mode: 'live', status: 'running', createdAt: '', provider: '', model: '',
    durationMs: 0, inputTokens: 0, outputTokens: 0, files: [], findings: [], rejected: [],
  });
  const [run] = new RunStore(path).list();
  assert.equal(run?.status, 'failed');
  assert.match(run?.error ?? '', /restarted/);
});

test('a key typed on the page connects the model and is never sent back', async (t) => {
  const key = 'k'.repeat(30);
  const seen: string[] = [];
  const { call, finished } = await start(t, {
    connect: async (value) => {
      seen.push(value);
      if (value !== key) throw new Error('Google did not accept this key');
      return { provider: fakeModel(() => { throw new Error(`failed with ${key}`); }), cleanError: (text) => text.replaceAll(key, '[key]') };
    },
  });
  assert.equal((await call('POST', '/key', { key: 'short' })).status, 400);
  assert.equal(seen.length, 0);
  const refused = await call('POST', '/key', { key: 'x'.repeat(30) });
  assert.equal(refused.status, 400);
  assert.match(refused.body.error, /did not accept/);
  assert.equal((await call('GET', '/info')).body.live, null);

  assert.equal((await call('POST', '/key', { key: ` ${key} ` })).body.model, 'fake');
  assert.ok(!JSON.stringify((await call('GET', '/info')).body).includes(key));
  const { body } = await call('POST', '/runs', { diff: nullCheck.diff, mode: 'live', approved: true });
  assert.equal((await finished(body.id)).error, 'failed with [key]');

  await call('DELETE', '/key');
  assert.equal((await call('GET', '/info')).body.live, null);
});

test('the key check reads only the model description and explains a refusal', async () => {
  const requests: { url: string; init: RequestInit | undefined }[] = [];
  const answer = (status: number) => (async (url: string, init?: RequestInit) => {
    requests.push({ url, init });
    return new Response('{}', { status });
  }) as unknown as typeof fetch;
  const { provider } = await connectGemini('secret-key', 'm', answer(200));
  assert.equal(provider.model, 'm');
  assert.ok(!requests[0]!.url.includes('secret-key'));
  assert.equal(requests[0]!.init?.body, undefined);
  await assert.rejects(connectGemini('secret-key', 'm', answer(400)), /did not accept this key/);
  await assert.rejects(connectGemini('secret-key', 'm', answer(503)), /HTTP 503/);
});

test('with a password every page and request needs it, except the health check', async (t) => {
  const { port } = await start(t, { password: 'correct horse battery' });
  const status = async (path: string, password?: string, headers = {}) =>
    (await fetch(`http://127.0.0.1:${port}${path}`, {
      headers: { ...headers, ...(password === undefined ? {} : { Authorization: `Basic ${Buffer.from(`qait:${password}`).toString('base64')}` }) },
    })).status;
  assert.equal(await status('/health'), 200);
  for (const path of ['/', '/api/info', '/api/runs']) assert.equal(await status(path), 401);
  assert.equal(await status('/api/info', 'wrong'), 401);
  assert.equal(await status('/api/info', ''), 401);
  assert.equal(await status('/api/info', 'correct horse battery'), 200);
});

test('errors are translated, unknown ones are shown as they are', async (t) => {
  assert.match(translate('Request failed after 4 attempt(s): HTTP 503: {\n busy }', 'ru'), /^Сервис модели сейчас перегружен[^{]*$/);
  assert.match(translate('Time limit reached after 1 attempt(s): HTTP 503', 'ru'), /не ответила вовремя/);
  assert.equal(translate('lines 90-91 are not visible in the change to a.ts', 'ru'), 'строк 90–91 нет в показанном изменении файла a.ts');
  assert.equal(translate('something new', 'ru'), 'something new');
  const { call } = await start(t);
  assert.equal((await call('GET', '/runs/9')).body.error, 'Проверка не найдена');
  assert.equal((await call('GET', '/runs/9', undefined, 'en')).body.error, 'Run not found');
});

test('a saved run is shown in the language of the page', async (t) => {
  const { call } = await start(t);
  for (const { id, title } of loadSamples()) {
    const created = (await call('POST', '/runs', { sample: id, mode: 'saved' })).body;
    assert.match(created.title, /[а-я]/);
    const english = (await call('GET', `/runs/${created.id}`, undefined, 'en')).body;
    assert.equal(english.title, title);
    for (const [i, f] of created.findings.entries()) {
      for (const text of [f.title, f.explanation]) assert.match(text, /[а-я]/);
      assert.doesNotMatch(JSON.stringify(english.findings[i]), /[а-я]/);
      const labelled = (await call('PATCH', `/runs/${created.id}/findings/${i}`, { label: 'fixed' })).body;
      assert.deepEqual(labelled, { ...f, label: 'fixed' });
    }
  }
});

test('the model answers in the language of the page', async (t) => {
  const systems: string[] = [];
  const provider: LLMProvider = {
    name: 'gemini', model: 'fake', external: true,
    async generate(request) { systems.push(request.system); return { text: answer, inputTokens: 1, outputTokens: 1 }; },
  };
  const { call, finished } = await start(t, { provider });
  for (const lang of ['ru', 'en']) {
    await finished((await call('POST', '/runs', { diff: nullCheck.diff, mode: 'live', approved: true }, lang)).body.id);
  }
  assert.match(systems[0]!, /in Russian/);
  assert.equal(systems[1], SYSTEM_PROMPT);
});
