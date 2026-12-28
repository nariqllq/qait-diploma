import type { LLMProvider, LLMRequest, LLMResponse } from '../types.ts';
import { postJson, ProviderError, type HttpOptions } from './http.ts';

interface ResponsesBody {
  status?: string;
  incomplete_details?: { reason?: string } | null;
  output?: { type: string; content?: { type: string; text?: string; refusal?: string }[] }[];
  usage?: { input_tokens?: number; output_tokens?: number };
}

/** OpenAI Responses API with structured output. */
export class OpenAIProvider implements LLMProvider {
  readonly name = 'openai';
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
      'https://api.openai.com/v1/responses',
      { Authorization: `Bearer ${this.#apiKey}` },
      {
        model: this.model,
        input: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.user },
        ],
        text: {
          format: { type: 'json_schema', name: request.schemaName, schema: request.schema, strict: true },
        },
        max_output_tokens: request.maxOutputTokens,
        store: false,
        ...(request.temperature === undefined ? {} : { temperature: request.temperature }),
      },
      this.#http,
      request,
    )) as ResponsesBody;

    const parts = (body.output ?? []).filter((o) => o.type === 'message').flatMap((o) => o.content ?? []);
    const refusal = parts.find((p) => p.type === 'refusal');
    if (refusal) throw new ProviderError(`The model refused: ${refusal.refusal ?? 'no reason given'}`);
    if (body.status !== 'completed') {
      throw new ProviderError(`Response is ${body.status}: ${body.incomplete_details?.reason ?? 'unknown reason'}`);
    }
    return {
      text: parts.filter((p) => p.type === 'output_text').map((p) => p.text ?? '').join(''),
      inputTokens: body.usage?.input_tokens ?? 0,
      outputTokens: body.usage?.output_tokens ?? 0,
    };
  }
}
