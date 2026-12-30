import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseDiff, reviewableFiles, type DiffFile } from '../../review-service/src/diff.ts';
import { GuardedProvider } from '../../review-service/src/gate.ts';
import { matchFindings, type ExpectedDefect } from '../../review-service/src/match.ts';
import { redactSecrets } from '../../review-service/src/redact.ts';
import { reviewDiff } from '../../review-service/src/review.ts';
import type { ReviewResult } from '../../review-service/src/types.ts';
import type { Connection } from './connect.ts';
import { fetchPullRequest } from './github.ts';
import { translate, translateRun, type Lang } from './messages.ts';
import { loadSamples } from './samples.ts';
import { RunStore, type Label, type Run } from './store.ts';

export interface AppOptions {
  /** Absent until a key is added: only saved answers are available. */
  connection?: Connection;
  /** Checks a key typed on the page. The key stays in the memory of the server and is never saved. */
  connect?: (key: string) => Promise<Connection>;
  store?: RunStore;
  fetch?: typeof fetch;
  /** Set on a public server: every page and request then needs this password. */
  password?: string;
}

const LABELS: Label[] = ['confirmed', 'false positive', 'fixed'];
const WEB = fileURLToPath(new URL('../../web/dist', import.meta.url));

/** Compares hashes, so neither the length nor the first wrong character changes the time. */
function isPassword(header: string | undefined, password: string): boolean {
  const [scheme, value] = (header ?? '').split(' ');
  if (scheme?.toLowerCase() !== 'basic' || !value) return false;
  const text = Buffer.from(value, 'base64').toString('utf8');
  const hash = (s: string): Buffer => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(text.slice(text.indexOf(':') + 1)), hash(password));
}

class BadRequest extends Error {}

/** The page names its language in Accept-Language. */
const langOf = (req: Request): Lang => (req.acceptsLanguages('ru', 'en') === 'en' ? 'en' : 'ru');

/** The history shows and stores code, so it goes through the same secret filter as the prompt. */
function redactFile(file: DiffFile): DiffFile {
  return {
    ...file,
    hunks: file.hunks.map((hunk) => {
      const texts = redactSecrets(hunk.lines.map((l) => l.text).join('\n')).split('\n');
      return { header: redactSecrets(hunk.header), lines: hunk.lines.map((l, i) => ({ ...l, text: texts[i] ?? '' })) };
    }),
  };
}

function finish(run: Run, result: Omit<ReviewResult, 'calls'>, expected?: ExpectedDefect[]): void {
  const { provider, model, durationMs, inputTokens, outputTokens, findings, rejected } = result;
  Object.assign(run, { status: 'completed', provider, model, durationMs, inputTokens, outputTokens, rejected });
  run.findings = findings.map((f) => ({ ...f }));
  if (expected) run.known = { total: expected.length, found: matchFindings(expected, findings).found.length };
}

