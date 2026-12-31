# Ingress whole-document UTF-8 source spans (#1949)

[Source-span owner #1068](https://github.com/Entif-AI/Rosetta/issues/1068) requires preservation of raw source identity, manifestation references and byte offsets. [Source Substrate](../../packages/source-substrate/src/lib/source-substrate.ts) and the [Core observation/span structure](../../packages/rosetta-core/src/lib/rosetta-core.ts) already separate source record, manifestation, Observation, derived artifacts and their provenance. The existing [receipt-family contract](RECEIPT_FAMILY_CONTRACT.md) distinguishes a transformation attestation from the source itself.

The supplied-text `refineTextToObservationArtifacts` producer in [ingress-refinery](../../packages/ingress-refinery/src/lib/ingress-refinery.ts) hashes its raw string as UTF-8 through `sha256Hex(rawText)`. It emits a whole-document interval in precisely those bytes: start 0, exclusive end the UTF-8 byte length of the supplied raw text. Its existing Observation and both derived artifacts carry that exact source record/manifestation/span/hash; the transform receipt carries the same `bytes:0-END` coordinate. Plain-text normalized content and all upstream source/fetch/normalization/evaluation artifacts remain unchanged. An independently reconstructed raw UTF-8 slice must recover the original supplied bytes and hash.

| Synthetic supplied text                               | Earlier emitted end | Correct UTF-8 end |
| ----------------------------------------------------- | ------------------- | ----------------- |
| ASCII                                                 | 24                  | 24                |
| BMP text with CRLF/whitespace                         | 13                  | 19                |
| Supplementary and combining text with CRLF/whitespace | 15                  | 19                |

This correction changes the earlier incorrect non-ASCII observation, derived and transform receipt content on re-creation, and therefore their CIDs. It preserves previously emitted artifacts untouched and retains exact ASCII compatibility. It applies only to the existing already-supplied UTF-8 text producer and the byte representation hashed by it. Do not infer the original external file's encoding, BOM, decoder behavior, raw-byte authenticity, or arbitrary imported chunk/span units from a JavaScript string. Those remain with the existing source acquisition and span owner. The [native FormToken coordinate contract](FORM_TOKEN_UTF8_SOURCE_COORDINATES.md) is distinct.

## Exact reproduction

At signed main `ff3a1fa136636353f5016690c4847bc8811808f2`, the guarded pure synthetic source probe used a fixture record and exact matching manifestation raw-byte hash. The two non-ASCII spans and the literal transform receipt byte evidence selected truncated intervals whose SHA-256 did not match the existing complete raw-text hash; the ASCII interval matched. The test-only commit `e89f26d28102982827afb8b9ea850aa32b6d3fc0` reproduced exactly two non-ASCII assertion failures, with the ASCII control and 22 existing tests passing.

From a pinned repository checkout:

```sh
pnpm exec nx test ingress-refinery
```

The regression independently encodes and slices the original supplied text, checks the exact source record and manifestation identity, verifies receipt/derived references and existing tile integrity, compares upstream normalization and receipt artifacts, and replays equal inputs. No provider, live source, private artifact, new source schema, rights or operational authority is required. [Issue 1949](https://github.com/Entif-AI/Rosetta/issues/1949).

## Verified corrected behavior

Exact implementation `71341379a7e87569fc8117840f063b397bee041c` passed all 83 bounded offline ingress, receipt, promotion, Core and Tapestry tests. The independent exact three-input probe confirmed the entire ASCII result was unchanged, both non-ASCII byte slices now recover 19 bytes with the original raw source digest, and source record/manifestation, canonical artifact, prior upstream receipts and raw/normalized hashes remain identical. Only content identities downstream of the corrected span differ. Pinned formatting, catalog, Core descent, DocID registry, authority and genesis verification passed. [Source-linked exact evidence](https://github.com/Entif-AI/Rosetta/issues/1949#issuecomment-8246425138).
