import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// One owner for the existing workspace-contract test and its consumed proof.
const requiredFiles = [
  'docs/governance/AUTHORITY_STACK.md',
  'docs/governance/REPO_SHAPE_AND_CONSTRAINTS.md',
  'docs/governance/DONOR_FIT_MAP.md',
  'docs/governance/SERVICE_INVENTORY.md',
  'docs/governance/UPSTREAM_AND_BACKUP_PLAN.md',
  'docs/governance/PUBLIC_COMMONS_AND_PRIVATE_OPERATION_BOUNDARY.md',
  'docs/governance/AUTHORITY_CLOSURE_AND_REQUIREMENTS_TRACEABILITY.md',
  'docs/packs/PACK_SUITE_INDEX.md',
  'packs/rrp/pack.json',
  'packs/stdpack-source-substrate/pack.json',
  'packs/vocabpack-source-taxonomy/pack.json',
] as const;
const expectedPacks = [
  ['packs/rrp/pack.json', 'rrp'],
  ['packs/stdpack-source-substrate/pack.json', 'stdpack-source-substrate'],
  ['packs/vocabpack-source-taxonomy/pack.json', 'vocabpack-source-taxonomy'],
] as const;

export function inspectWorkspaceBootstrapContract(root: string) {
  const files = requiredFiles.map((path) => ({
    path,
    present: existsSync(resolve(root, path)),
  }));
  const packs = expectedPacks.map(([path, expectedId]) => {
    let actualId: string | null = null;
    let error: string | null = null;
    try {
      const value: unknown = JSON.parse(
        readFileSync(resolve(root, path), 'utf8')
      );
      if (
        value &&
        typeof value === 'object' &&
        'id' in value &&
        typeof value.id === 'string'
      )
        actualId = value.id;
      if (actualId !== expectedId) error = 'manifest-id-mismatch';
    } catch {
      error = 'manifest-unreadable-or-invalid-json';
    }
    return { path, expectedId, actualId, error };
  });
  const errors = [
    ...files
      .filter((file) => !file.present)
      .map((file) => ({ path: file.path, code: 'required-file-missing' })),
    ...packs
      .filter((pack) => pack.error !== null)
      .map((pack) => ({ path: pack.path, code: pack.error })),
  ];
  return { files, packs, errors, ok: errors.length === 0 };
}
