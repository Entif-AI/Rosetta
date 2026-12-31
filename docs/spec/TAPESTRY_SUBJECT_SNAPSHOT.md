# Receipt-bundle Tapestry snapshot integrity (#1932)

This bounded implementation repair serves parent #11. The existing [`compileReceiptBundleTapestry`](../../packages/rosetta-tapestry/src/lib/rosetta-tapestry.ts) constructs a `rosetta.tapestry` Tile over an existing receipt's subject, evidence and policy reference lists. [Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) defines a content ID as the address of immutable canonical bytes. Prior code retained the caller's subject array in the payload after computing the CID, so later caller mutation could make the returned Tile fail integrity verification.

## Existing representation, independent list custody

The constructor captures its own subject-list copy, independently from its stable-prefix copy. It continues to capture evidence followed by policy references in the dynamic tail, retaining supplied order and multiplicity. Receipt CID/reference, caller-supplied scope or `public` default, bootstrap tenant marker, existing Tile kind/pack and token estimate (`8 × subjects + 6 × evidence + 4 × policy`) remain unchanged. Repeated identical inputs produce identical canonical content and CID; a fresh changed compilation receives a different CID. A caller may change or reuse its source lists without rewriting the earlier Tile. Direct mutation of a returned Tile remains subject to the existing `verifyTileIntegrity` check; this repair adds no global freezing or new Tile representation.

The synthetic [`buildBootstrapGateSnapshot`](../../packages/ingress-refinery/src/lib/ingress-refinery.ts) fixture consumes the actual receipt-bundle producer and same Tapestry compiler, preserving the same receipt, subject and evidence/policy role projections. This is local representation custody. The parent #11 owns further provenance closure, rights-before-return and cache-domain requirements, with its source-span/privacy owners and existing compiled-context Profile. This repair does not change those decisions, source authority, retrieval, or durable storage.

## Verification

```sh
pnpm install --frozen-lockfile
pnpm exec nx run rosetta-tapestry:test
pnpm exec nx run ingress-refinery:test
pnpm exec nx run rosetta-receipts:test
```

The [direct fixture](../../packages/rosetta-tapestry/src/lib/rosetta-tapestry.spec.ts) checks exact unchanged field values, deterministic canonical/CID replay, caller mutations on all lists and fresh changed input. The [bootstrap fixture](../../packages/ingress-refinery/src/lib/ingress-refinery.spec.ts) checks actual receipt-bundle membership projection and unchanged Tapestry integrity after mutating the synthetic bundle's source lists. No live data or access-policy operation is used.
