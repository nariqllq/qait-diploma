# 6. Requirements Specification

Priorities use MoSCoW: **M** must, **S** should, **C** could. Every **M** requirement has an acceptance criterion that can be checked by a test, a demonstration or a measurement. The "Source" column links each requirement to evidence: **I** interviews (doc 02, to be confirmed), **L** literature (doc 03), **E** existing systems (doc 04), **A** team assumption, **PP** proto-persona (hypothetical, doc 02 §2.5).

**SI** marks simulated interviews (PA1 report, Section 2): AI-generated persona answers, not participant data.

**Rel** is the target release: **CP** = Capstone MVP (by the end of the course), **D** = full diploma. **Test** is the acceptance test that checks the criterion; levels and status are in [`tests/traceability.csv`](../tests/traceability.csv).

PP1–PP3 are hypothetical sources, not verified interview evidence. Requirements derived from them or from SI, and their priorities, remain provisional until checked with real participants in doc 02 §2.7.

## 6.1 Actors

| Actor | Description |
|---|---|
| User | Developer, QA engineer or team lead with an account |
| GitHub | External platform: sends webhooks, receives review comments |
| LLM provider | External API (OpenAI, Gemini) |
| Target web app | Application under test, reachable by URL |

## 6.2 Functional requirements

### Accounts and projects (P)

| ID | Requirement | Pri | Acceptance criterion | Source | Rel | Test |
|---|---|---|---|---|---|---|
| FR-P1 | User signs in with GitHub OAuth | M | A new user signs in with GitHub. A user record is created and the user lands on the project list | A | CP | AT-P1 |
| FR-P2 | User creates a project and links a GitHub repository through the GitHub App | M | After installing the App, the repository appears in the project. The project shows "connected" | E | CP | AT-P2 |
| FR-P3 | User adds one or more target URLs (environments) to a project | M | URL is validated (http/https, reachable). It appears in the environment list | A | CP | AT-P3 |
| FR-P4 | User stores test credentials for a target app as an encrypted secret | S | Secret is never returned by the API in plain text. It is used by the agent at run time | A | D | AT-P4 |
| FR-P5 | User approves a data policy per project that names the LLM provider and the data categories allowed; without it every external LLM request is blocked, as are unapproved categories and secrets | M | With no approved policy, no external LLM request is made. For a policy allowing code but denying DOM, screenshots and logs, captured outbound requests contain only allowed categories and exclude seeded API keys, tokens and test credentials; a run needing blocked data stops with an explanation | PP1 | CP | AT-P5 |
| FR-P6 | User sets an LLM spending cap per run, enforced for both code-review and testing runs | M | Using fixed provider prices, a run whose next call would exceed the cap stops as "aborted (budget)" before that call. The check includes retries and reserved maximum costs of in-flight calls; the run shows the cap and recorded cost (NFR-C1). If a call's maximum cost cannot be bounded, it is not sent | PP1, PP2 | CP | AT-P6 |

### Code review (CR)

| ID | Requirement | Pri | Acceptance criterion | Source | Rel | Test |
|---|---|---|---|---|---|---|
| FR-CR1 | Review starts automatically when a pull request is opened or updated | M | Opening a PR in a connected repo creates a review job within 10 s of the webhook | E, I | CP | AT-CR1 |
| FR-CR2 | User can start a review manually for a PR or a branch | M | "Run review" in the UI creates a job. Its status is visible | A | CP | AT-CR2 |
| FR-CR3 | The service sends the diff plus related repository files within a token budget | M | Prompt log for a test PR contains changed files and at least one imported/related file, and stays within the configured limit | L17, L19 | CP | AT-CR3 |
| FR-CR4 | Each finding has type, severity, file, line range, explanation and suggested fix | M | Output validates against the defect JSON schema. Invalid output is retried or rejected | L13 | CP | AT-CR4 |
| FR-CR5 | A second filtering pass removes low-confidence findings, duplicates, and findings that repeat a warning of the project linter | S | With filter on, the number of findings on the bench decreases and precision does not drop. A finding that repeats an ESLint warning on the same line and rule topic is absent from the filtered output | L7, SI | CP | AT-CR5 |
| FR-CR6 | Findings are posted as PR review comments on GitHub | M | Comments appear on the correct lines of the PR | E | CP | AT-CR6 |
| FR-CR7 | User chooses LLM provider and model per project | M | Changing the model in settings changes the model recorded on the next run | L, A | CP | AT-CR7 |
| FR-CR8 | Automated review is advisory by default: it never sets a blocking status check on the PR | M | After a review that reports a critical finding, the PR can still be merged and the commit has no failed or pending required check created by QAIT | SI | CP | AT-CR8 |

### Testing (T)

