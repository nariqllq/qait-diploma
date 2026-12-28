import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { GuardedProvider, type DataPolicy } from './gate.ts';
import { GeminiProvider } from './providers/gemini.ts';
import { OpenAIProvider } from './providers/openai.ts';
import { ReplayProvider } from './providers/replay.ts';
import { reviewDiff } from './review.ts';
import type { DataCategory, LLMProvider } from './types.ts';

const USAGE = `Usage: npm run review -- --diff <file|-> --provider <openai|gemini|replay> [options]

  --model <id>          model ID, required for openai and gemini
  --policy <file>       approved data policy (JSON), required for openai and gemini
  --replay <file>       prepared answer, required for replay
  --temperature <n>     sent only when given; some models do not accept it

Keys are read from OPENAI_API_KEY or GEMINI_API_KEY. The result is JSON on stdout.
Exit codes: 0 review finished, 1 review failed, 2 wrong arguments.`;

class UsageError extends Error {}

const CATEGORIES: DataCategory[] = ['code', 'dom', 'screenshot', 'log'];

function readPolicy(path: string): DataPolicy {
  const value = JSON.parse(readFileSync(path, 'utf8')) as Partial<DataPolicy> | null;
  if (
    typeof value?.provider !== 'string' ||
    !Array.isArray(value.categories) ||
    !value.categories.every((c) => CATEGORIES.includes(c))
  ) {
    throw new UsageError(`${path} must contain "provider" and "categories" (${CATEGORIES.join(', ')})`);
  }
  return { provider: value.provider, categories: value.categories };
}

function arg(value: string | undefined, name: string): string {
  if (!value) throw new UsageError(`Missing ${name}`);
  return value;
}

async function main(): Promise<void> {
  let values;
  try {
    ({ values } = parseArgs({
      options: {
        diff: { type: 'string' },
        provider: { type: 'string' },
        model: { type: 'string' },
        policy: { type: 'string' },
        replay: { type: 'string' },
        temperature: { type: 'string' },
        help: { type: 'boolean' },
      },
    }));
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
  if (values.help) {
    console.log(USAGE);
    return;
  }

  const diffPath = arg(values.diff, '--diff');
  let provider: LLMProvider;
  if (values.provider === 'replay') {
    provider = new ReplayProvider([readFileSync(arg(values.replay, '--replay'), 'utf8')]);
  } else if (values.provider === 'openai') {
    provider = new OpenAIProvider(arg(process.env.OPENAI_API_KEY, 'OPENAI_API_KEY'), arg(values.model, '--model'));
  } else if (values.provider === 'gemini') {
    provider = new GeminiProvider(arg(process.env.GEMINI_API_KEY, 'GEMINI_API_KEY'), arg(values.model, '--model'));
  } else {
    throw new UsageError('--provider must be openai, gemini or replay');
  }
  const temperature = values.temperature === undefined ? undefined : Number(values.temperature);
  if (temperature !== undefined && !(temperature >= 0)) throw new UsageError('--temperature must be a number ≥ 0');

  const guarded = new GuardedProvider(provider, values.policy ? readPolicy(values.policy) : undefined);
  const diff = readFileSync(diffPath === '-' ? 0 : diffPath, 'utf8');
  const result = await reviewDiff(diff, guarded, temperature === undefined ? {} : { temperature });
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
  if (error instanceof UsageError) console.error(`\n${USAGE}`);
  process.exitCode = error instanceof UsageError ? 2 : 1;
});
