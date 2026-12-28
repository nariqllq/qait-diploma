# 12. Standards Applicability Check

What the team applies from each standard and what it leaves out. This is guidance, not a claim of conformance. The team still has to compare this page with the full text of the standards available through the university.

## 12.1 ISO/IEC/IEEE 29148:2018, requirements engineering

Sample of requirements checked against the characteristics of a good requirement:

| Requirement | Finding | Action |
|---|---|---|
| FR-CR1 | Singular and verifiable: job within 10 s of the webhook | None |
| FR-P5 | Verifiable by captured requests, but combines approval, blocking and secret removal | Kept as one rule; AT-P5 checks the three parts separately |
| FR-P6 | Verifiable, but depends on provider prices that change | Test uses fixed prices |
| FR-CR5 | "Low-confidence" had no threshold | Threshold is part of the stored run configuration (FR-EV1) |
| FR-R2 | "Same defect" was ambiguous | Defined by the merging rule in ADR-002 |
| FR-T8 | Conditional on FR-T6, which has a lower priority | Condition stated in doc 06 §6.5 |
| NFR-R2 | Verifiable: ≥ 90% of 10 runs | None |

| Guidance | Applied | Where |
|---|---|---|
| Unique ID, priority, source, verification for each requirement | Yes | Doc 06, `tests/traceability.csv` |
| Two-way traceability | Partly: objective → requirement → test; code links come with pull requests | Doc 06 §6.4 |
| Separate stakeholder, system and software specifications | No: one SRS is enough for a three-person project | – |

## 12.2 ISO/IEC/IEEE 42010:2022, architecture description

| Stakeholder | Concern | View |
|---|---|---|
| User, team lead | What the platform does and with whom it exchanges data | System context, use cases (doc 07 §7.1–7.2) |
| Developers | Responsibilities and interfaces | Component diagram (§7.3), ADR-001, ADR-004 |
| QA engineer, evaluator | How a finding is produced and stored | Sequence diagrams, data model (§7.4–7.5), ADR-002 |
| Project administrator | What leaves the platform and what it costs | ADR-003 |
| Operator, evaluator | What runs where and how a run ends | Deployment and run-state diagrams (§7.5–7.6) |
| Committee | Why these choices were made | ADRs |

| Guidance | Applied | Where |
|---|---|---|
| Stakeholders and concerns identified | Yes | Table above |
| Decisions recorded with rationale | Yes | `docs/adr/` |
| Consistency between views | Yes, checked on 27 December 2026: policy gate, spending cap and merged findings appear in the component, data and sequence diagrams | Doc 07 |
| Formal viewpoint definitions | No: common UML and C4-style views are used | – |

## 12.3 National requirements

To be identified with the supervisor. **Not confirmed yet.**

| Candidate | Why it may apply | Status |
|---|---|---|
| Law of the Republic of Kazakhstan on personal data and their protection (2013) | Accounts store a GitHub ID and name; screenshots and logs may contain personal data | To confirm with the supervisor |
| University diploma guidelines | Format and content of the explanatory note | To confirm with the supervisor |
