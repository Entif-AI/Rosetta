import { verifyTileIntegrity, type TileEnvelope } from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  type ReceiptBundle,
  type ReceiptPayload,
  verifyReceiptBundle,
} from '@entif-ai/rosetta-receipts';
import {
  buildCompoundCacheKey,
  compareDomainRefs,
  normalizeDomainRef,
  unavailableQueryResponse,
  validateDomainRef,
  validatePayload,
  type DomainRefInput,
} from '@entif-ai/rosetta-schemas';
import type { InMemoryTileStore } from '@entif-ai/rosetta-store';
import { compileReceiptBundleTapestry } from './rosetta-tapestry.js';

const nonblank = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

/** Exact existing receipt-bundle compiler representation, not a generic
 * Tapestry/receipt signature or authorization validator. */
export function validateReceiptBundleTapestry(
  manifest: TileEnvelope,
  receipt: TileEnvelope<ReceiptPayload>,
  scope: string
): ReceiptBundle | undefined {
  try {
    if (
      !nonblank(scope) ||
      manifest.kind !== 'rosetta.tapestry' ||
      receipt.kind !== 'rosetta.receipt' ||
      receipt.pack !== 'rrp' ||
      !verifyTileIntegrity(manifest).ok ||
      !verifyTileIntegrity(receipt).ok ||
      !nonblank(receipt.payload.receiptType) ||
      !Array.isArray(receipt.payload.claims) ||
      !Array.isArray(receipt.payload.digests) ||
      !Array.isArray(receipt.payload.subjects) ||
      !Array.isArray(receipt.payload.policyRefs) ||
      !receipt.payload.subjects.every((subject) => nonblank(subject?.cid)) ||
      !receipt.payload.policyRefs.every(nonblank) ||
      !receipt.payload.claims.every(
        (claim) =>
          Array.isArray(claim?.evidence) &&
          claim.evidence.every((entry) => nonblank(entry?.cid))
      ) ||
      !validatePayload(receipt.kind, receipt.payload).ok
    )
      return undefined;
    const bundle = buildReceiptBundle(receipt);
    if (
      !bundle.closureCids.every(nonblank) ||
      bundle.closureCids.includes(manifest.cid)
    )
      return undefined;
    // The canonical compiler is already the owner of the stable-prefix,
    // dynamic-tail, scope, bootstrap tenant and count-based estimate fields.
    // A separately content-addressed but incompatible manifest is refused.
    const expected = compileReceiptBundleTapestry(
      bundle.receiptCid,
      bundle.subjectCids,
      bundle.evidenceCids,
      bundle.policyCids,
      scope
    );
    return manifest.cid === expected.cid &&
      manifest.canonical === expected.canonical
      ? bundle
      : undefined;
  } catch {
    return undefined;
  }
}

/** Trusted read-side implementation inputs; these are not protocol Tiles,
 * independent decision producers, grants, or permission to invoke a provider. */
export interface ScopedTapestryReadRequest {
  manifestCid: string;
  consumerRef: string;
  taskRef: string;
  purposeRef: string;
  scope: string;
  rightsDomainRef: string;
  domain: DomainRefInput;
  policyVersion: string;
  sourceBundleHash: string;
  semanticIntent: string;
}
export interface TapestryMemberDecision {
  memberCid: string;
  decisionRef: string;
  allowed: boolean;
  consumerRef: string;
  taskRef: string;
  purposeRef: string;
  scope: string;
  rightsDomainRef: string;
  policyRef: string;
}
export interface CurrentTapestryOwnerSnapshot
  extends ScopedTapestryReadRequest {
  receiptCid: string;
  policyRef: string;
  memberDecisions: TapestryMemberDecision[];
}
export interface CurrentTapestryOwnerRead {
  snapshot: CurrentTapestryOwnerSnapshot;
  manifest: TileEnvelope;
  receipt: TileEnvelope<ReceiptPayload>;
}
/** The trusted application supplies this callback, which resolves the
 * independent current authority. Never bind it to consumer-provided claims. */
export type ReadCurrentTapestryOwner = (
  request: ScopedTapestryReadRequest
) => CurrentTapestryOwnerRead | undefined;

const scopeFields = [
  'manifestCid',
  'consumerRef',
  'taskRef',
  'purposeRef',
  'scope',
  'rightsDomainRef',
  'policyVersion',
  'sourceBundleHash',
  'semanticIntent',
] as const;

/** Compose the existing normalization with exact structured local equality.
 * An ambiguous normalization of different label pairs must not authorize
 * this exact direct result. The generic #711 comparator remains unchanged. */
function exactResourceDomain(input: DomainRefInput) {
  const normalized = normalizeDomainRef(input);
  const supplied = Array.isArray(input.abacLabels)
    ? input.abacLabels
    : Object.entries(input.abacLabels ?? {}).map(([key, value]) => ({
        key,
        value,
      }));
  const individual = new Set(
    supplied.map((label) =>
      JSON.stringify(
        normalizeDomainRef({ ...input, abacLabels: [label] }).abacLabels[0]
      )
    )
  );
  if (individual.size !== normalized.abacLabels.length) return undefined;
  return {
    ...normalized,
    abacLabels: [...normalized.abacLabels].sort((left, right) => {
      const a = JSON.stringify([left.key, left.value]);
      const b = JSON.stringify([right.key, right.value]);
      return a < b ? -1 : a > b ? 1 : 0;
    }),
  };
}

