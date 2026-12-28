# ADR-004: Reuse of QAIT.dev code

**Status:** Proposed; needs agreement of the team and the supervisor. **Owners:** all.

## Context
QAIT.dev already drives a browser with Playwright and runs jobs with BullMQ. PA1 declares it prior work: only changes made during the course count, and every copied module is recorded with its original commit. The backend snapshot is large (about 560 thousand lines of TypeScript and JavaScript, tests included) and depends on Supabase and on product features the diploma does not need, such as billing and mobile testing. It has no pull-request review.

## Options

| Option | For | Against |
|---|---|---|
| A. Extend `diploma-back` | Working browser agent and queue from day one | Course work is hard to separate from prior work; full stack is hard to start on a clean machine (NFR-M1); every student must be able to explain the code they present |
| B. Write everything new | Clean authorship; small code base | The browser agent alone could take most of the remaining time |
| **C. New services in `qait-diploma`, selected modules copied** | Contribution is visible; small system; proven parts reused | Copied modules must be cut loose from QAIT.dev dependencies; fixes are not shared |

## Decision
Option C. Services live in `qait-diploma/src`. A module is copied only if it can run without Supabase and billing. The pull request names the source repository, commit, path and changes. The review service, report merging and bench are written new.

## Consequences
- The first candidate, browser execution, is tried in sprint S3 for at most 8 hours. If it cannot be separated in that time, a minimal agent loop is written instead.
- The right to reuse the code must be confirmed with its authors and owner before the first module is copied (risk R13).
- The other three repositories stay at their baseline commits unless a change there is needed.

## Verified by
Review of the provenance note in each pull request; AT-N-M1 on a clean machine.
