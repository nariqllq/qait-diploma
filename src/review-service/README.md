# Review service: proof of concept (QAIT-26)

A diff goes in, findings in the shared [defect schema](../shared/defect.schema.json) come out. It tests the riskiest assumption of the code-review part: that free-form LLM output can be turned into findings that are valid and point at real lines of the change (risk R1).

```
diff → parse, number lines → policy gate, remove secrets → LLM (JSON schema)
     → validate, retry once → check file and lines → findings + rejected
```

## Run

Node.js 22.18 or newer. From this folder:

```bash
npm ci
npm run check      # type check and tests, no network or keys needed
```

Offline demo with a prepared answer (not a model):

```bash
npm run review -- --diff test/fixtures/sql-injection/change.diff --provider replay --replay test/fixtures/sql-injection/prepared-answer.json
```

With a real model. This sends the diff to the provider and costs money:

```bash
export OPENAI_API_KEY=...        # or GEMINI_API_KEY
git diff main | npm run --silent review -- --diff - --provider openai --model <model-id> --policy ../../config/data-policy.example.json
```

For Gemini, set `"provider": "gemini"` in the policy file. Without a policy the call is blocked.

Four-example check with a real model. It asks before sending, reads the key from a hidden prompt (or from the environment) and never saves it:

```bash
npm run eval -- --provider gemini    # or openai; --model <id> to change the model
```

Findings are compared with `expected.json` by the rule in docs/09 (same file and type, lines within ±3). The report goes to `results/`. On Gemini's free tier Google may use the content to improve its products; the four diffs were written for this project.

## What is covered

| Requirement | Behaviour | Tests |
|---|---|---|
| FR-CR4, FR-D1 | Output is validated; an invalid answer is retried once, then the run fails. A finding outside the shown lines goes to `rejected` with a reason | `review.test.ts` |
| FR-P5 (part) | No external call without a policy that names the provider and allows code; known kinds of secrets are removed | `providers.test.ts` |
| NFR-M2 | OpenAI and Gemini adapters behind one interface | `providers.test.ts` |
| NFR-R1, NFR-P1 (part) | Rate limits, server and network errors are retried up to 3 times within the 170 s limit; at the limit the review fails with a reason | `providers.test.ts` |

## Limits

- **Real-model runs** (27 December 2026, results in [`results/`](results/)):

  | Model | Reviewed | Found | Time per review | Note |
  |---|---|---|---|---|
  | `gemini-3.8-flash`, run 1 | 2 of 4 | 1 of 1 | 109 s and 405 s | Two samples failed (HTTP 503 and 403); retries were not logged yet |
  | `gemini-3.8-flash`, run 2 | 0 of 4 | – | stopped at 170 s | No answer; no file, because nothing was reviewed |
  | `gemini-3.5-flash-lite` | 4 of 4 | 3 of 3 | 0.9–3.2 s | No findings on the clean change |

  The OpenAI adapter has not been run with a real model.
- After run 1 a review stops after 170 s, retries included (NFR-P1: 3 minutes), and every request is listed with its time and error.
- `gemini-3.5-flash-lite` gave confidence 1 to every finding, so confidence alone may not work as a filter (FR-CR5).
- Four short samples check that the chain works with a real model. They are not an accuracy measurement: the files are about ten lines long, so the ±3 rule is easy to meet, and one sample contains a comment that hints at the defect.
- The model sees only the diff, no related files (FR-CR3), and there is no filter pass (FR-CR5) or spending cap (FR-P6).
- A change over 100,000 characters is refused, not split.
- Secret removal knows common token formats and private keys; it cannot recognise an arbitrary password.
