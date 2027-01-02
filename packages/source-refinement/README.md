# source-refinement

The existing parse-only canonical text refiner and its typed artifact/receipt/source-lineage input. This independently buildable workspace project preserves the original ingress-refinery API reexports, Pack tag, source record binding, supplied-text fingerprints, provenance and literal historical defaults. It does not acquire source data, authenticate grants, select rights or define new trust semantics.

```sh
pnpm exec nx run source-refinement:build
pnpm exec nx run source-refinement:typecheck
pnpm exec nx run source-refinement:test
```

See the [owner and paired measured dependency evidence](../../docs/governance/SOURCE_REFINEMENT_LIBRARY.md).
