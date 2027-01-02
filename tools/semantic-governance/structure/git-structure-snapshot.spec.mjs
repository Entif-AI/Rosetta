import assert from 'node:assert/strict';
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  renameSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { test } from 'node:test';
import {
  committedSnapshot,
  debtMoves,
  git,
  requireStagedRetirement,
  resolveBase,
  workingSnapshot,
} from './git-structure-snapshot.mjs';
import { assessStructure, initialDebt } from './structure-policy.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'rosetta-structure-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, ['init', '-q']);
  git(root, ['config', 'user.name', 'Structure fixture']);
  git(root, ['config', 'user.email', 'fixture@example.test']);
  const write = (path, n) => {
    const f = join(root, path);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, 'export const value = 1;\n'.repeat(n));
  };
  const commit = () => {
    git(root, ['add', '-A']);
    git(root, ['commit', '-qm', 'fixture']);
    return git(root, ['rev-parse', 'HEAD']).toString('utf8').trim();
  };
  return { root, write, commit };
}

test('actual Git base, tracked code, ignored output, working untracked file and ratchet', (t) => {
  const { root, write, commit } = fixture(t);
  write('pkg/a.ts', 400);
  writeFileSync(join(root, '.gitignore'), 'dist/\n');
  const base = commit();
  write('pkg/a.ts', 350);
  write('pkg/b.ts', 361);
  write('dist/build.ts', 500);
  const original = committedSnapshot(root, base),
    current = workingSnapshot(root, new Set());
  assert.equal(original.files.get('pkg/a.ts'), 400);
  assert.equal(current.files.get('pkg/a.ts'), 350);
  assert.ok(!current.files.has('dist/build.ts'));
  assert.ok(
    assessStructure(original, current, initialDebt(original, base), {
      initialBaselineCommit: base,
    }).problems.some((x) => x.includes('New file debt: pkg/b.ts'))
  );
  write('pkg/b.ts', 239);
  const head = commit();
  const result = assessStructure(
    original,
    committedSnapshot(root, head),
    initialDebt(original, base),
    { initialBaselineCommit: base, moves: debtMoves(root, base, head) }
  );
  assert.deepEqual(result.problems, []);
  assert.equal(result.nextDebt.files['pkg/a.ts'], 350);
  assert.deepEqual(resolveBase(root, base, true), { baseline: base, head });
});

test('actual committed Git rename into non-code cannot launder debt', (t) => {
  const { root, write, commit } = fixture(t);
  write('pkg/a.ts', 400);
  const base = commit();
  renameSync(join(root, 'pkg/a.ts'), join(root, 'pkg/a.md'));
  const head = commit();
  const old = committedSnapshot(root, base),
    current = committedSnapshot(root, head);
  const moves = debtMoves(root, base, head);
  assert.ok(moves.some((m) => m.from === 'pkg/a.ts' && m.to === 'pkg/a.md'));
  assert.ok(
    assessStructure(old, current, initialDebt(old, base), {
      initialBaselineCommit: base,
      moves,
    }).problems.some((x) => x.includes('Debt move'))
  );
});

test('actual Git base validation rejects abbreviation, missing ref and non-ancestor', (t) => {
  const { root, write, commit } = fixture(t);
  write('a.ts', 1);
  const base = commit();
  assert.throws(() => resolveBase(root, base.slice(0, 7), true));
  assert.throws(() => resolveBase(root, '0'.repeat(40), true));
  git(root, ['checkout', '--orphan', 'other']);
  git(root, ['rm', '-rf', '.']);
  write('b.ts', 1);
  const unrelated = commit();
  assert.notEqual(unrelated, base);
  assert.throws(() => resolveBase(root, base, true));
});

test('committed authored files in formerly generated-looking paths are counted', (t) => {
  const { root, write, commit } = fixture(t);
  write('vendor/new.ts', 361);
  const head = commit();
  assert.equal(committedSnapshot(root, head).files.get('vendor/new.ts'), 361);
});

test('modified untracked non-code rename cannot retire debt locally before staging', (t) => {
  const { root, write, commit } = fixture(t);
  write('pkg/old.ts', 400);
  const base = commit(),
    original = committedSnapshot(root, base);
  renameSync(join(root, 'pkg/old.ts'), join(root, 'pkg/old.md'));
  write('pkg/old.md', 399);
  const ledger = initialDebt(original, base),
    changed = workingSnapshot(root, new Set());
  assert.throws(
    () => requireStagedRetirement(root, changed, ledger),
    /Stage additions/
  );
  git(root, ['add', '-A']);
  requireStagedRetirement(root, workingSnapshot(root, new Set()), ledger);
  const moves = debtMoves(root, base, undefined);
  assert.ok(
    moves.some((m) => m.from === 'pkg/old.ts' && m.to === 'pkg/old.md')
  );
  assert.ok(
    assessStructure(original, workingSnapshot(root, new Set()), ledger, {
      initialBaselineCommit: base,
      moves,
    }).problems.some((p) => p.includes('Debt move'))
  );
});
