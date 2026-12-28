import type { LLMProvider, LLMRequest, LLMResponse } from '../types.ts';

/**
 * Returns prepared answers in order; no network. For tests and an offline demo only:
 * its findings say nothing about how well a model reviews code.
 */
export class ReplayProvider implements LLMProvider {
  readonly name = 'replay';
  readonly model = 'prepared-answer';
  readonly external = false;
  readonly requests: LLMRequest[] = [];
  readonly #answers: string[];

  constructor(answers: string[]) {
    this.#answers = [...answers];
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    this.requests.push(request);
    const text = this.#answers.shift();
    if (text === undefined) throw new Error('ReplayProvider has no answers left');
    return { text, inputTokens: 0, outputTokens: 0 };
  }
}
