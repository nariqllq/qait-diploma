# 10. Project Management and Risks

## 10.1 Tools and workflow

- **Repositories:** [back](https://github.com/KNari06/diploma-back), [worker](https://github.com/KNari06/diploma-worker), [front](https://github.com/KNari06/diploma-front). Changes go through pull requests linked to YouTrack tasks. From sprint S2, `main` is protected and every pull request needs an approving review from another team member.
- **YouTrack:** https://qait-diploma.youtrack.cloud/projects/QAIT, project key `QAIT`. Tasks are imported from [youtrack-backlog.csv](youtrack-backlog.csv). Each task has an assignee, expected outcome, acceptance criteria, deadline and priority.
- **Branch / commit convention:** `QAIT-12-defect-schema`, commit `QAIT-12: Add defect schema draft`. The PR description links the task and says how the change was checked, and the YouTrack task links back to the PR.
- **Tags:** `prob-period-1` (pre-defense 1), then the tags announced for the next stages.
- **Meetings:** weekly with the supervisor, and a short team sync twice a week.

## 10.2 Responsibilities

| Area | Responsible | Reviewer |
|---|---|---|
| Web client, UX prototype, report and dashboard | Қайдар Н.Н. | Таниберген Б.Б. |
| Gateway, services, database, GitHub integration, deployment | Таниберген Б.Б. | Сариев М.Б. |
| Test bench, evaluation, verification, experiments | Сариев М.Б. | Қайдар Н.Н. |
| Documentation sections | Each owner for their area | Supervisor |

## 10.3 Schedule and milestones

The plan covers the remaining course weeks 4–10. **Assumption:** week 1 started on 7 December 2026, counted back from the PA1 submission on 20 December (week 2). Exact deadlines are set in Moodle and take precedence. PA3, PA4 and the final exam are not dated here until their weeks are confirmed.

The pre-defense 1 plan set M2 (skeleton) for 15 November and M3 (code-review MVP) for 13 December. Neither has been delivered in this repository. This plan replaces those dates.

| Sprint | Weeks | Dates | Goal | Milestone |
|---|---|---|---|---|
| S1 PA2 and proof of concept | 4 | 28 Dec 2026 – 3 Jan 2027 | A diff goes in, schema-valid findings come out; PA2 submitted | PA2 (week 4), tag `pa2` |
| S2 Core scenario | 5 | 4 Jan 2027 – 10 Jan 2027 | Opening a PR produces advisory comments and a run in the web client; MTR demo | MTR (week 5), tag `mtr` |
| S3 Two services | 6–7 | 11 Jan 2027 – 24 Jan 2027 | Review complete; scenarios run in a browser with evidence; policy and cap enforced | Feature-complete services |
| S4 Report and evaluation | 8–9 | 25 Jan 2027 – 7 Feb 2027 | One merged report; ≥40 seeded defects; baselines and 2 × 3 runs measured | Evaluation finished |
| S5 Release | 10 | 8 Feb 2027 – 14 Feb 2027 | Clean-machine deployment, results section, final package | End of the course |

After the course, the diploma dates from pre-defense 1 stay as targets: pre-defense 2 on 28 February, full bench (≥100 defects) on 4 April, final pre-defense on 30 April 2027.

## 10.4 Effort estimate and sprint plan

Method: three-point estimate per task in person-hours, optimistic (O), most likely (M), pessimistic (P); expected effort E = (O + 4M + P) / 6. The figures are a first draft: each owner confirms their own tasks, and all are corrected after S1 using actual hours.

Capacity: the course is 150 hours per student. The plan assumes an even 15 hours per week, so weeks 4–10 give 105 hours per student and 315 hours for the team.

IDs from QAIT-25 are proposed and must be created in YouTrack; if YouTrack assigns other numbers, this table is updated.

### S1 PA2 and proof of concept

| Task | What | Owner | O | M | P | E, h | Depends on | Result |
|---|---|---|---|---|---|---|---|---|
| QAIT-2 | Three real interviews; update docs 02 and 06 | Нариман | 5 | 7 | 12 | 7.5 | – | Notes and verdicts in doc 02 §2.7 |
| QAIT-25 | PA2 report; mockups S1 and S3 | Нариман | 4 | 6 | 9 | 6.2 | – | PA2 document, `docs/prototype/` |
| QAIT-26 | Proof of concept: diff → schema-valid findings, with tests | Бекнұр | 6 | 9 | 15 | 9.5 | QAIT-10 | CLI and unit tests in `src/review-service`; AT-CR4 |
| QAIT-10 | Defect schema v1 (version field, samples) | Бекнұр | 1 | 2 | 4 | 2.2 | – | Schema and validation tests; AT-D1 |
| QAIT-27 | Secret scan of all repositories, key rotation, scan in CI | Бекнұр | 1 | 2 | 4 | 2.2 | – | Clean scan report; AT-N-S1 |
| QAIT-11 | CI: lint, tests, build on every PR | Максот | 2 | 3 | 6 | 3.3 | – | Green workflow on `main` |
| QAIT-28 | 10 seeded diffs with ground truth for the proof of concept | Максот | 4 | 6 | 9 | 6.2 | QAIT-10 | `tests/bench/code` |
| QAIT-29 | Acceptance-test design for sprint S2 | Максот | 2 | 3 | 5 | 3.2 | – | Test cases for AT-CR1, CR6, CR8, N-S2 |

### S2 Core scenario

| Task | What | Owner | O | M | P | E, h | Depends on | Result |
|---|---|---|---|---|---|---|---|---|
| QAIT-14 | GitHub App, signed webhook, queue, review worker | Бекнұр | 8 | 12 | 18 | 12.3 | QAIT-26 | PR opened → comments on its lines |
| QAIT-13 | Web client skeleton, run list, finding view | Нариман | 7 | 10 | 15 | 10.3 | QAIT-10 | Core scenario visible in the UI |
| QAIT-30 | MTR progress report and demo script | Нариман | 2 | 3 | 4 | 3.0 | QAIT-14 | Report, burndown, updated risks |
| QAIT-31 | Batch runner v0 and first results on 10 diffs | Максот | 6 | 8 | 12 | 8.3 | QAIT-26, QAIT-28 | CSV with ground-truth match |
| QAIT-32 | Integration tests of the core scenario | Максот | 3 | 5 | 8 | 5.2 | QAIT-14 | AT-CR1, CR6, CR8, N-S2 automated |

### S3 Two services

| Task | What | Owner | O | M | P | E, h | Depends on | Result |
|---|---|---|---|---|---|---|---|---|
| QAIT-15 | Review: related files, filter pass, model choice, manual start | Бекнұр | 7 | 10 | 15 | 10.3 | QAIT-14 | AT-CR2, CR3, CR5, CR7 |
| QAIT-33 | LLM adapter gate: data policy, spending cap, cost log | Бекнұр | 5 | 8 | 12 | 8.2 | QAIT-26 | AT-P5, P6, N-C1, N-M2 |
| QAIT-12 | GitHub sign-in and project ownership | Бекнұр | 4 | 6 | 10 | 6.3 | QAIT-13 | AT-P1, N-S3 |
| QAIT-34 | Project settings: repository, environment, policy, cap | Нариман | 6 | 9 | 13 | 9.2 | QAIT-13, QAIT-33 | AT-P2, P3 |
| QAIT-16 | Run history with filters | Нариман | 4 | 6 | 9 | 6.2 | QAIT-13 | AT-R1 |
| QAIT-19 | Scenario editor and run result with evidence | Нариман | 7 | 10 | 15 | 10.3 | QAIT-18 | AT-T1, D2 |
| QAIT-18 | Browser agent: steps, evidence, limits, element log | Максот | 12 | 17 | 27 | 17.8 | QAIT-33, ADR-004 | AT-T2, T3, T5, T7 |
| QAIT-17 | Code bench: 20 seeded defects in total | Максот | 5 | 8 | 12 | 8.2 | QAIT-28 | Ground-truth file, second-person review |

### S4 Report and evaluation

| Task | What | Owner | O | M | P | E, h | Depends on | Result |
|---|---|---|---|---|---|---|---|---|
| QAIT-35 | Report service: storage, merging, labels | Бекнұр | 8 | 12 | 18 | 12.3 | QAIT-15, QAIT-18 | AT-D2, R2, R3 |
| QAIT-36 | Docker Compose for the full system; restart test | Бекнұр | 6 | 8 | 13 | 8.5 | QAIT-35 | AT-N-M1, N-R1 |
| QAIT-37 | Performance fixes, WebKit run | Бекнұр | 3 | 5 | 8 | 5.2 | QAIT-18 | AT-N-P1, N-B1 |
| QAIT-21 | Unified report screen | Нариман | 8 | 12 | 17 | 12.2 | QAIT-35 | AT-R2, R3 in the UI |
| QAIT-24 | Dashboard (first to be cut) | Нариман | 4 | 6 | 10 | 6.3 | QAIT-35 | AT-R5 |
| QAIT-38 | Second-person check of bench defects and unmatched findings | Нариман | 4 | 6 | 9 | 6.2 | QAIT-20 | Signed-off ground truth |
| QAIT-20 | Web and cross bench: 20 defects, 20 scenarios, 2 apps | Максот | 8 | 11 | 17 | 11.5 | QAIT-18 | ≥40 defects in total |
| QAIT-23 | Baselines: ESLint, Semgrep, scripted Playwright | Максот | 4 | 6 | 9 | 6.2 | QAIT-17, QAIT-20 | Baseline CSV |
| QAIT-22 | Evaluation: 2 configurations × 3 runs, stability runs | Максот | 5 | 7 | 12 | 7.5 | QAIT-20, QAIT-23 | AT-EV1, EV2, N-R2 |

### S5 Release

| Task | What | Owner | O | M | P | E, h | Depends on | Result |
|---|---|---|---|---|---|---|---|---|
| QAIT-39 | Final report and presentation | Нариман | 7 | 10 | 14 | 10.2 | QAIT-22 | Final package |
| QAIT-40 | Clean-machine check, release tag, demo environment | Бекнұр | 4 | 6 | 10 | 6.3 | QAIT-36 | Tagged release |
| QAIT-41 | Fixes found in the final review | Бекнұр | 3 | 5 | 8 | 5.2 | QAIT-40 | Closed defects |
| QAIT-42 | Statistics (McNemar, overlap) and results section | Максот | 7 | 10 | 14 | 10.2 | QAIT-22 | Answers to RQ1–RQ4 |

### Load

| Sprint | Capacity per person | Нариман | Бекнұр | Максот | Team |
|---|---|---|---|---|---|
| S1 | 15 | 13.7 | 13.9 | 12.7 | 40.3 |
| S2 | 15 | 13.3 | 12.3 | 13.5 | 39.1 |
| S3 | 30 | 25.7 | 24.8 | 26.0 | 76.5 |
| S4 | 30 | 24.7 | 26.0 | 25.2 | 75.9 |
| S5 | 15 | 10.2 | 11.5 | 10.2 | 31.9 |
| **Total** | **105** | **87.6** | **88.5** | **87.6** | **263.7** |

Reserve: 315 − 263.7 = **51.3 h** (16% of capacity). It is used only through the risk register (10.6).

**Critical path:** QAIT-10 → 26 → 33 → 18 → 20 → 23 → 22 → 42 → 39. The browser agent (QAIT-18) is the largest and least certain task on it.

**Cut order if a sprint slips:** dashboard (QAIT-24), WebKit run (part of QAIT-37), run-history filters (part of QAIT-16; the plain list stays). The success criteria from PA1 are not cut without telling the instructor.

### Baseline for tracking progress

Planned value is cumulative at the end of each week; two-week sprints are split evenly. From S1 the team records actual hours per task in YouTrack. Schedule variance = earned − planned value, cost variance = earned value − actual hours.

| Week | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|
| Planned value, h | 40 | 79 | 118 | 156 | 194 | 232 | 264 |
| Share of plan | 15% | 30% | 45% | 59% | 74% | 88% | 100% |

By the MTR the plan reaches 30% of the remaining effort; the MTR asks for at least 25% of the project.

## 10.5 Budget

Amounts are planning ceilings proposed for the team, not quotes. <!-- TODO(team): confirm all amounts and check provider prices on their official pages -->

| Item | Ceiling, USD | Basis |
|---|---|---|
| LLM API, development and evaluation | 50 | Enforced per run by FR-P6; total checked weekly |
| Demo hosting | 30 | Local Docker is the default; hosting only if required |
| Direct contingency | 50 | Covers the financial risks below |
| **Direct total** | **130** | |
| Labour (notional) | 1,575 | 315 h × 5 USD/h; not paid, used only to compare risks |

## 10.6 Risk register

**Scale.** Probabilities and impacts are a first draft for the rest of the course, to be confirmed by the team: low < 25%, medium 25–45%, high > 45%. Impact by lost hours: low < 8, medium 8–15, high > 15. Cost = hours × 5 USD + direct cost. Exposure = probability × impact. The register is reviewed at the end of every sprint.

| ID | Type | Risk | Probability | Impact, h | Direct, USD | Cost, USD | Exposure, h / USD | Owner | Response |
|---|---|---|---|---|---|---|---|---|---|
| R11 | Scope | MVP is too large for seven weeks | 50% (high) | 25 (high) | 0 | 125 | 12.5 / 62 | Нариман | Reduce: cut order in 10.4, decision at the end of S2 and S3 |
| R3 | Technical | Browser agent fails on complex pages | 50% (high) | 20 (high) | 10 | 110 | 10.0 / 55 | Максот | Reduce: step and time limits, two simple bench apps; fallback is a minimal agent loop (ADR-004) |
| R6 | Organisational | A member is unavailable or falls behind | 30% (medium) | 20 (high) | 0 | 100 | 6.0 / 30 | Нариман | Reduce: weekly load check, each area has a named reviewer; move tasks at sprint planning |
| R12 | Schedule | New Year holidays and exams fall into weeks 4 and 5 | 60% (high) | 10 (medium) | 0 | 50 | 6.0 / 30 | Нариман | Accept and plan: proof of concept first, interviews booked before the holidays |
| R13 | Legal | Right to reuse QAIT.dev code is not confirmed | 30% (medium) | 20 (high) | 0 | 100 | 6.0 / 30 | Бекнұр | Avoid: written confirmation before copying a module; otherwise write the agent loop from scratch (ADR-004) |
| R1 | Technical | LLM output is unstable or does not match the schema | 40% (medium) | 12 (medium) | 5 | 65 | 4.8 / 26 | Бекнұр | Reduce: schema validation with one retry, temperature 0, fixed model version; tested in the proof of concept |
| R4 | Research | Bench is too small or biased | 30% (medium) | 15 (medium) | 0 | 75 | 4.5 / 22 | Максот | Reduce: ≥40 defects, second-person check, prompt authors do not see bench defects; report the limits |
| R10 | Security | Keys or credentials get into a repository, prompt or log | 30% (medium) | 8 (medium) | 30 | 70 | 2.4 / 21 | Бекнұр | Avoid: secret scan in CI (QAIT-27); on any finding revoke the key first, then clean up |
| R9 | Technical | Agent passes a test by acting on the wrong element and hides a bug | 40% (medium) | 10 (medium) | 0 | 50 | 4.0 / 20 | Максот | Reduce: log element, reason and confidence (FR-T7); seeded failing scenarios measure false passes |
| R2 | Financial | LLM spending exceeds the ceiling during repeated evaluation runs | 30% (medium) | 4 (low) | 40 | 60 | 1.2 / 18 | Бекнұр | Reduce: cap per run (FR-P6), cost estimate before a batch, cached responses while debugging |
| R15 | Financial | Demo needs paid hosting or services | 30% (medium) | 3 (low) | 40 | 55 | 0.9 / 16 | Нариман | Accept within the contingency; default is a local Docker demo |
| R14 | Research | Three real interviews are not held in time | 40% (medium) | 8 (medium) | 0 | 40 | 3.2 / 16 | Нариман | Reduce: contact at least six people; if missed, report it openly and keep A3, A5, A7 as hypotheses |
| R5 | Financial | Provider changes price, limits or withdraws a model | 20% (low) | 8 (medium) | 20 | 60 | 1.6 / 12 | Бекнұр | Transfer to the second provider through the adapter (ADR-003); record the model version |
| R16 | Academic | A student cannot explain a part of the work, including AI-assisted code | 20% (low) | 8 (medium) | 0 | 40 | 1.6 / 8 | Максот | Reduce: authors walk a teammate through each pull request; AI use recorded in the log |
| R7 | Technical | GitHub App or webhook fails during a demo | 20% (low) | 5 (low) | 0 | 25 | 1.0 / 5 | Бекнұр | Reduce: rehearsal, manual start (FR-CR2), recorded video as a fallback |
| R8 | Security | Confidential code or page data is sent to an LLM | 10% (low) | 10 (medium) | 0 | 50 | 1.0 / 5 | Бекнұр | Avoid: only own or open code in the bench; policy gate (FR-P5) |

**Totals.** Expected loss is 66.7 h and 44 USD of direct cost (378 USD with notional labour). The direct part fits the 50 USD contingency. The time part is **15.4 h more than the 51.3 h reserve**, so the reserve alone is not enough: the cut order in 10.4 is part of the plan, and the largest exposures (R11 scope, R3 browser agent) are reviewed first at the end of S2.

## 10.7 Dependencies

- OpenAI and Gemini API keys and the budget in 10.5.
- GitHub organisation for the GitHub App and test repositories.
- Agreement on reuse of QAIT.dev code before QAIT-18 starts.
- At least three interviewees outside the team.
- Moodle deadlines and supervisor feedback.
