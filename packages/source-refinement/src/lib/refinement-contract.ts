export interface FetchReceiptPayload {
  requestedLocator: string;
  resolvedLocator: string;
  fetchedAt: string;
  method: string;
  snapshotHash: string;
  sourceManifestationCid: string;
  sourcePackageCid?: string;
}

export interface NormalizationReceiptPayload {
  canonicalTextHash: string;
  contentFingerprint: string;
  normalizationProfile: string;
  parserProfile: string;
  revisionFingerprint: string;
  sourceManifestationCid: string;
  sourcePackageCid?: string;
}

export interface EvaluationReceiptPayload {
  subjectCid: string;
  trustMatrixCid: string;
  evaluatedAt: string;
  policyRefs: string[];
  sourcePackageCid?: string;
}

export interface CanonicalArtifact {
  artifactId: string;
  sourceRecordCid: string;
  sourceManifestationCid: string;
  byteHash: string;
  contentFingerprint: string;
  normalizedText: string;
  normalizedTextHash: string;
  pidFamily: string[];
  rightsScopes: string[];
  sourcePackageCid?: string;
  provenanceRefs: {
    evaluationReceiptCid: string;
    fetchReceiptCid: string;
    normalizationReceiptCid: string;
    sourcePackageCid?: string;
  };
  dedupe: {
    byteIdentityKey: string;
    conceptualClusterKey: string;
    manifestationKey: string;
    recordFamilyKey: string;
  };
  revisionFingerprint: string;
  revisionParentCid?: string;
}

export interface RefineryLineageOptions {
  evaluatedAt?: string;
  fetchedAt?: string;
  fetchMethod?: string;
  requestedLocator?: string;
  resolvedLocator?: string;
  sourcePackageCid?: string;
}