export function createApp(options: AppOptions = {}): Express {
  let connection = options.connection;
  const store = options.store ?? new RunStore();
  const samples = loadSamples();
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // One shared password until sign-in is built (QAIT-12). Without a password the server is local,
  // and other sites must not reach it through the browser.
  app.use((req, res, next) => {
    if (options.password) {
      if (isPassword(req.headers.authorization, options.password)) next();
      else res.status(401).set('WWW-Authenticate', 'Basic realm="QAIT", charset="UTF-8"').json({ error: translate('Password required', langOf(req)) });
    } else if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) next();
    else res.status(403).json({ error: translate('Open the application on localhost', langOf(req)) });
  });
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/key', async (req, res) => {
    const key = (req.body as { key?: unknown } | undefined)?.key;
    if (!options.connect) throw new BadRequest('This server does not accept keys');
    if (typeof key !== 'string' || !/^[\w.-]{20,200}$/.test(key.trim())) throw new BadRequest('This does not look like an API key');
    connection = await options.connect(key.trim()).catch((error: Error) => {
      throw new BadRequest(error.message);
    });
    res.json({ provider: connection.provider.name, model: connection.provider.model });
  });

  app.delete('/api/key', (_req, res) => {
    connection = undefined;
    res.json({});
  });

  app.get('/api/info', (req, res) => {
    const provider = connection?.provider;
    res.json({
      live: provider ? { provider: provider.name, model: provider.model } : null,
      samples: samples.map(({ id, title, diff, saved }) => ({ id, title: translate(title, langOf(req)), diff, savedDate: saved?.date ?? null })),
    });
  });

  app.get('/api/runs', (req, res) => {
    res.json(store.list().map((r) => {
      const { files: _files, rejected: _rejected, ...run } = translateRun(r, langOf(req));
      return run;
    }));
  });

  app.get('/api/runs/:id', (req, res) => {
    const run = store.get(Number(req.params.id));
    if (run) res.json(translateRun(run, langOf(req)));
    else res.status(404).json({ error: translate('Run not found', langOf(req)) });
  });

  app.post('/api/runs', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const mode = body.mode;
    // Kept for the whole review, also when the key is changed meanwhile.
    const active = connection;
    const provider = active?.provider;
    if (mode !== 'live' && mode !== 'saved') throw new BadRequest('mode must be "live" or "saved"');
    const sample = typeof body.sample === 'string' ? samples.find((s) => s.id === body.sample) : undefined;

    if (mode === 'saved' && !sample?.saved) throw new BadRequest('Saved answers exist only for the samples');
    if (mode === 'live') {
      if (!provider) throw new BadRequest('Connect a model first');
      if (body.approved !== true) throw new BadRequest(`Allow sending this code to ${provider.name} first`);
    }

    let input: { title: string; url?: string; diff: string };
    if (sample) input = sample;
    else if (typeof body.pullUrl === 'string') {
      input = await fetchPullRequest(body.pullUrl, options.fetch).catch((error: Error) => {
        throw new BadRequest(error.message);
      });
    } else if (typeof body.diff === 'string' && body.diff.trim()) input = { title: 'Pasted diff', diff: body.diff };
    else throw new BadRequest('Choose a sample, paste a diff or enter a pull request link');

    let files: DiffFile[];
    try {
      files = reviewableFiles(parseDiff(input.diff));
    } catch (error) {
      throw new BadRequest((error as Error).message);
    }
    if (files.length === 0) throw new BadRequest('No changed text lines found. Paste the output of "git diff".');

    const run = store.add({
      title: input.title,
      source: sample ? 'sample' : input.url ? 'pull request' : 'diff',
      ...(input.url ? { url: input.url } : {}),
      mode,
      status: 'running',
      createdAt: new Date().toISOString(),
      provider: provider?.name ?? '',
      model: provider?.model ?? '',
      durationMs: 0,
      inputTokens: 0,
      outputTokens: 0,
      files: files.map(redactFile),
      findings: [],
      rejected: [],
    });

    if (mode === 'saved') {
      run.answerDate = sample!.saved!.date;
      finish(run, sample!.saved!.result, sample!.expected);
      store.save();
    } else {
      const guarded = new GuardedProvider(provider!, { provider: provider!.name, categories: ['code'] });
      const started = performance.now();
      // English needs no instruction: it is the prompt used in the evaluation.
      reviewDiff(input.diff, guarded, langOf(req) === 'ru' ? { language: 'Russian' } : {})
        .then((result) => finish(run, result, sample?.expected))
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          run.status = 'failed';
          run.error = active!.cleanError(message);
          run.durationMs = Math.round(performance.now() - started);
        })
        .then(() => store.save())
        .catch((error: unknown) => console.error('The run was not saved:', error));
    }
    res.status(201).json(translateRun(run, langOf(req)));
  });

  app.patch('/api/runs/:id/findings/:index', (req, res) => {
    const run = store.get(Number(req.params.id));
    const index = Number(req.params.index);
    const finding = run?.findings[index];
    if (!run || !finding) {
      res.status(404).json({ error: translate('Finding not found', langOf(req)) });
      return;
    }
    const label = (req.body as { label?: unknown } | undefined)?.label;
    if (label === null) delete finding.label;
    else if (LABELS.includes(label as Label)) finding.label = label as Label;
    else throw new BadRequest(`label must be null or one of: ${LABELS.join(', ')}`);
    store.save();
    res.json(translateRun(run, langOf(req)).findings[index]);
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: translate('Not found', langOf(req)) });
  });
  if (existsSync(WEB)) app.use(express.static(WEB));

  app.use((error: Error & { status?: number }, req: Request, res: Response, _next: NextFunction) => {
    const status = error instanceof BadRequest ? 400 : (error.status ?? 500);
    if (status >= 500) console.error(error);
    res.status(status).json({ error: translate(status >= 500 ? 'Internal error, see the server log' : error.message, langOf(req)) });
  });
  return app;
}
