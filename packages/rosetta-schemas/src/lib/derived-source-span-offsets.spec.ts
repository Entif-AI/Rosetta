import { describe, expect, it } from 'vitest';
import { validatePayload } from './rosetta-schemas.js';

const validSpan = {
  startOffset: 0,
  endOffset: 11,
  sourceRecordCid: 'cidv1-record',
  sourceManifestationCid: 'cidv1-manifestation',
  textHash: 'sha256:abc',
};

function derived(sourceSpans: unknown[]) {
  return {
    artifactId: 'derived.extract.fixture',
    derivationKind: 'extract',
    payloadText: 'Alpha beta.',
    sourceObservationCid: 'cidv1-observation',
    sourceSpans,
  };
}

describe('derived artifact source span offset validation', () => {
  it('preserves ordinary, empty and exactly representable numeric extents', () => {
    expect(
      validatePayload(
        'source.derived_artifact',
        derived([
          validSpan,
          { ...validSpan, startOffset: 5, endOffset: 5 },
          { ...validSpan, startOffset: 10, endOffset: Number.MAX_SAFE_INTEGER },
        ])
      )
    ).toEqual({ ok: true, errors: [] });
  });

  const malformed: Array<[string, Record<string, unknown>, string]> = [
    [
      'string start',
      { startOffset: '0' },
      'startOffset must be a nonnegative safe integer',
    ],
    [
      'null end',
      { endOffset: null },
      'endOffset must be a nonnegative safe integer',
    ],
    [
      'negative start',
      { startOffset: -1 },
      'startOffset must be a nonnegative safe integer',
    ],
    [
      'negative end',
      { endOffset: -1 },
      'endOffset must be a nonnegative safe integer',
    ],
    [
      'fractional start',
      { startOffset: 0.5 },
      'startOffset must be a nonnegative safe integer',
    ],
    [
      'fractional end',
      { endOffset: 11.5 },
      'endOffset must be a nonnegative safe integer',
    ],
    [
      'NaN start',
      { startOffset: Number.NaN },
      'startOffset must be a nonnegative safe integer',
    ],
    [
      'infinite end',
      { endOffset: Number.POSITIVE_INFINITY },
      'endOffset must be a nonnegative safe integer',
    ],
    [
      'unsafe start',
      { startOffset: Number.MAX_SAFE_INTEGER + 1 },
      'startOffset must be a nonnegative safe integer',
    ],
    [
      'unsafe end',
      { endOffset: Number.MAX_SAFE_INTEGER + 1 },
      'endOffset must be a nonnegative safe integer',
    ],
    [
      'reversed interval',
      { startOffset: 12, endOffset: 11 },
      'endOffset must be greater than or equal to startOffset',
    ],
  ];

  it.each(malformed)(
    'rejects %s without coercion at the specific span',
    (_name, patch, reason) => {
      const result = validatePayload(
        'source.derived_artifact',
        derived([validSpan, { ...validSpan, ...patch }])
      );
      expect(result.ok).toBe(false);
      expect(result.errors).toEqual([
        'source.derived_artifact sourceSpans 1 ' + reason + '.',
      ]);
    }
  );

  it('retains exact missing-field diagnostics without a duplicate range error', () => {
    const missingStart: Partial<typeof validSpan> = { ...validSpan };
    delete missingStart.startOffset;
    const result = validatePayload(
      'source.derived_artifact',
      derived([missingStart])
    );
    expect(result).toEqual({
      ok: false,
      errors: [
        'source.derived_artifact sourceSpans 0 missing required field: startOffset',
      ],
    });
  });
});
