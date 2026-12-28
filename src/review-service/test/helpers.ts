import { readFileSync } from 'node:fs';

export const fixture = (name: string, file: string): string =>
  readFileSync(new URL(`./fixtures/${name}/${file}`, import.meta.url), 'utf8');

export const SAMPLE = fixture('off-by-one', 'change.diff');

/** A valid finding for SAMPLE; override fields to break it. */
export const answer = (overrides: Record<string, unknown> = {}): string =>
  JSON.stringify({
    findings: [
      {
        type: 'logic', severity: 'high', title: 't', explanation: 'e', suggestion: null,
        confidence: 0.9, file: 'src/pagination.ts', startLine: 9, endLine: 9, ...overrides,
      },
    ],
  });
