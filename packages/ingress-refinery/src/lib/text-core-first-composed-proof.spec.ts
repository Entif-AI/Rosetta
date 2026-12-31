import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

import {
  createAction,
  createEvaluation,
  createPolicy,
  createRun,
  verifyTileIntegrity,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  createLifecycleReceipt,
  createPromotionGenesis,
  createPromotionTransition,
  createPromotionTransitionRefusal,
  verifyReceiptBundle,
} from '@entif-ai/rosetta-receipts';
import {
  buildCompoundCacheKey,
  compareDomainRefs,
  normalizeDomainRef,
  unavailableQueryResponse,
  validateDomainRef,
  type CompoundCacheKeyInput,
  type DomainRefInput,
} from '@entif-ai/rosetta-schemas';
import { InMemoryTileStore, RightsError } from '@entif-ai/rosetta-store';
import { compileReceiptBundleTapestry } from '@entif-ai/rosetta-tapestry';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
} from '@entif-ai/source-substrate';

import { refineTextToObservationArtifacts } from './ingress-refinery.js';

// The scopes and policy are synthetic fixture data, not operational grants.
const allowedScope = 'tenant:fixture-alpha';
const deniedScope = 'tenant:fixture-beta';
const rawText = 'Alpha β. Source text.';
const sha256 = (bytes: string | Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');

function composeFixture() {
  const record = createSourceRecordTile({
    sourceSystemId: 'fixture.local',
    recordLocalId: 'text-core-first-proof',
    stableLocators: ['local://fixture/text-core-first-proof'],
    recordType: 'text',
    publicationStatus: 'fixture',
    metadataBlob: { title: 'Synthetic source fixture' },
  });
  const manifestation = createSourceManifestationTile(
    {
      sourceRecordCid: record.cid,
      manifestationId: 'text-core-first-proof-v1',
      manifestationKind: 'text',
      mediaType: 'text/plain',
      byteHashes: { sha256: sha256(rawText) },
      accessRequirements: [allowedScope],
      structureProfile: 'text/plain@v1',
    },
    [record.cid]
  );
  const policy = createPolicy(
    'Synthetic Text-Core fixture policy',
    'allow',
    [{ field: 'scope', operator: 'eq', value: allowedScope }],
    ['fixture.text-core']
  );
  const refined = refineTextToObservationArtifacts(
    record,
    manifestation,
    rawText,
    [policy.cid]
  );
  const extract = refined.derivedArtifacts.find(
    (item) => item.payload.derivationKind === 'extract'
  );
  if (!extract) throw new Error('Existing refinery did not emit an extract.');
  const sourceTiles: TileEnvelope[] = [
    record,
    manifestation,
    refined.fetchReceipt,
    refined.normalizationReceipt,
    refined.evaluationReceipt,
    refined.trustMatrix,
    refined.canonicalArtifact,
    refined.observation,
    refined.transformReceipt,
    extract,
  ];
  const originalSource = structuredClone(sourceTiles);

  const run = createRun('Synthetic Text-Core source proof');
  const step = createAction(run.cid, 'Inspect exact derived source extract');
  const check = createEvaluation('Fixture source and lineage check', 'pass', [
    step.cid,
    extract.cid,
    refined.observation.cid,
  ]);
  const lifecycleReceipt = createLifecycleReceipt({
    run,
    step,
    artifacts: [extract],
    check,
    policies: [policy],
    outcome: 'pass',
    statement: 'Scoped source-extract fixture check completed.',
  });
  const prior = createPromotionGenesis(extract, 'active');
  const promotionInput = {
    subject: extract,
    priorStateTile: prior,
    kind: 'promote' as const,
    evidenceRefs: [
      ...sourceTiles.filter((item) => item.cid !== extract.cid),
      run,
      step,
      check,
      lifecycleReceipt,
    ],
    policies: [policy],
  };
  const promotion = createPromotionTransition(promotionInput);
  if ('block' in promotion) throw new Error(promotion.reason);
  const bundle = buildReceiptBundle(promotion.receipt);
  const tapestry = compileReceiptBundleTapestry(
    bundle.receiptCid,
    bundle.subjectCids,
    bundle.evidenceCids,
    bundle.policyCids,
    allowedScope
  );
  const tiles: TileEnvelope[] = [
    ...sourceTiles,
    run,
    step,
    check,
    lifecycleReceipt,
    prior,
    policy,
    promotion.nextStateTile,
    promotion.receipt,
    tapestry,
  ];
  // This is an explicit read of the existing emitted manifest references.
  const requested = [
    tapestry.cid,
    ...tapestry.payload.tapestries,
    ...tapestry.payload.stablePrefix,
    ...tapestry.payload.dynamicTail,
  ];
  return {
    record,
    manifestation,
    refined,
    extract,
    sourceTiles,
    originalSource,
    run,
    step,
    check,
    policy,
    lifecycleReceipt,
    prior,
    promotionInput,
    promotion,
    bundle,
    tapestry,
    tiles,
    requested,
  };
}

type Fixture = ReturnType<typeof composeFixture>;

function fixtureStore(
  fixture: Fixture,
  options: { missingCid?: string; deniedCid?: string } = {}
): InMemoryTileStore {
  const store = new InMemoryTileStore();
  for (const tile of fixture.tiles) {
    if (tile.cid !== options.missingCid) {
      store.put(tile, [
        tile.cid === options.deniedCid ? deniedScope : allowedScope,
      ]);
    }
  }
  return store;
}

describe('TC-006 first composed one-scope Text-Core proof', () => {
  it('preserves exact source bytes and promotes, packages and retrieves the same receipted extract', () => {
    const fixture = composeFixture();
    const {
      record,
      manifestation,
      refined,
      extract,
      promotion,
      bundle,
      tapestry,
    } = fixture;
    const store = fixtureStore(fixture);
    expect(fixture.sourceTiles).toEqual(fixture.originalSource);
    expect(fixture.tiles.every((tile) => verifyTileIntegrity(tile).ok)).toBe(
      true
    );
    const span = extract.payload.sourceSpans[0];
    const bytes = new TextEncoder().encode(rawText);
    expect(span).toEqual({
      startOffset: 0,
      endOffset: bytes.length,
      sourceRecordCid: record.cid,
      sourceManifestationCid: manifestation.cid,
      textHash: sha256(bytes),
    });
    expect(
      new TextDecoder().decode(bytes.slice(span.startOffset, span.endOffset))
    ).toBe(rawText);
    expect(manifestation.payload.byteHashes.sha256).toBe(span.textHash);
    expect(refined.canonicalArtifact.payload.byteHash).toBe(span.textHash);
    expect(refined.canonicalArtifact.payload.rightsScopes).toEqual([
      allowedScope,
    ]);
    expect(refined.observation.payload.sourceSpans).toEqual([span]);
    expect(extract.payload.sourceObservationCid).toBe(refined.observation.cid);
    expect(extract.parents).toContain(refined.observation.cid);
    expect(refined.observation.parents).toEqual(
      expect.arrayContaining([
        record.cid,
        manifestation.cid,
        refined.canonicalArtifact.cid,
      ])
    );
    expect(refined.canonicalArtifact.payload.provenanceRefs).toEqual({
      fetchReceiptCid: refined.fetchReceipt.cid,
      normalizationReceiptCid: refined.normalizationReceipt.cid,
      evaluationReceiptCid: refined.evaluationReceipt.cid,
    });
    expect(refined.transformReceipt.payload.claims[0].evidence).toEqual([
      { cid: manifestation.cid, span: 'bytes:0-' + bytes.length },
      { cid: refined.canonicalArtifact.cid },
    ]);
    expect(verifyReceiptBundle(refined.transformReceiptBundle, store).ok).toBe(
      true
    );
    expect(
      verifyReceiptBundle(buildReceiptBundle(fixture.lifecycleReceipt), store)
        .ok
    ).toBe(true);
    expect(promotion.nextState).toBe('promoted');
    expect(promotion.nextStateTile.payload).toMatchObject({
      subjectCid: extract.cid,
      state: 'promoted',
      previousStateCid: fixture.prior.cid,
    });
    const lifecycle = fixture.lifecycleReceipt.payload;
    expect(lifecycle.subjects).toEqual([
      { cid: fixture.run.cid, role: 'rrp:subject.session' },
      { cid: fixture.step.cid, role: 'rrp:subject.step' },
      { cid: extract.cid, role: 'rrp:subject.artifact' },
    ]);
    expect(lifecycle.policyRefs).toEqual([fixture.policy.cid]);
    expect(lifecycle.claims).toEqual([
      {
        claimType: 'rrp:lifecycle.pass',
        evidence: [{ cid: fixture.check.cid }],
        statement: 'Scoped source-extract fixture check completed.',
        verdict: 'pass',
      },
    ]);
    const expectedSubjects = [extract.cid, promotion.nextStateTile.cid];
    const expectedEvidence = [
      fixture.prior,
      ...fixture.promotionInput.evidenceRefs,
    ];
    const expectedPolicies = fixture.promotionInput.policies.map(
      (tile) => tile.cid
    );
    expect(promotion.nextStateTile.parents).toEqual(
      [extract.cid, fixture.prior.cid].sort()
    );
    expect(promotion.receipt.payload.subjects).toEqual([
      { cid: extract.cid, role: 'rrp:promotion.subject' },
      { cid: promotion.nextStateTile.cid, role: 'rrp:promotion.next_state' },
    ]);
    expect(promotion.receipt.payload.claims).toEqual([
      {
        claimType: 'rrp:promotion.transition.promote',
        evidence: expectedEvidence.map((tile) => ({ cid: tile.cid })),
        statement:
          "Promotion transition 'promote' applied from 'active' to 'promoted'.",
        verdict: 'pass',
      },
    ]);
    expect(promotion.receipt.payload.policyRefs).toEqual(expectedPolicies);
    const expectedEvidenceCids = [
      ...new Set(expectedEvidence.map((tile) => tile.cid)),
    ];
    expect(bundle.receiptCid).toBe(promotion.receipt.cid);
    expect(bundle.subjectCids).toEqual(expectedSubjects);
    expect(bundle.evidenceCids).toEqual(expectedEvidenceCids);
    expect(bundle.policyCids).toEqual(expectedPolicies);
    expect(bundle.closureCids).toEqual([
      ...new Set([
        promotion.receipt.cid,
        ...expectedSubjects,
        ...expectedEvidenceCids,
        ...expectedPolicies,
      ]),
    ]);
    for (const { receipt, inputs } of [
      {
        receipt: fixture.lifecycleReceipt,
        inputs: [
          fixture.run,
          fixture.step,
          extract,
          fixture.check,
          fixture.policy,
        ],
      },
      {
        receipt: promotion.receipt,
        inputs: [
          extract,
          promotion.nextStateTile,
          ...expectedEvidence,
          ...fixture.promotionInput.policies,
        ],
      },
    ]) {
      expect(
        new Set(receipt.payload.digests.map((digest) => digest.cidRef))
      ).toEqual(new Set(inputs.map((tile) => tile.cid)));
      for (const digest of receipt.payload.digests) {
        const input = inputs.find((tile) => tile.cid === digest.cidRef);
        if (!input)
          throw new Error('Receipt digest does not bind a supplied Tile.');
        expect(digest.alg).toBe('sha256');
        expect(digest.digest).toBe(sha256(input.canonical));
      }
    }
    expect(verifyReceiptBundle(bundle, store)).toEqual({
      ok: true,
      errors: [],
    });
    expect(tapestry.payload).toMatchObject({
      receiptCid: bundle.receiptCid,
      subjectCids: bundle.subjectCids,
      stablePrefix: bundle.subjectCids,
      dynamicTail: [...bundle.evidenceCids, ...bundle.policyCids],
      tapestries: [bundle.receiptCid],
      requiredScope: allowedScope,
    });
    expect(new Set(fixture.requested.slice(1))).toEqual(
      new Set(bundle.closureCids)
    );
    const returned = store.resolveMany(fixture.requested, [allowedScope]);
    expect(returned.map((tile) => tile.cid)).toEqual(fixture.requested);
    expect(returned.find((tile) => tile.cid === extract.cid)).toEqual(extract);
    expect(returned.find((tile) => tile.cid === manifestation.cid)).toEqual(
      manifestation
    );
    const replay = composeFixture();
    expect(replay.tiles).toEqual(fixture.tiles);
    expect(replay.requested).toEqual(fixture.requested);
    expect(replay.tapestry).toEqual(tapestry);
    console.log(
      'TEXT_CORE_PROOF_ALLOWED ' +
        JSON.stringify({
          rawByteLength: bytes.length,
          rawHash: sha256(bytes),
          recordCid: record.cid,
          manifestationCid: manifestation.cid,
          canonicalCid: refined.canonicalArtifact.cid,
          observationCid: refined.observation.cid,
          extractCid: extract.cid,
          lifecycleReceiptCid: fixture.lifecycleReceipt.cid,
          promotionReceiptCid: promotion.receipt.cid,
          promotionStateCid: promotion.nextStateTile.cid,
          tapestryCid: tapestry.cid,
          closureMembers: bundle.closureCids.length,
          requestedCount: fixture.requested.length,
          returnedCount: returned.length,
          scope: allowedScope,
          completeFixtureSha256: sha256(JSON.stringify(fixture.tiles)),
          repeatExact: true,
        })
    );
  });

  it('retains existing hard promotion refusal evidence without a promoted state when policy backing is missing', () => {
    const fixture = composeFixture();
    const attempt = { ...fixture.promotionInput, policies: [] };
    const blocked = createPromotionTransition(attempt);
    expect(blocked).toMatchObject({ block: 'hard', kind: 'promote' });
    expect('nextStateTile' in blocked).toBe(false);
    if (!('block' in blocked)) throw new Error('Expected existing refusal.');
    const refusal = createPromotionTransitionRefusal(
      attempt,
      blocked.block,
      blocked.reason
    );
    expect(refusal.payload.claims[0].verdict).toBe('deny');
    expect(refusal.payload.subjects).toEqual([
      { cid: fixture.extract.cid, role: 'rrp:promotion.subject' },
    ]);
    expect(verifyTileIntegrity(refusal).ok).toBe(true);
    const store = fixtureStore(fixture);
    store.put(refusal, [allowedScope]);
    expect(verifyReceiptBundle(buildReceiptBundle(refusal), store).ok).toBe(
      true
    );
    console.log(
      'TEXT_CORE_PROOF_PROMOTION_REFUSAL ' +
        JSON.stringify({
          block: blocked.block,
          verdict: refusal.payload.claims[0].verdict,
          refusalReceiptCid: refusal.cid,
          promotedStateEmitted: false,
        })
    );
  });

  it('does not return content to a consumer without the explicit fixture scope', () => {
    const fixture = composeFixture();
    const store = fixtureStore(fixture);
    expect(verifyReceiptBundle(fixture.bundle, store).ok).toBe(true);
    expect(() => store.get(fixture.tapestry.cid, [deniedScope])).toThrow(
      RightsError
    );
    let returned: TileEnvelope[] | undefined;
    expect(() => {
      returned = store.resolveMany(fixture.requested, [deniedScope]);
    }).toThrow(RightsError);
    expect(returned).toBeUndefined();
    console.log(
      'TEXT_CORE_PROOF_DENIED_SCOPE ' +
        JSON.stringify({ membership: true, resultReturned: false })
    );
  });

  it('distinguishes present receipt membership from the right to retrieve every referenced member', () => {
    const fixture = composeFixture();
    const store = fixtureStore(fixture, {
      deniedCid: fixture.manifestation.cid,
    });
    expect(store.get(fixture.tapestry.cid, [allowedScope]).cid).toBe(
      fixture.tapestry.cid
    );
    expect(verifyReceiptBundle(fixture.bundle, store).ok).toBe(true);
    let returned: TileEnvelope[] | undefined;
    expect(() => {
      returned = store.resolveMany(fixture.requested, [allowedScope]);
    }).toThrow(RightsError);
    expect(returned).toBeUndefined();
    console.log(
      'TEXT_CORE_PROOF_MIXED_MEMBER ' +
        JSON.stringify({
          rootReadable: true,
          membership: true,
          resultReturned: false,
        })
    );
  });

  it('reports missing receipt membership and refuses the incomplete referenced result', () => {
    const fixture = composeFixture();
    const store = fixtureStore(fixture, {
      missingCid: fixture.refined.canonicalArtifact.cid,
    });
    expect(verifyReceiptBundle(fixture.bundle, store)).toEqual({
      ok: false,
      errors: [
        'Missing closure member: ' + fixture.refined.canonicalArtifact.cid,
      ],
    });
    let returned: TileEnvelope[] | undefined;
    expect(() => {
      returned = store.resolveMany(fixture.requested, [allowedScope]);
    }).toThrow(RightsError);
    expect(returned).toBeUndefined();
    console.log(
      'TEXT_CORE_PROOF_MISSING_MEMBER ' +
        JSON.stringify({
          membership: false,
          resultReturned: false,
          missingCid: fixture.refined.canonicalArtifact.cid,
        })
    );
  });
});


// The trusted side of this synthetic fixture receives its decisions independently
// from its owner. These structures are local test inputs, not a public Profile,
// a decision producer, credential, or operational authority resolver.
interface FixtureReadRequest {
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

interface FixtureMemberDecision {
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

interface FixtureOwnerSnapshot extends FixtureReadRequest {
  receiptCid: string;
  policyRef: string;
  memberDecisions: FixtureMemberDecision[];
}

function fixtureReadRequest(fixture: Fixture): FixtureReadRequest {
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
      abacLabels: [{ key: 'project', value: 'text-core' }],
      vendorRoute: 'fixture-offline',
    },
    policyVersion: 'fixture-policy-v1',
    // A fixture oracle over the exact source member references only; this
    // is not a new source-bundle canonicalization or a rights grant.
    sourceBundleHash: sha256(JSON.stringify(fixture.sourceTiles.map((tile) => tile.cid))),
    semanticIntent: 'inspect-source',
  };
}

function fixtureOwnerSnapshot(fixture: Fixture): FixtureOwnerSnapshot {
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

type FixtureReadResult =
  | { status: 'available'; tiles: TileEnvelope[]; cacheLookupKey: string }
  | ReturnType<typeof unavailableQueryResponse>;

/** Synthetic trusted-side composition of existing owner inputs and public
 *  primitives. The consumer sees only the returned fixture result, not the
 *  owner-side manifest, receipt, store, decisions, or internal errors.
 */
function readFixtureManifest(
  fixture: Pick<Fixture, 'tapestry' | 'promotion'>,
  store: InMemoryTileStore,
  request: FixtureReadRequest,
  owner: FixtureOwnerSnapshot
): FixtureReadResult {
  try {
    const manifest = fixture.tapestry;
    const receipt = fixture.promotion.receipt;
    if (
      request.manifestCid !== owner.manifestCid ||
      manifest.cid !== owner.manifestCid ||
      receipt.cid !== owner.receiptCid ||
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
      !compareDomainRefs(owner.domain, request.domain).ok
    ) {
      return unavailableQueryResponse();
    }
    if (
      manifest.kind !== 'rosetta.tapestry' ||
      receipt.kind !== 'rosetta.receipt' ||
      !verifyTileIntegrity(manifest).ok ||
      !verifyTileIntegrity(receipt).ok ||
      !receipt.payload.policyRefs.includes(owner.policyRef) ||
      manifest.payload.requiredScope !== request.scope
    ) {
      return unavailableQueryResponse();
    }
    const bundle = buildReceiptBundle(receipt);
    // Check each existing manifest role against the receipt, not merely a
    // self-consistent subset. A different CID never repairs the old manifest.
    const payload = manifest.payload;
    const same = (a: string[], b: string[]) =>
      a.length === b.length && a.every((cid, index) => cid === b[index]);
    if (
      payload.receiptCid !== bundle.receiptCid ||
      !same(payload.tapestries, [bundle.receiptCid]) ||
      !same(payload.subjectCids, bundle.subjectCids) ||
      !same(payload.stablePrefix, bundle.subjectCids) ||
      !same(payload.dynamicTail, [...bundle.evidenceCids, ...bundle.policyCids])
    ) {
      return unavailableQueryResponse();
    }
    const required = [manifest.cid, ...bundle.closureCids];
    const decisions = new Map(owner.memberDecisions.map((decision) => [decision.memberCid, decision]));
    if (
      decisions.size !== owner.memberDecisions.length ||
      decisions.size !== required.length ||
      !required.every((cid) => {
        const decision = decisions.get(cid);
        return decision?.allowed === true &&
          decision.decisionRef.trim().length > 0 &&
          decision.consumerRef === request.consumerRef &&
          decision.taskRef === request.taskRef &&
          decision.purposeRef === request.purposeRef &&
          decision.scope === request.scope &&
          decision.rightsDomainRef === owner.rightsDomainRef &&
          decision.policyRef === owner.policyRef;
      }) ||
      !store.has(manifest.cid) ||
      !verifyReceiptBundle(bundle, store).ok
    ) {
      return unavailableQueryResponse();
    }
    // Authorization input and membership are distinct. The existing store
    // still enforces its own rights at the actual retrieval boundary.
    const tiles = store.resolveMany(required, [request.scope]);
    if (
      tiles.length !== required.length ||
      !tiles.every((tile, index) => tile.cid === required[index] && verifyTileIntegrity(tile).ok)
    ) {
      return unavailableQueryResponse();
    }
    const cacheLookupKey = buildCompoundCacheKey({
      dataClassification: normalizeDomainRef(request.domain).classification,
      rightsDomain: request.rightsDomainRef,
      semanticIntent: request.semanticIntent,
      policyVersion: request.policyVersion,
      sourceBundleHash: request.sourceBundleHash,
    }).lookupKey;
    return { status: 'available', tiles, cacheLookupKey };
  } catch {
    // Existing internal store errors can contain a protected CID. No error,
    // count, partial result or metadata is included in the outward response.
    return unavailableQueryResponse();
  }
}

function assertUnavailable(result: FixtureReadResult): void {
  expect(result).toEqual(unavailableQueryResponse());
  expect(Object.keys(result)).toEqual(['status']);
  expect(JSON.stringify(result)).toBe('{"status":"unavailable"}');
}

function monitoredFixtureStore(fixture: Fixture, options: Parameters<typeof fixtureStore>[1] = {}) {
  const store = fixtureStore(fixture, options);
  const retrieve = vi.spyOn(store, 'resolveMany');
  const get = vi.spyOn(store, 'get');
  return { store, retrieve, get };
}

const noConsumerReads = (monitored: ReturnType<typeof monitoredFixtureStore>) => {
  expect(monitored.retrieve).not.toHaveBeenCalled();
  expect(monitored.get).not.toHaveBeenCalled();
};

describe('TC-006B complete immutable Tapestry preflight', () => {
  it('returns every original receipt-bound member only after separate explicit fixture-owner admission', () => {
    const fixture = composeFixture();
    const consumer = fixtureReadRequest(fixture);
    const owner = fixtureOwnerSnapshot(fixture);
    const monitored = monitoredFixtureStore(fixture);
    const result = readFixtureManifest(fixture, monitored.store, consumer, owner);
    if (result.status !== 'available') throw new Error('Expected the complete admitted fixture.');
    expect(result.tiles.map((tile) => tile.cid)).toEqual(fixture.requested);
    expect(result.tiles).toEqual(fixture.requested.map((cid) => fixture.tiles.find((tile) => tile.cid === cid)));
    expect(result.tiles).toHaveLength(19);
    expect(sha256(JSON.stringify(fixture.tiles))).toBe('a37b6c04f32eae396d4ac32cdabc566e19612cf7f441b434913dec891d7d032e');
    expect(monitored.retrieve).toHaveBeenCalledExactlyOnceWith(fixture.requested, [allowedScope]);
    expect(monitored.get).toHaveBeenCalledTimes(19);
    const expectedKey = buildCompoundCacheKey({
      dataClassification: 'internal', rightsDomain: owner.rightsDomainRef,
      semanticIntent: owner.semanticIntent, policyVersion: owner.policyVersion,
      sourceBundleHash: owner.sourceBundleHash,
    });
    expect(result.cacheLookupKey).toBe(expectedKey.lookupKey);
    const same = readFixtureManifest(fixture, monitored.store, consumer, owner);
    expect(same).toEqual(result);
    console.log('TEXT_CORE_DOMAIN_ALLOWED ' + JSON.stringify({
      closureMembers: 18, returnedCount: result.tiles.length,
      sameExactReplay: true, fixtureSha256: sha256(JSON.stringify(fixture.tiles)),
      sourceBundleHash: owner.sourceBundleHash,
    }));
  });

  const requestChanges: [string, (request: FixtureReadRequest) => FixtureReadRequest][] = [
    ['tenant', (r) => ({ ...r, domain: { ...r.domain, tenantId: 'fixture-beta' } })],
    ['classification', (r) => ({ ...r, domain: { ...r.domain, classification: 'restricted' } })],
    ['ABAC', (r) => ({ ...r, domain: { ...r.domain, abacLabels: [{ key: 'project', value: 'other' }] } })],
    ['vendor route', (r) => ({ ...r, domain: { ...r.domain, vendorRoute: 'fixture-other' } })],
    ['consumer', (r) => ({ ...r, consumerRef: 'urn:fixture:consumer:beta' })],
    ['task', (r) => ({ ...r, taskRef: 'urn:fixture:task:other' })],
    ['purpose', (r) => ({ ...r, purposeRef: 'urn:fixture:purpose:other' })],
    ['scope', (r) => ({ ...r, scope: deniedScope })],
    ['rights domain', (r) => ({ ...r, rightsDomainRef: 'urn:fixture:domain:other' })],
    ['policy version', (r) => ({ ...r, policyVersion: 'fixture-policy-v2' })],
    ['source bundle', (r) => ({ ...r, sourceBundleHash: sha256('different source bundle') })],
    ['semantic intent', (r) => ({ ...r, semanticIntent: 'different-intent' })],
    ['manifest identity', (r) => ({ ...r, manifestCid: 'urn:fixture:not-the-manifest' })],
  ];
  it.each(requestChanges)('refuses independently changed %s before any consumer retrieval', (_name, change) => {
    const fixture = composeFixture();
    const monitored = monitoredFixtureStore(fixture);
    assertUnavailable(readFixtureManifest(fixture, monitored.store, change(fixtureReadRequest(fixture)), fixtureOwnerSnapshot(fixture)));
    noConsumerReads(monitored);
  });

  const decisionChanges: [string, (decisions: FixtureMemberDecision[], cid: string) => FixtureMemberDecision[]][] = [
    ['missing', (ds, cid) => ds.filter((d) => d.memberCid !== cid)],
    ['denied', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, allowed: false } : d)],
    ['ambiguous', (ds, cid) => [...ds, ...ds.filter((d) => d.memberCid === cid)]],
    ['missing attribution', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, decisionRef: '' } : d)],
    ['wrong consumer', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, consumerRef: 'urn:fixture:consumer:other' } : d)],
    ['wrong task', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, taskRef: 'urn:fixture:task:other' } : d)],
    ['wrong purpose', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, purposeRef: 'urn:fixture:purpose:other' } : d)],
    ['wrong scope', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, scope: deniedScope } : d)],
    ['wrong right domain', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, rightsDomainRef: 'urn:fixture:domain:other' } : d)],
    ['wrong policy binding', (ds, cid) => ds.map((d) => d.memberCid === cid ? { ...d, policyRef: 'urn:fixture:policy:wrong' } : d)],
  ];
  it.each(decisionChanges)('refuses %s member decision even when the root and receipt membership exist', (_name, change) => {
    const fixture = composeFixture();
    const owner = fixtureOwnerSnapshot(fixture);
    const monitored = monitoredFixtureStore(fixture);
    expect(monitored.store.has(fixture.tapestry.cid)).toBe(true);
    expect(verifyReceiptBundle(fixture.bundle, monitored.store).ok).toBe(true);
    assertUnavailable(readFixtureManifest(fixture, monitored.store, fixtureReadRequest(fixture), { ...owner, memberDecisions: change(owner.memberDecisions, fixture.manifestation.cid) }));
    noConsumerReads(monitored);
  });

  it('refuses a present root and inaccessible member under the actual per-Tile store even after a stale supplied decision', () => {
    const fixture = composeFixture();
    const monitored = monitoredFixtureStore(fixture, { deniedCid: fixture.manifestation.cid });
    expect(monitored.store.has(fixture.tapestry.cid)).toBe(true);
    expect(verifyReceiptBundle(fixture.bundle, monitored.store).ok).toBe(true);
    const result = readFixtureManifest(fixture, monitored.store, fixtureReadRequest(fixture), fixtureOwnerSnapshot(fixture));
    assertUnavailable(result);
    expect(monitored.retrieve).toHaveBeenCalledExactlyOnceWith(fixture.requested, [allowedScope]);
    expect(monitored.get).toHaveBeenCalledWith(fixture.manifestation.cid, [allowedScope]);
    console.log('TEXT_CORE_DOMAIN_STORE_REFUSAL ' + JSON.stringify({ rootPresent: true, membership: true, outward: result, actualStoreAttempt: true }));
  });

  it.each(['root', 'canonical member'] as const)('refuses missing %s before consumer retrieval with the identical outward disposition', (missing) => {
    const fixture = composeFixture();
    const monitored = monitoredFixtureStore(fixture, { missingCid: missing === 'root' ? fixture.tapestry.cid : fixture.refined.canonicalArtifact.cid });
    const result = readFixtureManifest(fixture, monitored.store, fixtureReadRequest(fixture), fixtureOwnerSnapshot(fixture));
    assertUnavailable(result);
    noConsumerReads(monitored);
    console.log('TEXT_CORE_DOMAIN_MISSING ' + JSON.stringify({ case: missing, outward: result, actualStoreAttempt: false }));
  });

  it('rejects integrity-altered and separately hashed incomplete manifests without reinterpreting their existing receipt', () => {
    const fixture = composeFixture();
    const altered = structuredClone(fixture.tapestry);
    altered.payload.dynamicTail.pop();
    const monitored = monitoredFixtureStore(fixture);
    assertUnavailable(readFixtureManifest({ ...fixture, tapestry: altered }, monitored.store, fixtureReadRequest(fixture), fixtureOwnerSnapshot(fixture)));
    const incomplete = compileReceiptBundleTapestry(fixture.bundle.receiptCid, fixture.bundle.subjectCids, fixture.bundle.evidenceCids.slice(1), fixture.bundle.policyCids, allowedScope);
    expect(verifyTileIntegrity(incomplete).ok).toBe(true);
    expect(incomplete.cid).not.toBe(fixture.tapestry.cid);
    monitored.store.put(incomplete, [allowedScope]);
    const owner = fixtureOwnerSnapshot(fixture);
    const request = { ...fixtureReadRequest(fixture), manifestCid: incomplete.cid };
    assertUnavailable(readFixtureManifest({ ...fixture, tapestry: incomplete }, monitored.store, request, {
      ...owner, manifestCid: incomplete.cid,
      memberDecisions: owner.memberDecisions.map((d) => d.memberCid === fixture.tapestry.cid ? { ...d, memberCid: incomplete.cid } : d),
    }));
    noConsumerReads(monitored);
  });

  it('reuses the existing compound lookup identity, with each changed dimension distinct; scope/purpose are admitted separately', () => {
    const fixture = composeFixture();
    const owner = fixtureOwnerSnapshot(fixture);
    const input: CompoundCacheKeyInput = {
      dataClassification: 'internal', rightsDomain: owner.rightsDomainRef, semanticIntent: owner.semanticIntent,
      policyVersion: owner.policyVersion, sourceBundleHash: owner.sourceBundleHash,
    };
    const base = buildCompoundCacheKey(input).lookupKey;
    const variants = [
      { ...input, dataClassification: 'restricted' },
      { ...input, rightsDomain: 'urn:fixture:domain:beta' },
      { ...input, semanticIntent: 'other-intent' },
      { ...input, policyVersion: 'fixture-policy-v2' },
      { ...input, sourceBundleHash: sha256('different source bundle') },
    ];
    expect(new Set([base, ...variants.map((variant) => buildCompoundCacheKey(variant).lookupKey)]).size).toBe(6);
    expect(buildCompoundCacheKey(input).lookupKey).toBe(base);
    const monitored = monitoredFixtureStore(fixture);
    assertUnavailable(readFixtureManifest(fixture, monitored.store, { ...fixtureReadRequest(fixture), purposeRef: 'urn:fixture:purpose:another' }, owner));
    noConsumerReads(monitored);
    console.log('TEXT_CORE_DOMAIN_CACHE_KEYS ' + JSON.stringify({ distinctLookupKeys: 6, replayExact: true, changedPurposeDeniedBeforeRead: true, cacheOperated: false }));
  });
});
