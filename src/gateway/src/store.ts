import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { DiffFile } from '../../review-service/src/diff.ts';
import type { Finding, RejectedFinding } from '../../review-service/src/types.ts';

export type Label = 'confirmed' | 'false positive' | 'fixed';

export interface Run {
  id: number;
  title: string;
  source: 'sample' | 'diff' | 'pull request';
  url?: string;
  /** "saved" shows the stored answer of an earlier real run; nothing is sent. */
  mode: 'live' | 'saved';
  /** Date of the model answer, for saved runs. */
  answerDate?: string;
  status: 'running' | 'completed' | 'failed';
  error?: string;
  createdAt: string;
  provider: string;
  model: string;
  durationMs: number;
  inputTokens: number;
  outputTokens: number;
  files: DiffFile[];
  findings: (Finding & { label?: Label })[];
  rejected: RejectedFinding[];
  /** Only for samples with a seeded defect list. */
  known?: { total: number; found: number };
}

/** Run history in one JSON file. PostgreSQL replaces it when the report service is built (QAIT-35). */
export class RunStore {
  readonly #path: string | undefined;
  #runs: Run[] = [];

  constructor(path?: string) {
    this.#path = path;
    if (!path) return;
    try {
      this.#runs = JSON.parse(readFileSync(path, 'utf8')) as Run[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    // A review cannot continue after a restart, so it must not look like it is still working.
    for (const run of this.#runs) {
      if (run.status === 'running') Object.assign(run, { status: 'failed', error: 'The server was restarted during the review' });
    }
  }

  list(): Run[] {
    return [...this.#runs].reverse();
  }

  get(id: number): Run | undefined {
    return this.#runs.find((r) => r.id === id);
  }

  add(run: Omit<Run, 'id'>): Run {
    const added = { id: (this.#runs.at(-1)?.id ?? 0) + 1, ...run };
    this.#runs.push(added);
    this.save();
    return added;
  }

  save(): void {
    if (!this.#path) return;
    mkdirSync(dirname(this.#path), { recursive: true });
    writeFileSync(`${this.#path}.tmp`, JSON.stringify(this.#runs, null, 2));
    renameSync(`${this.#path}.tmp`, this.#path);
  }
}
