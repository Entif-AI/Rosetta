import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyTileIntegrity } from '@entif-ai/rosetta-tile';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
  type SourceManifestation,
} from './source-substrate.js';

const rawText = 'Alpha beta.';
const record = (localId: string) =>
  createSourceRecordTile({
    sourceSystemId: 'fixture.local',
    recordLocalId: localId,
    stableLocators: ['local://fixture/' + localId],
    recordType: 'text',
    publicationStatus: 'fixture',
    metadataBlob: { title: localId },
  });
const staging = (sourceRecordCid: string): SourceManifestation => ({
  sourceRecordCid,
  manifestationId: 'fixture-manifestation',
  manifestationKind: 'text',
  mediaType: 'text/plain',
  byteHashes: {
    sha256: createHash('sha256').update(rawText).digest('hex'),
  },
  accessRequirements: ['fixture-read', 'fixture-other'],
  structureProfile: 'text/plain@v1',
  contentLanguage: 'en',
  fetchableUrl: 'local://fixture/raw',
});

describe('source manifestation snapshot custody', () => {
  it('preserves the existing typed payload, parents and deterministic identity', () => {
    const source = record('source');
    const input = staging(source.cid);
    const manifestation = createSourceManifestationTile(input, [source.cid]);
    expect(manifestation.payload).toEqual(input);
    expect(manifestation.parents).toEqual([source.cid]);
    expect(manifestation.cid).not.toBe(source.cid);
    expect(verifyTileIntegrity(manifestation).ok).toBe(true);
    expect(createSourceManifestationTile(input, [source.cid])).toEqual(
      manifestation
    );
  });

  it.each(['scalar', 'hash map', 'string list'] as const)(
    'keeps prior manifestation unchanged after caller %s mutation',
    (mutation) => {
      const source = record('source');
      const other = record('other');
      const input = staging(source.cid);
      const previous = createSourceManifestationTile(input, [source.cid]);
      const exact = structuredClone(previous);
      if (mutation === 'scalar') {
        input.sourceRecordCid = other.cid;
        input.structureProfile = 'text/plain@v2';
      } else if (mutation === 'hash map') {
        input.byteHashes.sha256 = 'changed-fixture-hash';
      } else {
        input.accessRequirements.push('fixture-third');
      }

      expect(previous).toEqual(exact);
      expect(verifyTileIntegrity(previous).ok).toBe(true);
      const next = createSourceManifestationTile(input, [
        input.sourceRecordCid,
      ]);
      expect(next.cid).not.toBe(previous.cid);
      expect(verifyTileIntegrity(next).ok).toBe(true);
    }
  );

  it('detects direct Tile drift without corrupting its caller or sibling', () => {
    const source = record('source');
    const input = staging(source.cid);
    const original = structuredClone(input);
    const first = createSourceManifestationTile(input, [source.cid]);
    const sibling = createSourceManifestationTile(input, [source.cid]);
    const exact = structuredClone(sibling);
    first.payload.byteHashes.sha256 = 'changed-fixture-hash';
    first.payload.accessRequirements.push('fixture-edited');
    expect(verifyTileIntegrity(first).ok).toBe(false);
    expect(input).toEqual(original);
    expect(sibling).toEqual(exact);
    expect(verifyTileIntegrity(sibling).ok).toBe(true);
  });
});
