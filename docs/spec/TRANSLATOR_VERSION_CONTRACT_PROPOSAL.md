# Candidate translator declaration: revision identity, applicability and composition

**Issue owner:** [#934](https://github.com/Entif-AI/Rosetta/issues/934). **Disposition:** candidate proposal for maintainer semantic review; this is an executable contract sketch, not a Core extension, published schema, deployment or authority grant. Inspected signed main `33ece274f721c3616ee077295ea2a30afc28f677`. [ROCK-3001 Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) Identifier Hygiene, Revision/Supersession and Pack System remain the source of meaning. #932 owns optional Layer 4/Episteme semantics; this declaration is independent of that decision. #1552 owns representation-state identity, #1555 migration graph confluence, #1559 Pack resolution, #528 canonical hash rules and #680 schema-Pack publication. #1598 consumes exact declared comparator/translator context for differential evidence without assigning authority.

## Concrete current behavior

The actual [`createAxisTranslator`](../../packages/rosetta-core/src/lib/rosetta-core.ts) creates a `rosetta.axis_translator` Tile whose `translatorId` derives from the `fromVersion:toVersion` tuple. Two actual test translators (`v1` → `v2`) with different mapping formulas `x` and `x * 2` have the same label `translator.bd6449a62136`, yet their immutable Core Tile CIDs differ:

- `cidv1-sha256-968e94f732ce69e9c82646c3903d389491ccb1a77ab1c72f8e6e28f43cd1aa93`
- `cidv1-sha256-19fb461dc84303a2b9ea36221460a50ac3d9946ff71c4126ba2db7367087f5e2`

Both actual integrity checks pass. The version-tuple label is therefore insufficient to identify an exact revision or prove shared family ownership. Existing `rosetta.translation_evidence` records an execution/projection evidence surface; it does not itself define translator applicability. This proposal keeps these roles separate, without changing the existing Core constructor, schema catalog or translation-evidence fields.

## Proposed declaration contract

A declaration is a content-addressable record associated with an existing translator Tile or explicitly owned extension. The first bounded sketch operates on actual axis translators and synthetic represented states. Field names are proposed, not public registry adoption.

| Field | Required meaning and authority |
| --- | --- |
| `familyRid` | Stable opaque owner-issued Rosetta family reference. Never derive it from a version tuple or an immutable CID. Membership/owner authority remains externally admitted. |
| `translatorRevisionCid` | Exact immutable translator Tile content CID, verified against the artifact using existing Core integrity and CID rules. Distinct content yields distinct revision CID even if a label is shared. |
| `declarationCid` | Exact CID of the declaration bytes under the existing shared canonical JSON/CID helper, excluding only its own CID field. Identifies this exact metadata assertion, not a new translator identity dialect or a permission. |
| `artifactFamily` | Existing tile kind, pack-defined schema or Profile family the translator expressly supports. The axis witness checks the actual Tile applicability declaration. |
| `sourceWindow`, `targetWindow` | Explicit version applicability windows. Every state names a stable family RID, owner-qualified version token and exact representation-state CID; when a Pack/XID is involved bind its exact admitted Pack identity/namespace, not a bare release label. The bounded fixture permits one exact pinned source and target per declaration. A broader version window requires owner-declared comparator semantics and evidence over a bounded catalog, not implicit lexicographic or SemVer interpretation. |
| `transitions` | Explicit supported source/target state pairs; two windows are not a Cartesian grant of all combinations. The exact fixture pair must agree with the actual translator Tile's from/to version fields. |
| `applicationModes` | Declared `read_projection` and/or `migration_proposal`. Caller mode and artifact family must match; both are candidate-only. No automatic code execution, durable write, activation or replacement. |
| `chainComposition` | Explicit exact-state join policy. Ordered declaration CIDs, and exact target→source state matches including family, version and CID; no implicit link based on names or version strings. |
| `lifecycle`, `ownerEvidenceRef` | Supplied versioned active/deprecated/withdrawn state, explicit predecessor/successor exact revision references where observed. Lifecycle evidence is governed by the appropriate current authority; a declaration cannot assert its own present legitimacy. A changed lifecycle row needs a new declaration/evidence identity, not rewritten original translator content. |

Version token ordering is deliberately not imposed. Owner-approved constraint schemes may later select exact member revisions from a pinned catalog; the selected state CIDs and compatibility evidence must survive in the report. Routine matching of `v2` alone cannot establish intermediate equivalence or Pack compatibility. Packaging under #680/ROCK-3010 must preserve the owning declaration, exact references and applicability, without re-owning family identity.

## Runtime trigger and chain rules

1. Begin only with an explicit caller's read-projection or migration-proposal request, exact source and target states, artifact family, declared mode and bounded owner-approved catalog/evidence. Discovery is a read operation. An actual application requires separate current authority/side-effect admission under the existing owner. An admitted migration writes a new attributed artifact, not an in-place replacement of original content.
2. Verify exact translator artifact integrity and metadata CID, supported family, source/target family and version/state binding, current owner eligibility, and an allowed application mode. Historical references remain resolvable after deprecation; a newly requested application must not silently use an unapproved or deprecated revision. The declared successor is a candidate requiring explicit choice and revalidation.
3. The bounded direct-selection witness reports `APPLICABLE_CANDIDATE` only for one eligible direct declaration in the supplied complete catalog, `AMBIGUOUS` for multiple eligible CIDs, `NO_MATCH` for verified complete catalog without a match, and `UNKNOWN` when catalog evidence is incomplete. Completeness needs independent owner evidence. No lexicographic first-match, latest label or hidden ranking is inferred.
4. An explicitly supplied ordered declaration-CID chain is checked hop by hop, matching exact output state to exact input state, mode, artifact family and eligibility. The chain must terminate at the requested exact target. Missing declaration yields `UNKNOWN`; wrong join, mode or terminal state yields `INELIGIBLE`. For this initial witness, cycles and more than four hops yield `UNSUPPORTED` rather than claiming global impossibility. #1555 retains general confluence and path-independence. An exact pinned chain may be applicable even if the available catalog is incomplete; this does not establish globally unique closure.
5. Preserve source, requested target, exact ordered revision/declaration references, catalog identity/completeness posture, per-hop input/output states, reasons/unavailable evidence and disposition in subsequent translation evidence/receipts. `APPLICABLE_CANDIDATE` is a bounded applicability report, never proof that formula execution occurred, semantic equivalence holds, or the operator may mutate state. #932's Layer 4 interpretation remains separate.

## Reproduce and review

The [executable witness](TRANSLATOR_VERSION_CONTRACT_WITNESS.mjs) runs the actual `createAxisTranslator`, Core integrity and shared JCS/CID helpers, then a deliberately fixture-only reference applicability checker. The [machine-readable receipt](TRANSLATOR_VERSION_CONTRACT_RECEIPT.json) binds the exact source artifacts and actual observations from Node 24.14.1/Jiti 2.4.2. No evaluated formula, network, read of private source, production registry or mutation.

```sh
pnpm install --frozen-lockfile
node docs/spec/TRANSLATOR_VERSION_CONTRACT_WITNESS.mjs
```

All 19 candidate cases passed: unique direct matching, same-label ambiguity, incomplete catalog, complete no-match, pinned chain, wrong family/version-state identity, wrong terminal, missing pinned declaration, deprecated revision refusal and explicit active successor, mode/artifact-family mismatch, visited-state cycle and bound refusal, duplicate declaration, forged declaration CID/body, inconsistent exact transition window and forged translator content. Exact repeated outputs and direct discovery under reversed input order match. The fixture uses nine candidate declarations only; the check is not a production untrusted schema validator or the complete migration planner.

This bounded proposal offers #934's minimum family/revision/window/trigger/composition/supersession decision packet. Maintainer ratification must still settle the exported schema/descent placement, admitted owner registry/completeness/lifecycle evidence, broader version-window comparator, composition and receipt/Pack packaging before other issues treat it as accepted public authority.
