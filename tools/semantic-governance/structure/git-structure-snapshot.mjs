import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { TextDecoder } from 'node:util';
import process from 'node:process';
import {
  assertPath,
  isCodePath,
  lineCount,
  snapshot,
} from './structure-policy.mjs';

const MAX_OUTPUT = 128 * 1024 * 1024;
const MAX_BLOB = 8 * 1024 * 1024;
const decode = (buffer) =>
  new TextDecoder('utf-8', { fatal: true }).decode(buffer);
const gitEnv = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))
  ),
  GIT_OPTIONAL_LOCKS: '0',
  GIT_TERMINAL_PROMPT: '0',
};
export const git = (root, args, input) =>
  execFileSync('git', args, {
    cwd: root,
    input,
    env: gitEnv,
    maxBuffer: MAX_OUTPUT,
  });
const str = (root, args) => decode(git(root, args)).trim();
const blobId = (bytes) =>
  createHash('sha1')
    .update('blob ' + bytes.length + '\0')
    .update(bytes)
    .digest('hex');
const names = (bytes) => decode(bytes).split('\0').filter(Boolean);
const fullOid = /^[a-f0-9]{40}$/;

/** Exact base refs and ancestry, not arbitrary relative paths or shell text. */
export function resolveBase(root, requested, committed) {
  if (requested)
    assert.match(requested, fullOid, 'Base must be a full Git commit SHA');
  const head = str(root, ['rev-parse', 'HEAD^{commit}']);
  const baseline =
    requested ?? str(root, ['merge-base', 'HEAD', 'origin/main']);
  assert.match(baseline, fullOid);
  assert.equal(str(root, ['rev-parse', baseline + '^{commit}']), baseline);
  assert.equal(
    str(root, ['merge-base', baseline, head]),
    baseline,
    'Baseline must be an ancestor of candidate'
  );
  if (committed)
    assert.ok(
      requested,
      'Committed CI verification requires an exact supplied base'
    );
  return { baseline, head };
}

function treeEntries(root, ref) {
  return names(git(root, ['ls-tree', '-r', '-l', '-z', ref])).map((row) => {
    const tab = row.indexOf('\t');
    assert.ok(tab > 0, 'Malformed tree entry');
    const [mode, type, oid, size] = row.slice(0, tab).trim().split(/\s+/);
    const path = row.slice(tab + 1);
    assertPath(path);
    assert.match(oid, fullOid);
    return { path, mode, type, oid, size: Number(size) };
  });
}

function isPossibleCode(entry) {
  return (
    isCodePath(entry.path) ||
    (entry.mode === '100755' && !entry.path.split('/').at(-1).includes('.'))
  );
}

function readBlobs(root, selected) {
  if (!selected.length) return new Map();
  const ids = [...new Set(selected.map((e) => e.oid))];
  for (const e of selected)
    assert.ok(
      e.type === 'blob' &&
        Number.isSafeInteger(e.size) &&
        e.size <= MAX_BLOB &&
        ['100644', '100755'].includes(e.mode),
      'Unexpected code blob ' + e.path
    );
  const response = git(root, ['cat-file', '--batch'], ids.join('\n') + '\n');
  let position = 0;
  const result = new Map();
  for (const id of ids) {
    const end = response.indexOf(10, position);
    assert.ok(end > position);
    const [oid, type, size] = decode(response.subarray(position, end)).split(
      ' '
    );
    const length = Number(size);
    assert.equal(oid, id);
    assert.equal(type, 'blob');
    assert.ok(
      Number.isSafeInteger(length) && length >= 0 && length <= MAX_BLOB
    );
    const bytes = response.subarray(end + 1, end + 1 + length);
    assert.equal(bytes.length, length);
    assert.equal(response[end + 1 + length], 10);
    assert.equal(blobId(bytes), id, 'Source blob integrity');
    result.set(id, bytes);
    position = end + length + 2;
  }
  assert.equal(position, response.length);
  return result;
}

function classify(entry, bytes) {
  const code =
    isCodePath(entry.path) ||
    (entry.mode === '100755' &&
      !entry.path.split('/').at(-1).includes('.') &&
      bytes?.subarray(0, 2).toString() === '#!');
  return { ...entry, lines: code ? lineCount(bytes) : null };
}

export function committedSnapshot(root, ref) {
  const entries = treeEntries(root, ref);
  const selected = entries.filter(isPossibleCode);
  const blobs = readBlobs(root, selected);
  return snapshot(
    entries.map((entry) => classify(entry, blobs.get(entry.oid)))
  );
}

export function readTrackedJson(root, ref, path, base) {
  if (!base.all.has(path)) return null;
  const entry = base.all.get(path);
  assert.ok(
    entry.type === 'blob' && entry.mode === '100644' && entry.size <= MAX_BLOB
  );
  return JSON.parse(decode(git(root, ['show', ref + ':' + path])));
}

function missing(error) {
  return error?.code === 'ENOENT';
}

/** Local working snapshot: tracked + nonignored untracked inputs, not ignored outputs. */
export function workingSnapshot(root, debtSizes) {
  const paths = [
    ...new Set(
      names(
        git(root, [
          'ls-files',
          '-z',
          '--cached',
          '--others',
          '--exclude-standard',
        ])
      )
    ),
  ];
  const entries = [];
  for (const path of paths) {
    assertPath(path);
    const absolute = resolve(root, path);
    let stat;
    try {
      stat = lstatSync(absolute);
    } catch (e) {
      if (missing(e)) continue;
      throw e;
    }
    const mode = stat.mode & 0o111 ? '100755' : '100644';
    const entry = { path, mode, size: stat.size, oid: null, type: 'blob' };
    const possible = isPossibleCode(entry);
    if (possible || debtSizes.has(stat.size)) {
      assert.ok(
        stat.isFile() &&
          !stat.isSymbolicLink() &&
          realpathSync(absolute) === absolute,
        'Unsafe source path ' + path
      );
      assert.ok(
        stat.size <= MAX_BLOB,
        'Source exceeds bounded measurement ' + path
      );
      const bytes = readFileSync(absolute);
      assert.equal(
        bytes.length,
        stat.size,
        'Changed during source measurement'
      );
      entry.oid = blobId(bytes);
      entries.push(classify(entry, bytes));
    } else {
      entries.push({ ...entry, lines: null });
    }
  }
  return snapshot(entries);
}

export function debtMoves(root, base, candidate) {
  const args = ['diff', '--name-status', '-z', '--find-renames=50%', base];
  if (candidate) args.push(candidate);
  const fields = names(git(root, args));
  const moves = [];
  for (let i = 0; i < fields.length; ) {
    const status = fields[i++],
      from = fields[i++];
    assert.ok(from, 'Malformed change path');
    if (/^[RC]/.test(status)) {
      const to = fields[i++];
      assert.ok(to, 'Malformed move');
      moves.push({ from, to });
    }
  }
  return moves;
}

/** Git diff cannot identify a rename destination that is still untracked. */
export function requireStagedRetirement(root, current, ledger) {
  if (!Object.keys(ledger.files).some((path) => !current.files.has(path)))
    return;
  const untracked = names(
    git(root, ['ls-files', '-z', '--others', '--exclude-standard'])
  );
  assert.equal(
    untracked.length,
    0,
    'Stage additions before retiring file debt; untracked rename destinations cannot be checked'
  );
}
