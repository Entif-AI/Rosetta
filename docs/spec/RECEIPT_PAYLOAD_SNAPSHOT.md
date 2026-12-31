# Receipt payload snapshot custody (#1947)

The [Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) defines immutable content-addressed Tiles and a changed CID for changed content. The [existing receipt-family contract](RECEIPT_FAMILY_CONTRACT.md) requires identical ordered inputs to produce identical canonical bytes and CID, with prior evidence preserved across changes. The [RRP receipt schema](../../packs/rrp/schema/receipt.schema.json) already defines the typed payload. The receipt package's `createReceipt` now captures the typed JSON staging payload before calling the unchanged Core Tile builder.

| Producer action                                        | Existing receipt behavior                                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Create from typed receipt data                         | Preserve the existing payload shape, array order, duplicate values, optional fields, canonical bytes and CID. |
| Reuse the caller's staging objects for a later receipt | Earlier returned receipt payload, canonical bytes, CID and newly derived bundle projection remain unchanged.  |
| Construct from changed staging data                    | Produce a distinct content-addressed receipt with the same existing RRP rules.                                |
| Intentionally modify the returned receipt itself       | Existing integrity verification rejects the inconsistent content.                                             |

This is a producer custody boundary, not a deep freeze or a new authority, policy, signing, validation, semantic receipt or canonicalization rule. The generic Core Tile builder is unchanged; this repair does not create a guarantee for arbitrary JavaScript values or unrelated constructors. Consumers still apply existing verification and admission contracts. The broader [receipt-family parent](https://github.com/Entif-AI/Rosetta/issues/158) and [semantic hardening lane](https://github.com/Entif-AI/Rosetta/issues/801) retain their existing scope.

## Reproduce and verify

At signed main `ff3a1fa136636353f5016690c4847bc8811808f2`, a bounded guard-isolated synthetic probe established that mutating the original subject, claim/evidence, digest and policy-ref staging data changed the returned receipt payload and newly derived pure bundle projection while the stored canonical bytes and CID stayed fixed. Integrity verification correctly refused the resulting inconsistency. The exact original synthetic receipt CID is `cidv1-sha256-c530f54d3eac455d7de8079b41c1c8040b7b05dba80392a8a2e1a6b9dd8c902b`. The successor's previously measured CID is `cidv1-sha256-3e355d6d91c9d4ec8178d812819c1d998aab6f06ccdef2910552b08e9ca09bd5`.

Test-only commit `ac63dfbec1c1173b3625d28d2fafe5d963ecbcb0` reproduced the two new staging-custody failures; all 31 other receipt tests passed. The regressions compare the actual prior/successor CIDs, full receipt and bundle equality, duplicate/order/optional fields, recursive staging object mutation, and deliberate direct returned-content tampering.

Run from the repository root with pinned dependencies:

```sh
pnpm exec nx test rosetta-receipts
```

The fixtures are synthetic; no real provider, policy decision, external acquisition or live operation is invoked. [Issue 1947](https://github.com/Entif-AI/Rosetta/issues/1947).

## Verified corrected behavior

The exact implementation candidate `ba2285d53d7dfcd3d66f520f03c9ea334abbd40d` passed 82/82 receipt, promotion, Core, Tapestry and ingress tests in a bounded offline Linux arm64 guest using Node 24.14.1 and Vitest 4.1.4. The independent synthetic projection retained exactly the measured baseline original and successor CIDs/canonical digests while the prior payload and bundle projection stayed unchanged after producer reuse. Pinned formatting, catalog/Pack Map, Core descent, DocID registry, authority closure and genesis semantics passed. [Source-linked technical evidence](https://github.com/Entif-AI/Rosetta/issues/1947#issuecomment-8245273628).