| ID | Requirement | Pri | Acceptance criterion | Source | Rel | Test |
|---|---|---|---|---|---|---|
| FR-T1 | User writes a test scenario as natural-language steps and an expected result | M | A scenario with ≥1 step and an expected result is saved and listed | L11, E | CP | AT-T1 |
| FR-T2 | The agent executes each step in a real browser and decides actions from page state | M | Login scenario on the bench app passes without any locator written by the user | L10, L18 | CP | AT-T2 |
| FR-T3 | A failed step or unmet expectation produces a finding with screenshot, console log and step trace | M | Seeded UI defect produces a finding whose evidence includes screenshot and failing step | L20 | CP | AT-T3 |
| FR-T4 | Run progress is shown live (current step, screenshot) | S | UI updates step status without page reload during a run | A | D | AT-T4 |
| FR-T5 | Runs are limited by step count and time | M | A scenario that cannot finish stops at the limit with status "aborted (limit)" | L9 | CP | AT-T5 |
| FR-T6 | Agent can generate test scenarios by exploring a page | C | From a URL, the agent proposes ≥3 scenarios that the user can save | L15 | D | AT-T6 |
| FR-T7 | Every agent element choice or automatic recovery is shown with its reason and confidence; recovery must not hide a missing intended element or an unmet expectation | M | The trace shows each selected element, reason and confidence, plus original and replacement choices for recovery. In a seeded test with the intended element removed and a similar distractor present, the agent does not act on the distractor or report a pass; the original failure and evidence remain visible. Low-confidence choices stop for user review | PP1 | CP | AT-T7 |
| FR-T8 | User can inspect and edit AI-generated steps and expected results before approving execution | M | A generated scenario remains a draft until approved. The user changes a step and expected result, saves and approves it, and the run executes that approved version. Regenerating or editing a draft requires approval of the new version before execution | PP3 | D | AT-T8 |

FR-T7 addresses risk R9 (false passes from choosing the wrong element) in doc 10. FR-T8 applies whenever AI-generated scenarios are available; it does not raise optional exploration (FR-T6) from C to M.

### Defects and reports (D, R)

| ID | Requirement | Pri | Acceptance criterion | Source | Rel | Test |
|---|---|---|---|---|---|---|
| FR-D1 | Code-review and testing findings use one defect schema | M | Both services' outputs validate against `defect.schema.json` | A | CP | AT-D1 |
| FR-D2 | Evidence (screenshots, logs, diff hunks) is stored and linked to the finding | M | Opening a finding shows its evidence. The file loads from storage | L13 | CP | AT-D2 |
| FR-R1 | Run history per project with status, duration, model, number of findings | M | All runs of a project are listed and can be filtered by type and status | A | CP | AT-R1 |
| FR-R2 | Unified report for a release / commit range shows code and UI findings together; findings for the same defect are merged and keep both pieces of evidence | M | Report for a bench release contains findings from both services, sorted by severity. A cross-bench defect found by both services appears once, with its code location and its failing step | E, SI | CP | AT-R2 |
| FR-R3 | User marks a finding as confirmed / false positive / fixed | M | Status change is saved and counted in statistics | L7 | CP | AT-R3 |
| FR-R4 | Report export to PDF or Markdown | S | Exported file contains all findings of the report | A | D | AT-R4 |
| FR-R5 | Dashboard: findings by type and severity, precision from user labels, trend over runs | S | Charts render from stored data for a project with ≥5 runs | A | CP | AT-R5 |

### Evaluation support (EV)

| ID | Requirement | Pri | Acceptance criterion | Source | Rel | Test |
|---|---|---|---|---|---|---|
| FR-EV1 | Runs can be executed in batch over the bench with a fixed configuration | M | A CLI command runs all bench items and stores results with a configuration ID | L6 | CP | AT-EV1 |
| FR-EV2 | Results are exported to CSV for analysis | M | CSV contains one row per finding with run, configuration and ground-truth match | A | CP | AT-EV2 |

## 6.3 Non-functional requirements

