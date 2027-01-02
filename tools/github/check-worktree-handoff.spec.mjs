import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkWorktreeHandoff } from './check-worktree-handoff.mjs';

test('handoff requires the same local HEAD, tracking ref and live remote branch', () => {
  const root = mkdtempSync(join(tmpdir(), 'rosetta-handoff-'));
  const remote = join(root, 'remote.git');
  const work = join(root, 'work');
  const git = (cwd, ...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  try {
    git(root, 'init', '--bare', remote);
    git(root, 'init', '-b', 'feature', work);
    git(work, 'config', 'user.name', 'Fixture');
    git(work, 'config', 'user.email', 'fixture@example.invalid');
    git(work, 'config', 'commit.gpgsign', 'false');
    git(work, 'config', 'core.hooksPath', '/dev/null');
    git(work, 'remote', 'add', 'origin', remote);
    writeFileSync(join(work, 'file'), 'initial');
    git(work, 'add', 'file');
    git(work, 'commit', '-m', 'initial');
    assert.throws(() => checkWorktreeHandoff(work));
    git(work, 'push', '-u', 'origin', 'feature');
    const first = git(work, 'rev-parse', 'HEAD');
    assert.equal(checkWorktreeHandoff(work).head, first);
    git(work, 'config', 'branch.feature.merge', 'refs/heads/main');
    assert.throws(() => checkWorktreeHandoff(work), /Expected upstream/);
    git(work, 'config', 'branch.feature.merge', 'refs/heads/feature');
    git(work, 'commit', '--allow-empty', '-m', 'local only');
    assert.throws(() => checkWorktreeHandoff(work), /does not match live/);
    git(work, 'push', 'origin', 'feature');
    const second = git(work, 'rev-parse', 'HEAD');
    assert.equal(checkWorktreeHandoff(work).head, second);
    // Move the live remote without updating the local tracking ref.
    git(remote, 'update-ref', 'refs/heads/feature', first);
    assert.throws(() => checkWorktreeHandoff(work), /does not match live/);
    git(remote, 'update-ref', 'refs/heads/feature', second);
    git(work, 'update-ref', 'refs/remotes/origin/feature', first);
    assert.throws(() => checkWorktreeHandoff(work), /Local upstream/);
    git(work, 'fetch', 'origin', 'feature');
    assert.equal(checkWorktreeHandoff(work).head, second);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
