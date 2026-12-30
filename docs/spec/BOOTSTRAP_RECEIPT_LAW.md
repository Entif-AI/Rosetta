# Bootstrap receipt law and guarded proof (#722)

**Scope:** the existing local, guarded `builtin.echo` proof from completed #1020, for maintainer review under #722. The [minimum receipt-family contract](RECEIPT_FAMILY_CONTRACT.md) (#158), [RRP receipt schema](../../packs/rrp/schema/receipt.schema.json) and Core Spine own the receipt roles and verdicts. Closed #42 supplies existing validation groundwork. This rule uses those artifacts rather than a second receipt model.

## Bootstrap-local receipt law

Every meaningful executed step in a bootstrap proof must be attributable to its required immutable evidence artifact or canonical receipt-family reference. Receipt emission and closure verification are mandatory for Bootstrap Green. The final receipt must bind the exact subjects, evidence, policy references and digests of the executed check. A missing required receipt, missing closure member, missing closure artifact, failed required signature verification or otherwise unverifiable required bundle is a failed precondition: return `block` or `fail`, never a successful bootstrap result or warning-only report. A guard refusal remains `deny` with unexecuted later steps blocked; do not manufacture receipt or execution evidence for a step that never ran.

The [actual guarded snapshot](../../packages/ingress-refinery/src/lib/ingress-refinery.ts) uses one aggregate `rosetta.receipt`, with exact evidence CIDs for meaningful steps. It does not require a new receipt Tile per step. The specific proof path is:

| Ordered step | Artifact and evidence role |
| --- | --- |
| `canonicalize-input` | Canonical input artifact; its CID is retained as receipt subject. |
| `compute-cid` | CID of canonical input bytes; not a substitute for the input Tile CID. |
| `guard-decision` | Decision CID, backed by the actual bootstrap policy; receipt evidence and policy CID. |
| `execute-builtin-echo` | Tool-call CID joining input artifact and guard decision; exact output is canonical input. |
| `mint-observation` | Observation CID joins tool call and input artifact; receipt subject/evidence. Evaluation joins guard and observation. |
| `emit-receipt` | `rosetta.receipt` CID; receipt bundle must contain this CID. |
| `compile-closure` | `rosetta.tapestry` CID compiled from receipt subjects/evidence/policies and retained separately. |
| `verify-chain` | Verify each direct bundle member exists in the local store, also independently require the closure-artifact CID to exist; both conditions are mandatory for final pass. |

Process-step status, a receipt claim's `verdict` and overall `BootstrapGateStatus` are separate results. A `pass` claim about the observed echo can coexist with `block` after an artifact was lost; even `emit-receipt` and `compile-closure` can show `pass` for created objects while final `verify-chain` blocks. The final gate must not infer success from a passed receipt claim or bundle-membership check alone. Keep the exact error and missing CID for the harness row.

## Signature and verification boundaries

[`buildReceiptBundle`, `verifyReceiptBundle`, `signReceiptEd25519` and `verifySignedReceipt`](../../packages/rosetta-receipts/src/lib/rosetta-receipts.ts) are separate existing RRP surfaces. The guarded in-memory echo snapshot creates an unsigned local receipt, constructs its own bundle and verifies direct member presence and closure-artifact presence; signature-free local replay is not evidence for signed-route, current-key, authority or arbitrary external-bundle verification. A separately required signed receipt must pass its exact CID/signature check, and a required but missing or invalid signature must block that consuming proof. `verifyReceiptBundle` alone does not validate arbitrary caller-modified bundle structure, signatures or current policy/keys. Broader semantically complete receipt and key admission stays with #158/#801. [`rosetta-cli tamper`](../../apps/rosetta-cli/src/lib/rosetta-cli.ts) tests the separate existing signed bootstrap-demo CID binding and missing-member mutations; its positive tamper-detection result means the faults were detected, not that the mutated receipt passed.

## Deterministic verification and downstream use

Run from the repository root with the pinned workspace dependencies:

```sh
pnpm install --frozen-lockfile
pnpm exec nx run ingress-refinery:test
pnpm exec nx build rosetta-cli
node apps/rosetta-cli/dist/main.js inspect bootstrap-gate --scenario=pass
node apps/rosetta-cli/dist/main.js inspect bootstrap-gate --scenario=fail
node apps/rosetta-cli/dist/main.js tamper --json
```

The [ingress fixtures](../../packages/ingress-refinery/src/lib/ingress-refinery.spec.ts) test exact ordered replay, explicit guard denial and unbacked allow, an unresolved policy member, a lost required receipt, a lost compiled closure artifact, and a failed echo with no emitted receipt. The two loss fixtures drop the exact object at the existing local store boundary, without altering the receipt, its reported claim, or the bundle. In each, final gate `block` and `verify-chain=block` distinguish failed closure from previously passed steps; a restored store reproduces the original positive proof. The failed echo has no receipt or closure and reports `fail` with later steps blocked. These are synthetic read-only checks, not live execution authority or release certification.

#1205 consumes these exact row-level distinctions as a prerequisite to its four-row bootstrap harness; #43 owns acceptance thresholds and #240 owns profile/conformance reporting. #994 owns write admission and the passing local fixture is evidence only. #921 owns runtime recorder and sinks. Under #1295 safe-hold, preserve local failure evidence without advancing writes, unsafe resumes or promotion. Existing source/rights and identity-specific #1296 admission remain separate when applicable.
