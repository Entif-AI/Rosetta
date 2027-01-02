// Existing Rosetta source artifact refinement owner; no new wire or trust semantics.
import { buildTextFingerprints, normalizePlainText } from '@entif-ai/rosetta-canon';
import { sha256Hex } from '@entif-ai/rosetta-cid';
import { buildTile, type TileEnvelope } from '@entif-ai/rosetta-tile';
import { createTrustMatrixTile, type SourceManifestation, type SourceRecord, type TrustMatrix } from '@entif-ai/source-substrate';
import type {
  CanonicalArtifact,
  EvaluationReceiptPayload,
  FetchReceiptPayload,
  NormalizationReceiptPayload,
  RefineryLineageOptions
} from './refinement-contract.js';

function defaultTrustAxes() {
  return {
    affiliation: 0.8,
    artifactIntegrity: 0.9,
    authorship: 0.7,
    correctionResponsiveness: 0.7,
    corroborationDensity: 0.6,
    invalidationSensitivity: 0.5,
    licenseClarity: 0.8,
    manipulationRisk: 0.2,
    metadataRichness: 0.9,
    novelty: 0.4,
    rarity: 0.3,
    recordIdentity: 0.85,
    reviewRigor: 0.6,
    stewardship: 0.85
  };
}

export function assertSourceRecordBinding(
  record: TileEnvelope<SourceRecord>,
  manifestation: TileEnvelope<SourceManifestation>
): void {
  if (manifestation.payload.sourceRecordCid !== record.cid) {
    throw new Error('Source manifestation record CID does not match supplied source record CID.');
  }
}

export function refineTextArtifact(
  record: TileEnvelope<SourceRecord>,
  manifestation: TileEnvelope<SourceManifestation>,
  rawText: string,
  policyRefs: string[] = ['policy.parse-only.default'],
  lineage: RefineryLineageOptions = {}
): {
  canonicalArtifact: TileEnvelope<CanonicalArtifact>;
  evaluationReceipt: TileEnvelope<EvaluationReceiptPayload>;
  fetchReceipt: TileEnvelope<FetchReceiptPayload>;
  normalizationReceipt: TileEnvelope<NormalizationReceiptPayload>;
  trustMatrix: TileEnvelope<TrustMatrix>;
} {
  assertSourceRecordBinding(record, manifestation);
  const fingerprints = buildTextFingerprints(rawText);
  const normalizedText = fingerprints.normalizedText;
  const byteHash = sha256Hex(rawText);
  const normalizedTextHash = fingerprints.contentFingerprint;
  const lineageParents = lineage.sourcePackageCid ? [lineage.sourcePackageCid] : [];
  const fetchReceipt = buildTile(
    'source.fetch_receipt',
    {
      fetchedAt: lineage.fetchedAt ?? new Date('2026-04-13T00:15:00.000Z').toISOString(),
      method: lineage.fetchMethod ?? 'bootstrap-import',
      requestedLocator: lineage.requestedLocator ?? manifestation.payload.fetchableUrl ?? record.payload.stableLocators[0] ?? 'local://unknown',
      resolvedLocator: lineage.resolvedLocator ?? manifestation.payload.fetchableUrl ?? record.payload.stableLocators[0] ?? 'local://unknown',
      snapshotHash: byteHash,
      sourceManifestationCid: manifestation.cid,
      ...(lineage.sourcePackageCid ? { sourcePackageCid: lineage.sourcePackageCid } : {})
    },
    { pack: 'ingress-refinery', parents: [manifestation.cid, ...lineageParents] }
  );
  const normalizationReceipt = buildTile(
    'source.normalization_receipt',
    {
      canonicalTextHash: normalizedTextHash,
      contentFingerprint: fingerprints.contentFingerprint,
      normalizationProfile: fingerprints.normalizationProfile,
      parserProfile: 'text/plain@v1',
      revisionFingerprint: fingerprints.revisionFingerprint,
      sourceManifestationCid: manifestation.cid,
      ...(lineage.sourcePackageCid ? { sourcePackageCid: lineage.sourcePackageCid } : {})
    },
    { pack: 'ingress-refinery', parents: [fetchReceipt.cid, ...lineageParents] }
  );
  const trustMatrix = createTrustMatrixTile(
    {
      axes: defaultTrustAxes(),
      notes: ['Trust remains multi-axis; repository confidence is not authorship proof.'],
      subjectCid: manifestation.cid,
      trustClass: 'repository'
    },
    [record.cid, manifestation.cid]
  );
  const evaluationReceipt = buildTile(
    'source.evaluation_receipt',
    {
      evaluatedAt: lineage.evaluatedAt ?? new Date('2026-04-13T00:20:00.000Z').toISOString(),
      policyRefs,
      subjectCid: manifestation.cid,
      ...(lineage.sourcePackageCid ? { sourcePackageCid: lineage.sourcePackageCid } : {}),
      trustMatrixCid: trustMatrix.cid
    },
    { pack: 'ingress-refinery', parents: [trustMatrix.cid, ...lineageParents] }
  );
  const identifiers = Object.values(record.payload.metadataBlob)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((value): value is string => typeof value === 'string' && /^(10\.|orcid:|ror:|swh:)/u.test(value));

  const canonicalArtifact = buildTile(
    'source.canonical_artifact',
    {
      artifactId: `artifact.${manifestation.payload.manifestationId}`,
      byteHash,
      contentFingerprint: fingerprints.contentFingerprint,
      dedupe: {
        byteIdentityKey: byteHash,
        conceptualClusterKey: normalizePlainText(String(record.payload.metadataBlob.title ?? record.payload.recordLocalId)).toLowerCase(),
        manifestationKey: sha256Hex(`${record.cid}:${manifestation.payload.manifestationKind}:${manifestation.payload.mediaType}`),
        recordFamilyKey: sha256Hex(`${record.payload.sourceSystemId}:${record.payload.recordLocalId}`)
      },
      normalizedText,
      normalizedTextHash,
      pidFamily: identifiers,
      provenanceRefs: {
        evaluationReceiptCid: evaluationReceipt.cid,
        fetchReceiptCid: fetchReceipt.cid,
        normalizationReceiptCid: normalizationReceipt.cid,
        ...(lineage.sourcePackageCid ? { sourcePackageCid: lineage.sourcePackageCid } : {})
      },
      rightsScopes: manifestation.payload.accessRequirements,
      revisionFingerprint: fingerprints.revisionFingerprint,
      sourceManifestationCid: manifestation.cid,
      ...(lineage.sourcePackageCid ? { sourcePackageCid: lineage.sourcePackageCid } : {}),
      sourceRecordCid: record.cid
    },
    {
      pack: 'ingress-refinery',
      parents: [fetchReceipt.cid, normalizationReceipt.cid, evaluationReceipt.cid, ...lineageParents]
    }
  );

  return {
    canonicalArtifact,
    evaluationReceipt,
    fetchReceipt,
    normalizationReceipt,
    trustMatrix
  };
}
