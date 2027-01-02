import { describe, expect, it } from 'vitest';
import { sha256Hex } from '@entif-ai/rosetta-cid';
import { verifyTileIntegrity } from '@entif-ai/rosetta-tile';
import {
  createSourceManifestationTile,
  createSourcePackageTile,
  createSourceRecordTile,
} from '@entif-ai/source-substrate';
import { refineTextArtifact } from './source-refinement.js';

const raw = 'A source record fixture.';
function source(version = 'v1') {
  const record = createSourceRecordTile({
    sourceSystemId: 'fixture',
    recordLocalId: 'same-handle',
    stableLocators: ['fixture://same'],
    recordType: 'fixture-text',
    publicationStatus: 'published',
    claimedVersion: version,
    metadataBlob: { title: 'Fixture record' },
  });
  const manifestation = createSourceManifestationTile({
    sourceRecordCid: record.cid,
    manifestationId: 'fixture-text',
    manifestationKind: 'local-snapshot',
    mediaType: 'text/plain',
    byteHashes: { sha256: sha256Hex(raw) },
    accessRequirements: ['public'],
    structureProfile: 'plain-text',
  }, [record.cid]);
  const sourcePackage = createSourcePackageTile({
    sourceRecordCid: record.cid,
    packageId: 'fixture-record-package',
    packageKind: 'fixture-text',
    members: [record.cid, manifestation.cid],
    profileRefs: ['source-substrate.schema'],
    lineageRole: 'record-scoped-package',
  }, [record.cid, manifestation.cid]);
  return { record, manifestation, sourcePackage };
}

describe('independent existing canonical text refinement owner', () => {
  it('emits the existing five verified artifact envelopes with exact source lineage', () => {
    const { record, manifestation, sourcePackage } = source();
    const lineage = {
      sourcePackageCid: sourcePackage.cid,
      fetchMethod: 'supplied-text',
      fetchedAt: '2027-01-02T12:00:00.000Z',
      evaluatedAt: '2027-01-02T12:00:01.000Z',
      requestedLocator: 'fixture://requested',
      resolvedLocator: 'fixture://same',
    };
    const result = refineTextArtifact(record, manifestation, raw, ['policy.parse-only.default'], lineage);
    const { canonicalArtifact, fetchReceipt, normalizationReceipt, evaluationReceipt, trustMatrix } = result;
    // Historical exact native vector, not a new canonicalization or trust law.
    expect(sha256Hex(JSON.stringify(result))).toBe('88d218f8eb21724af19f8cd3c36d0cdab0e973c969a45e45a512503911ed56cc');
    expect(Object.fromEntries(Object.entries(result).map(([name, tile]) => [name, tile.cid]))).toEqual({
      canonicalArtifact: 'cidv1-sha256-5012f8bc8b3bdf240f960165e9c11d2b899fa3e332209e71f021afb3f4a9a861',
      evaluationReceipt: 'cidv1-sha256-e99e014d71a12621cec028fda1ab7495d1b5b44c99e4668b3ffd20d6596383b7',
      fetchReceipt: 'cidv1-sha256-8c93efcedecd0ff6b7a21a1bde34cf0874ff85e9db0f8476e5563feff5b96b03',
      normalizationReceipt: 'cidv1-sha256-5847dc0d5e4c869210c659449fdef8ad172601b804351799bdf567af5f75d44a',
      trustMatrix: 'cidv1-sha256-4a129b7909ab94fdbd5739ce41d9ac15114eb90230be06e8b3a6ae222ec59f13',
    });
    expect(Object.keys(result).sort()).toEqual(['canonicalArtifact', 'evaluationReceipt', 'fetchReceipt', 'normalizationReceipt', 'trustMatrix']);
    for (const tile of Object.values(result)) expect(verifyTileIntegrity<unknown>(tile).ok).toBe(true);
    expect(canonicalArtifact.kind).toBe('source.canonical_artifact');
    expect(canonicalArtifact.pack).toBe('ingress-refinery');
    expect(canonicalArtifact.payload).toMatchObject({
      sourceRecordCid: record.cid,
      sourceManifestationCid: manifestation.cid,
      sourcePackageCid: sourcePackage.cid,
      byteHash: sha256Hex(raw),
      normalizedText: raw,
      rightsScopes: ['public'],
      provenanceRefs: {
        evaluationReceiptCid: evaluationReceipt.cid,
        fetchReceiptCid: fetchReceipt.cid,
        normalizationReceiptCid: normalizationReceipt.cid,
        sourcePackageCid: sourcePackage.cid,
      },
    });
    expect(canonicalArtifact.parents).toEqual([fetchReceipt.cid, normalizationReceipt.cid, evaluationReceipt.cid, sourcePackage.cid].sort());
    expect(fetchReceipt.payload).toMatchObject({ fetchedAt: lineage.fetchedAt, method: lineage.fetchMethod, requestedLocator: lineage.requestedLocator, resolvedLocator: lineage.resolvedLocator, snapshotHash: sha256Hex(raw), sourcePackageCid: sourcePackage.cid });
    expect(normalizationReceipt.parents).toEqual([fetchReceipt.cid, sourcePackage.cid].sort());
    expect(evaluationReceipt.payload).toMatchObject({ evaluatedAt: lineage.evaluatedAt, trustMatrixCid: trustMatrix.cid, sourcePackageCid: sourcePackage.cid });
    expect(trustMatrix.parents).toEqual([record.cid, manifestation.cid].sort());
    expect(refineTextArtifact(record, manifestation, raw, ['policy.parse-only.default'], lineage)).toEqual(result);
  });

  it('keeps original raw identity distinct from normalization and revision equivalence', () => {
    const { record, manifestation } = source();
    const a = refineTextArtifact(record, manifestation, 'alpha   beta\r\n\r\n gamma');
    const b = refineTextArtifact(record, manifestation, 'alpha beta\n\ngamma');
    const c = refineTextArtifact(record, manifestation, 'alpha beta\n\ndelta');
    expect(a.canonicalArtifact.payload.byteHash).not.toBe(b.canonicalArtifact.payload.byteHash);
    expect(a.canonicalArtifact.payload.contentFingerprint).toBe(b.canonicalArtifact.payload.contentFingerprint);
    expect(a.canonicalArtifact.payload.revisionFingerprint).toBe(b.canonicalArtifact.payload.revisionFingerprint);
    expect(a.canonicalArtifact.payload.revisionFingerprint).not.toBe(c.canonicalArtifact.payload.revisionFingerprint);
  });

  it('retains the exact shared immutable record-binding refusal for identical raw text', () => {
    const { record } = source('v1');
    const { manifestation } = source('v2');
    expect(verifyTileIntegrity(record).ok).toBe(true);
    expect(verifyTileIntegrity(manifestation).ok).toBe(true);
    expect(() => refineTextArtifact(record, manifestation, raw)).toThrow('Source manifestation record CID does not match supplied source record CID.');
  });
});
