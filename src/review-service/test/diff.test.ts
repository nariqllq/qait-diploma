import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiff, renderForPrompt, reviewableFiles, visibleLines } from '../src/diff.ts';
import { SAMPLE } from './helpers.ts';

test('numbers added and context lines as in the new version', () => {
  const [file] = parseDiff(SAMPLE);
  assert.equal(file!.path, 'src/pagination.ts');
  const added = file!.hunks[0]!.lines.filter((l) => l.kind === 'add');
  assert.deepEqual(added.map((l) => [l.newLine, l.text.trim()]), [
    [9, 'const end = start + size - 1;'],
    [11, 'items: all.slice(start, end),'],
  ]);
  assert.match(renderForPrompt([file!]), /^ {4}9 \+ {3}const end = start \+ size - 1;$/m);
});

test('deleted lines have no number', () => {
  const [file] = parseDiff('--- a/x\n+++ b/x\n@@ -1,2 +1 @@\n keep\n-gone\n');
  assert.deepEqual([...visibleLines(file!)], [1]);
});

test('a deleted line that starts with "-- " is not a file header', () => {
  const files = parseDiff('--- a/q.sql\n+++ b/q.sql\n@@ -1,2 +1,2 @@\n--- old comment\n+++ new comment\n select 1;\n');
  assert.equal(files.length, 1);
  assert.deepEqual(files[0]!.hunks[0]!.lines.map((l) => l.text), ['-- old comment', '++ new comment', 'select 1;']);
});

test('handles several files, added, deleted, binary and renamed ones', () => {
  const files = parseDiff(
    [
      'diff --git a/new.ts b/new.ts', 'new file mode 100644', '--- /dev/null', '+++ b/new.ts', '@@ -0,0 +1 @@', '+a',
      '\\ No newline at end of file',
      'diff --git a/old.ts b/old.ts', 'deleted file mode 100644', '--- a/old.ts', '+++ /dev/null', '@@ -1 +0,0 @@', '-b',
      'diff --git a/i.png b/i.png', 'Binary files a/i.png and b/i.png differ',
      'diff --git a/m.ts b/n.ts', 'similarity index 100%', 'rename from m.ts', 'rename to n.ts', '',
    ].join('\n'),
  );
  assert.deepEqual(files.map((f) => [f.path, f.status, f.binary]), [
    ['new.ts', 'added', false],
    ['old.ts', 'deleted', false],
    ['i.png', 'modified', true],
    ['n.ts', 'modified', false],
  ]);
  assert.deepEqual(reviewableFiles(files).map((f) => f.path), ['new.ts']);
});

test('decodes paths that git quotes', () => {
  const [file] = parseDiff('--- "a/\\321\\202.ts"\n+++ "b/\\321\\202.ts"\n@@ -1 +1 @@\n-a\n+b\n');
  assert.equal(file!.path, 'т.ts');
});

test('handles CRLF', () => {
  const [file] = parseDiff('--- a/x\r\n+++ b/x\r\n@@ -1 +1 @@\r\n-a\r\n+b\r\n');
  assert.deepEqual([file!.path, file!.hunks[0]!.lines[1]!.text], ['x', 'b']);
});

test('refuses a diff that is cut off', () => {
  assert.throws(() => parseDiff('--- a/x\n+++ b/x\n@@ -1,3 +1,3 @@\n a'), /ends inside a hunk/);
});