/** Existing #1965 owner request equality. #711 itself is unchanged. */
export function matchesOwnerRequest(
  request: ScopedTapestryReadRequest,
  owner: CurrentTapestryOwnerSnapshot
): boolean {
  try {
    const requestedDomain = exactResourceDomain(request.domain);
    const ownedDomain = exactResourceDomain(owner.domain);
    return (
      requestedDomain !== undefined &&
      ownedDomain !== undefined &&
      JSON.stringify(requestedDomain) === JSON.stringify(ownedDomain) &&
      scopeFields.every(
        (key) => nonblank(request[key]) && request[key] === owner[key]
      ) &&
      nonblank(owner.receiptCid) &&
      nonblank(owner.policyRef) &&
      validateDomainRef(request.domain).ok &&
      validateDomainRef(owner.domain).ok &&
      compareDomainRefs(owner.domain, request.domain).ok &&
      compareDomainRefs(request.domain, owner.domain).ok
    );
  } catch {
    return false;
  }
}

/** One independently supplied current decision per unique direct member. */
export function hasAllMemberDecisions(
  required: readonly string[],
  request: ScopedTapestryReadRequest,
  owner: CurrentTapestryOwnerSnapshot
): boolean {
  try {
    const decisions = new Map(
      owner.memberDecisions.map((decision) => [decision.memberCid, decision])
    );
    return (
      new Set(required).size === required.length &&
      decisions.size === owner.memberDecisions.length &&
      decisions.size === required.length &&
      required.every((cid) => {
        const decision = decisions.get(cid);
        return (
          decision?.allowed === true &&
          nonblank(decision.decisionRef) &&
          decision.consumerRef === request.consumerRef &&
          decision.taskRef === request.taskRef &&
          decision.purposeRef === request.purposeRef &&
          decision.scope === request.scope &&
          decision.rightsDomainRef === owner.rightsDomainRef &&
          decision.policyRef === owner.policyRef
        );
      })
    );
  } catch {
    return false;
  }
}

export type ScopedTapestryReadResult =
  | {
      status: 'available';
      tiles: TileEnvelope[];
      /** Exact local scoped result identity, not a reusable authority or protocol ID. */
      cacheLookupKey: string;
      /** Unmodified #449 component; never a complete scoped lookup by itself. */
      compoundCacheLookupKey: string;
    }
  | ReturnType<typeof unavailableQueryResponse>;

/** Exact one-policy Text-Core receipt closure through the existing scoped
 * store. The owner callback is independently trusted by the application;
 * no decision is inferred from a CID, cache key, receipt or prior result. */
export function readOwnerScopedReceiptBundleTapestry(
  input: ScopedTapestryReadRequest,
  readCurrentOwner: ReadCurrentTapestryOwner,
  store: InMemoryTileStore
): ScopedTapestryReadResult {
  try {
    const request = structuredClone(input);
    if (
      !scopeFields.every((key) => nonblank(request[key])) ||
      !validateDomainRef(request.domain).ok
    )
      return unavailableQueryResponse();
    // Keep the consumer request distinct from the copy handed to the owner.
    const current = structuredClone(readCurrentOwner(structuredClone(request)));
    if (!current) return unavailableQueryResponse();
    const { snapshot: owner, manifest, receipt } = current;
    if (
      !matchesOwnerRequest(request, owner) ||
      manifest.cid !== request.manifestCid ||
      receipt.cid !== owner.receiptCid ||
      receipt.payload.policyRefs.length !== 1 ||
      receipt.payload.policyRefs[0] !== owner.policyRef
    )
      return unavailableQueryResponse();
    const bundle = validateReceiptBundleTapestry(
      manifest,
      receipt,
      request.scope
    );
    if (!bundle) return unavailableQueryResponse();
    const required = [manifest.cid, ...bundle.closureCids];
    if (
      !hasAllMemberDecisions(required, request, owner) ||
      !store.has(manifest.cid) ||
      !verifyReceiptBundle(bundle, store).ok
    )
      return unavailableQueryResponse();
    // Authorization comes before the actual scoped content lookup. The
    // existing store still enforces its own per-Tile scope on every read.
    const tiles = store.resolveMany(required, [request.scope]);
    if (
      tiles.length !== required.length ||
      !tiles.every(
        (tile, index) =>
          tile.cid === required[index] && verifyTileIntegrity(tile).ok
      )
    )
      return unavailableQueryResponse();
    const domain = exactResourceDomain(owner.domain);
    if (!domain) return unavailableQueryResponse();
    const compoundCacheLookupKey = buildCompoundCacheKey({
      dataClassification: domain.classification,
      rightsDomain: owner.rightsDomainRef,
      semanticIntent: owner.semanticIntent,
      policyVersion: owner.policyVersion,
      sourceBundleHash: owner.sourceBundleHash,
    }).lookupKey;
    // The five-dimensional #449 value remains an unchanged component.
    // Exact local result lookup additionally partitions admitted contexts:
    // matching opaque rights-domain refs alone cannot alias distinct owners,
    // purposes, scopes, or immutable manifests. This is not a Pack/Profile
    // identity or authorization to reuse an earlier result.
    const cacheLookupKey = JSON.stringify({
      domain,
      consumerRef: owner.consumerRef,
      taskRef: owner.taskRef,
      purposeRef: owner.purposeRef,
      scope: owner.scope,
      manifestCid: manifest.cid,
      policyRef: owner.policyRef,
      compoundCacheLookupKey,
    });
    return {
      status: 'available',
      tiles: structuredClone(tiles),
      cacheLookupKey,
      compoundCacheLookupKey,
    };
  } catch {
    return unavailableQueryResponse();
  }
}
