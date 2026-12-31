import { describe, expect, it } from 'vitest';
import { verifyTileIntegrity, type TileEnvelope } from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  createPromotionTransition,
  createPromotionTransitionRefusal,
  verifyReceiptBundle,
} from '@entif-ai/rosetta-receipts';
import { RightsError } from '@entif-ai/rosetta-store';
import {
  allowedScope,
  deniedScope,
  rawText,
  sha256,
  composeFixture,
  fixtureStore,
} from './text-core-first-composed.fixture.js';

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
