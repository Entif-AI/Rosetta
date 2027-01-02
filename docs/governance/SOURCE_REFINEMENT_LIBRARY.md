# Existing source-refinement owner library

[#1994](https://github.com/Entif-AI/Rosetta/issues/1994) under #1989, after #1991 Tile primitives. The immutable data bearing source contract remains [Core Spine v3.0.0](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) Data Model (Tile envelope and canonicalization, CID roles, provenance), the existing [source-record binding](../spec/INGRESS_SOURCE_RECORD_BINDING.md), the [source-substrate StdPack](../../packs/stdpack-source-substrate/pack.json), and the previously governed #506/#1068/#793 owners. No schema, Pack ID or trust/policy revision.

Existing CanonicalArtifact, FetchReceiptPayload, NormalizationReceiptPayload, EvaluationReceiptPayload, RefineryLineageOptions, refineTextArtifact, its existing historical defaultTrustAxes and exact immutable record-manifestation binding are relocated without changing their values or wire encoding. The aggregate ingress-refinery reexports the original API and uses the same binding helper for parse-only episodes. The old literal Pack value remains ingress-refinery. This represents supplied-text processing with existing source record/manifestation/optional package references; hash material is the actual supplied text, and declared lineage/rights are not independently authenticated by the refiner. No provider call or new authorization.

The pure owner is independently buildable and testable, with only existing canon, CID, Tile and Source Substrate dependencies. Higher ingress orchestration/Bootstrap, Guard, Tapestry and provider acquisition are outside this owner. Existing canonical-cache and projection native artifact type imports and direct refiner calls use the narrower source owner. Retained integration tests/fixtures still exercise aggregate ingress, so no claim that the entire canonical-cache project becomes independent of higher producer changes. The ingress implementation falls from 1091 to 889 physical lines and the existing projection English accompaniment file from509 to507; both remain exact outstanding debt, not target completions.

## Direct Nx operation

```sh
pnpm exec nx run source-refinement:build
pnpm exec nx run source-refinement:typecheck
pnpm exec nx run source-refinement:test
pnpm exec nx run ingress-refinery:test
pnpm exec nx run canonical-cache:test
pnpm exec nx run projection-adapters:test
pnpm exec nx run rosetta-governance:check-structure
```

For paired Nx proof, use the same higher-level ingress implementation path before/after, actual lower source-refinement path, and exact independent source-refinement task plan. Higher ingress code should not invalidate the separated refiner owner, while an actual refiner change must still reach real direct consumers. Exact actual graph artifacts and tests, not source relocation alone, establish the measured boundary; no wall-clock or cache-hit-rate claim.
