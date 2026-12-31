import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cli, computePackId, validatePackGraph } from './validate-packs.mjs';

function pack(id, dependencies = [], extras = {}) {
  return {
    root: `packs/${id.toLowerCase()}`,
    manifest: {
      doc_id: id,
      depends_on: dependencies.map((doc_id) => ({
        doc_id,
        version_range: '^1.0.0',
      })),
      ...extras,
    },
  };
}

function cycle(root, detail) {
  return { code: 'depends-on-cycle', root, detail };
}

function assertWitnesses(results, graph) {
  const byId = new Map(
    graph.map(({ root, manifest }) => [
      manifest.doc_id,
      { root, dependencies: manifest.depends_on.map((d) => d.doc_id) },
    ])
  );
  for (const error of results.errors.filter(
    (e) => e.code === 'depends-on-cycle'
  )) {
    const path = error.detail.split(' -> ');
    expect(path.length).toBeGreaterThan(2);
    expect(path[0]).toBe(path.at(-1));
    expect(new Set(path.slice(0, -1)).size).toBe(path.length - 1);
    expect(error.root).toBe(byId.get(path[0]).root);
    for (let i = 1; i < path.length; i++)
      expect(byId.get(path[i - 1]).dependencies).toContain(path[i]);
  }
}

describe('repo-local Pack dependency graph law (#74)', () => {
  it('allows an acyclic diamond, shared dependencies and external document references', () => {
    const graph = [
      pack('A', ['B', 'C', 'ROCK-9999']),
      pack('B', ['D', 'ROCK-9999']),
      pack('C', ['D']),
      pack('D', [], { dependsOn: ['A'] }),
    ];
    expect(validatePackGraph(graph)).toEqual({ errors: [], ok: true });
  });

  it('reports one repairable self-loop and one two-Pack cycle', () => {
    const graph = [
      pack('A', ['A', 'A']),
      pack('B', ['C', 'C']),
      pack('C', ['B']),
    ];
    const result = validatePackGraph(graph);
    expect(result).toEqual({
      ok: false,
      errors: [
        { code: 'depends-on-self-reference', root: 'packs/a', detail: 'A' },
        cycle('packs/b', 'B -> C -> B'),
      ],
    });
    assertWitnesses(result, graph);
  });

  it('reports a deeper cycle reached through a non-cyclic prefix and makes every edge repairable', () => {
    const graph = [
      pack('A', ['B']),
      pack('B', ['C']),
      pack('C', ['D']),
      pack('D', ['B', 'EXTERNAL']),
    ];
    const result = validatePackGraph(graph);
    expect(result).toEqual({
      ok: false,
      errors: [cycle('packs/b', 'B -> C -> D -> B')],
    });
    assertWitnesses(result, graph);
  });

  it('does not let a self-loop hide a distinct longer cycle in the same graph', () => {
    const graph = [pack('A', ['A', 'B']), pack('B', ['A'])];
    const result = validatePackGraph(graph);
    expect(result).toEqual({
      ok: false,
      errors: [
        { code: 'depends-on-self-reference', root: 'packs/a', detail: 'A' },
        cycle('packs/a', 'A -> B -> A'),
      ],
    });
    assertWitnesses(result, graph);
  });

  it('reports deterministic cycle witnesses across Pack and declaration ordering', () => {
    const graph = [
      pack('D', ['E']),
      pack('E', ['D']),
      pack('A', ['C', 'B']),
      pack('B', ['A']),
      pack('C', ['A']),
    ];
    const reversed = [...graph].reverse().map(({ root, manifest }) => ({
      root,
      manifest: {
        ...manifest,
        depends_on: [...manifest.depends_on].reverse(),
      },
    }));
    const first = validatePackGraph(graph);
    const second = validatePackGraph(reversed);
    expect(first.ok).toBe(false);
    expect(first.errors).toEqual([
      cycle('packs/a', 'A -> B -> A'),
      cycle('packs/a', 'A -> C -> A'),
      cycle('packs/d', 'D -> E -> D'),
    ]);
    expect(second).toEqual(first);
    assertWitnesses(first, graph);
  });

  it('reports the real CLI root/code/path and exits nonzero; repaired graph exits zero', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pack-graph-'));
    const logs = [],
      errors = [];
    const output = {
      log: (value) => logs.push(value),
      error: (value) => errors.push(value),
    };
    const args = ['--packs-root', root];
    async function write(id, dependencies) {
      const dir = path.join(root, id.toLowerCase());
      await mkdir(dir, { recursive: true });
      const manifest = {
        ...pack(id, dependencies).manifest,
        id: id.toLowerCase(),
        namespace: id.toLowerCase(),
        title: id,
        pack_id: `cidv1-sha256-${'0'.repeat(64)}`,
        kind: 'stdpack',
        category: 'StdPack',
        version: '1.0.0',
        status: 'draft',
        compatible_core: { min: '3.0.0', max_exclusive: '4.0.0' },
        entrypoints: {},
      };
      const filename = path.join(dir, 'pack.json');
      await writeFile(filename, JSON.stringify(manifest));
      manifest.pack_id = await computePackId(dir);
      await writeFile(filename, JSON.stringify(manifest));
    }
    try {
      await write('A', ['B']);
      await write('B', ['C']);
      await write('C', ['A']);
      expect(await cli(args, output)).toBe(1);
      expect(errors).toEqual([
        `${path.join(root, 'a')}: depends-on-cycle: A -> B -> C -> A`,
      ]);
      expect(logs).toEqual([]);
      await write('C', ['ROCK-9999']);
      expect(await cli(args, output)).toBe(0);
      expect(logs).toEqual(['Pack conformance passed for 3 packs.']);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it('agrees with independent reachability for all 512 directed three-vertex graphs', () => {
    const ids = ['A', 'B', 'C'];
    for (let mask = 0; mask < 2 ** 9; mask++) {
      const edges = ids.map((_, i) =>
        ids.map((_, j) => Boolean(mask & (1 << (i * 3 + j))))
      );
      const graph = ids.map((id, i) =>
        pack(
          id,
          ids.filter((_, j) => edges[i][j])
        )
      );
      const reachable = edges.map((row) => [...row]);
      // Warshall closure, independent of the production traversal strategy.
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            reachable[i][j] ||= reachable[i][k] && reachable[k][j];
          }
        }
      }
      const result = validatePackGraph(graph);
      expect(result.ok, `edge mask ${mask}`).toBe(
        !ids.some((_, i) => reachable[i][i])
      );
      expect(
        result.errors.filter(
          (error) => error.code === 'depends-on-self-reference'
        )
      ).toHaveLength(ids.filter((_, i) => edges[i][i]).length);
      assertWitnesses(result, graph);
    }
  });

  it('handles a long non-cyclic local chain without overflowing the call stack', () => {
    const graph = Array.from({ length: 12000 }, (_, i) =>
      pack(
        `P${String(i).padStart(5, '0')}`,
        i === 11999 ? ['ROCK-9999'] : [`P${String(i + 1).padStart(5, '0')}`]
      )
    );
    expect(validatePackGraph(graph)).toEqual({ errors: [], ok: true });
  });
});
