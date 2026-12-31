import { createHash } from 'node:crypto';
import type { CanonicalCorpusCache } from './canonical-cache.js';
import type {
  CurrentOwnerCacheRead,
  ScopedCacheReadRequest,
} from './scoped-cache-read.js';

export const digest = (value: string | Uint8Array) =>
  createHash('sha256').update(value).digest('hex');
export const alphaScope = 'tenant:fixture-alpha';
export const betaScope = 'tenant:fixture-beta';
export interface CacheParityDescriptor {
  baseCid: string;
  formattedCid: string;
  revisedCid: string;
  listingCid: string;
  familyKey: string;
  contentFingerprint: string;
}

export function ownerRead(
  cid: string,
  scope = alphaScope
): { request: ScopedCacheReadRequest; current: CurrentOwnerCacheRead } {
  const request: ScopedCacheReadRequest = {
    artifactCid: cid,
    consumerRef: 'urn:fixture:consumer',
    taskRef: 'urn:fixture:task',
    purposeRef: 'urn:fixture:purpose',
    scope,
    domain: {
      tenantId: scope === alphaScope ? 'alpha' : 'beta',
      classification: 'internal',
      abacLabels: [{ key: 'dataset', value: 'synthetic' }],
    },
    policyRef: 'urn:fixture:policy',
    rightsRef: 'urn:fixture:rights',
  };
  return {
    request,
    current: {
      ...request,
      allowed: true,
      decisionRef: 'urn:fixture:current-owner-decision',
    },
  };
}
export function readFor(
  cache: Pick<CanonicalCorpusCache, 'readScopedArtifact'>,
  cid: string,
  scope = alphaScope
) {
  const { request, current } = ownerRead(cid, scope);
  return cache.readScopedArtifact(request, current);
}
export function persistedReadView(
  cache: CanonicalCorpusCache,
  f: CacheParityDescriptor
) {
  return {
    canonical: cache.getCanonicalArtifactCids(),
    evidence: cache.getRawEvidenceCids(f.baseCid),
    family: cache.getRevisionChain(f.familyKey),
    content: cache.getCanonicalCidForContentFingerprint(f.contentFingerprint),
    correction: cache.getLifecycleEvents(f.revisedCid),
    audit: cache.getPolicyCacheAudit(),
    base: readFor(cache, f.baseCid),
    formatted: readFor(cache, f.formattedCid),
    revised: readFor(cache, f.revisedCid),
    listing: readFor(cache, f.listingCid),
    denied: readFor(cache, f.baseCid, betaScope),
    missing: readFor(cache, 'fixture-missing'),
  };
}

export interface CachePolicyFixtureMeta {
  sourceBundleHash: string;
  entitlementFingerprint: string;
  policyVersion: string;
  sourceVersion: string;
}
export function policyOutcomeView(
  cache: CanonicalCorpusCache,
  key: string,
  meta: CachePolicyFixtureMeta
) {
  const current = {
    now: '2026-12-31T01:30:00Z',
    policyVersion: meta.policyVersion,
    sourceBundleHash: meta.sourceBundleHash,
    entitlementFingerprint: meta.entitlementFingerprint,
  };
  return [
    current,
    { ...current, entitlementFingerprint: 'other' },
    { ...current, policyVersion: 'other' },
    { ...current, sourceBundleHash: 'other' },
    { ...current, now: '2026-12-31T03:00:00Z' },
    { ...current, supersededSourceVersions: [meta.sourceVersion] },
  ].map((context) => cache.evaluatePolicyCacheEntry(key, context));
}
