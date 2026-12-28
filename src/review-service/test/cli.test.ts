import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (args: string[], env: Record<string, string> = {}, input?: string) =>
  spawnSync(process.execPath, ['src/cli.ts', ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { PATH: process.env.PATH ?? '', ...env },
    ...(input === undefined ? {} : { input }),
  });
const dir = 'test/fixtures/sql-injection';

test('prints the findings as JSON', () => {
  const r = run(['--diff', `${dir}/change.diff`, '--provider', 'replay', '--replay', `${dir}/prepared-answer.json`]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).findings[0].location.file, 'src/orders.ts');
});

test('stops with code 1 when no policy is approved', () => {
  const r = run(['--diff', `${dir}/change.diff`, '--provider', 'openai', '--model', 'm'], { OPENAI_API_KEY: 'unused' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /No approved data policy/);
  assert.equal(r.stdout, '');
});

test('explains wrong arguments with code 2', () => {
  for (const args of [[], ['--diff', '-', '--provider', 'other'], ['--nope'], ['--diff', '-', '--provider', 'openai', '--model', 'm']]) {
    const r = run(args, {}, '');
    assert.equal(r.status, 2, args.join(' '));
    assert.match(r.stderr, /Usage:/);
  }
});
