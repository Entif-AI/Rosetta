import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import {
  assessStructure,
  initialDebt,
  lineCount,
  snapshot,
  verifyBaseDebt,
} from './structure-policy.mjs';

const seed = 'a'.repeat(40);
const entry = (path, lines, oid = path) => ({
  path,
  lines,
  oid,
  size: lines ?? 0,
});
const snap = (...entries) => snapshot(entries);
const assess = (base, current, ledger = initialDebt(base, seed), moves = []) =>
  assessStructure(base, current, ledger, {
    initialBaselineCommit: seed,
    moves,
  });
const dir = (name, n) =>
  Array.from({ length: n }, (_, i) => entry(name + '/' + i + '.ts', 1));

test('physical lines include blanks, CRLF and missing newline; malformed UTF-8 fails', () => {
  assert.equal(lineCount(Buffer.from('x\r\n\r\ny')), 3);
  assert.equal(lineCount(Buffer.from('x\n')), 1);
  assert.equal(lineCount(Buffer.alloc(0)), 0);
  assert.throws(() => lineCount(Buffer.from([0xff])));
});

test('new 360-line file passes, 361-line file fails', () => {
  const base = snap();
  assert.equal(assess(base, snap(entry('a.ts', 360))).problems.length, 0);
  assert.match(
    assess(base, snap(entry('a.ts', 361))).problems.join(),
    /New file debt/
  );
});

test('new directory 17 passes and 18 fails; nested files not counted directly', () => {
  const base = snap();
  const before = snap(...dir('new', 17), ...dir('new/nested', 3));
  assert.equal(assess(base, before).problems.length, 0);
  assert.match(
    assess(base, snap(...dir('new', 18))).problems.join(),
    /New directory debt/
  );
});

test('unchanged baseline and same-size edit inside over-budget legacy directory pass', () => {
  const base = snap(...dir('legacy', 18), entry('large.ts', 400, 'old'));
  const changed = snap(...dir('legacy', 18), entry('large.ts', 400, 'new'));
  assert.deepEqual(assess(base, changed).problems, []);
  assert.deepEqual(assess(base, changed).nextDebt, initialDebt(base, seed));
});

test('growth of exact debt refused even if another debt shrinks', () => {
  const base = snap(entry('a.ts', 400), entry('b.ts', 400));
  assert.match(
    assess(base, snap(entry('a.ts', 401), entry('b.ts', 300))).problems.join(),
    /file debt grew: a.ts/
  );
});

test('file reduction below trigger remains ratcheted through target; regrowth fails', () => {
  const base = snap(entry('a.ts', 400)),
    reduced = snap(entry('a.ts', 350));
  const next = assess(base, reduced);
  assert.deepEqual(next.problems, []);
  assert.equal(next.nextDebt.files['a.ts'], 350);
  assert.match(
    assess(reduced, snap(entry('a.ts', 351)), next.nextDebt).problems.join(),
    /grew/
  );
  assert.equal(
    assess(reduced, snap(entry('a.ts', 240)), next.nextDebt).nextDebt.files[
      'a.ts'
    ],
    240
  );
  assert.deepEqual(
    assess(reduced, snap(entry('a.ts', 239)), next.nextDebt).nextDebt.files,
    {}
  );
});

test('directory reduction below trigger remains ratcheted until 12; regrowth fails', () => {
  const base = snap(...dir('legacy', 18)),
    reduced = snap(...dir('legacy', 17));
  const next = assess(base, reduced);
  assert.deepEqual(next.problems, []);
  assert.equal(next.nextDebt.directories.legacy, 17);
  assert.match(
    assess(reduced, snap(...dir('legacy', 18)), next.nextDebt).problems.join(),
    /grew/
  );
  assert.equal(
    assess(reduced, snap(...dir('legacy', 13)), next.nextDebt).nextDebt
      .directories.legacy,
    13
  );
  assert.deepEqual(
    assess(reduced, snap(...dir('legacy', 12)), next.nextDebt).nextDebt
      .directories,
    {}
  );
});

test('forged base debt, omitted violation and stale below-target debt refuse', () => {
  const base = snap(entry('a.ts', 400));
  const debt = initialDebt(base, seed);
  assert.throws(
    () => verifyBaseDebt(base, { ...debt, files: {} }, seed),
    /omitted/
  );
  assert.throws(
    () => verifyBaseDebt(base, { ...debt, files: { 'a.ts': 401 } }, seed),
    /not exact/
  );
  assert.throws(() => verifyBaseDebt(base, { ...debt, version: 2 }, seed));
  assert.throws(() =>
    verifyBaseDebt(
      snap(entry('a.ts', 239)),
      { ...debt, files: { 'a.ts': 239 } },
      seed
    )
  );
});

test('deletion no allowance for a new debt, and partial-target rename is refused', () => {
  const base = snap(entry('old.ts', 400, 'same'));
  const reduced = snap(entry('old.ts', 350, 'smaller'));
  const debt = assess(base, reduced).nextDebt;
  const moved = snap(entry('new.ts', 350, 'smaller'));
  assert.match(
    assess(reduced, moved, debt, [
      { from: 'old.ts', to: 'new.ts' },
    ]).problems.join(),
    /Debt move/
  );
  assert.match(
    assess(base, snap(entry('new.ts', 400, 'same'))).problems.join(),
    /New file debt/
  );
  assert.deepEqual(
    assess(base, snap(entry('part.ts', 239), entry('other.ts', 200))).problems,
    []
  );
});

test('debt bytes cannot be laundered into a non-code copy or changed existing file', () => {
  const base = snap(
    entry('old.ts', 400, 'same'),
    entry('notes.md', null, 'other')
  );
  assert.match(
    assess(base, snap(entry('notes.md', null, 'same'))).problems.join(),
    /laundered/
  );
  assert.match(
    assess(
      base,
      snap(entry('donor.md', null, 'different')),
      initialDebt(base, seed),
      [{ from: 'old.ts', to: 'donor.md' }]
    ).problems.join(),
    /Debt move/
  );
  assert.deepEqual(
    assess(base, snap(entry('notes.md', null, 'other'))).problems,
    []
  );
});

test('debt directory retirement cannot recreate over-target compartment elsewhere', () => {
  const base = snap(...dir('legacy', 18));
  assert.match(
    assess(base, snap(...dir('new', 17))).problems.join(),
    /New directory in debt reduction/
  );
  assert.deepEqual(
    assess(base, snap(...dir('new', 12), ...dir('other', 6))).problems,
    []
  );
});
