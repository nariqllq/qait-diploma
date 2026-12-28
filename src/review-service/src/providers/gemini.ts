import type { LLMProvider, LLMRequest, LLMResponse } from '../types.ts';
import { postJson, ProviderError, type HttpOptions } from './http.ts';

interface InteractionBody {
  status?: string;
  steps?: { type: string; content?: { type: string; text?: string }[] }[];
  usage?: { total_input_tokens?: number; total_output_tokens?: number; total_thought_tokens?: number };
}

/** Gemini Interactions API with structured output. */
export class GeminiProvider implements LLMProvider {
  readonly name = 'gemini';
  readonly external = true;
  readonly model: string;
  readonly #apiKey: string;
  readonly #http: HttpOptions;

  constructor(apiKey: string, model: string, http: HttpOptions = {}) {
    this.#apiKey = apiKey;
    this.model = model;
    this.#http = http;
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const body = (await postJson(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      { 'x-goog-api-key': this.#apiKey },
      {
        model: this.model,
        system_instruction: request.system,
        input: request.user,
        response_format: { type: 'text', mime_type: 'application/json', schema: request.schema },
        generation_config: {
          max_output_tokens: request.maxOutputTokens,
          ...(request.temperature === undefined ? {} : { temperature: request.temperature }),
        },
        store: false,
      },
      this.#http,
      request,
    )) as InteractionBody;

    if (body.status !== 'completed') throw new ProviderError(`Response is ${body.status}`);
    return {
      text: (body.steps ?? [])
        .filter((s) => s.type === 'model_output')
        .flatMap((s) => s.content ?? [])
        .filter((c) => c.type === 'text')
        .map((c) => c.text ?? '')
        .join(''),
      inputTokens: body.usage?.total_input_tokens ?? 0,
      outputTokens: (body.usage?.total_output_tokens ?? 0) + (body.usage?.total_thought_tokens ?? 0),
    };
  }
}
