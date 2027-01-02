import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { verifyInteropTrace } from './native-verify.mjs';
import { transcribeCalibrationEvidence } from './calibration-evidence.mjs';

const require = createRequire(import.meta.url);
const Ajv2020 = require('ajv/dist/2020.js');
const input = (name) => readFileSync(new URL(name, import.meta.url));
const sourceHash =
  '2916e67dc5497aa875a5abdb6a67ac20e5fc1d05e6b3919ffbab31b82a4ec186';
const schemaHash =
  '9e56ee12e8b986d0976f3da0c59cf55213cd1d79882cfec278fb08426e332e2a';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const validateShape = new Ajv2020({ strict: true, allErrors: true }).compile(
  JSON.parse(input('./source-crosswalk.proposal.schema.json').toString('utf8'))
);
const sourceTrace = () => input('./interop-trace-0001.json');

function admitOriginal(bytes) {
  assert.equal(sha256(bytes), sourceHash, 'Original trace bytes differ');
  const schemaBytes = input('./interop-trace-0001.schema.json');
  assert.equal(sha256(schemaBytes), schemaHash, 'Original schema bytes differ');
  const trace = JSON.parse(bytes.toString('utf8'));
  const result = verifyInteropTrace(
    trace,
    JSON.parse(schemaBytes.toString('utf8'))
  );
  assert.equal(result.disposition, 'pass', JSON.stringify(result.checks));
  return trace;
}

function eventRecord(tile, role) {
  const isAggregate =
    tile.kind === 'rosetta.receipt' || tile.kind === 'rosetta.tapestry';
  const record = {
    role,
    tileCid: tile.cid,
    kind: tile.kind,
    parents: [...tile.parents],
    createdAt: tile.createdAt,
    timestampBasis: 'historical-constructor-metadata',
    eventTime: null,
    eventOccurrenceCid: isAggregate ? null : tile.cid,
    toolCallId:
      tile.kind === 'rosetta.toolcall' ? tile.payload.toolCallId : null,
  };
  return record;
}

function assertShape(candidate) {
  assert.equal(
    validateShape(candidate),
    true,
    JSON.stringify(validateShape.errors)
  );
}

/** Review-only exact-fixture projection, not a VER adapter or Rosetta Tile. */
export function createReviewCrosswalk(bytes = sourceTrace()) {
  const trace = admitOriginal(bytes);
  const rolesByCid = new Map(
    Object.entries(trace.roleIndex).map(([role, cid]) => [cid, role])
  );
  const records = trace.tiles.map((tile) =>
    eventRecord(tile, rolesByCid.get(tile.cid))
  );
  const evidence = transcribeCalibrationEvidence(trace);
  const candidate = {
    format: 'rosetta-ver-wp0-crosswalk-proposal',
    formatVersion: '0.1.0',
    posture: 'constructed-fixture-review-candidate',
    source: {
      fixtureId: trace.fixtureId,
      sourceCommit: trace.sourceCommit,
      traceSha256: sourceHash,
      schemaSha256: schemaHash,
      reviewedHead: 'c9aebd4f4ef042c2f8eef4cd8a002dfc871a6d01',
      reviewRef:
        'https://github.com/Entif-AI/Rosetta/pull/1853#issuecomment-6145979308',
    },
    records,
    measurements: evidence.measurements,
    correction: evidence.correction,
    integrity: {
      receiptCid: trace.roleIndex.receipt,
      tapestryCid: trace.roleIndex.tapestry,
      effect: 'fixture-integrity-and-provenance-only',
    },
  };
  assertShape(candidate);
  return candidate;
}

/** Strict candidate shape plus exact independent replay over verified source bytes. */
export function verifyReviewCrosswalk(
  candidate,
  originalBytes = sourceTrace()
) {
  assertShape(candidate);
  const expected = createReviewCrosswalk(originalBytes);
  assert.deepEqual(
    candidate,
    expected,
    'Crosswalk differs from exact source-bound candidate'
  );
  return {
    disposition: 'pass',
    sourceTraceSha256: sourceHash,
    records: expected.records.length,
    nativeParentEdges: expected.records.reduce(
      (count, record) => count + record.parents.length,
      0
    ),
    typedMeasurements: expected.measurements.length,
    typedCorrection: 1,
    effect: 'fixture-integrity-and-provenance-only',
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv[2] === '--emit' && process.argv.length === 3) {
    process.stdout.write(
      JSON.stringify(createReviewCrosswalk(), null, 2) + '\n'
    );
  } else {
    assert.equal(
      process.argv.length,
      2,
      'Use --emit or verify the checked-in proposal'
    );
    const candidate = JSON.parse(
      input('./source-crosswalk.proposal.json').toString('utf8')
    );
    process.stdout.write(
      JSON.stringify(verifyReviewCrosswalk(candidate), null, 2) + '\n'
    );
  }
}
