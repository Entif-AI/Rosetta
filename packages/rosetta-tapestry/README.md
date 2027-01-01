# rosetta-tapestry

## Purpose

Compiles a receipt bundle into a tapestry tile that packages subject, evidence, and policy closure.

## Working Today

- produces tapestry tiles from receipt, subject, evidence, and policy CIDs
- records stable prefix, dynamic tail, required scope, and a simple token estimate

The compiler captures independent subject, stable-prefix and dynamic-tail list snapshots when constructing the existing content-addressed Tile. See [snapshot integrity and verification](../../docs/spec/TAPESTRY_SUBJECT_SNAPSHOT.md).

The [exact owner-scoped read](../../docs/spec/TEXT_CORE_OWNER_SCOPED_TAPESTRY.md) consumes current trusted owner decisions and the existing scoped store, independently verifies the receipt compiler representation, and refuses incomplete reads without partial output. Run `pnpm exec nx test rosetta-tapestry` and `pnpm exec nx test ingress-refinery`. The exact local result lookup partitions the admitted tenant/domain and purpose while preserving the separate #449 compound component; use the named typed `ScopedTapestryCacheLookup.lookupFingerprint`, derived by the existing RFC 8785 JCS canonical-vector constructor over exact `ScopedTapestryCacheIdentity`, not its `identity.compoundCacheKey.lookupKey` alone. This is a local fingerprint, not a Tile CID or RID. Always re-admit current rights. No decision issuer or rights policy is added.

## Fixture Status

- executable
- currently used as packaging metadata inside the bootstrap flow

## Not Yet

- graph traversal
- retrieval planning
- optimization based on real corpus structure

## Roadmap

- grow the tapestry concept into a more powerful query and evidence-packaging primitive
