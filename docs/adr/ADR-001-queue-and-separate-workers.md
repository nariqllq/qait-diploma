# ADR-001: Separate workers behind a job queue

**Status:** Accepted (October 2026, AD-1). **Owner:** Таниберген Б.Б.

## Context
A review takes minutes (NFR-P1: ≤3 min at p90) and a browser run may take longer. A GitHub webhook must create a job within 10 s (FR-CR1), and a job must survive a service restart (NFR-R1). A review mostly waits for the LLM; a test run holds a browser and much more memory.

## Options

| Option | For | Against |
|---|---|---|
| A. Synchronous REST | Simplest; easy to debug | Requests time out; a restart loses the job |
| B. One process with in-memory background tasks | No extra infrastructure | A restart loses jobs; a browser crash also stops reviews |
| **C. Redis/BullMQ queue, one worker per job type** | Retries and back-off built in; failures stay separate; workers scale separately | Redis to run; status arrives asynchronously; jobs can be delivered twice |

RabbitMQ was compared in doc 05 (T4) and rejected because it adds a broker without a benefit at this scale.

## Decision
Option C. The gateway verifies the webhook signature, stores the run, adds a job and returns. The review worker and the testing worker consume different queues.

## Consequences
- Handlers must be idempotent. The job key is repository + PR number + commit SHA, so a repeated webhook does not start a second review.
- Redis persistence must be on, otherwise NFR-R1 fails on a Redis restart.
- Progress is pushed to the client by WebSocket, or polled until FR-T4 is built.

## Verified by
AT-CR1, AT-N-R1 (kill the worker during a job), AT-N-P1.
