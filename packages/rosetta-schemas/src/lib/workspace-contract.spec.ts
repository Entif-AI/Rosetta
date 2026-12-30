import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inspectWorkspaceBootstrapContract } from './workspace-contract.js';

describe('workspace bootstrap contracts', () => {
  it('contains the required governance authorities and pack manifests', () => {
    const report = inspectWorkspaceBootstrapContract(process.cwd());
    expect(report.files.filter((file) => !file.present)).toEqual([]);
  });
  it('declares the expected pack identifiers', () => {
    const report = inspectWorkspaceBootstrapContract(process.cwd());
    expect(
      report.packs.filter((pack) => pack.actualId !== pack.expectedId)
    ).toEqual([]);
    expect(report.ok).toBe(true);
  });
  it('reports missing files, malformed manifests and incorrect pack IDs deterministically', () => {
    const root = mkdtempSync(join(tmpdir(), 'rosetta-workspace-contract-'));
    try {
      mkdirSync(join(root, 'packs/rrp'), { recursive: true });
      mkdirSync(join(root, 'packs/stdpack-source-substrate'), {
        recursive: true,
      });
      writeFileSync(join(root, 'packs/rrp/pack.json'), '{"id":"wrong"}');
      writeFileSync(
        join(root, 'packs/stdpack-source-substrate/pack.json'),
        '{bad'
      );
      const report = inspectWorkspaceBootstrapContract(root);
      expect(report.ok).toBe(false);
      expect(report.errors).toContainEqual({
        path: 'docs/governance/AUTHORITY_STACK.md',
        code: 'required-file-missing',
      });
      expect(report.errors).toContainEqual({
        path: 'packs/rrp/pack.json',
        code: 'manifest-id-mismatch',
      });
      expect(report.errors).toContainEqual({
        path: 'packs/stdpack-source-substrate/pack.json',
        code: 'manifest-unreadable-or-invalid-json',
      });
      expect(report).toEqual(inspectWorkspaceBootstrapContract(root));
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});
