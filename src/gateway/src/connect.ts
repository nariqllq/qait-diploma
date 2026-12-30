import { GeminiProvider } from '../../review-service/src/providers/gemini.ts';
import { hideKey } from '../../review-service/src/redact.ts';
import type { LLMProvider } from '../../review-service/src/types.ts';

export interface Connection {
  provider: LLMProvider;
  /** Removes the key from provider errors before they are stored. */
  cleanError: (text: string) => string;
}

/** Asks Google for the model description: this checks the key and the model and sends no code. */
export async function connectGemini(key: string, model: string, doFetch: typeof fetch = fetch): Promise<Connection> {
  let response: Response;
  try {
    response = await doFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`, {
      headers: { 'x-goog-api-key': key },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error('Google does not answer. Check the internet connection and try again.');
  }
  if (response.status === 404) throw new Error(`Google does not offer the model ${model} for this key`);
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw new Error('Google did not accept this key. Copy it again from Google AI Studio.');
  }
  if (!response.ok) throw new Error(`Google answered with HTTP ${response.status}. Try again in a minute.`);
  return { provider: new GeminiProvider(key, model), cleanError: (text) => hideKey(text, key) };
}
