# ADR-003: One LLM adapter that enforces policy and budget

**Status:** Adapter accepted (October 2026, AD-3); policy and budget gate proposed. **Owner:** Таниберген Б.Б.

## Context
The experiments compare models (RQ4), so the provider must be replaceable (FR-CR7, NFR-M2). No code or page data may leave the platform without an approved policy (FR-P5), and a run must stop before it exceeds its cap (FR-P6). Two services call an LLM.

## Options

| Option | For | Against |
|---|---|---|
| A. Each service calls the provider SDK | Fast start; all SDK features available | Checks written twice and easy to forget; switching provider changes both services |
| **B. Shared adapter library with a mandatory gate** | One place to check, log and count; easy to replace by a fake in tests | Only features common to both providers; both services must use the library |
| C. Separate LLM proxy service | Cannot be bypassed if network rules allow only the proxy | One more service to deploy and keep running; extra network hop |

## Decision
B. Services call `LLMProvider.generate(request)`. Every request declares its data categories (code, DOM, screenshot, log). Before sending, the adapter:
1. checks the project policy: provider and categories (none approved means blocked);
2. removes known secrets;
3. reserves the maximum cost of the call against the run cap;
4. sends the request, then records tokens and actual cost.

## Consequences
- The gate is only as good as the declared categories; tests capture outbound requests to check them.
- Provider prices are configuration and must be updated by hand.
- A CI rule forbids importing provider SDKs outside the adapter, because a library can be bypassed.
- Moving to option C later does not change the interface.

## Verified by
AT-P5, AT-P6, AT-CR7, AT-N-M2, AT-N-C1.
