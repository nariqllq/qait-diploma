import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ReplayProvider } from '../src/providers/replay.ts';
import { reviewDiff } from '../src/review.ts';
import { validateDefect } from '../src/schema.ts';
import { answer, fixture, SAMPLE } from './helpers.ts';

// AT-CR4, AT-D1
for (const name of ['off-by-one', 'missing-null-check', 'sql-injection', 'clean-rename']) {
  test(`${name}: a prepared answer becomes schema-valid findings at the seeded place`, async () => {
    const result = await reviewDiff(
      fixture(name, 'change.diff'),
      new ReplayProvider([fixture(name, 'prepared-answer.json')]),
    );
    const { defects } = JSON.parse(fixture(name, 'expected.json')) as {
      defects: { file: string; startLine: number; endLine: number; type: string }[];
    };
    assert.deepEqual(result.rejected, []);
    assert.equal(result.findings.length, defects.length);
    result.findings.forEach((finding, i) => {
      const defect = defects[i]!;
      assert.deepEqual(validateDefect(finding), []);
      assert.equal(finding.type, defect.type);
      assert.equal(finding.location.file, defect.file);
      assert.ok(finding.location.startLine <= defect.endLine && finding.location.endLine >= defect.startLine);
    });
  });
}

const invalid: [string, string, RegExp][] = [
  ['text instead of JSON', 'Looks good!', /not valid JSON/],
  ['unknown severity', answer({ severity: 'blocker' }), /severity/],
  ['type reserved for UI findings', answer({ type: 'ui-visual' }), /type/],
  ['confidence above 1', answer({ confidence: 5 }), /confidence/],
  ['title too long', answer({ title: 'x'.repeat(201) }), /title/],
];
for (const [name, bad, problem] of invalid) {
  test(`retries once after an invalid answer: ${name}`, async () => {
    const provider = new ReplayProvider([bad, answer()]);
    const result = await reviewDiff(SAMPLE, provider);
    assert.equal(result.attempts, 2);
    assert.equal(result.findings.length, 1);
    assert.match(provider.requests[1]!.user, problem);
  });
}

test('fails after two invalid answers instead of reporting "no defects"', async () => {
  await assert.rejects(reviewDiff(SAMPLE, new ReplayProvider(['no', 'no', answer()])), /in 2 attempts/);
});

const misplaced: [string, Record<string, unknown>, RegExp][] = [
  ['another file', { file: 'src/other.ts' }, /not in the change/],
  ['a range that starts above the shown lines', { startLine: 1, endLine: 9 }, /not visible/],
  ['a range that ends below the shown lines', { startLine: 9, endLine: 500 }, /not visible/],
  ['a line that was not shown', { startLine: 500, endLine: 500 }, /not visible/],
  ['a reversed range', { startLine: 11, endLine: 9 }, /before startLine/],
];
for (const [name, place, reason] of misplaced) {
  test(`rejects a finding that points at ${name}, and says why`, async () => {
    const result = await reviewDiff(SAMPLE, new ReplayProvider([answer(place)]));
    assert.deepEqual(result.findings, []);
    assert.match(result.rejected[0]!.reason, reason);
  });
}

test('makes no call when nothing can be reviewed', async () => {
  const provider = new ReplayProvider([]);
  const result = await reviewDiff('--- a/x\n+++ /dev/null\n@@ -1 +0,0 @@\n-a\n', provider);
  assert.deepEqual([result.attempts, result.findings.length], [0, 0]);
});

test('refuses input that is not a diff and a change that is too large', async () => {
  await assert.rejects(reviewDiff('hello', new ReplayProvider([])), /not a unified diff/);
  await assert.rejects(reviewDiff(SAMPLE, new ReplayProvider([]), { maxDiffChars: 10 }), /limit is 10/);
});