| ID | Category | Requirement | Pri | Acceptance criterion | Rel | Test |
|---|---|---|---|---|---|---|
| NFR-P1 | Performance | Review of a PR ≤ 500 changed lines finishes in ≤ 3 min (p90) | M | Measured over bench PRs | CP | AT-N-P1 |
| NFR-P2 | Performance | API responses (non-job) ≤ 500 ms (p95) | S | Load test with 20 concurrent users | D | AT-N-P2 |
| NFR-R1 | Reliability | Failed LLM / network calls retried up to 3 times with back-off; job never lost on service restart | M | Kill the worker during a job, then the job resumes or fails visibly | CP | AT-N-R1 |
| NFR-R2 | Reliability | Same scenario on an unchanged app gives the same verdict in ≥ 90% of 10 repeated runs | M | Stability test in the verification plan | CP | AT-N-R2 |
| NFR-S1 | Security | Secrets (API keys, test credentials, GitHub tokens) encrypted at rest; never logged | M | Code review + log inspection; secret scan in CI | CP | AT-N-S1 |
| NFR-S2 | Security | GitHub webhooks verified by signature | M | Request with wrong signature is rejected (401) | CP | AT-N-S2 |
| NFR-S3 | Security | Users see only their own projects | M | API test: access to another user's project returns 403 | CP | AT-N-S3 |
| NFR-U1 | Usability | A new user connects a repo and runs the first review in ≤ 10 min without help | S | Usability test with 5 participants | D | AT-N-U1 |
| NFR-M1 | Maintainability | Services containerised. `docker compose up` starts the full system | M | Fresh machine start following README | CP | AT-N-M1 |
| NFR-M2 | Maintainability | LLM provider is behind an interface. Adding a provider needs no change in services | M | Second adapter added without touching review / testing logic | CP | AT-N-M2 |
| NFR-B1 | Compatibility | Scenarios can run in Chromium and WebKit | S | The same passing bench scenario finishes with the same verdict in both engines | CP | AT-N-B1 |
| NFR-C1 | Cost | Token usage and cost recorded per run | S | Each run shows tokens and estimated cost | CP | AT-N-C1 |

## 6.4 Traceability (summary)

Objectives are numbered as in the PA1 report (O1–O6, [01-proposal.md](01-proposal.md) §1.4).

| Objective | Requirements | PA1 success criteria |
|---|---|---|
| O1 Needs and requirements | All requirements with source I, SI or PP | – |
| O2 Code-review service | FR-CR1..8, FR-P1..2, FR-P5..6, NFR-P1, NFR-S2 | SC1, SC7 |
| O3 Testing service | FR-T1..8, FR-P3..4, NFR-R2, NFR-B1 | SC2, SC7 |
| O4 Defect schema and report | FR-D1..2, FR-R1..5 | SC3 |
| O5 Evaluation bench | FR-EV1..2, FR-R3, NFR-C1 | SC4, SC5 |
| O6 Deployment and CI | NFR-M1..2, NFR-R1, NFR-S1, NFR-S3 | SC6 |

NFR-P2 and NFR-U1 are product qualities checked in the full diploma and are not tied to one objective.

## 6.5 Prioritised product backlog

Order of delivery. An item starts only when the items above it that it depends on are done. Tasks and effort are in [10-project-management.md](10-project-management.md).

| Rank | Backlog item | Requirements | Sprint |
|---|---|---|---|
| 1 | Review core: a diff goes in, schema-valid findings come out (proof of concept) | FR-CR4, FR-D1, NFR-M2 | S1 |
| 2 | A PR opens, a review job runs, advisory comments appear on its lines | FR-CR1, FR-CR6, FR-CR8, FR-P2, NFR-S2, NFR-R1 | S2 |
| 3 | No external LLM call without an approved policy; spending cap | FR-P5, FR-P6, NFR-C1, NFR-S1 | S3 |
| 4 | Related-file context, filter pass, model choice, manual start | FR-CR2, FR-CR3, FR-CR5, FR-CR7, NFR-P1 | S3 |
| 5 | Sign-in, project ownership, environments, run history | FR-P1, FR-P3, FR-R1, NFR-S3 | S2–S3 |
| 6 | Natural-language scenario runs in a browser with evidence and limits | FR-T1, FR-T2, FR-T3, FR-T5, FR-T7, FR-D2 | S3 |
| 7 | One report with merged findings and labels | FR-R2, FR-R3 | S4 |
| 8 | Bench, batch run, CSV, baselines | FR-EV1, FR-EV2, NFR-R2 | S1–S4 |
| 9 | One-command deployment | NFR-M1 | S4 |
| 10 | WebKit runs; dashboard (first to be cut) | NFR-B1, FR-R5 | S4 |
| 11 | After the course | FR-P4, FR-T4, FR-T6, FR-T8, FR-R4, NFR-P2, NFR-U1 | Diploma |

FR-T8 stays **M** but is conditional: it applies only once AI-generated scenarios (FR-T6) exist, so both are planned for the diploma release.

## 6.6 Changes since pre-defense 1

| Change | Reason |
|---|---|
| Added FR-CR8 and NFR-B1 | Announced in PA1, Table 4 |
| Extended FR-CR5 (linter repeats) and FR-R2 (merging of one defect) | Announced in PA1, Table 4 |
| FR-P5: the policy names the provider | Wording aligned with PA1, Table 4 |
| FR-CR6 raised from S to M | PA1 success criterion SC1 depends on it |
| Release, acceptance-test ID and backlog added; objectives renumbered to O1–O6 | PA2 requirements; PA1 numbering |

Changes that come from real interviews are recorded here separately. None so far.
