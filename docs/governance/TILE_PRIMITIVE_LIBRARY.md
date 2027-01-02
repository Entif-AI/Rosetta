# Core Tile primitive library

[#1991](https://github.com/Entif-AI/Rosetta/issues/1991), first actual library extraction under #1989 and the #1990 transitional ratchet. [Core Spine v3.0.0](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) “Data Model”, “Tile Envelope and Canonicalization” and “Content Identifier Roles and Hygiene”, ROCK-3001 and existing JCS/CID implementation remain authoritative. The existing `buildTile`, `verifyTileIntegrity`, `CoreKind`, `TileEnvelope`, `TileBuildOptions` and `TileIntegrityResult` are separated from semantic constructors into `@entif-ai/rosetta-tile`; Core reexports the same symbols. No wire/schema, semantic, RID/XID/CID, provenance or authorization changes. The exact implementation still calls the existing canon and CID owners, sorts parents, preserves defaults and excludes recorded time from content identity; legacy error strings persist.

The first real consumers narrowed are source-substrate, source-registry and rosetta-store. All their actual imports need only this unchanged foundational surface. Their package dependencies and TS project references no longer couple them directly to the semantic Core project. Existing source aliases (bootstrap, lexical, cache replay, schema loader) and explicit tool cache inputs include the extracted owner, preserving valid cache invalidation on a change to the primitives. The original Core source decreases from 947 to 844 physical lines and remains exact unresolved debt; the new independent library files are under the 240-line target.

## Direct Nx operation

```sh
pnpm exec nx run rosetta-tile:build
pnpm exec nx run rosetta-tile:typecheck
pnpm exec nx run rosetta-tile:test
pnpm exec nx run rosetta-core:test
pnpm exec nx run source-substrate:test
pnpm exec nx run source-registry:test
pnpm exec nx run rosetta-store:test
pnpm exec nx run rosetta-governance:check-structure
```

Use the same actual direct Nx graph and affected-test fixture as #1990: one changed semantic-Core implementation path; compare before/after actual project edges, affected closure and test task graph. For ordinary package test targets, `^production` inputs bind dependency production sources; the removed Core dependency excludes those higher-layer changes from the three narrowed projects. A primitive-library change remains an input to the new consumers and the backwards-compatible Core API. The graph and cache claims require actual graph evidence, rather than counting file moves.

The pre-existing RRP Pack test target names explicit inputs without Core production sources. Its project file is itself included in the registered Pack identity; the candidate leaves those Pack bytes unchanged. A future owner-governed external cache-boundary correction remains separate from this extraction.


## Actual Nx dependency and cache evidence

The reviewed structural gate baseline at exact 8c8f5ca0610de123e48a4c18228283261aca619d ([hosted graph](https://github.com/Entif-AI/Rosetta/actions/runs/53302687429/artifacts/18466889412)) and the extraction candidate b39dd56c685629ee182358cf0f8f85b1f17e4e48 ([hosted graph](https://github.com/Entif-AI/Rosetta/actions/runs/53303361124/artifacts/18467662910)) used the same changed semantic-Core implementation path. Actual named Nx structure and graph capture passed for both.

| Measure | Before | After |
| --- | ---: | ---: |
| Declared/inferred Nx project nodes | 37 | 38 |
| Actual project dependency edges | 134 | 138 |
| Semantic-Core changed-path affected projects | 25 | 22 |
| Affected test and prerequisite tasks | 40 | 38 |

The three narrowed native consumers leave the semantic-Core affected set. Their direct static edges change from Core to Tile, three of their test tasks disappear from that changed-path schedule, and one primitive build prerequisite is added. Actual individual test task plans replace the Core project configuration, TS config and production glob with the corresponding Tile inputs. A change to the extracted primitive source still affects the three consumers and the compatible Core API. This is measured changed-path/cache-input scope, not a wall-clock or cache-hit rate claim.

Native compatibility: six exact original-vs-extracted canonical vectors, 24 integrity comparisons, 100 package/VER/lexical tests, 11 header policy cases, strict production/spec TypeScript, seven previous source-witness reports byte-identical and all six Pack identities unchanged. [Issue-backed exact evidence and source digest references](https://github.com/Entif-AI/Rosetta/issues/1991#issuecomment-8307893474). The above candidate proof is stacked on the exact reviewed #1990 feature source; protected owner integration and reconciliation to actual signed main remain separate.

The owner integrated #1992 as signed commit c85fb9e7f1f00728ddb1a4b187dc27e8f0d93bbe, exactly the prior reviewed structural gate tree e48b75d30ca16370ab5609fc8ef58ce1d31bf115. #1990 [closed through trusted immutable technical reconciliation](https://github.com/Entif-AI/Rosetta/issues/1990#issuecomment-8308467196). The #1993 feature-side merge at 10a4c9116958e8e350a4f0b8941222197db913b1 retained the exact previously reviewed extraction tree 93b4eb58f5ea6c59ab9a3d5c58e8cf6ec4db3bd0; the paired graph and source evidence above therefore bind the same implementation.
