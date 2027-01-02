import { describe, expect, it } from 'vitest';
import {
  createSourceObservation,
  verifyTileIntegrity,
  type SourceSpanRef,
} from './rosetta-core.js';

const span = (): SourceSpanRef => ({
  startOffset: 0,
  endOffset: 5,
  sourceRecordCid: 'cid.record',
  sourceManifestationCid: 'cid.manifestation',
  textHash: 'hash.raw',
});

describe('source Observation span snapshot custody', () => {
  it('preserves source parent order, canonical content and deterministic replay', () => {
    const supplied = [span(), { ...span(), startOffset: 5, endOffset: 9 }];
    const observation = createSourceObservation('fixture', 'text', supplied, [
      'cid.additional',
    ]);
    expect(observation.parents).toEqual([
      'cid.additional',
      'cid.manifestation',
      'cid.record',
    ]);
    expect(observation.payload.sourceSpans).toEqual(supplied);
    expect(verifyTileIntegrity(observation).ok).toBe(true);
    expect(
      createSourceObservation('fixture', 'text', supplied, ['cid.additional'])
    ).toEqual(observation);
  });

  it.each(['array', 'record'] as const)(
    'keeps the previous Observation unchanged after caller %s mutation',
    (mutation) => {
      const supplied = [span()];
      const original = createSourceObservation('fixture', 'text', supplied);
      const snapshot = structuredClone(original);
      if (mutation === 'array') {
        supplied.push({ ...span(), startOffset: 5, endOffset: 10 });
      } else {
        supplied[0].sourceManifestationCid = 'cid.other';
        supplied[0].endOffset = 9;
        supplied[0].textHash = 'hash.other';
      }

      expect(original).toEqual(snapshot);
      expect(verifyTileIntegrity(original).ok).toBe(true);
      const changed = createSourceObservation('fixture', 'text', supplied);
      expect(changed.cid).not.toBe(original.cid);
      expect(verifyTileIntegrity(changed).ok).toBe(true);
    }
  );
});
