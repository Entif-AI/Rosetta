import assert from 'node:assert/strict';
import console from 'node:console';
import {
  readFileSync,
  writeFileSync,
  renameSync,
  realpathSync,
  lstatSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { assessStructure, initialDebt } from './structure-policy.mjs';
import {
  committedSnapshot,
  debtMoves,
  git,
  readTrackedJson,
  requireStagedRetirement,
  resolveBase,
  workingSnapshot,
} from './git-structure-snapshot.mjs';

const SEED = 'ca73074ae1540067723e638ee6ef0a05eb6db78a';
const PATH = 'tools/semantic-governance/structure/debt.json';
const contents = (value) => JSON.stringify(value, null, 2) + '\n';

function main() {
  const root = git(process.cwd(), ['rev-parse', '--show-toplevel'])
    .toString('utf8')
    .trim();
  const args = process.argv.slice(2);
  assert.ok(
    args.every((a) => a === '--write') && args.length <= 1,
    'Only --write is supported'
  );
  const write = args.includes('--write');
  const committed =
    process.env.GITHUB_ACTIONS === 'true' ||
    process.env.ROSETTA_STRUCTURE_MODE === 'committed';
  assert.ok(!committed || !write, 'CI/committed mode is read-only');
  const { baseline, head } = resolveBase(
    root,
    process.env.ROSETTA_STRUCTURE_BASE,
    committed
  );
  const base = committedSnapshot(root, baseline);
  let ledger = readTrackedJson(root, baseline, PATH, base);
  if (ledger === null) {
    assert.equal(
      baseline,
      SEED,
      'Missing base ledger: initial admission is pinned to the reviewed signed seed'
    );
    ledger = initialDebt(base, SEED);
  }
  const sizes = new Set(
    Object.keys(ledger.files).map((path) => base.all.get(path)?.size)
  );
  const candidate = committed
    ? committedSnapshot(root, head)
    : workingSnapshot(root, sizes);
  if (!committed) requireStagedRetirement(root, candidate, ledger);
  const result = assessStructure(base, candidate, ledger, {
    initialBaselineCommit: SEED,
    moves: debtMoves(root, baseline, committed ? head : undefined),
  });
  if (result.problems.length) {
    for (const problem of result.problems) console.error(problem);
    throw Error(
      'Structural debt gate refused ' + result.problems.length + ' findings'
    );
  }
  const target = resolve(root, PATH);
  assert.equal(
    realpathSync(dirname(target)),
    dirname(target),
    'Ledger directory is not a native workspace path'
  );
  if (write) {
    const stage = target + '.stage';
    writeFileSync(stage, contents(result.nextDebt), { flag: 'wx' });
    renameSync(stage, target);
  } else {
    const actual = committed
      ? readTrackedJson(root, head, PATH, candidate)
      : (assert.ok(
          lstatSync(target).isFile() && !lstatSync(target).isSymbolicLink(),
          'Ledger must be a regular file'
        ),
        JSON.parse(readFileSync(target, 'utf8')));
    assert.deepEqual(
      actual,
      result.nextDebt,
      'Debt ledger must equal measured non-growth result; run named update target after remediation'
    );
  }
  console.log(
    JSON.stringify({
      disposition: 'pass',
      baseline,
      head,
      mode: committed ? 'committed' : 'working-tree',
      ...result.census,
    })
  );
}

try {
  main();
} catch (error) {
  console.error('STRUCTURE_CHECK_FAILED: ' + error.message);
  process.exitCode = 1;
}
