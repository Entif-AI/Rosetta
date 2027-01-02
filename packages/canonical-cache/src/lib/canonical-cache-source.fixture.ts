import { createHash } from 'node:crypto';
import { acquireGitHubTextThroughRefinery } from '@entif-ai/ingress-refinery';
import { refineTextArtifact, type CanonicalArtifact } from '@entif-ai/source-refinement';
import type { TileEnvelope } from '@entif-ai/rosetta-tile';
import { buildCompoundCacheKey } from '@entif-ai/rosetta-schemas';
import {
  createCorrectionEventTile,
  createSourceManifestationTile,
  createSourceRecordTile,
  type SourceRecord,
} from '@entif-ai/source-substrate';
import type {
  CanonicalCorpusCache,
  CanonicalCacheBackend,
  PersistedCanonicalCacheState,
} from './canonical-cache.js';
import {
  alphaScope,
  digest,
  persistedReadView,
  type CacheParityDescriptor,
} from './canonical-cache-readback.fixture.js';

interface ExistingTextCoreSource {
  record: TileEnvelope<SourceRecord>;
  canonicalArtifact: TileEnvelope<CanonicalArtifact>;
  rawText: string;
}
export function fixture(existing?: ExistingTextCoreSource) {
  const raw = existing?.rawText ?? 'Alpha β. Source text.';
  const record =
    existing?.record ??
    createSourceRecordTile({
      sourceSystemId: 'fixture.local',
      recordLocalId: 'cache-parity',
      stableLocators: ['local://cache-parity'],
      recordType: 'text',
      publicationStatus: 'fixture',
      metadataBlob: { title: 'Cache parity fixture' },
    });
  const refine = (id: string, source: string) =>
    refineTextArtifact(
      record,
      createSourceManifestationTile(
        {
          sourceRecordCid: record.cid,
          manifestationId: id,
          manifestationKind: 'text',
          mediaType: 'text/plain',
          byteHashes: { sha256: digest(source) },
          accessRequirements: [alphaScope],
          structureProfile: 'text/plain@v1',
        },
        [record.cid]
      ),
      source
    ).canonicalArtifact;
  const base = existing?.canonicalArtifact ?? refine('base', raw);
  const formatted = refine('formatted', '  ' + raw + '  ');
  const revised = refine('revision', 'Alpha β. Revised source text.');
  const bytes = Buffer.from(raw);
  const blobSha = createHash('sha1')
    .update(Buffer.concat([Buffer.from('blob ' + bytes.length + '\0'), bytes]))
    .digest('hex');
  const treeEntry = Buffer.concat([
    Buffer.from('100644 source.txt\0'),
    Buffer.from(blobSha, 'hex'),
  ]);
  const treeSha = createHash('sha1')
    .update(
      Buffer.concat([Buffer.from('tree ' + treeEntry.length + '\0'), treeEntry])
    )
    .digest('hex');
  const listing = acquireGitHubTextThroughRefinery({
    acquisitionMode: 'fixture',
    blobSha,
    capturedAt: '2026-12-31T00:00:00Z',
    mediaType: 'text/plain',
    owner: 'fixture',
    path: 'source.txt',
    ref: 'fixture',
    repo: 'cache-parity',
    text: raw,
    treeEntries: [
      { path: 'source.txt', sha: blobSha, size: bytes.length, type: 'blob' },
    ],
    treeSha,
  });
  const correction = createCorrectionEventTile({
    subjectCid: revised.cid,
    eventKind: 'correction',
    recordedAt: '2026-12-31T01:00:00Z',
    summary: 'Fixture revision metadata corrected.',
  });
  return { base, formatted, revised, listing, correction };
}

export type Fixture = ReturnType<typeof fixture>;
export function populate(cache: CanonicalCorpusCache, f: Fixture) {
  const proposals = [
    f.base,
    f.formatted,
    f.listing.canonicalArtifact,
    f.revised,
  ].map((artifact) => cache.ingest(artifact));
  cache.applyCorrectionEvent(f.correction);
  const meta = {
    authoritativeTimestamp: '2026-12-31T00:00:00Z',
    entitlementFingerprint: 'fixture-entitlement',
    policyVersion: 'fixture-v1',
    sourceBundleHash: digest(
      JSON.stringify([f.base.cid, f.listing.listingSnapshot.cid])
    ),
    sourceVersion: 'fixture-source-v1',
  };
  const key = buildCompoundCacheKey({
    dataClassification: 'internal',
    rightsDomain: 'urn:fixture:domain',
    semanticIntent: 'inspect',
    policyVersion: meta.policyVersion,
    sourceBundleHash: meta.sourceBundleHash,
  }).lookupKey;
  cache.putPolicyCacheEntry({
    answerCid: f.base.cid,
    cacheKey: key,
    createdAt: '2026-12-31T00:00:00Z',
    expiresAt: '2026-12-31T02:00:00Z',
    metadata: meta,
  });
  cache.evaluatePolicyCacheEntry(key, {
    now: '2026-12-31T01:00:00Z',
    requestId: 'fixture-hit',
  });
  cache.evaluatePolicyCacheEntry(key, {
    now: '2026-12-31T03:00:00Z',
    requestId: 'fixture-expired',
  });
  return { proposals, key, meta };
}
export function describeFixture(f: Fixture): CacheParityDescriptor {
  return {
    baseCid: f.base.cid,
    formattedCid: f.formatted.cid,
    revisedCid: f.revised.cid,
    listingCid: f.listing.canonicalArtifact.cid,
    familyKey: f.base.payload.dedupe.recordFamilyKey,
    contentFingerprint: f.base.payload.contentFingerprint,
  };
}
export function readView(cache: CanonicalCorpusCache, f: Fixture) {
  return persistedReadView(cache, describeFixture(f));
}
export function captureBackend(): CanonicalCacheBackend & {
  snapshot(): PersistedCanonicalCacheState;
} {
  let state: PersistedCanonicalCacheState | undefined;
  return {
    load: () => state && structuredClone(state),
    save: (value) => {
      state = structuredClone(value);
    },
    snapshot: () => {
      if (!state) throw new Error('Missing fixture snapshot.');
      return structuredClone(state);
    },
  };
}
