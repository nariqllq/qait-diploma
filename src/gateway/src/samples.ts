import { readdirSync, readFileSync } from 'node:fs';
import type { ExpectedDefect } from '../../review-service/src/match.ts';
import type { ReviewResult } from '../../review-service/src/types.ts';

const FIXTURES = new URL('../../review-service/test/fixtures/', import.meta.url);
/** Answers of a real model run, shown when no key is available. */
const SAVED_RUN = new URL('../../review-service/results/2026-12-27T18-38-57-gemini-3.5-flash-lite.json', import.meta.url);

const TITLES: Record<string, string> = {
  'sql-injection': 'Order search by status',
  'missing-null-check': 'Simplify display name',
  'off-by-one': 'Refactor pagination',
  'clean-rename': 'Rename variables in total()',
};

export interface Sample {
  id: string;
  title: string;
  diff: string;
  expected: ExpectedDefect[];
  saved?: { date: string; result: Omit<ReviewResult, 'calls'> };
}

interface SavedRun {
  started: string;
  rows: { example: string; result?: Omit<ReviewResult, 'calls'> }[];
}

export function loadSamples(): Sample[] {
  const run = JSON.parse(readFileSync(SAVED_RUN, 'utf8')) as SavedRun;
  const order = Object.keys(TITLES);
  return readdirSync(FIXTURES, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map(({ name }) => {
      const read = (file: string): string => readFileSync(new URL(`${name}/${file}`, FIXTURES), 'utf8');
      const result = run.rows.find((r) => r.example === name)?.result;
      return {
        id: name,
        title: TITLES[name] ?? name,
        diff: read('change.diff'),
        expected: (JSON.parse(read('expected.json')) as { defects: ExpectedDefect[] }).defects,
        ...(result ? { saved: { date: run.started, result } } : {}),
      };
    })
    .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
