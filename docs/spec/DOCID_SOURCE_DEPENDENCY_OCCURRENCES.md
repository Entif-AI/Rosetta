# DocID registry source dependency occurrences (#1934)

The [existing Rosetta core-suite registry contract](../governance/ROSETTA_DOCID_REGISTRY.md) distinguishes direct internal dependencies from external/contextual references and rejects duplicate dependency entries. The [source table projector](../../tools/docid-registry/registry.mjs) must retain occurrence multiplicity until validation. Previously an early `Set` removed repeated DocID occurrences, allowing source text `3001, 3001, 3002` to agree with a deduplicated adjacency list and bypass the intended source error.

The projector now reports a duplicate dependency occurrence with the affected suite DocID before comparing the source table with the authoritative adjacency list. Valid source occurrence order, recognized internal IDs, existing external reference treatment, normal table/adjacency comparison, dependency graph validation, published registry fields, source digest and current generated registry bytes remain unchanged. This is a narrow repair to the existing public projection; it neither changes normative Core source/dependencies nor addresses extension-range registration, companion publication, Pack release or operational authority.

## Verify from a lockfile-prepared checkout

```sh
pnpm run docs:registry:test
pnpm run docs:registry:check
pnpm run governance:authority
pnpm run governance:semantic
```

The [synthetic registry fixtures](../../tools/docid-registry/registry.test.mjs) prove rejection when the source table repeats a dependency, whether the corresponding adjacency is deduplicated or also repeated. Existing duplicate registry identity, missing target, cycle and inconsistent source metadata checks remain. The actual checked-in registry check reconstructs expected JSON and compares it byte-for-byte to the existing generated artifact. Parent #676 retains broader DocID/companion/extension work; #1876 module discovery and #790 Pack integrity remain separate.
