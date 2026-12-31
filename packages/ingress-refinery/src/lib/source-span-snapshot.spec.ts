import { describe, expect, it } from 'vitest';
import { verifyTileIntegrity, type TileEnvelope } from '@entif-ai/rosetta-core';
import {
  buildBootstrapDemoSnapshot,
  refineTextToObservationArtifacts,
} from './ingress-refinery.js';

function fixture() {
  const source = buildBootstrapDemoSnapshot();
  return refineTextToObservationArtifacts(
    source.record,
    source.manifestation,
    'A🙂B. cafe\u0301\r\n\tß'
  );
}

describe('ingress source span snapshot custody', () => {
  it('preserves normal equal spans, lineage, receipt and deterministic replay', () => {
    const refined = fixture();
    const span = refined.observation.payload.sourceSpans![0];
    expect(span.endOffset).toBe(19);
    for (const derived of refined.derivedArtifacts) {
      expect(derived.payload.sourceSpans).toEqual([span]);
      expect(derived.payload.sourceObservationCid).toBe(
        refined.observation.cid
      );
      expect(verifyTileIntegrity(derived).ok).toBe(true);
    }
    expect(verifyTileIntegrity(refined.observation).ok).toBe(true);
    expect(verifyTileIntegrity(refined.transformReceipt).ok).toBe(true);
    expect(fixture()).toEqual(refined);
  });

  it.each([0, 1, 2])(
    'isolates a direct span mutation of output %i from untouched siblings',
    (mutated) => {
      const refined = fixture();
      const tiles: TileEnvelope[] = [
        refined.observation,
        ...refined.derivedArtifacts,
      ];
      const spans = [
        refined.observation.payload.sourceSpans!,
        ...refined.derivedArtifacts.map((tile) => tile.payload.sourceSpans),
      ];
      const originals = structuredClone(tiles);
      const receipt = structuredClone(refined.transformReceipt);
      spans[mutated][0].textHash = 'fixture-changed-hash';

      expect(verifyTileIntegrity(tiles[mutated]).ok).toBe(false);
      for (const index of [0, 1, 2].filter((idx) => idx !== mutated)) {
        expect(tiles[index]).toEqual(originals[index]);
        expect(verifyTileIntegrity(tiles[index]).ok).toBe(true);
      }
      expect(refined.transformReceipt).toEqual(receipt);
      expect(verifyTileIntegrity(refined.transformReceipt).ok).toBe(true);
      const replay = fixture();
      expect([replay.observation, ...replay.derivedArtifacts]).toEqual(
        originals
      );
      expect(replay.transformReceipt).toEqual(receipt);
    }
  );
});
