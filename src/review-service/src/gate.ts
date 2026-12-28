import { redactSecrets } from './redact.ts';
import type { DataCategory, LLMProvider, LLMRequest, LLMResponse } from './types.ts';

export interface DataPolicy {
  provider: string;
  categories: DataCategory[];
}

export class PolicyError extends Error {
  override name = 'PolicyError';
}

/**
 * Only way to a provider (ADR-003). Blocks an external call that the project policy does not
 * allow and removes known secrets. The spending cap (FR-P6) is not part of the proof of concept.
 */
export class GuardedProvider implements LLMProvider {
  readonly name: string;
  readonly model: string;
  readonly external: boolean;
  readonly #inner: LLMProvider;
  readonly #policy: DataPolicy | undefined;

  constructor(inner: LLMProvider, policy?: DataPolicy) {
    this.#inner = inner;
    this.#policy = policy;
    this.name = inner.name;
    this.model = inner.model;
    this.external = inner.external;
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    if (this.external) {
      const policy = this.#policy;
      if (!policy) throw new PolicyError(`No approved data policy: the call to ${this.name} was blocked`);
      if (policy.provider !== this.name) {
        throw new PolicyError(`The policy allows ${policy.provider}, not ${this.name}: the call was blocked`);
      }
      const denied = request.categories.filter((c) => !policy.categories.includes(c));
      if (denied.length > 0) {
        throw new PolicyError(`The policy does not allow sending: ${denied.join(', ')}. The call was blocked`);
      }
    }
    return this.#inner.generate({
      ...request,
      system: redactSecrets(request.system),
      user: redactSecrets(request.user),
    });
  }
}
