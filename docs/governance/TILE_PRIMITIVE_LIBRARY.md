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
