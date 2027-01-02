import assert from 'node:assert/strict';
import { posix } from 'node:path';
import { TextDecoder } from 'node:util';

export const LIMITS = Object.freeze({
  fileTrigger: 360,
  fileTarget: 240,
  directoryTrigger: 18,
  directoryTarget: 12,
});
const CODE = /\.(?:astro|css|s[ac]ss|py|sh|[cm]?[jt]sx?|sql|cypher)$/i;
const sorted = (entries) =>
  Object.fromEntries(
    [...entries].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  );

export function assertPath(path) {
  assert.equal(typeof path, 'string');
  assert.ok(
    path.length > 0 &&
      !path.startsWith('/') &&
      !path.includes('\\') &&
      !path.includes('\0') &&
      path !== '.' &&
      posix.normalize(path) === path &&
      !path.split('/').includes('..'),
    'Invalid repository-relative path'
  );
}
export const isCodePath = (path) => CODE.test(path);
export function lineCount(bytes) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  return text
    ? text.split(/\r\n|\n|\r/).length - (/[\r\n]$/.test(text) ? 1 : 0)
    : 0;
}

export function snapshot(entries) {
  const all = new Map(),
    files = new Map(),
    directories = new Map();
  for (const entry of entries) {
    assertPath(entry.path);
    assert.ok(!all.has(entry.path), 'Duplicate snapshot entry');
    all.set(entry.path, entry);
    if (entry.lines === null) continue;
    assert.ok(Number.isSafeInteger(entry.lines) && entry.lines >= 0);
    files.set(entry.path, entry.lines);
    const dir = posix.dirname(entry.path);
    directories.set(dir, (directories.get(dir) ?? 0) + 1);
  }
  return { all, files, directories };
}

export function initialDebt(base, initialBaselineCommit) {
  return {
    version: 1,
    initialBaselineCommit,
    files: sorted([...base.files].filter(([, n]) => n > LIMITS.fileTrigger)),
    directories: sorted(
      [...base.directories].filter(([, n]) => n >= LIMITS.directoryTrigger)
    ),
  };
}

function verifyDebtMap(debt, actual, overTrigger, unresolved, kind) {
  assert.ok(
    debt && typeof debt === 'object' && !Array.isArray(debt),
    'Invalid ' + kind + ' debt'
  );
  for (const [path, count] of Object.entries(debt)) {
    if (kind !== 'directory' || path !== '.') assertPath(path);
    assert.ok(
      Number.isSafeInteger(count) &&
        unresolved(count) &&
        actual.get(path) === count,
      'Base ledger is not exact outstanding ' + kind + ' debt: ' + path
    );
  }
  for (const [path, count] of actual) {
    if (overTrigger(count))
      assert.ok(
        Object.hasOwn(debt, path),
        'Base ledger omitted existing ' + kind + ' debt: ' + path
      );
  }
}

export function verifyBaseDebt(base, ledger, initialBaselineCommit) {
  assert.deepEqual(Object.keys(ledger).sort(), [
    'directories',
    'files',
    'initialBaselineCommit',
    'version',
  ]);
  assert.equal(ledger.version, 1);
  assert.equal(ledger.initialBaselineCommit, initialBaselineCommit);
  verifyDebtMap(
    ledger.files,
    base.files,
    (n) => n > LIMITS.fileTrigger,
    (n) => n >= LIMITS.fileTarget,
    'file'
  );
  verifyDebtMap(
    ledger.directories,
    base.directories,
    (n) => n >= LIMITS.directoryTrigger,
    (n) => n > LIMITS.directoryTarget,
    'directory'
  );
}

function nextMap(debt, actual, overTrigger, unresolved, kind, problems) {
  const result = new Map();
  for (const [path, count] of actual) {
    if (Object.hasOwn(debt, path)) {
      if (count > debt[path])
        problems.push(
          kind + ' debt grew: ' + path + ' ' + debt[path] + ' → ' + count
        );
      if (unresolved(count)) result.set(path, count);
    } else if (overTrigger(count)) {
      problems.push('New ' + kind + ' debt: ' + path + ' (' + count + ')');
    }
  }
  return result;
}

/** No debt allowance can migrate to a new path or non-code envelope. */
function checkRetirements(base, current, ledger, moves, problems) {
  const removed = Object.keys(ledger.files).filter(
    (path) => !current.files.has(path)
  );
  for (const path of removed) {
    if (current.all.has(path))
      problems.push('Debt path changed into non-code: ' + path);
    for (const move of moves.filter((m) => m.from === path)) {
      const count = current.files.get(move.to);
      if (count === undefined || count >= LIMITS.fileTarget) {
        problems.push(
          'Debt move must reach file target with source retained: ' +
            path +
            ' → ' +
            move.to
        );
      }
    }
    const old = base.all.get(path);
    // Exact copied bytes cannot retire debt by becoming data, an existing path,
    // or another code path. Ignore identical copies already present at the base.
    if (old.oid)
      for (const [name, entry] of current.all) {
        if (
          entry.oid === old.oid &&
          base.all.get(name)?.oid !== old.oid &&
          (entry.lines === null || entry.lines >= LIMITS.fileTarget)
        ) {
          problems.push('Debt bytes laundered into ' + name);
        }
      }
  }
  if (removed.length)
    for (const [path, lines] of current.files) {
      if (!base.files.has(path) && lines >= LIMITS.fileTarget) {
        problems.push(
          'New file in debt retirement must be below target: ' + path
        );
      }
    }
  const reducedDirectory = Object.entries(ledger.directories).some(
    ([dir, count]) => (current.directories.get(dir) ?? 0) < count
  );
  if (reducedDirectory)
    for (const [dir, count] of current.directories) {
      if (!base.directories.has(dir) && count > LIMITS.directoryTarget) {
        problems.push(
          'New directory in debt reduction must reach target: ' + dir
        );
      }
    }
}

/** Existing live counts can only decrease; retain debt below trigger until target. */
export function assessStructure(
  base,
  current,
  ledger,
  { initialBaselineCommit, moves = [] }
) {
  verifyBaseDebt(base, ledger, initialBaselineCommit);
  const problems = [];
  const files = nextMap(
    ledger.files,
    current.files,
    (n) => n > LIMITS.fileTrigger,
    (n) => n >= LIMITS.fileTarget,
    'file',
    problems
  );
  const directories = nextMap(
    ledger.directories,
    current.directories,
    (n) => n >= LIMITS.directoryTrigger,
    (n) => n > LIMITS.directoryTarget,
    'directory',
    problems
  );
  checkRetirements(base, current, ledger, moves, problems);
  return {
    problems: [...new Set(problems)].sort(),
    nextDebt: {
      version: 1,
      initialBaselineCommit,
      files: sorted(files),
      directories: sorted(directories),
    },
    census: {
      codeFiles: current.files.size,
      physicalLines: [...current.files.values()].reduce((a, b) => a + b, 0),
      directDirectories: current.directories.size,
      outstandingFiles: files.size,
      outstandingDirectories: directories.size,
    },
  };
}
