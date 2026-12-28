import { setTimeout as sleep } from 'node:timers/promises';
import { redactSecrets } from '../redact.ts';
import type { LLMRequest } from '../types.ts';

export class ProviderError extends Error {
  override name = 'ProviderError';
}

/** The review ran out of time. The run ends as "aborted (limit)", never as a clean review. */
export class TimeLimitError extends Error {
  override name = 'TimeLimitError';
}

export interface HttpOptions {
  fetch?: typeof fetch;
  /** Pause before the first retry; doubles each time. */
  backoffMs?: number;
  timeoutMs?: number;
}

const MAX_RETRIES = 3;

/**
 * POSTs JSON. Rate limits, server errors and network failures are retried up to 3 times (NFR-R1),
 * but only while the time of the review allows it (NFR-P1). Every request is reported to onCall.
 */
export async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  options: HttpOptions,
  { deadline = Infinity, onCall }: Pick<LLMRequest, 'deadline' | 'onCall'> = {},
): Promise<unknown> {
  const doFetch = options.fetch ?? fetch;
  const backoff = options.backoffMs ?? 1000;
  for (let attempt = 0; ; attempt++) {
    const started = performance.now();
    if (started >= deadline) throw new TimeLimitError('Time limit reached before the request was sent');
    const timeout = Math.ceil(Math.min(options.timeoutMs ?? 120_000, deadline - started));
    let problem: string;
    let retry = true;
    try {
      const response = await doFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeout),
      });
      if (response.ok) {
        const answer: unknown = await response.json();
        onCall?.({ durationMs: Math.round(performance.now() - started) });
        return answer;
      }
      retry = response.status === 429 || response.status >= 500;
      problem = `HTTP ${response.status}: ${redactSecrets((await response.text()).slice(0, 300))}`;
    } catch (error) {
      problem = error instanceof Error && error.name === 'TimeoutError'
        ? `no answer in ${(timeout / 1000).toFixed(1)} s`
        : error instanceof Error ? error.message : String(error);
    }
    onCall?.({ durationMs: Math.round(performance.now() - started), error: problem });
    if (!retry || attempt === MAX_RETRIES) {
      throw new ProviderError(`Request failed after ${attempt + 1} attempt(s): ${problem}`);
    }
    const pause = backoff * 2 ** attempt;
    if (performance.now() + pause >= deadline) {
      throw new TimeLimitError(`Time limit reached after ${attempt + 1} attempt(s): ${problem}`);
    }
    await sleep(pause);
  }
}
