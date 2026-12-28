# 8. UX Prototype

Owner: Қайдар Н.Н.

Screens: [`docs/prototype/`](prototype/)

## Starting point: QAIT.dev

![QAIT.dev landing page](prototype/qait-dev-landing.png)

QAIT.dev is the team's prior product: a prompt-driven AI testing tool for web and mobile. Its visual style and its test editor are the starting point for the testing screens (S3). The code-review screens (S2), the unified report (S4) and the dashboard (S5) are new for this project. Mockups of all five scenarios are below.

## Key scenarios (planned screen flow)

| # | Scenario | Screens | Use cases |
|---|---|---|---|
| S1 | First start: sign in, create project, connect GitHub repo | Sign-in → Projects → New project → GitHub App install → Repository, environment, model and cap, data policy → Project overview | UC1, UC2, UC3, UC14 |
| S2 | Review a pull request | Project → Pull requests → Review run (progress) → Findings list → Finding detail (code + explanation + suggested fix) | UC4, UC5 |
| S3 | Write and run a test | Scenarios → Editor (steps, expected result, environment) → Live run (step list + screenshot) → Result | UC6, UC7, UC8 |
| S4 | Unified report | Reports → Release / commit range → Findings from code and UI, filters by source, severity, type → Label finding | UC9, UC10 |
| S5 | Dashboard | Findings by type / severity, precision from labels, trend | UC12 |

## Mockups of key screens

Static mockups (HTML source: [`prototype/src/mockups.html`](prototype/src/mockups.html)); data on the screens is illustrative.

### S1: Project setup

![Project setup](prototype/project-setup.png)

After sign-in with GitHub, the user connects a repository (FR-P2), adds the URL of the application (FR-P3), chooses the model (FR-CR7) and a cap per run (FR-P6). The last step is the data policy: it names the provider and the kinds of data that may be sent, and nothing is sent before approval (FR-P5). The screen says that comments are advisory (FR-CR8) and that secret removal is not complete.

### S2: Pull-request review

![Pull-request review](prototype/pr-review.png)

The run summary shows status, model, tokens and cost (NFR-C1) and the effect of the filter pass (FR-CR5). Findings are ranked by severity. The selected finding shows file and lines, the diff with the flagged line, the reason and a suggested fix (FR-CR4), and the user labels it as confirmed, false positive or fixed (FR-R3).

### S3: Scenario editor

![Scenario editor](prototype/scenario-editor.png)

Steps and the expected result are plain sentences, without selectors (FR-T1). The user picks the environment and the browser (NFR-B1) and sets the step and time limits (FR-T5). Policy and cap are shown before the run.

### S3: Run result

![Run result](prototype/run-result.png)

Every step shows the chosen element, the reason and the confidence (FR-T7). For the failed step, what was observed and what was expected are kept apart from the model's explanation, with the evidence beside them (FR-T3, FR-D2). The same defect appears in the unified report below, linked to the code finding from S2.

### S4: Unified report

![Unified report](prototype/unified-report.png)

Findings from code review and UI testing for one release are shown together, with source, severity and status filters (FR-R2). A defect found by both is linked: code location, the failing scenario step and the UI evidence (screenshot, log, trace; FR-D2). Export to PDF or Markdown (FR-R4).

### S5: Dashboard

![Dashboard](prototype/dashboard.png)

Runs, precision from user labels, open high and critical defects, LLM cost against the per-run cap (FR-P6); findings by type, precision trend with and without the filter pass, defects by severity (FR-R5).

## Example API (for external systems)

```http
POST /api/projects/{projectId}/runs
Content-Type: application/json

{ "kind": "test", "scenarioId": "b6e1…", "environmentId": "9c0a…" }
```

```json
{ "runId": "4f2d…", "status": "queued" }
```

`GET /api/runs/{runId}/findings` returns an array of findings in the [defect schema](../src/shared/defect.schema.json).
