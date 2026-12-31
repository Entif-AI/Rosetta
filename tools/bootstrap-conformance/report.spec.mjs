import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runBootstrapConformanceReport, cli } from './report.mjs';

const row = (report, id) => report.rows.find((r) => r.id === id);
describe('first four-row bootstrap conformance report', () => {
  it('replays the current actual four-row evidence and retains exact source ownership', async () => {
    const a = await runBootstrapConformanceReport();
    const b = await runBootstrapConformanceReport();
    expect(a).toEqual(b);
    expect(a.allRowsPass).toBe(true);
    expect(a.rows.map((r) => [r.id, r.status])).toEqual([
      ['workspace-root', 'pass'],
      ['pack-root-integrity', 'pass'],
      ['schema-conformance', 'pass'],
      ['guarded-bootstrap-proof', 'pass'],
    ]);
    expect(row(a, 'workspace-root').observed.files.length).toBeGreaterThan(0);
    expect(row(a, 'pack-root-integrity').observed.packs.length).toBeGreaterThan(
      0
    );
    expect(row(a, 'schema-conformance').observed.summary).toEqual({
      conforms: 10,
      violations: 0,
    });
    expect(row(a, 'schema-conformance').observed.shapeGraphCid).toMatch(
      /^cidv1-sha256-/
    );
    const g = row(a, 'guarded-bootstrap-proof').observed;
    expect(g.steps.map((s) => s.id)).toEqual([
      'canonicalize-input',
      'compute-cid',
      'guard-decision',
      'execute-builtin-echo',
      'mint-observation',
      'emit-receipt',
      'compile-closure',
      'verify-chain',
    ]);
    expect(g.steps.every((s) => s.status === 'pass' && s.artifactCid)).toBe(
      true
    );
    expect(g.receiptClaimVerdicts[0].verdict).toBe('pass');
    expect(g.receiptBundleVerification.ok).toBe(true);
    expect(g.closureArtifact.exists).toBe(true);
    expect(a.ownership.independentReleasePolicy).toEqual([43, 790, 680]);
  }, 15_000); // Includes cold owner-source loading under concurrent governance verification (#1943).
  it('keeps an actual missing required closure member blocked despite the emitted pass receipt claim', async () => {
    const r = await runBootstrapConformanceReport({
      scenario: 'missing-policy',
    });
    expect(r.allRowsPass).toBe(false);
    expect(r.rows.slice(0, 3).every((r) => r.status === 'pass')).toBe(true);
    const g = row(r, 'guarded-bootstrap-proof');
    expect(g.status).toBe('blocked');
    expect(g.observed.processStatus).toBe('block');
    expect(g.observed.processVerdict).toBe('block');
    expect(g.observed.receiptClaimVerdicts[0].verdict).toBe('pass');
    expect(g.observed.steps.find((s) => s.id === 'emit-receipt').status).toBe(
      'pass'
    );
    expect(g.observed.steps.at(-1).status).toBe('block');
    expect(g.observed.receiptBundleVerification.ok).toBe(false);
    expect(g.observed.receiptBundleVerification.errors.join(' ')).toMatch(
      /Missing closure member/
    );
    expect(g.observed.closureArtifact.exists).toBe(true);
    expect(
      await runBootstrapConformanceReport({ scenario: 'missing-policy' })
    ).toEqual(r);
  });
  it('distinguishes denied and failed process from an absent receipt or closure', async () => {
    const deny = row(
      await runBootstrapConformanceReport({ scenario: 'deny' }),
      'guarded-bootstrap-proof'
    );
    const fail = row(
      await runBootstrapConformanceReport({ scenario: 'fail' }),
      'guarded-bootstrap-proof'
    );
    expect([
      deny.status,
      deny.observed.processStatus,
      fail.status,
      fail.observed.processStatus,
    ]).toEqual(['blocked', 'deny', 'fail', 'fail']);
    for (const g of [deny, fail]) {
      expect(g.observed.receiptCid).toBeNull();
      expect(g.observed.receiptClaimVerdicts).toEqual([]);
      expect(g.observed.closureArtifact.exists).toBe(false);
    }
  });
  it('does not let workspace/pack evidence absence erase the separate schema and guard rows', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'rosetta-harness-empty-'));
    try {
      const r = await runBootstrapConformanceReport({ workspaceRoot: root });
      expect(r.allRowsPass).toBe(false);
      expect(row(r, 'workspace-root').status).toBe('fail');
      expect(row(r, 'workspace-root').errors.length).toBeGreaterThan(0);
      expect(['fail', 'blocked', 'error']).toContain(
        row(r, 'pack-root-integrity').status
      );
      expect(row(r, 'schema-conformance').status).toBe('pass');
      expect(row(r, 'guarded-bootstrap-proof').status).toBe('pass');
      expect(JSON.stringify(r)).not.toContain(root);
    } finally {
      rmSync(root, { recursive: true });
    }
  });
  it('returns bounded CLI exit codes and JSON without claiming certification', async () => {
    let output;
    let failure;
    expect(
      await cli([], { log: (x) => (output = x), error: (x) => (failure = x) })
    ).toBe(0);
    expect(JSON.parse(output).allRowsPass).toBe(true);
    expect(
      await cli(['--scenario=missing-policy'], {
        log: (x) => (output = x),
        error: (x) => (failure = x),
      })
    ).toBe(1);
    expect(JSON.parse(output).allRowsPass).toBe(false);
    expect(
      await cli(['--scenario=unknown'], {
        log: (x) => (output = x),
        error: (x) => (failure = x),
      })
    ).toBe(2);
    expect(failure).toMatch(/Unsupported/);
  });
});
