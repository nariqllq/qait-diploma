import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchFindings } from '../src/match.ts';
import type { Finding } from '../src/types.ts';

const defect = { file: 'src/a.ts', startLine: 10, endLine: 12, type: 'logic' };
const finding = (startLine: number, endLine: number, file = 'src/a.ts', type = 'logic'): Finding => ({
  source: 'code', type, severity: 'high', title: 't', explanation: 'e', confidence: 0.9,
  location: { file, startLine, endLine },
});

test('counts a finding up to 3 lines away, not further', () => {
  for (const f of [finding(15, 15), finding(7, 7), finding(1, 30)]) {
    assert.equal(matchFindings([defect], [f]).found.length, 1);
  }
  for (const f of [finding(16, 16), finding(6, 6)]) {
    const m = matchFindings([defect], [f]);
    assert.deepEqual([m.found.length, m.missed.length, m.extra.length], [0, 1, 1]);
  }
});

test('needs the same file and type', () => {
  assert.equal(matchFindings([defect], [finding(10, 10, 'src/b.ts')]).missed.length, 1);
  assert.equal(matchFindings([defect], [finding(10, 10, 'src/a.ts', 'security')]).missed.length, 1);
});

test('counts one defect once and every finding on clean code as extra', () => {
  const m = matchFindings([defect], [finding(10, 10), finding(11, 11)]);
  assert.deepEqual([m.found.length, m.extra.length], [1, 0]);
  assert.equal(matchFindings([], [finding(1, 1)]).extra.length, 1);
});
