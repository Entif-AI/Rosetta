# Local Pack dependency-graph validation

Authority: [ROCK-3111-C §4.2 and §8](../RFCs/ROCK-3111-C-RRP-Pack-Filesystem-Contract-v0.2.0.md), [issue #74](https://github.com/Entif-AI/Rosetta/issues/74). This is a repository conformance-check contract implementing existing acyclicity law; no normative Pack semantics or identifier changes are introduced.

## Graph and errors

Vertices are the unique `doc_id` declarations of discovered, schema-valid repo-local `packs/*/pack.json` roots. A directed edge `A -> B` exists when A declares B in `depends_on[].doc_id` and B is another local vertex. Version range metadata does not affect the local graph's vertex identity. A dependency naming a nonlocal document/Pack does not create a traversable vertex; the checker neither resolves nor asserts that external reference. Legacy `dependsOn` is not a graph edge. Duplicate DocIDs are already validation errors, not distinct vertices.

Every self-reference produces one `depends-on-self-reference` diagnostic containing the declaring root and DocID. Independently, the checker walks unique non-self local edges with an iterative depth-first forest, in lexicographic DocID order (roots and adjacency). Each edge to an active ancestor produces a `depends-on-cycle` witness, whose `detail` is an ordered path of real declarations starting and ending at that ancestor, and whose `root` is the ancestor's Pack root. Duplicate declared edges are traversed once. A cyclic graph cannot return `ok: true`; self-loops do not mask other cycle witnesses. The report is deterministic for a fixed set of unique, valid manifests regardless of enumeration/declaration order. It does not enumerate every possible simple cycle; repair the witnesses and rerun until green. Explicit traversal frames avoid dependence on the JavaScript recursion limit.

For example, `packs/b: depends-on-cycle: B -> C -> D -> B` directs the operator to B's manifest and the declared sequence B, C, D, B. Remove or correct an erroneous dependency at its owning manifest; no automatic graph edits occur. `depends-on-self-reference: A` directs the operator to A's own `depends_on` list. The existing manifest and Pack-ID validators are unchanged.

## Operation

After normal workspace dependency setup:

```sh
pnpm exec nx run pack-conformance:test
pnpm run packs:conformance
# Optional local fixture root:
node tools/pack-conformance/validate-packs.mjs --packs-root ./path/to/packs
```

The fixture suite checks acyclic diamonds/shared dependencies, external leaves, legacy convenience metadata, duplicate edges, self and two-Pack cycles, a deeper cycle reached through a non-cyclic prefix, a self-loop that previously concealed a distinct longer cycle, enumeration/declaration permutation, a real CLI failure and corrected rerun over three schema-valid content-addressed Pack roots, all 512 directed three-vertex graphs against independent reachability closure, and a 12,000-vertex acyclic chain. The graph test file runs alongside the existing Pack conformance tests in the existing Nx target. The CLI exits nonzero for graph errors, with typed root/code/detail output; it does not invent a separate validation or release tool.

The composed Pack release decision and report remain with [#790](https://github.com/Entif-AI/Rosetta/issues/790); semantic overlap/refinement remains [#71](https://github.com/Entif-AI/Rosetta/issues/71), warning-grade optional subtrees [#79](https://github.com/Entif-AI/Rosetta/issues/79). A green local graph does not resolve external registries or authorize release, registry mutation, Pack activation, promotion or publication.
