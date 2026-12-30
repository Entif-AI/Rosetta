# Compiled-context creator metadata snapshot (#1938)

The existing [public Compiled Context Artifact/Profile](../../packages/rosetta-schemas/docs/compiled-context-v1.md) identifies exact package metadata by canonical SHA-256 and records supersession explicitly. `createCompiledContext()` now returns a detached snapshot of the structurally and semantically admitted metadata, using the same structured-clone mechanism already used by `appendCompiledContext()`. A producer may reuse its mutable staging object to prepare another package without changing the previously returned artifact’s content or digest. Equal accepted inputs still yield identical metadata identities. A later changed package has its own identity; explicit supersession retains the original package.

The change is isolated to the public creator boundary. Existing schema, canonicalization, parser, scope/source/evidence/contradiction, rights/visibility, placement, compression and effect-authority rules remain unchanged. The returned snapshot is not a frozen object; callers intentionally changing it still invalidate its digest as before. Referenced metadata and source/rights authority remain with their existing owners. The merged #1729/#1732 Profile is consumed unchanged, and #1488 retains broader public semantic ownership.

## Verify from a lockfile-prepared checkout

```sh
pnpm exec vitest run packages/rosetta-schemas/src/lib/compiled-context.spec.ts packages/rosetta-schemas/src/lib/graph-view.spec.ts
```

The synthetic producer-reuse fixture verifies original exact record bytes and identity, successful parser readback after later staging mutation, distinct successor digest, and additive history acceptance. It mutates only a synthetic staging object's inline content, span references, estimate and supersession list. No live compiler, private algorithm, source/authentication, operational access or rights enforcement is involved.
