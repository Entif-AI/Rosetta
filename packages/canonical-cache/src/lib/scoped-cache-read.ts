import { verifyTileIntegrity, type TileEnvelope } from '@entif-ai/rosetta-tile';
import type { CanonicalArtifact } from '@entif-ai/source-refinement';
import {
  compareDomainRefs,
  validateDomainRef,
  type DomainRefInput,
} from '@entif-ai/rosetta-schemas';

/** Trusted cache-owner implementation input, not a public authority Profile. */
export interface ScopedCacheReadRequest {
  artifactCid: string;
  consumerRef: string;
  taskRef: string;
  purposeRef: string;
  scope: string;
  domain: DomainRefInput;
  rightsRef: string;
  policyRef: string;
}

/** Supplied by the current authority owner, never derived from cached content. */
export interface CurrentOwnerCacheRead extends ScopedCacheReadRequest {
  allowed: boolean;
  decisionRef: string;
}

const fields = [
  'artifactCid',
  'consumerRef',
  'taskRef',
  'purposeRef',
  'scope',
  'rightsRef',
  'policyRef',
] as const;

/** Exact admitted cache-domain reuse. This composes existing #711 comparison;
 * it does not evaluate or authenticate rights or create a decision from a key.
 */
export function hasCurrentScopedRead(
  request: ScopedCacheReadRequest,
  current: CurrentOwnerCacheRead
): boolean {
  try {
    return (
      current.allowed === true &&
      typeof current.decisionRef === 'string' &&
      current.decisionRef.trim().length > 0 &&
      fields.every(
        (field) =>
          typeof request[field] === 'string' &&
          request[field].trim().length > 0 &&
          request[field] === current[field]
      ) &&
      validateDomainRef(request.domain).ok &&
      validateDomainRef(current.domain).ok &&
      compareDomainRefs(current.domain, request.domain).ok &&
      compareDomainRefs(request.domain, current.domain).ok
    );
  } catch {
    return false;
  }
}

export function hasStoredArtifactScope(
  artifact: TileEnvelope<CanonicalArtifact>,
  scope: string
): boolean {
  return (
    Array.isArray(artifact.payload.rightsScopes) &&
    artifact.payload.rightsScopes.every((value) => typeof value === 'string') &&
    artifact.payload.rightsScopes.some(
      (value) => value === 'public' || value === scope
    )
  );
}

/** The trusted read boundary preserves existing direct-store public-or-exact
 * scope posture and checks the returned canonical identity, never a self-grant.
 */
export function scopedArtifactResult(
  artifact: TileEnvelope<CanonicalArtifact> | undefined,
  request: ScopedCacheReadRequest
): TileEnvelope<CanonicalArtifact> | undefined {
  try {
    if (
      !artifact ||
      artifact.kind !== 'source.canonical_artifact' ||
      artifact.cid !== request.artifactCid ||
      !verifyTileIntegrity(artifact).ok ||
      !hasStoredArtifactScope(artifact, request.scope)
    )
      return undefined;
    return structuredClone(artifact);
  } catch {
    return undefined;
  }
}
