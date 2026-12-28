# Architecture Decision Records

One file per decision. Status is *Proposed* until the team agrees, then *Accepted*. An accepted record is not rewritten; a new one supersedes it.

| ADR | Decision | Driven by | Status |
|---|---|---|---|
| [001](ADR-001-queue-and-separate-workers.md) | Run reviews and tests in separate workers behind a job queue | NFR-R1, NFR-P1, FR-CR1 | Accepted (Oct 2026, AD-1) |
| [002](ADR-002-one-defect-schema.md) | One defect schema, validated at the producer; duplicates merged in the report service | FR-D1, FR-R2, FR-CR4 | Schema accepted (Oct 2026, AD-2); merging rule proposed |
| [003](ADR-003-llm-adapter-with-policy-gate.md) | All LLM calls go through one adapter that enforces the data policy and the spending cap | FR-P5, FR-P6, FR-CR7, NFR-M2 | Adapter accepted (Oct 2026, AD-3); gate proposed |
| [004](ADR-004-reuse-of-qait-dev.md) | New diploma services in `qait-diploma`; selected QAIT.dev modules copied with provenance | PA1 §1.5, NFR-M1 | Proposed |
