import type { Finding } from './types.ts';

export interface ExpectedDefect {
  file: string;
  startLine: number;
  endLine: number;
  type: string;
}

export interface MatchResult {
  found: ExpectedDefect[];
  missed: ExpectedDefect[];
  /** Findings that match no expected defect. A person decides if they are false positives. */
  extra: Finding[];
}

const TOLERANCE = 3;

/** Matching rule of docs/09 for code: same file, lines overlap within ±3, same type. */
export function matchFindings(expected: ExpectedDefect[], findings: Finding[]): MatchResult {
  const hit = (d: ExpectedDefect, f: Finding): boolean =>
    f.location.file === d.file &&
    f.type === d.type &&
    f.location.startLine <= d.endLine + TOLERANCE &&
    f.location.endLine >= d.startLine - TOLERANCE;
  return {
    found: expected.filter((d) => findings.some((f) => hit(d, f))),
    missed: expected.filter((d) => !findings.some((f) => hit(d, f))),
    extra: findings.filter((f) => !expected.some((d) => hit(d, f))),
  };
}
