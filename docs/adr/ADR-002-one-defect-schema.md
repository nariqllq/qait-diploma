# ADR-002: One defect schema and merging in the report service

**Status:** Schema accepted (October 2026, AD-2); merging rule proposed. **Owners:** Таниберген Б.Б., Қайдар Н.Н.

## Context
The report shows code and UI findings together, and one defect found twice must appear once (FR-R2). The evaluation matches both kinds of findings against the same ground truth (RQ3). A code finding has a file and lines; a UI finding has a URL and a step, so the two locations cannot be compared directly.

## Options

| Option | For | Against |
|---|---|---|
| A. Separate formats, converted for the report | Services stay independent | Two parsers; matching logic is repeated in the report and in the evaluation |
| **B. One schema with a `source` field and two location types** | One validator, one store, one CSV export | A schema change touches both services |
| C. Free text, compared by an LLM | Flexible | Not reproducible; cannot be validated |

For merging:

| Option | For | Against |
|---|---|---|
| M1. Never merge, only list | No wrong merges | Fails FR-R2 |
| **M2. Rule proposes a link, evidence of both is kept** | Reproducible and explainable; can be undone | Misses pairs the rule cannot see |
| M3. LLM decides | May catch more pairs | Costs money, varies between runs, hard to evaluate |

## Decision
B and M2. Each service validates its output against [`defect.schema.json`](../../src/shared/defect.schema.json) before saving; invalid output is retried once and then rejected. The report service links a code and a UI finding when they belong to the same release, their types are compatible, and the changed file is mapped to the page under test. Both originals are kept under the merged entry.

## Consequences
- Each bench application needs a page-to-file map; outside the bench the map may be missing, and then findings stay separate.
- Wrong merges hide defects, so the merged report's precision and recall are measured (RQ3).
- The schema needs a version field before the second service starts to use it.

## Verified by
AT-D1, AT-CR4, AT-R2.
