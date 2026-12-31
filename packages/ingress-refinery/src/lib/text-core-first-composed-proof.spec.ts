import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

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
