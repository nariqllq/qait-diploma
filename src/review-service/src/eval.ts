import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { GuardedProvider } from './gate.ts';
import { matchFindings, type ExpectedDefect, type MatchResult } from './match.ts';
import { GeminiProvider } from './providers/gemini.ts';
import { OpenAIProvider } from './providers/openai.ts';
import { reviewDiff } from './review.ts';
import type { LLMProvider, ProviderCall, ReviewResult } from './types.ts';

/** USD per 1M tokens from the providers' price pages, read on 27 December 2026. */
const PROVIDERS = {
  gemini: {
    env: 'GEMINI_API_KEY',
    model: 'gemini-3.8-flash',
    price: { input: 1.5, output: 7.5 }, // from 1 January 2027; half of that before
    create: (key: string, model: string): LLMProvider => new GeminiProvider(key, model),
  },
  openai: {
    env: 'OPENAI_API_KEY',
    model: 'gpt-6.2-sol',
    price: { input: 2, output: 10 },
    create: (key: string, model: string): LLMProvider => new OpenAIProvider(key, model),
  },
};

const FIXTURES = new URL('../test/fixtures/', import.meta.url);
const RESULTS = new URL('../results/', import.meta.url);
const MAX_OUTPUT_TOKENS = 8000;

interface Row {
  example: string;
  expected: ExpectedDefect[];
  /** Every request, also for a failed review. */
  calls: ProviderCall[];
  result?: Omit<ReviewResult, 'calls'>;
  match?: MatchResult;
  error?: string;
}

/** Reads one line from the terminal. A hidden line is not shown; the key stays in memory only. */
function ask(question: string, hidden = false): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error('Run this in a terminal, or set the key in the environment');
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = '';
    const finish = (done: () => void): void => {
      stdin.off('data', onData);
      stdout.write('\n');
      done();
    };
    const onData = (chunk: string): void => {
      for (const c of chunk) {
        if (!hidden && c >= ' ' && c !== '\u007f') stdout.write(c);
        if (c === '\r' || c === '\n') return finish(() => resolve(value.trim()));
        if (c === '\u0003' || c === '\u0004') return finish(() => reject(new Error('Cancelled')));
        if (c === '\u007f' || c === '\b') {
          if (!hidden && value) stdout.write('\b \b');
          value = value.slice(0, -1);
        }
        else if (c >= ' ') value += c;
      }
    };
    stdin.on('data', onData);
  });
}

