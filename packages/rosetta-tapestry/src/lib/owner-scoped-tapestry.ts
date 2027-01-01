import {
  buildCanonicalJsonVector,
  canonicalizeJson,
  type CanonicalJsonVector,
} from '@entif-ai/rosetta-canon';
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
  type CompoundCacheKey,
  type DomainLabel,
  type DomainRef,
  type DomainRefInput,
} from '@entif-ai/rosetta-schemas';
import type { InMemoryTileStore } from '@entif-ai/rosetta-store';
import { compileReceiptBundleTapestry } from './rosetta-tapestry.js';

const nonblank = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

// These roles exist only in this implementation's TypeScript boundary.
declare const verifiedManifestCidRole: unique symbol;
declare const scopedCacheFingerprintRole: unique symbol;
type VerifiedTapestryManifestCid = TileEnvelope['cid'] & {
  readonly [verifiedManifestCidRole]: true;
};
type ScopedTapestryCacheFingerprint = CanonicalJsonVector['sha256'] & {
  readonly [scopedCacheFingerprintRole]: true;
};

interface VerifiedReceiptBundleTapestry {
  readonly bundle: ReceiptBundle;
  readonly manifestCid: VerifiedTapestryManifestCid;
}

/** Exact existing receipt-bundle compiler representation, not a generic
 * Tapestry/receipt signature or authorization validator. */
function verifyReceiptBundleTapestry(
  manifest: TileEnvelope,
  receipt: TileEnvelope<ReceiptPayload>,
  scope: string
): VerifiedReceiptBundleTapestry | undefined {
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
      ? { bundle, manifestCid: manifest.cid as VerifiedTapestryManifestCid }
      : undefined;
  } catch {
    return undefined;
  }
}

/** Preserve the existing public exact compiler validation result. */
export function validateReceiptBundleTapestry(
  manifest: TileEnvelope,
  receipt: TileEnvelope<ReceiptPayload>,
  scope: string
): ReceiptBundle | undefined {
  return verifyReceiptBundleTapestry(manifest, receipt, scope)?.bundle;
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
function exactResourceDomain(input: DomainRefInput): DomainRef | undefined {
  const normalized = normalizeDomainRef(input);
  const supplied = Array.isArray(input.abacLabels)
    ? input.abacLabels
    : Object.entries(input.abacLabels ?? {}).map(([key, value]) => ({
        key,
        value,
      }));
  const pairIdentity = ({ key, value }: DomainLabel) =>
    canonicalizeJson([key, value]);
  const individual = new Set(
    supplied.map((label) =>
      pairIdentity(
        normalizeDomainRef({ ...input, abacLabels: [label] }).abacLabels[0]
      )
    )
  );
  if (individual.size !== normalized.abacLabels.length) return undefined;
  return {
    ...normalized,
    abacLabels: [...normalized.abacLabels].sort((left, right) => {
      const a = pairIdentity(left);
      const b = pairIdentity(right);
      return a < b ? -1 : a > b ? 1 : 0;
    }),
  };
}

/** Explicit serialization of the existing normalized #711 component. */
function domainMaterial(domain: DomainRef) {
  return {
    tenantId: domain.tenantId,
    classification: domain.classification,
    abacLabels: domain.abacLabels.map(({ key, value }) => ({ key, value })),
    ...(domain.vendorRoute === undefined
      ? {}
      : { vendorRoute: domain.vendorRoute }),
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
      canonicalizeJson(domainMaterial(requestedDomain)) ===
        canonicalizeJson(domainMaterial(ownedDomain)) &&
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

/** Named implementation-local identity material composed from existing
 * #711 and #449 types and already established owner/Tile references.
 * This is neither a protocol payload nor a new Rosetta ID kind. */
export interface ScopedTapestryCacheIdentity {
  readonly domain: Readonly<Omit<DomainRef, 'abacLabels'>> & {
    readonly abacLabels: readonly Readonly<DomainLabel>[];
  };
  readonly consumerRef: ScopedTapestryReadRequest['consumerRef'];
  readonly taskRef: ScopedTapestryReadRequest['taskRef'];
  readonly purposeRef: ScopedTapestryReadRequest['purposeRef'];
  readonly scope: ScopedTapestryReadRequest['scope'];
  readonly manifestCid: VerifiedTapestryManifestCid;
  readonly policyRef: CurrentTapestryOwnerSnapshot['policyRef'];
  readonly compoundCacheKey: Readonly<CompoundCacheKey>;
}

export interface ScopedTapestryCacheLookup {
  readonly identity: ScopedTapestryCacheIdentity;
  readonly canonicalization: CanonicalJsonVector['canonicalization'];
  /** SHA-256 of JCS identity material; local lookup only, not a Tile CID or RID. */
  readonly lookupFingerprint: ScopedTapestryCacheFingerprint;
}

/** Canonicalize the entire typed local identity before any consumer store
 * access. The unchanged #449 key is a component, not a scoped reuse grant. */
function buildScopedTapestryCacheLookup(
  owner: CurrentTapestryOwnerSnapshot,
  manifestCid: VerifiedTapestryManifestCid
): ScopedTapestryCacheLookup | undefined {
  const domain = exactResourceDomain(owner.domain);
  if (!domain) return undefined;
  const identity = {
    domain: domainMaterial(domain),
    consumerRef: owner.consumerRef,
    taskRef: owner.taskRef,
    purposeRef: owner.purposeRef,
    scope: owner.scope,
    manifestCid,
    policyRef: owner.policyRef,
    compoundCacheKey: {
      ...buildCompoundCacheKey({
        dataClassification: domain.classification,
        rightsDomain: owner.rightsDomainRef,
        semanticIntent: owner.semanticIntent,
        policyVersion: owner.policyVersion,
        sourceBundleHash: owner.sourceBundleHash,
      }),
    },
  } satisfies ScopedTapestryCacheIdentity;
  const vector = buildCanonicalJsonVector(identity);
  return {
    identity,
    canonicalization: vector.canonicalization,
    lookupFingerprint: vector.sha256 as ScopedTapestryCacheFingerprint,
  };
}

export type ScopedTapestryReadResult =
  | {
      status: 'available';
      tiles: TileEnvelope[];
      cacheLookup: ScopedTapestryCacheLookup;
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
    const verified = verifyReceiptBundleTapestry(
      manifest,
      receipt,
      request.scope
    );
    if (!verified) return unavailableQueryResponse();
    const { bundle, manifestCid } = verified;
    const required = [manifestCid, ...bundle.closureCids];
    if (!hasAllMemberDecisions(required, request, owner))
      return unavailableQueryResponse();
    const cacheLookup = buildScopedTapestryCacheLookup(owner, manifestCid);
    if (
      !cacheLookup ||
      !store.has(manifestCid) ||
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
    return {
      status: 'available',
      tiles: structuredClone(tiles),
      cacheLookup,
    };
  } catch {
    return unavailableQueryResponse();
  }
}
