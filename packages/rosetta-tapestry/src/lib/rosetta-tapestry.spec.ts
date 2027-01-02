import { describe, expect, expectTypeOf, it } from 'vitest';
import type { CanonicalJsonVector } from '@entif-ai/rosetta-canon';
import {
  buildTile,
  verifyTileIntegrity,
  type TileEnvelope,
} from '@entif-ai/rosetta-core';
import {
  buildReceiptBundle,
  createReceipt,
  type ReceiptPayload,
} from '@entif-ai/rosetta-receipts';
import {
  validateReceiptBundleTapestry,
  type ScopedTapestryCacheIdentity,
  type ScopedTapestryCacheLookup,
} from './owner-scoped-tapestry.js';

import { compileReceiptBundleTapestry } from './rosetta-tapestry.js';

describe('rosetta-tapestry', () => {
  it('checks distinct verified and local identity roles at compile time', () => {
    type ManifestCid = ScopedTapestryCacheIdentity['manifestCid'];
    type LookupFingerprint = ScopedTapestryCacheLookup['lookupFingerprint'];
    expectTypeOf<ManifestCid>().toExtend<string>();
    expectTypeOf<LookupFingerprint>().toExtend<string>();
    expectTypeOf<TileEnvelope['cid']>().not.toExtend<ManifestCid>();
    expectTypeOf<CanonicalJsonVector['cid']>().not.toExtend<ManifestCid>();
    expectTypeOf<
      CanonicalJsonVector['sha256']
    >().not.toExtend<LookupFingerprint>();
    expectTypeOf<string>().not.toExtend<ManifestCid>();
    expectTypeOf<string>().not.toExtend<LookupFingerprint>();
    expectTypeOf<ManifestCid>().not.toExtend<LookupFingerprint>();
    expectTypeOf<LookupFingerprint>().not.toExtend<ManifestCid>();
  });

  it('compiles receipt-bundle closure into a tapestry tile', () => {
    const tapestry = compileReceiptBundleTapestry(
      'receipt-1',
      ['subject-1'],
      ['evidence-1'],
      ['policy-1']
    );

    expect(tapestry.kind).toBe('rosetta.tapestry');
    expect(tapestry.payload.totalTokens).toBeGreaterThan(0);
  });

  it('captures an independent deterministic receipt-bundle representation', () => {
    const subjects = ['subject-b', 'subject-a'];
    const evidence = ['evidence-b', 'evidence-a'];
    const policies = ['policy-a', 'policy-b'];
    const tapestry = compileReceiptBundleTapestry(
      'receipt-1',
      subjects,
      evidence,
      policies,
      'fixture-scope'
    );
    const identical = compileReceiptBundleTapestry(
      'receipt-1',
      [...subjects],
      [...evidence],
      [...policies],
      'fixture-scope'
    );

    expect(tapestry.payload).toEqual({
      dynamicTail: ['evidence-b', 'evidence-a', 'policy-a', 'policy-b'],
      receiptCid: 'receipt-1',
      requiredScope: 'fixture-scope',
      stablePrefix: ['subject-b', 'subject-a'],
      subjectCids: ['subject-b', 'subject-a'],
      tapestries: ['receipt-1'],
      tenant: 'bootstrap',
      totalTokens: 36,
    });
    expect(tapestry.canonical).toBe(identical.canonical);
    expect(tapestry.cid).toBe(identical.cid);
    expect(verifyTileIntegrity(tapestry).ok).toBe(true);

    subjects.splice(0, 1, 'subject-revised');
    evidence.push('evidence-later');
    policies.reverse();

    expect(verifyTileIntegrity(tapestry).ok).toBe(true);
    expect(tapestry.payload).toEqual(identical.payload);
    expect(
      compileReceiptBundleTapestry(
        'receipt-1',
        subjects,
        evidence,
        policies,
        'fixture-scope'
      ).cid
    ).not.toBe(tapestry.cid);
  });
});

describe('exact receipt compiler representation', () => {
  it('refuses validly hashed malformed receipt collections without inferring direct closure', () => {
    const receipt = createReceipt({
      receiptType: 'fixture.receipt',
      subjects: [{ cid: 'subject-1' }],
      claims: [
        {
          claimType: 'fixture',
          statement: 'bounded',
          verdict: 'pass',
          evidence: [{ cid: 'evidence-1' }],
        },
      ],
      policyRefs: ['policy-1'],
      digests: [],
    });
    const bundle = buildReceiptBundle(receipt);
    const manifest = compileReceiptBundleTapestry(
      receipt.cid,
      bundle.subjectCids,
      bundle.evidenceCids,
      bundle.policyCids,
      'scope'
    );
    expect(validateReceiptBundleTapestry(manifest, receipt, 'scope')).toEqual(
      bundle
    );
    for (const patch of [
      { digests: {} },
      { policyRefs: 'policy-1' },
      { claims: {} },
      { subjects: {} },
      { claims: [{ ...receipt.payload.claims[0], evidence: {} }] },
      { receiptType: '' },
    ]) {
      const malformed = buildTile(
        'rosetta.receipt',
        {
          ...receipt.payload,
          ...patch,
        } as unknown as ReceiptPayload,
        { pack: receipt.pack }
      );
      expect(verifyTileIntegrity(malformed).ok).toBe(true);
      // The compiler can still create a separately valid Tile from supplied
      // references, but the read-side receipt structural check must refuse it.
      let malformedBundle = bundle;
      try {
        malformedBundle = buildReceiptBundle(malformed);
      } catch {
        // Some invalid shape cannot be traversed at all. Still supply a valid
        // separately hashed manifest of the original reference lists.
      }
      const malformedManifest = compileReceiptBundleTapestry(
        malformed.cid,
        malformedBundle.subjectCids,
        malformedBundle.evidenceCids,
        malformedBundle.policyCids,
        'scope'
      );
      expect(verifyTileIntegrity(malformedManifest).ok).toBe(true);
      expect(
        validateReceiptBundleTapestry(malformedManifest, malformed, 'scope')
      ).toBeUndefined();
    }
  });
});
