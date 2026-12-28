import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GuardedProvider, type DataPolicy } from '../src/gate.ts';
import { GeminiProvider } from '../src/providers/gemini.ts';
import { OpenAIProvider } from '../src/providers/openai.ts';
import { redactSecrets } from '../src/redact.ts';
import { reviewDiff } from '../src/review.ts';
import type { LLMProvider, ProviderCall } from '../src/types.ts';
import { answer, SAMPLE } from './helpers.ts';

interface Sent { url: string; headers: Record<string, string>; body: Record<string, any> }

/** Stands in for the network and records every outbound request. */
function network(...replies: (Error | [number, unknown])[]) {
  const sent: Sent[] = [];
  const fetchStub = (async (url: string, init: RequestInit) => {
    sent.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(init.body as string) });
    const reply = replies.shift();
    if (!reply) throw new Error('unexpected request');
    if (reply instanceof Error) throw reply;
    return new Response(JSON.stringify(reply[1]), { status: reply[0] });
  }) as unknown as typeof fetch;
  return { sent, http: { fetch: fetchStub, backoffMs: 1 } };
}

const openaiReply = (text: string) => ({
  status: 'completed',
  output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text }] }],
  usage: { input_tokens: 100, output_tokens: 20 },
});
const geminiReply = (text: string) => ({
  status: 'completed',
  steps: [{ type: 'model_output', content: [{ type: 'text', text }] }],
  usage: { total_input_tokens: 100, total_output_tokens: 15, total_thought_tokens: 5 },
});

type Http = ReturnType<typeof network>['http'];
const providers: [string, (http: Http) => LLMProvider, (text: string) => unknown][] = [
  ['openai', (http) => new OpenAIProvider('test-key', 'test-model', http), openaiReply],
  ['gemini', (http) => new GeminiProvider('test-key', 'test-model', http), geminiReply],
];
const policy = (provider: string, categories: DataPolicy['categories'] = ['code']): DataPolicy => ({ provider, categories });

