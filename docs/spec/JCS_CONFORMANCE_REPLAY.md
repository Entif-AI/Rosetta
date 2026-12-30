# JCS-001 independent conformance replay

**Issue:** [#1693](https://github.com/Entif-AI/Rosetta/issues/1693) · **Parent:** [#528](https://github.com/Entif-AI/Rosetta/issues/528) · **Inspected main:** `4212f416a5a52608a722bd2c992a312ad320f5ab`.

The integer-property canonicalization repair was already merged through [#1725](https://github.com/Entif-AI/Rosetta/pull/1725) and [#1697](https://github.com/Entif-AI/Rosetta/pull/1697), and `plans/jcs-001.md` records T1693 done. This acceptance replay verifies that repair and extends regression coverage, rather than implementing another canonicalizer. The actual canonicalizer, textual normalization and all production behavior remain byte-identical to the inspected main.

## Authority and boundary

The [Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) governs canonical Tile identity and provenance; [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785.html) governs JCS for the structured JSON helper. #528 retains ownership of the wider canonicalization/cache and hash contract. This change only extends the existing JCS test surface in `packages/rosetta-canon`. It introduces no domain authorization, alternate hash dialect, admission rule or new Core kind.

## Reproduce the accepted red/green history

The historical fix commit `81fee310b6a79aaebbfe4c1e46a90befab95fbaf` has direct parent `0bf8ed98c323aac8313f884218325c101d4be4c6`. From a clone containing these exact public commits and using the repository's pinned Node 24.14.1:

```sh
tmp="$(mktemp -d)"
path=packages/rosetta-canon/src/lib/rosetta-canon.ts
git show "0bf8ed98c323aac8313f884218325c101d4be4c6:$path" > "$tmp/pre.ts"
git show "81fee310b6a79aaebbfe4c1e46a90befab95fbaf:$path" > "$tmp/repaired.ts"
node docs/spec/JCS_HISTORICAL_REPLAY.mjs "$tmp/pre.ts" "$tmp/repaired.ts"
```

The [replay script](JCS_HISTORICAL_REPLAY.mjs) validates the exact historical file SHA-256 before importing either implementation. It calls the real historical and current functions with the same parsed JSON; it does not substitute an invented historical algorithm. The actual observed results in both isolated runs:

| Implementation | Serialized UTF-8 JSON | SHA-256 |
| --- | --- | --- |
| Pre-fix parent | `{"2":"two","10":"ten"}` | `d7d8369c8035a81d2664403842012bcbcf7165d2f980b78a645f5b6a15fa8a60` |
| Actual repaired commit | `{"10":"ten","2":"two"}` | `b71e124675fc80e7314688bffdb68e83515851fb51474125db9a0c4c8aca3808` |
| Current serializer | `{"10":"ten","2":"two"}` | `b71e124675fc80e7314688bffdb68e83515851fb51474125db9a0c4c8aca3808` |

The pre-fix result fails the byte-order oracle; the repaired and current results satisfy it. Ten differently inserted current-object replays per run yielded identical target bytes.

## Run the focused conformance suites

After the normal lockfile dependency setup, from the repository root:

```sh
pnpm exec vitest run --config docs/spec/JCS_CONFORMANCE.vitest.config.mjs
```

This focused configuration loads the actual five existing/additive test files and their source implementations; the narrow schema alias resolves the existing trace-normalization module consumed by that test, without changing it. The standard package target also discovers both canonicalizer spec files under its own source directory: `pnpm exec nx run rosetta-canon:test`. This ensures the new vectors run in the ordinary affected and full repository test lanes without maintaining a second list of canonicalizer test files. The [package discovery receipt](JCS_CANON_TARGET_RECEIPT.json) records all 53 tests discovered and passed by that exact Vitest path filter under the root discovery configuration in a bounded guest. Use the normal Nx targets and full repository verification for broader integration.

The [added test file](../../packages/rosetta-canon/src/lib/jcs-rfc8785.spec.ts) exercises all 26 RFC 8785 Appendix B Table 1 binary64 samples, using exact hexadecimal input bits rather than rounded decimal inputs: 24 finite serializations, two non-finite rejection samples, an extra negative-infinity rejection, the official §3.2.4 UTF-8 octet vector and hash, and a mixed-key/prototype-safe case across the JavaScript array-index boundary (29 new tests). UTF-16 lexical property order remains independent of insertion order, hashing covers the actual UTF-8 output octets, and ordinary text normalization retains its existing test coverage.

[Machine-readable receipt](JCS_CONFORMANCE_REPLAY_RECEIPT.json) binds source packet digests, historical identities/blobs, exact lockfile runtime packages and two independent bounded Vitest 4.1.4 runs. Both runs exited 0 with **75/75 tests across 5 files**: the existing canonicalizer suite, added numeric/byte vectors, Core and CID suites, and actual ingress trace-normalizer suite. The previous repair's red/green replay and all repeated current results were identical. These are direct focused tests, not an assertion that the full repository suite or hosted CI ran.

## Issue acceptance reconciliation

| #1693 criterion | Evidence |
| --- | --- |
| Red integer-like property-order vector | Historical parent replay produces objectively wrong order and different digest; existing T1693 and prior merged evidence remain intact. |
| Repaired RFC-compatible property order | Actual repair and unchanged current implementation produce exact expected bytes; test includes mixed, nested and official UTF-16 vectors. |
| Existing tests and invalid primitive boundaries | All existing focused canon/Core/CID tests and full Appendix B plus negative infinity and exact UTF-8 vectors passed in both runs. |
| Independent repeated bytes | Historical results, ten insertion-order replays per run and all focused tests matched across two fresh bounded guests. |
| Documented claim stays precise | The shared package claims JCS over valid parsed I-JSON values. Exact UTF-8 digest and SHA-256 CID tests cover that claim; external input validation, duplicate keys before parsing and arbitrary precision transport remain separate caller responsibilities. |
| Trace-normalization consumer | Existing ingress trace-normalizer spec ran with the same actual canonicalizer. No local serializer was introduced. |

The original #1693 implementation has complete bounded acceptance evidence on current main, strengthened by these additional vectors. Maintainer-owned issue disposition and integration of the additional test evidence remain separate from the technical proof. #528's broader cache/identity contract is not closed by this replay.
