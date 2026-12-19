import { execFileSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export function checkWorktreeHandoff(cwd = process.cwd()) {
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      timeout: 10000,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }).trim();

  const branch = git('symbolic-ref', '--short', 'HEAD');
  const head = git('rev-parse', 'HEAD');
  const ref = `refs/heads/${branch}`;
  let remote, merge;
  try {
    remote = git('config', '--get', `branch.${branch}.remote`);
    merge = git('config', '--get', `branch.${branch}.merge`);
  } catch {
    throw new Error(
      `No upstream configured. Push with git push -u origin ${branch}.`
    );
  }
  if (remote !== 'origin' || merge !== ref) {
    throw new Error(
      `Expected upstream origin/${branch}; found ${remote}:${merge}.`
    );
  }

  const remoteRef = git('ls-remote', '--exit-code', '--refs', remote, ref);
  const [remoteHead, remoteName] = remoteRef.split('\t');
  if (remoteHead !== head || remoteName !== ref) {
    throw new Error(
      `HEAD ${head} does not match live ${remote}/${branch} (${remoteHead}). Fetch and reconcile before handoff.`
    );
  }
  let upstream;
  try {
    upstream = git('rev-parse', '@{upstream}');
  } catch {
    throw new Error(
      `Tracking ref missing. Fetch ${remote}/${branch} before handoff.`
    );
  }
  if (upstream !== head) {
    throw new Error(
      `Local upstream ${upstream} does not match HEAD ${head}. Fetch ${remote}/${branch} before handoff.`
    );
  }
  return { branch, head, remote };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const { branch, head, remote } = checkWorktreeHandoff();
    console.log(
      `Handoff verified: ${remote}/${branch} and local HEAD match ${head}.`
    );
  } catch (error) {
    console.error('Handoff NOT verified:', error.message);
    process.exitCode = 1;
  }
}
