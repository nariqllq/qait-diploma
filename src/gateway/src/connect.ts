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
    throw new Error('Google не отвечает. Проверьте интернет и попробуйте ещё раз.');
  }
  if (response.status === 404) throw new Error(`Модель ${model} недоступна для этого ключа`);
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw new Error('Google не принял этот ключ. Скопируйте его ещё раз из Google AI Studio.');
  }
  if (!response.ok) throw new Error(`Google ответил ошибкой HTTP ${response.status}. Попробуйте через минуту.`);
  return { provider: new GeminiProvider(key, model), cleanError: (text) => hideKey(text, key) };
}