for (const [name, create, reply] of providers) {
  // AT-N-M2
  test(`${name}: the same review runs through this adapter`, async () => {
    const net = network([200, reply(answer())]);
    const result = await reviewDiff(SAMPLE, new GuardedProvider(create(net.http), policy(name)));
    assert.equal(result.findings.length, 1);
    assert.deepEqual([result.provider, result.model, result.inputTokens, result.outputTokens], [name, 'test-model', 100, 20]);
    assert.equal(net.sent[0]!.body.store, false);
    assert.ok(!('temperature' in net.sent[0]!.body));
  });

  // AT-P5
  test(`${name}: nothing is sent without a policy that allows it`, async () => {
    for (const p of [undefined, policy('someone-else'), policy(name, ['dom', 'log'])]) {
      const net = network([200, reply(answer())]);
      await assert.rejects(reviewDiff(SAMPLE, new GuardedProvider(create(net.http), p)), { name: 'PolicyError' });
      assert.equal(net.sent.length, 0);
    }
  });

  // AT-N-R1 (LLM part)
  test(`${name}: retries temporary failures, not wrong requests`, async () => {
    const ok = network([429, {}], new Error('socket closed'), [503, {}], [200, reply(answer())]);
    assert.equal((await reviewDiff(SAMPLE, new GuardedProvider(create(ok.http), policy(name)))).findings.length, 1);
    assert.equal(ok.sent.length, 4);
    const down = network([500, {}], [500, {}], [500, {}], [500, {}], [200, {}]);
    await assert.rejects(reviewDiff(SAMPLE, new GuardedProvider(create(down.http), policy(name))), /after 4 attempt/);
    const denied = network([401, { error: 'bad key' }], [200, {}]);
    await assert.rejects(reviewDiff(SAMPLE, new GuardedProvider(create(denied.http), policy(name))), /HTTP 401/);
    assert.equal(denied.sent.length, 1);
  });

  // NFR-P1: retries must not outlast the review
  test(`${name}: stops at the time limit and reports every request`, async () => {
    const calls: ProviderCall[] = [];
    const onCall = (call: ProviderCall): void => void calls.push(call);

    // The pause before a retry would pass the limit, so there is no second request.
    const busy = network([503, {}], [200, reply(answer())]);
    const before = performance.now();
    const slowRetry = create({ ...busy.http, backoffMs: 5000 });
    await assert.rejects(
      reviewDiff(SAMPLE, new GuardedProvider(slowRetry, policy(name)), { maxDurationMs: 1000, onCall }),
      { name: 'TimeLimitError' },
    );
    assert.equal(busy.sent.length, 1);
    assert.ok(performance.now() - before < 1000, 'stops at once, without waiting for the pause');
    assert.match(calls[0]!.error!, /HTTP 503/);

    // A request without an answer is cut at the limit, not at its own 120 s.
    calls.length = 0;
    const silent = ((_: string, init: RequestInit) => new Promise((_resolve, reject) => {
      const alive = setTimeout(() => {}, 5000);
      init.signal!.addEventListener('abort', () => { clearTimeout(alive); reject(init.signal!.reason); });
    })) as unknown as typeof fetch;
    const started = performance.now();
    await assert.rejects(
      reviewDiff(SAMPLE, new GuardedProvider(create({ fetch: silent, backoffMs: 1 }), policy(name)), { maxDurationMs: 100, onCall }),
      { name: 'TimeLimitError' },
    );
    assert.ok(performance.now() - started < 2000);
    assert.match(calls[0]!.error!, /no answer/);
  });

  test(`${name}: a finished review lists its requests`, async () => {
    const net = network([503, {}], [200, reply('{}')], [200, reply(answer())]);
    const { calls, attempts } = await reviewDiff(SAMPLE, new GuardedProvider(create(net.http), policy(name)));
    assert.deepEqual(calls.map((c) => c.error === undefined), [false, true, true]);
    assert.equal(attempts, 2);
  });

  test(`${name}: a truncated answer is an error`, async () => {
    const net = network([200, { ...(reply(answer()) as object), status: 'incomplete' }]);
    await assert.rejects(reviewDiff(SAMPLE, new GuardedProvider(create(net.http), policy(name))), /incomplete/);
  });
}

test('openai: a refusal is an error', async () => {
  const net = network([200, { status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }] }]);
  await assert.rejects(reviewDiff(SAMPLE, new GuardedProvider(new OpenAIProvider('k', 'm', net.http), policy('openai'))), /refused/);
});

test('secrets in the diff do not reach the provider', async () => {
  // Built from parts so that secret scanners do not flag this file.
  const key = 'sk-' + 'a1B2'.repeat(8);
  const pem = ['-----BEGIN OPENSSH ' + 'PRIVATE KEY-----', 'b3BlbnNzaC1r', '-----END OPENSSH ' + 'PRIVATE KEY-----'];
  const added = [`const k = '${key}';`, ...pem, 'const after = 1;'];
  const diff = `--- /dev/null\n+++ b/c.ts\n@@ -0,0 +1,${added.length} @@\n${added.map((l) => `+${l}`).join('\n')}\n`;
  const net = network([200, openaiReply('{"findings":[]}')]);
  await reviewDiff(diff, new GuardedProvider(new OpenAIProvider('k', 'm', net.http), policy('openai')));
  const outbound = JSON.stringify(net.sent[0]!.body);
  assert.ok(!outbound.includes(key) && !outbound.includes('b3BlbnNzaC1r'));
  assert.match(outbound, /5 \+ const after = 1;/);
});

test('a key header without a key does not hide the code after it', () => {
  const text = `if (s.includes('-----BEGIN ${'PRIVATE KEY'}-----')) {\n  return check(s);\n}`;
  assert.equal(redactSecrets(text), '[REDACTED]\n  return check(s);\n}');
});
