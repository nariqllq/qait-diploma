# 7. Architecture

Editable sources are in [`diagrams/src`](../diagrams/src) (PlantUML) and the exports in [`diagrams/export`](../diagrams/export). To re-render:

```bash
java -jar plantuml.jar -tsvg -o ../export diagrams/src/*.puml   # from the repository root
```

The diagrams describe the target design of the Capstone MVP. Built so far: the core of the Review Service and the policy gate of the LLM Adapter, without the spending cap ([`src/review-service`](../src/review-service/README.md)).

| Diagram | Purpose | Alternative considered | Link to implementation |
|---|---|---|---|
| System context | Who uses QAIT and what data crosses its border | – | External calls only in the LLM Adapter, GitHub client and browser |
| Use case | Functions per role, mapped to requirements | User stories only; harder to check for coverage | Acceptance tests in `tests/traceability.csv` |
| Component | Responsibilities and interfaces | One monolith (ADR-001) | One folder per service in `src/` |
| Data model | What is stored and how findings are merged | Separate tables for code and UI findings (ADR-002) | Migrations, planned for S2 |
| Sequence ×2 | Order of checks in the two main scenarios | – | `review.ts` follows the first one up to the filter pass |
| Deployment | What `docker compose up` starts | Every service in its own container; more to run without a benefit for the MVP | Compose file, planned for S4 |
| Run states | When a run ends and why | Only success / failure; hides blocked and aborted runs | `status` and `status_reason` of `run` |

## 7.1 System context

![System context](../diagrams/export/system-context.svg)

QAIT has three human user roles and three external systems:
- **GitHub** is the source of code and pull-request events, and receives review comments.
- **LLM providers** do the reasoning for review and testing.
- **Target web application** is the system under test, driven through a real browser.

## 7.2 Use cases

![Use case diagram](../diagrams/export/use-case.svg)

| Use case | Requirements |
|---|---|
| UC1 Sign in | FR-P1 |
| UC2 Create project / connect repository | FR-P2 |
| UC3 Environments and credentials | FR-P3, FR-P4 |
| UC4 Review pull request | FR-CR1, CR3–CR6 |
| UC5 Start review manually | FR-CR2 |
| UC6 Write scenario | FR-T1 |
| UC7 Run scenario | FR-T2, T3, T5 |
| UC8 Watch run live | FR-T4 |
| UC9 Unified report | FR-R2, FR-D1, D2 |
| UC10 Label finding | FR-R3 |
| UC11 Export | FR-R4 |
| UC12 Dashboard | FR-R5 |
| UC13 Choose model | FR-CR7 |
| UC14 Approve data policy and spending cap | FR-P5, FR-P6 |

UC3 (credentials), UC8 and UC11 belong to the full diploma, not to the Capstone MVP. The team lead acts as project administrator in UC14.

## 7.3 Components (draft)

![Component diagram](../diagrams/export/component.svg)

| Component | Responsibility | Main requirements | Owner |
|---|---|---|---|
| Web App | UI for projects, scenarios, runs, report, dashboard | FR-P*, FR-R*, FR-T4 | Нариман |
| API Gateway | Authentication (GitHub OAuth, JWT), routing, webhook verification, WebSocket fan-out | FR-P1, NFR-S2, NFR-S3 | Бекнұр |
| Project Service | Projects, repositories, environments, encrypted secrets | FR-P2–P4, NFR-S1 | Бекнұр |
| Review Service | Fetch diff and related files, build context, prompt, filter, post comments | FR-CR* | Бекнұр |
| Testing Service | Browser agent: page snapshot, action choice, execution, evidence capture | FR-T* | Бекнұр, Максот |
| Report Service | Store findings, link findings of one defect (ADR-002), unified report, labels, statistics, export | FR-D*, FR-R* | Бекнұр, Нариман |
| LLM Adapter | Library used by both workers: checks the data policy and the cap, removes secrets, calls OpenAI or Gemini, logs tokens and cost (ADR-003) | FR-P5, FR-P6, FR-CR7, NFR-M2, NFR-C1 | Бекнұр |
| Evaluation tools | Batch runs over the bench, CSV export, metrics | FR-EV* | Максот |

**Interaction.** The client talks to the gateway over REST and WebSocket. Long-running work (reviews, test runs) is put on a Redis/BullMQ queue, so the gateway never waits on an LLM call. This allows retries (NFR-R1) and lets the review and testing workers be scaled separately. Workers publish progress events, and the gateway forwards them to the client.

## 7.4 Data model (draft)

![ER diagram](../diagrams/export/er.svg)

A **run** is one execution of either a review (`kind = review`, tied to a commit) or a test (`kind = test`, tied to a scenario). Both kinds produce **findings** in the same schema. The schema is in [`src/shared/defect.schema.json`](../src/shared/defect.schema.json). The unified report (FR-R2) is a query over findings for a commit range or release, joined across both run kinds.

- **finding_group** links findings of the same defect. The originals stay unchanged, so a wrong link can be undone (ADR-002).
- **data_policy** keeps every approval. A run refers to the policy it used, so it is clear later what was allowed to leave the platform (ADR-003).
- **job_key** is unique, so a repeated webhook does not start a second review (ADR-001).

## 7.5 Key scenarios

**Automatic PR review.** The gate is checked before every external call, the filter pass included. If the second answer is also invalid, the run fails; it never reports "no defects" instead.

![Sequence review](../diagrams/export/sequence-review.svg)

**Natural-language test run.** The choice of element is saved before the action. If the intended element is missing or the confidence is low, the run stops for review and does not click a similar element (FR-T7).

![Sequence test](../diagrams/export/sequence-test.svg)

**States of a run**

![Run states](../diagrams/export/state-run.svg)

`Completed` means that the run finished, with or without findings. The other four end states always store a reason that the user can read.

## 7.6 Deployment

![Deployment](../diagrams/export/deployment.svg)

The gateway, Project and Report services are separate modules in one container; the two workers run separately because they differ in load and can fail on their own (ADR-001). GitHub must reach the webhook, so a local demo needs a public tunnel or a manual start (FR-CR2). In the MVP the bench applications run beside the platform.

## 7.7 Architectural decisions

Summary. The decisions that shape the MVP have full records with alternatives and trade-offs in [`adr/`](adr/README.md): AD-1 → ADR-001, AD-2 → ADR-002, AD-3 → ADR-003; ADR-004 covers reuse of QAIT.dev code.

| ID | Decision | Alternatives | Reason |
|---|---|---|---|
| AD-1 | Separate review and testing workers behind a queue | One monolith | Very different run time and resources (browser vs. API calls); independent scaling and failure |
| AD-2 | One defect schema shared by all services | Per-service formats | Required for the unified report and for the evaluation (same matching against ground truth) |
| AD-3 | LLM behind an adapter interface | Direct SDK calls | Model comparison in experiments; vendor independence |
| AD-4 | Page state for the agent = accessibility snapshot + screenshot, not full HTML | Full DOM; screenshot only | Fewer tokens and better element choice [L10]; screenshot kept as evidence |
| AD-5 | Two-pass review (generate, then filter) | Single pass | Higher precision reported in industry [L7] |
| AD-6 | Evidence files in object storage, metadata in PostgreSQL | Blobs in DB | Database size and backup cost |
