import { describe, expect, it } from 'vitest';
import { validatePayload } from './rosetta-schemas.js';

const validSpan = {
  startOffset: 0,
  endOffset: 11,
  sourceRecordCid: 'cidv1-record',
  sourceManifestationCid: 'cidv1-manifestation',
  textHash: 'sha256:abc',
};
const referenceFields = [
  'sourceRecordCid',
  'sourceManifestationCid',
  'textHash',
] as const;

function derived(sourceSpans: unknown[]) {
  return {
    artifactId: 'derived.extract.fixture',
    derivationKind: 'extract',
    payloadText: 'Alpha beta.',
    sourceObservationCid: 'cidv1-observation',
    sourceSpans,
  };
}

describe('derived artifact source span reference validation', () => {
  it('preserves existing opaque nonempty references and ordinary extents', () => {
    expect(
      validatePayload(
        'source.derived_artifact',
        derived([
          validSpan,
          {
            ...validSpan,
            sourceRecordCid: ' record-ref ',
            sourceManifestationCid: 'manifestation-ref',
            textHash: 'digest-ref',
            startOffset: 5,
            endOffset: 5,
          },
        ])
      )
    ).toEqual({ ok: true, errors: [] });
  });

  const cases = referenceFields.flatMap((field) =>
    [
      ['null', null],
      ['number', 12],
      ['boolean', false],
      ['object', { value: 'not-a-reference' }],
      ['array', ['not-a-reference']],
      ['empty', ''],
      ['whitespace', '  \t '],
    ].map(([label, value]) => ({ field, label, value }))
  );

  it.each(cases)(
    'rejects $label $field at the exact span without coercion',
    ({ field, value }) => {
      expect(
        validatePayload(
          'source.derived_artifact',
          derived([validSpan, { ...validSpan, [field]: value }])
        )
      ).toEqual({
        ok: false,
        errors: [
          `source.derived_artifact sourceSpans 1 ${field} must be a non-empty string.`,
        ],
      });
    }
  );

  it.each(referenceFields)(
    'preserves missing-field diagnostic for %s',
    (field) => {
      const incomplete: Partial<typeof validSpan> = { ...validSpan };
      delete incomplete[field];
      expect(
        validatePayload('source.derived_artifact', derived([incomplete]))
      ).toEqual({
        ok: false,
        errors: [
          `source.derived_artifact sourceSpans 0 missing required field: ${field}`,
        ],
      });
    }
  );
});
