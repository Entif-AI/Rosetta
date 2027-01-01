# Owner identity role conformance

[Core Spine ROCK-3001, identifier roles and hygiene](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) distinguishes exact immutable content CIDs from other identifiers and contexts. [DomainRef structured ABAC parity](DOMAIN_REF_STRUCTURED_LABEL_PARITY.md) and [exact owner-scoped Tapestry](TEXT_CORE_OWNER_SCOPED_TAPESTRY.md) implement the existing [#711](https://github.com/Entif-AI/Rosetta/issues/711) and [#449](https://github.com/Entif-AI/Rosetta/issues/449) contracts. This implementation-only check ([#1980](https://github.com/Entif-AI/Rosetta/issues/1980)) prevents ordinary TypeScript substitutions between those roles. It does not add a Rosetta identifier, Tile, Pack, field, schema, normalization rule, or independent authority.

## Role boundary

| Existing value                                                                                   | Actual owner construction                                                                     | Compile-time use                                                                               |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Exact verified manifest CID                                                                      | Existing Core Tile integrity verification and exact receipt-bundle Tapestry compiler equality | Private manifest-CID role in the already admitted scoped Tapestry identity                     |
| Local scoped lookup fingerprint                                                                  | Existing `buildCanonicalJsonVector(identity).sha256`, over the complete typed local identity  | Private lookup-fingerprint role; never substituted into the verified manifest CID slot         |
| Structured ABAC label equality                                                                   | Existing Rosetta JCS over the normalized typed label pair                                     | Private structured identity role in the normalization maps and comparison set                  |
| Raw source/envelope byte hash, generic CID-shaped string, legacy delimiter diagnostic/order text | Existing applicable raw custody or local display operations                                   | Do not satisfy the private scoped/structured roles merely by sharing a string or digest format |

The private unique-symbol TypeScript roles are erased at runtime. The existing public `validateReceiptBundleTapestry` return remains `ReceiptBundle | undefined`; the private success branch retains the verified manifest CID after actual integrity and compiler equality. The existing `ScopedTapestryCacheIdentity` and `ScopedTapestryCacheLookup` expose the role-checked fields with identical runtime strings, fields, JCS bytes and lookup value. Rights are always re-admitted; neither a verified CID nor a lookup fingerprint confers permission. The unchanged #449 component, historical valid #711 normalized order, bridge policy, malformed/ambiguous refusal, and legacy diagnostic strings remain intact.

The only role assertions are the respective existing successful verifier and canonical constructors. No global branding of `makeContentId`/raw-byte hashes or unqualified assertion of all Tile envelopes. Private implementation types do not constitute protocol-standard types.

## Execute the conformance checks

From the repository root with the pinned Node/pnpm and TypeScript toolchain:

```sh
pnpm exec tsc --build packages/rosetta-schemas/tsconfig.spec.json packages/rosetta-tapestry/tsconfig.spec.json packages/canonical-cache/tsconfig.spec.json packages/ingress-refinery/tsconfig.spec.json
pnpm exec nx test rosetta-schemas
pnpm exec nx test rosetta-tapestry
pnpm exec nx test canonical-cache
pnpm exec nx test ingress-refinery
```

The existing package `tsconfig.json` files reference both library and spec projects, and the existing semantic-governance admission runs affected Nx `typecheck` and `test`. No new lint framework, dependency, or CI policy is needed.

The Tapestry spec checks generic CID and digest strings cannot substitute for either role and a value of one role cannot enter the other. The typed ABAC maps and set reject ordinary substitution of legacy diagnostic text as structured identity. Existing behavioral cases exercise the actual #1976 eight scoped partitions, canonical fingerprint vector, malformed Unicode and denial before store reads, and #1978 structured ABAC collision refusal in memory/SQLite, messaging, envelopes and Tapestry, valid historical order and same-owner controls. Those are the behavioral safeguards for the actual underlying faults. Runtime identity bytes, successful lookups and original evidence are not rewritten.
