import { describe, expect, it } from 'vitest';

import { sha256Hex } from '@entif-ai/rosetta-cid';
import { verifyTileIntegrity } from '@entif-ai/rosetta-core';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
} from '@entif-ai/source-substrate';

import {
  createParseOnlySourceEpisode,
  refineTextArtifact,
  refineTextToObservationArtifacts,
} from './ingress-refinery.js';

const rawText = 'A source record fixture.';
const request = {
  chronology: {
    primary: { date: '2026-12-31', kind: 'fetchedAt', source: 'fixture' },
  },
  rawEvidenceRefs: [
    {
      evidenceId: 'raw.fixture',
      evidenceKind: 'generated-fixture' as const,
      locator: 'fixture://same',
      sha256: sha256Hex(rawText),
    },
  ],
  rightsScope: ['public'],
};

function source(version: string, recordLocalId = 'same-handle') {
  const record = createSourceRecordTile({
    sourceSystemId: 'fixture',
    recordLocalId,
    stableLocators: ['fixture://same'],
    recordType: 'fixture-text',
    publicationStatus: 'published',
    claimedVersion: version,
    metadataBlob: { title: 'Fixture record' },
  });
  const manifestation = createSourceManifestationTile(
    {
      sourceRecordCid: record.cid,
      manifestationId: 'fixture-text',
      manifestationKind: 'local-snapshot',
      mediaType: 'text/plain',
      byteHashes: { sha256: sha256Hex(rawText) },
      accessRequirements: ['public'],
      structureProfile: 'plain-text',
    },
    [record.cid]
  );
  return { record, manifestation };
}

describe('source record and manifestation lineage', () => {
  const original = source('v1');
  const revision = source('v2');
  const unrelated = source('v1', 'other-handle');

  it('admits exact valid pairs and preserves their independent provenance', () => {
    for (const { record, manifestation } of [original, revision, unrelated]) {
      expect(verifyTileIntegrity(record).ok).toBe(true);
      expect(verifyTileIntegrity(manifestation).ok).toBe(true);
      expect(manifestation.payload.sourceRecordCid).toBe(record.cid);
      const episode = createParseOnlySourceEpisode(
        record,
        manifestation,
        request
      );
      const refined = refineTextArtifact(record, manifestation, rawText);
      const observed = refineTextToObservationArtifacts(
        record,
        manifestation,
        rawText
      );
      expect(episode.payload.sourceRecordCid).toBe(record.cid);
      expect(episode.payload.sourceManifestationCid).toBe(manifestation.cid);
      expect(refined.canonicalArtifact.payload.sourceRecordCid).toBe(
        record.cid
      );
      expect(refined.canonicalArtifact.payload.sourceManifestationCid).toBe(
        manifestation.cid
      );
      expect(refined.canonicalArtifact.payload.byteHash).toBe(
        sha256Hex(rawText)
      );
      expect(observed.observation.payload.sourceSpans?.[0]).toMatchObject({
        sourceRecordCid: record.cid,
        sourceManifestationCid: manifestation.cid,
        textHash: sha256Hex(rawText),
      });
      expect(refineTextArtifact(record, manifestation, rawText)).toEqual(
        refined
      );
    }
    expect(original.record.payload.recordLocalId).toBe(
      revision.record.payload.recordLocalId
    );
    expect(original.record.cid).not.toBe(revision.record.cid);
    expect(original.manifestation.cid).not.toBe(revision.manifestation.cid);
  });

  const crossPairs = [
    { record: unrelated.record, manifestation: original.manifestation },
    { record: revision.record, manifestation: original.manifestation },
    { record: original.record, manifestation: revision.manifestation },
  ];

  it('rejects a cross-paired source episode before emitting lineage', () => {
    for (const { record, manifestation } of crossPairs) {
      expect(verifyTileIntegrity(record).ok).toBe(true);
      expect(verifyTileIntegrity(manifestation).ok).toBe(true);
      expect(() =>
        createParseOnlySourceEpisode(record, manifestation, request)
      ).toThrow(
        'Source manifestation record CID does not match supplied source record CID.'
      );
    }
  });

  it('rejects a cross-paired canonical refinement even for identical raw bytes', () => {
    for (const { record, manifestation } of crossPairs) {
      expect(manifestation.payload.byteHashes.sha256).toBe(sha256Hex(rawText));
      expect(() => refineTextArtifact(record, manifestation, rawText)).toThrow(
        'Source manifestation record CID does not match supplied source record CID.'
      );
    }
  });

  it('rejects a cross-paired observation instead of emitting a span or transform receipt', () => {
    for (const { record, manifestation } of crossPairs) {
      expect(() =>
        refineTextToObservationArtifacts(record, manifestation, rawText)
      ).toThrow(
        'Source manifestation record CID does not match supplied source record CID.'
      );
    }
  });
});
