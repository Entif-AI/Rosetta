# rosetta-tile

The existing content-addressed Rosetta Core Tile envelope, builder and integrity verifier, separated as a small independently buildable library. It does not define a second protocol or identity law. The existing `@entif-ai/rosetta-core` exports remain compatible; foundation consumers that need only these primitives use `@entif-ai/rosetta-tile`.

```sh
pnpm exec nx run rosetta-tile:build
pnpm exec nx run rosetta-tile:test
pnpm exec nx run rosetta-tile:typecheck
```

See the [owner and dependency evidence](../../docs/governance/TILE_PRIMITIVE_LIBRARY.md).
