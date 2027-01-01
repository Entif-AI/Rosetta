packages/ingress-refinery/src/lib/text-core-domain-inputs.fixture.ts[2K[1Gimport {
  allowedScope,
  sha256,
  type Fixture,
} from './text-core-first-composed.fixture.js';
import type {
  FixtureOwnerSnapshot,
  FixtureReadRequest,
} from './text-core-domain-admission.fixture.js';

export function fixtureReadRequest(fixture: Fixture): FixtureReadRequest {
  return {
    manifestCid: fixture.tapestry.cid,
    consumerRef: 'urn:fixture:consumer:alpha',
    taskRef: 'urn:fixture:task:text-core',
    purposeRef: 'urn:fixture:purpose:inspect-source',
    scope: allowedScope,
    rightsDomainRef: 'urn:fixture:domain:alpha-inspect-source',
    domain: {
      tenantId: 'fixture-alpha',
      classification: 'internal',
      abacLabels: [
        { key: 'project', value: 'text-core' },
        { key: 'dataset', value: 'synthetic' },
      ],
      vendorRoute: 'fixture-offline',
    },
    policyVersion: 'fixture-policy-v1',
    // A fixture oracle over the exact source member references only; this
    // is not a new source-bundle canonicalization or a rights grant.
    sourceBundleHash: sha256(
      JSON.stringify(fixture.sourceTiles.map((tile) => tile.cid))
    ),
    semanticIntent: 'inspect-source',
  };
}

export function fixtureOwnerSnapshot(fixture: Fixture): FixtureOwnerSnapshot {
  const owner = fixtureReadRequest(fixture);
  return {
    ...owner,
    receiptCid: fixture.promotion.receipt.cid,
    policyRef: fixture.policy.cid,
    memberDecisions: fixture.requested.map((memberCid, index) => ({
      memberCid,
      decisionRef: 'urn:fixture:owner-decision:' + index,
      allowed: true,
      consumerRef: owner.consumerRef,
      taskRef: owner.taskRef,
      purposeRef: owner.purposeRef,
      scope: owner.scope,
      rightsDomainRef: owner.rightsDomainRef,
      policyRef: fixture.policy.cid,
    })),
  };
}
