import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { ExecutorContext } from '@nx/devkit';
import headersCheckExecutor from './executors/headers-check';
import {
  checkHeaders,
  parseHeadersConfig,
  readHeadersConfig,
} from './headers-check';

const cfg = () => ({
  schemaVersion: 1,
  requiredFields: [
    'Purpose Summary',
    'Rosetta Relevance',
    'Governing References',
  ],
  optionalFields: ['Implementation Notes'],
  maxHeaderSearchLines: 20,
  maxVisitedEntries: 100,
  rules: [{ id: 'pilot', globs: ['src/**/*.ts'], promoteOptionalFields: [] }],
  exemptions: [
    { glob: 'src/exempt.ts', reason: 'synthetic generated-file fixture' },
  ],
});
const header =
  '// Purpose Summary: Test artifact\n// Rosetta Relevance: Fixture coverage\n// Governing References: ROCK-3001, #160\n';
function fixture(files: Record<string, string>, run: (root: string) => void) {
  const root = mkdtempSync(join(tmpdir(), 'headers-check-'));
  try {
    for (const [name, text] of Object.entries(files)) {
      const p = join(root, name);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, text);
    }
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe('source-owned traceability header check', () => {
  it('runs the actual repository policy on the exact Core and extracted Tile pilot files', () => {
    const root = process.cwd();
    const result = checkHeaders(
      root,
      readHeadersConfig(root, 'docs/governance/TRACEABILITY_HEADERS.json')
    );
    expect(result.success).toBe(true);
    expect(result.scanned).toEqual([
      'packages/rosetta-core/src/lib/rosetta-core.ts',
      'packages/rosetta-tile/src/lib/rosetta-tile.ts',
    ]);
    expect(result.diagnostics).toEqual([]);
  });
  it('passes leading // and block headers, handles BOM/shebang/Python and records explicit exemptions', () => {
    const c = cfg();
    c.rules[0].globs.push('py/*.py');
    fixture(
      {
        'src/a.ts': header + 'export {};',
        'src/nested/b.ts':
          '/**\n * Purpose Summary: B\n * Rosetta Relevance: Core\n * Governing References: #160\n */\nexport {};',
        'src/exempt.ts': 'export {};',
        'py/p.py':
          '\uFEFF#!/usr/bin/env python\n# Purpose Summary: P\n# Rosetta Relevance: Source\n# Governing References: #160\n',
        'outside/not-checked.ts': 'broken',
      },
      (root) => {
        const result = checkHeaders(root, parseHeadersConfig(c));
        expect(result.success).toBe(true);
        expect(result.scanned).toEqual([
          'py/p.py',
          'src/a.ts',
          'src/nested/b.ts',
        ]);
        expect(result.exempted).toEqual([
          { path: 'src/exempt.ts', reason: 'synthetic generated-file fixture' },
        ]);
        expect(result.diagnostics).toEqual([]);
      }
    );
  });
  it('fails a missing, empty or duplicate field and never accepts labels inside code', () => {
    fixture(
      {
        'src/missing.ts':
          '// Purpose Summary: A\nexport const s = "Rosetta Relevance: not a header";\n// Governing References: #160',
        'src/malformed.ts':
          '// Purpose Summary:   \n// Rosetta Relevance: B\n// Governing References: #160\n// Governing References: #160\n',
      },
      (root) => {
        const result = checkHeaders(root, parseHeadersConfig(cfg()));
        expect(result.success).toBe(false);
        expect(result.diagnostics).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              path: 'src/missing.ts',
              field: 'Rosetta Relevance',
              code: 'missing-field',
            }),
            expect.objectContaining({
              path: 'src/missing.ts',
              field: 'Governing References',
              code: 'missing-field',
            }),
            expect.objectContaining({
              path: 'src/malformed.ts',
              field: 'Purpose Summary',
              code: 'malformed-field',
            }),
            expect.objectContaining({
              path: 'src/malformed.ts',
              field: 'Governing References',
              code: 'duplicate-field',
            }),
          ])
        );
      }
    );
  });
  it('promotes an optional field only through its rule and refuses field-name ambiguity', () => {
    const c = cfg();
    c.rules[0].promoteOptionalFields.push('Implementation Notes' as never);
    fixture({ 'src/a.ts': header }, (root) => {
      const result = checkHeaders(root, parseHeadersConfig(c));
      expect(result.diagnostics).toContainEqual(
        expect.objectContaining({
          path: 'src/a.ts',
          field: 'Implementation Notes',
          code: 'missing-field',
        })
      );
    });
    expect(() =>
      parseHeadersConfig({ ...cfg(), optionalFields: ['Purpose Summary'] })
    ).toThrow(/disjoint/);
    expect(() =>
      parseHeadersConfig({
        ...cfg(),
        rules: [
          {
            id: 'bad',
            globs: ['src/*.ts'],
            promoteOptionalFields: ['Unowned'],
          },
        ],
      })
    ).toThrow(/optional/);
  });
  it('rejects malformed config, traversal, ambiguous overlap and unmatched scope', () => {
    for (const pattern of [
      '../private/**',
      '/etc/*',
      'src\\*.ts',
      'src/[a].ts',
      'src/a**.ts',
    ]) {
      expect(() =>
        parseHeadersConfig({
          ...cfg(),
          rules: [{ id: 'bad', globs: [pattern], promoteOptionalFields: [] }],
        })
      ).toThrow();
    }
    expect(() =>
      parseHeadersConfig({
        ...cfg(),
        exemptions: [{ glob: 'src/a.ts', reason: '' }],
      })
    ).toThrow();
    fixture({ 'src/a.ts': header }, (root) => {
      const c = cfg();
      c.rules.push({
        id: 'overlap',
        globs: ['src/*.ts'],
        promoteOptionalFields: [],
      });
      expect(
        checkHeaders(root, parseHeadersConfig(c)).diagnostics
      ).toContainEqual(
        expect.objectContaining({ path: 'src/a.ts', code: 'overlapping-rules' })
      );
      const no = cfg();
      no.rules[0].globs = ['absent/*.ts'];
      expect(
        checkHeaders(root, parseHeadersConfig(no)).diagnostics
      ).toContainEqual(expect.objectContaining({ code: 'unmatched-rule' }));
    });
  });
  it('fails closed on selected symlinks and bounded traversal, without opening the target', () => {
    fixture({ 'outside/secret.ts': header, 'src/a.ts': header }, (root) => {
      symlinkSync(
        join(root, 'outside', 'secret.ts'),
        join(root, 'src', 'link.ts')
      );
      const result = checkHeaders(root, parseHeadersConfig(cfg()));
      expect(result.success).toBe(false);
      expect(result.diagnostics).toContainEqual(
        expect.objectContaining({ path: 'src/link.ts', code: 'unsafe-path' })
      );
      expect(result.scanned).not.toContain('src/link.ts');
      const c = cfg();
      c.maxVisitedEntries = 1;
      expect(
        checkHeaders(root, parseHeadersConfig(c)).diagnostics
      ).toContainEqual(expect.objectContaining({ code: 'scan-bound' }));
    });
  });
  it('does not descend non-recursive out-of-scope subtrees', () => {
    const c = cfg();
    c.rules[0].globs = ['src/*.ts'];
    fixture(
      {
        'src/a.ts': header,
        'src/sub/other.ts': 'no header',
        'outside/secret.ts': header,
      },
      (root) => {
        symlinkSync(
          join(root, 'outside', 'secret.ts'),
          join(root, 'src', 'sub', 'link.ts')
        );
        const result = checkHeaders(root, parseHeadersConfig(c));
        expect(result.success).toBe(true);
        expect(result.scanned).toEqual(['src/a.ts']);
      }
    );
  });
  it('rejects a policy JSON source larger than its explicit input budget', () => {
    const oversized = JSON.stringify(cfg()) + ' '.repeat(1024 * 1024);
    fixture({ 'policy.json': oversized }, (root) => {
      expect(() => readHeadersConfig(root, 'policy.json')).toThrow(
        /config.*byte bound/i
      );
    });
  });
  it('handles many wildcard segments without regex backtracking on a nonmatching filename', () => {
    const c = cfg();
    c.rules[0].globs = ['src/' + 'a*'.repeat(45) + 'b.ts'];
    fixture({ ['src/' + 'a'.repeat(100) + '.ts']: header }, (root) => {
      const result = checkHeaders(root, parseHeadersConfig(c));
      expect(result.success).toBe(false);
      expect(result.diagnostics).toContainEqual(
        expect.objectContaining({ code: 'unmatched-rule' })
      );
    });
  });
  it('the actual executor returns the same pass/fail result and JSON diagnostics', async () => {
    const root = mkdtempSync(join(tmpdir(), 'headers-executor-'));
    const output = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    try {
      mkdirSync(join(root, 'src'));
      writeFileSync(join(root, 'policy.json'), JSON.stringify(cfg()));
      writeFileSync(join(root, 'src', 'a.ts'), header);
      const context = { root } as ExecutorContext;
      const options = { configPath: 'policy.json', format: 'json' as const };
      expect(await headersCheckExecutor(options, context)).toEqual({
        success: true,
      });
      let report = JSON.parse(String(output.mock.calls.at(-1)?.[0]));
      expect(report.scanned).toEqual(['src/a.ts']);
      writeFileSync(join(root, 'src', 'a.ts'), 'export {};');
      expect(await headersCheckExecutor(options, context)).toEqual({
        success: false,
      });
      report = JSON.parse(String(output.mock.calls.at(-1)?.[0]));
      expect(report.diagnostics).toContainEqual(
        expect.objectContaining({ path: 'src/a.ts', code: 'missing-field' })
      );
    } finally {
      output.mockRestore();
      rmSync(root, { recursive: true, force: true });
    }
  });
  it('bounds header search depth and rejects malformed leading block rather than scanning program text', () => {
    const c = cfg();
    c.maxHeaderSearchLines = 3;
    fixture(
      {
        'src/deep.ts': '// intro\n// intro\n// intro\n' + header,
        'src/open.ts':
          '/* Purpose Summary: X\n * Rosetta Relevance: X\n * Governing References: #160',
      },
      (root) => {
        const r = checkHeaders(root, parseHeadersConfig(c));
        expect(r.success).toBe(false);
        expect(r.diagnostics).toContainEqual(
          expect.objectContaining({
            path: 'src/deep.ts',
            code: 'missing-field',
          })
        );
        expect(r.diagnostics).toContainEqual(
          expect.objectContaining({
            path: 'src/open.ts',
            code: 'malformed-comment',
          })
        );
      }
    );
  });
});