/** Gives the terminal back. Called once after the last question: pausing between questions loses input. */
function closeInput(): void {
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
  process.stdin.pause();
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { provider: { type: 'string' }, model: { type: 'string' } } });
  const name = values.provider;
  if (name !== 'gemini' && name !== 'openai') {
    throw new Error('Usage: npm run eval -- --provider <gemini|openai> [--model <id>]');
  }
  const config = PROVIDERS[name];
  const model = values.model ?? config.model;
  // Prices are known only for the default model.
  const price = model === config.model ? config.price : undefined;

  const examples = readdirSync(FIXTURES, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  // Two attempts per example. Input is small: under 2,000 tokens per call.
  const worst = price && (examples.length * 2 * (2000 * price.input + MAX_OUTPUT_TOKENS * price.output)) / 1e6;

  console.log(`Provider: ${name}, model: ${model}`);
  console.log(`Sends ${examples.length} short sample diffs written for this project (no real project code).`);
  console.log(worst === undefined ? 'Cost: unknown for this model, check the price page.' : `Cost on a paid plan: usually a few cents, about $${worst.toFixed(2)} at most without network retries.`);
  const yes = await ask('Allow sending this code to the provider? [y/N] ');
  if (!/^y(es)?$/i.test(yes.trim())) throw new Error('Cancelled, nothing was sent');

  const fromEnv = process.env[config.env];
  if (fromEnv) console.log(`Using the key from ${config.env}.`);
  const key = fromEnv || (await ask(`Paste a new ${name} API key (input is hidden), then Enter: `, true));
  if (!key) throw new Error('No key was entered, nothing was sent');
  closeInput();

  // Providers may quote a masked key or a cloud project number in an error.
  const clean = (text: string): string =>
    text.replaceAll(key, '[key]').replace(/\S*\*{2,}\S*/g, '[key]').replace(/\b\d{9,}\b/g, '[number]');

  const provider = new GuardedProvider(config.create(key, model), { provider: name, categories: ['code'] });
  const started = new Date().toISOString();
  const rows: Row[] = [];
  for (const example of examples) {
    const read = (file: string): string => readFileSync(new URL(`${example}/${file}`, FIXTURES), 'utf8');
    const { defects } = JSON.parse(read('expected.json')) as { defects: ExpectedDefect[] };
    console.log(`\n${example}`);
    const calls: ProviderCall[] = [];
    const onCall = (call: ProviderCall): void => {
      const error = call.error === undefined ? undefined : clean(call.error);
      calls.push(error === undefined ? call : { ...call, error });
      const text = error === undefined ? 'answered' : error.replace(/\s+/g, ' ').slice(0, 120);
      console.log(`  request ${calls.length}: ${(call.durationMs / 1000).toFixed(1)} s, ${text}`);
    };
    try {
      const result = await reviewDiff(read('change.diff'), provider, { maxOutputTokens: MAX_OUTPUT_TOKENS, onCall });
      const { calls: _, ...withoutCalls } = result;
      const match = matchFindings(defects, result.findings);
      rows.push({ example, expected: defects, calls, result: withoutCalls, match });
      const verdict = defects.length === 0
        ? (match.extra.length === 0 ? 'OK, no findings on clean code' : 'findings on clean code')
        : `found ${match.found.length} of ${defects.length}`;
      console.log(`  ${verdict}; extra ${match.extra.length}, rejected ${result.rejected.length}, attempts ${result.attempts}, ${(result.durationMs / 1000).toFixed(1)} s`);
      for (const f of result.findings) {
        console.log(`  - ${f.location.file}:${f.location.startLine}-${f.location.endLine} [${f.type}, ${f.severity}, ${f.confidence}] ${f.title}`);
      }
    } catch (error) {
      const message = clean(error instanceof Error ? error.message : String(error));
      rows.push({ example, expected: defects, calls, error: message });
      console.log(`  not reviewed: ${message.replace(/\s+/g, ' ')}`);
      if (rows.every((r) => r.error)) {
        console.log('\nThe first call failed, so the rest was not sent.');
        break;
      }
    }
  }

  const done = rows.filter((r) => r.result && r.match);
  const sum = (pick: (r: Row) => number): number => done.reduce((total, r) => total + pick(r), 0);
  if (done.length === 0) {
    process.exitCode = 1;
    return; // nothing worth saving
  }
  const inputTokens = sum((r) => r.result!.inputTokens);
  const outputTokens = sum((r) => r.result!.outputTokens);
  const summary = {
    reviewed: done.length,
    examples: examples.length,
    expected: sum((r) => r.expected.length),
    found: sum((r) => r.match!.found.length),
    extra: sum((r) => r.match!.extra.length),
    rejected: sum((r) => r.result!.rejected.length),
    inputTokens,
    outputTokens,
    paidPlanCostUsd: price ? Number(((inputTokens * price.input + outputTokens * price.output) / 1e6).toFixed(4)) : null,
  };
  mkdirSync(RESULTS, { recursive: true });
  const file = new URL(`${started.slice(0, 19).replaceAll(':', '-')}-${model.replace(/[^\w.-]/g, '_')}.json`, RESULTS);
  writeFileSync(file, `${JSON.stringify({ started, provider: name, model, summary, rows }, null, 2)}\n`);

  console.log(`\nReviewed ${summary.reviewed} of ${summary.examples}. Found ${summary.found} of ${summary.expected} defects, extra findings: ${summary.extra}.`);
  console.log(`Tokens: ${inputTokens} in, ${outputTokens} out. Paid-plan cost: ${summary.paidPlanCostUsd === null ? 'unknown' : `$${summary.paidPlanCostUsd}`}.`);
  console.log(`Saved without the key: results/${file.pathname.split('/').pop()}`);
  if (done.length < examples.length) process.exitCode = 1;
}

main().catch((error: unknown) => {
  closeInput();
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
});
