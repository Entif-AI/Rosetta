import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  createReviewCrosswalk,
  verifyReviewCrosswalk,
} from './source-crosswalk.mjs';

const original = readFileSync(
  new URL('./interop-trace-0001.json', import.meta.url)
);
const trace = JSON.parse(original.toString('utf8'));
const candidate = () => createReviewCrosswalk(original);
const record = (c, role) => c.records.find((r) => r.role === role);

describe('VER WP0 exact source crosswalk #1987', () => {
  it('preserves every original Tile CID, prefixed kind, traversal and parent edge', () => {
    const c = candidate();
    expect(c.records.map((r) => r.tileCid)).toEqual(trace.expectedTraversal);
    expect(c.records.map((r) => r.kind)).toEqual(
      trace.tiles.map((t) => t.kind)
    );
    expect(
      c.records.flatMap((r) => r.parents.map((p) => [r.tileCid, p]))
    ).toEqual(trace.tiles.flatMap((t) => t.parents.map((p) => [t.cid, p])));
    expect(verifyReviewCrosswalk(c, original)).toMatchObject({
      disposition: 'pass',
      records: 15,
      nativeParentEdges: 17,
      typedMeasurements: 2,
      typedCorrection: 1,
      effect: 'fixture-integrity-and-provenance-only',
    });
  });

  it('keeps repeated identical tool identities as separate native occurrences', () => {
    const c = candidate();
    const pre = record(c, 'preCalibrationToolCall');
    const post = record(c, 'postCalibrationToolCall');
    expect(pre.toolCallId).toBe(post.toolCallId);
    expect(pre.eventOccurrenceCid).toBe(trace.roleIndex.preCalibrationToolCall);
    expect(post.eventOccurrenceCid).toBe(
      trace.roleIndex.postCalibrationToolCall
    );
    expect(pre.eventOccurrenceCid).not.toBe(post.eventOccurrenceCid);
    expect(record(c, 'receipt').eventOccurrenceCid).toBeNull();
    expect(record(c, 'tapestry').eventOccurrenceCid).toBeNull();
  });

  it('retains literal historic construction metadata but no physical event time', () => {
    const c = candidate();
    expect(c.records.map((r) => r.createdAt)).toEqual(
      trace.tiles.map((t) => t.createdAt)
    );
    expect(
      c.records.every(
        (r) =>
          r.eventTime === null &&
          r.timestampBasis === 'historical-constructor-metadata'
      )
    ).toBe(true);
  });

  it('transcribes actual measurements and correction without scientific diagnosis', () => {
    const c = candidate();
    expect(
      c.measurements.map((m) => [
        m.measuredValue,
        m.referenceValue,
        m.computedDifference,
        m.computedAbsoluteDifference,
        m.uncertainty,
        m.unit,
      ])
    ).toEqual([
      [112, 100, 12, 12, null, { label: 'units', physicalUnit: null }],
      [100, 100, 0, 0, null, { label: 'units', physicalUnit: null }],
    ]);
    expect(
      c.measurements.map((m) => [
        m.observationCid,
        m.toolCallCid,
        m.evaluationCid,
      ])
    ).toEqual([
      [
        'preCalibrationObservation',
        'preCalibrationToolCall',
        'preCalibrationEvaluation',
      ].map((r) => trace.roleIndex[r]),
      [
        'postCalibrationObservation',
        'postCalibrationToolCall',
        'postCalibrationEvaluation',
      ].map((r) => trace.roleIndex[r]),
    ]);
    expect(c.correction).toMatchObject({
      declaredOffset: -12,
      declaredApplication: 'applied-in-constructed-fixture',
      uncertainty: null,
      actionCid: trace.roleIndex.calibrationAction,
      observationCid: trace.roleIndex.calibrationObservation,
      toolCallCid: trace.roleIndex.calibrationToolCall,
      evaluationCid: trace.roleIndex.calibrationEvaluation,
    });
    expect(c.integrity).toEqual({
      receiptCid: trace.roleIndex.receipt,
      tapestryCid: trace.roleIndex.tapestry,
      effect: 'fixture-integrity-and-provenance-only',
    });
    expect(c).not.toHaveProperty('diagnosis');
  });

  it('refuses altered source bytes, including non-CID construction timestamp tampering', () => {
    const changed = JSON.parse(original.toString('utf8'));
    changed.tiles[0].createdAt = '2026-10-05T00:00:00.000Z';
    expect(() =>
      createReviewCrosswalk(Buffer.from(JSON.stringify(changed)))
    ).toThrow(/Original trace bytes differ/);
    expect(() =>
      createReviewCrosswalk(Buffer.concat([original, Buffer.from('\n')]))
    ).toThrow(/Original trace bytes differ/);
  });

  it.each([
    [
      'generic event kind fallback',
      (c) => {
        c.records[1].kind = 'observation';
      },
    ],
    [
      'missing record',
      (c) => {
        c.records.pop();
      },
    ],
    [
      'non-tool identity supplied',
      (c) => {
        c.records[0].toolCallId = 'invented';
      },
    ],
    [
      'missing tool identity',
      (c) => {
        record(c, 'preCalibrationToolCall').toolCallId = null;
      },
    ],
    [
      'extra edge',
      (c) => {
        c.records[1].parents.push(trace.roleIndex.receipt);
      },
    ],
    [
      'lost parent',
      (c) => {
        c.records[1].parents = [];
      },
    ],
    [
      'wrong traversal order',
      (c) => {
        [c.records[1], c.records[2]] = [c.records[2], c.records[1]];
      },
    ],
    [
      'collapsed occurrence with shared toolCallId',
      (c) => {
        record(c, 'postCalibrationToolCall').eventOccurrenceCid = record(
          c,
          'preCalibrationToolCall'
        ).eventOccurrenceCid;
      },
    ],
    [
      'invented event time',
      (c) => {
        c.records[0].eventTime = c.records[0].createdAt;
      },
    ],
    [
      'misrepresented aggregate occurrence',
      (c) => {
        record(c, 'receipt').eventOccurrenceCid = trace.roleIndex.receipt;
      },
    ],
    [
      'invented physical unit',
      (c) => {
        c.measurements[0].unit.physicalUnit = 'm';
      },
    ],
    [
      'invented uncertainty zero',
      (c) => {
        c.measurements[0].uncertainty = 0;
      },
    ],
    [
      'substituted source CID',
      (c) => {
        c.measurements[0].observationCid =
          trace.roleIndex.postCalibrationObservation;
      },
    ],
    [
      'mutated measurement and self-consistent difference',
      (c) => {
        c.measurements[0].measuredValue = 113;
        c.measurements[0].computedDifference = 13;
        c.measurements[0].computedAbsoluteDifference = 13;
      },
    ],
    [
      'reassigned correction effect',
      (c) => {
        c.correction.observationCid =
          trace.roleIndex.postCalibrationObservation;
      },
    ],
    [
      'invented scientific diagnosis',
      (c) => {
        c.diagnosis = 'representational_alert';
      },
    ],
    [
      'scientific authority from receipt',
      (c) => {
        c.integrity.effect = 'scientific-correctness';
      },
    ],
    [
      'rebound source hash',
      (c) => {
        c.source.traceSha256 = '0'.repeat(64);
      },
    ],
  ])('refuses %s', (_name, mutate) => {
    const c = candidate();
    mutate(c);
    expect(() => verifyReviewCrosswalk(c, original)).toThrow();
  });

  it('independently reconstructs the checked-in review candidate from exact source bytes', () => {
    const supplied = JSON.parse(
      readFileSync(
        new URL('./source-crosswalk.proposal.json', import.meta.url),
        'utf8'
      )
    );
    expect(supplied).toEqual(candidate());
    expect(verifyReviewCrosswalk(supplied, original).disposition).toBe('pass');
  });
});
