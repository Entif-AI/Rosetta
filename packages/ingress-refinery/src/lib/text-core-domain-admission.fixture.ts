packages/ingress-refinery/src/lib/text-core-domain-admission.fixture.ts[2K[1Gimport {
  compareDomainRefs,
  validateDomainRef,
  type DomainRefInput,
} from '@entif-ai/rosetta-schemas';
// The trusted side of this synthetic fixture receives its decisions independently
// from its owner. These structures are local test inputs, not a public Profile,
// a decision producer, credential, or operational authority resolver.
export interface FixtureReadRequest {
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

export interface FixtureMemberDecision {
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

export interface FixtureOwnerSnapshot extends FixtureReadRequest {
  receiptCid: string;
  policyRef: string;
  memberDecisions: FixtureMemberDecision[];
}

/** Existing #11 synthetic owner request equality, not an authority issuer. */
export function matchesOwnerRequest(
  request: FixtureReadRequest,
  owner: FixtureOwnerSnapshot
): boolean {
  return !(
    request.manifestCid !== owner.manifestCid ||
    request.consumerRef !== owner.consumerRef ||
    request.taskRef !== owner.taskRef ||
    request.purposeRef !== owner.purposeRef ||
    request.scope !== owner.scope ||
    request.rightsDomainRef !== owner.rightsDomainRef ||
    request.policyVersion !== owner.policyVersion ||
    request.sourceBundleHash !== owner.sourceBundleHash ||
    request.semanticIntent !== owner.semanticIntent ||
    !validateDomainRef(request.domain).ok ||
    !validateDomainRef(owner.domain).ok ||
    !compareDomainRefs(owner.domain, request.domain).ok ||
    // This one immutable fixture has an exact owner-declared resource
    // domain, not an arbitrary authorization ceiling. Reuse requires the
    // matching classification, required labels, tenant and route; reverse
    // comparison prevents dropping a restriction. #711 itself is unchanged.
    !compareDomainRefs(request.domain, owner.domain).ok
  );
}

/** The existing complete exact owner member decision preflight. */
export function hasAllMemberDecisions(
  required: string[],
  request: FixtureReadRequest,
  owner: FixtureOwnerSnapshot
): boolean {
  const decisions = new Map(
    owner.memberDecisions.map((decision) => [decision.memberCid, decision])
  );
  return !(
    decisions.size !== owner.memberDecisions.length ||
    decisions.size !== required.length ||
    !required.every((cid) => {
      const decision = decisions.get(cid);
      return (
        decision?.allowed === true &&
        decision.decisionRef.trim().length > 0 &&
        decision.consumerRef === request.consumerRef &&
        decision.taskRef === request.taskRef &&
        decision.purposeRef === request.purposeRef &&
        decision.scope === request.scope &&
        decision.rightsDomainRef === owner.rightsDomainRef &&
        decision.policyRef === owner.policyRef
      );
    })
  );
}
