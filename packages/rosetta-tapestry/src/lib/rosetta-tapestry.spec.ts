import { describe, expect, it } from 'vitest';
import { verifyTileIntegrity } from '@entif-ai/rosetta-core';

import { compileReceiptBundleTapestry } from './rosetta-tapestry.js';

describe('rosetta-tapestry', () => {
  it('compiles receipt-bundle closure into a tapestry tile', () => {
    const tapestry = compileReceiptBundleTapestry('receipt-1', ['subject-1'], ['evidence-1'], ['policy-1']);

    expect(tapestry.kind).toBe('rosetta.tapestry');
    expect(tapestry.payload.totalTokens).toBeGreaterThan(0);
  });

  it('captures an independent deterministic receipt-bundle representation', () => {
    const subjects = ['subject-b', 'subject-a'];
    const evidence = ['evidence-b', 'evidence-a'];
    const policies = ['policy-a', 'policy-b'];
    const tapestry = compileReceiptBundleTapestry('receipt-1', subjects, evidence, policies, 'fixture-scope');
    const identical = compileReceiptBundleTapestry(
      'receipt-1', [...subjects], [...evidence], [...policies], 'fixture-scope'
    );

    expect(tapestry.payload).toEqual({
      dynamicTail: ['evidence-b', 'evidence-a', 'policy-a', 'policy-b'],
      receiptCid: 'receipt-1',
      requiredScope: 'fixture-scope',
      stablePrefix: ['subject-b', 'subject-a'],
      subjectCids: ['subject-b', 'subject-a'],
      tapestries: ['receipt-1'],
      tenant: 'bootstrap',
      totalTokens: 36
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
      compileReceiptBundleTapestry('receipt-1', subjects, evidence, policies, 'fixture-scope').cid
    ).not.toBe(tapestry.cid);
  });
});
