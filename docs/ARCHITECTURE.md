# Rosetta architecture and implementation status

Current orientation placard for [#1111](https://github.com/Entif-AI/Rosetta/issues/1111), inspected repository revision `1712c78b3011d9643c453c3edfbfc43d4ff5f3f2` (2026-12-30). Rosetta is a working provenance-kernel prototype with source-aware bootstrap fixtures and bounded executable adapters. Its authority comes from the [Core Spine](RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) and [authority stack](governance/AUTHORITY_STACK.md). This orientation curates the [previous architecture/status source](live/Entif.AI%20-%20Rosetta%20Pasigraphy%20Protocol%20-%20v3%20-%20Architecture.md) against actual current package and app surfaces; the prior status snapshot is retained as history.

## Current layer map

| Layer | Current workspace projects | Function and boundary |
| --- | --- | --- |
| Kernel | [rosetta-canon](../packages/rosetta-canon), [rosetta-cid](../packages/rosetta-cid), [rosetta-core](../packages/rosetta-core), [rosetta-schemas](../packages/rosetta-schemas), [rosetta-receipts](../packages/rosetta-receipts), [rosetta-guard](../packages/rosetta-guard), [rosetta-tapestry](../packages/rosetta-tapestry), [rosetta-store](../packages/rosetta-store) | Deterministic representation and identity, typed artifacts, evidence verification, guard decisions and rights-aware in-memory storage. |
| Source substrate | [source-substrate](../packages/source-substrate), [source-registry](../packages/source-registry) | Source identity, record, manifestation, package, chronology, corrections and trust-matrix shape; curated bootstrap profiles. |
| Refinery and cache | [ingress-refinery](../packages/ingress-refinery), [canonical-cache](../packages/canonical-cache) | Source-aware parse/refinement, bounded acquisition paths and receipts, canonical artifacts, revision/lifecycle storage and clustering. |
| Semantic pipeline | [rosetta-pipeline](../packages/rosetta-pipeline) | Local observation-to-form/lexeme/concept/frame/optional Episteme components, with an append-only run context and fixture-oriented execution; consumes kernel primitives, not app authority. |
| Projection | [projection-adapters](../packages/projection-adapters) | Read-only sidecar, shadow-memory and shell contracts plus bounded graph import/inspection/rebuild proof; not constitutional owners. |
| App surfaces | [rosetta-cli](../apps/rosetta-cli), [rosetta-api](../apps/rosetta-api), [rosetta-operator](../apps/rosetta-operator), [entif-site](../apps/entif-site) | Local research workbench and read-only inspection, operator-shell placeholder/consumer, static public site respectively. Publication and inspection are distinct from runtime authority. |
| Engineering tooling | [nx-governance](../packages/nx-governance) | Deterministic repository operations and proof gates, not a runtime semantic layer or source of protocol meaning. |

Dependencies point inward toward source-owned artifact contracts. Source, refinement, cache and pipeline consume kernel primitives, not application code. Projection may consume lower artifacts to form views; it does not rewrite the source records or canonical artifacts. Apps consume published package surfaces without assigning their UI-specific needs constitutional meaning. The public/private [disclosure boundary](governance/PUBLIC_COMMONS_AND_PRIVATE_OPERATION_BOUNDARY.md) and [authority-closure discipline](governance/AUTHORITY_CLOSURE_AND_REQUIREMENTS_TRACEABILITY.md) govern representation versus operation. The architectural ownership rule is stronger than the current static enforcement coverage; read-only contracts and package separation express the current bounded enforcement.

## Read the evidence posture before making capability claims

**Implemented executable mechanics.** JSON canonicalization, text normalization, SHA-256 CID construction, tile construction/integrity, typed receipts, Ed25519 signing/CID verification, local closure-member verification, lightweight payload validation and conformance-bundle/SHACL-like shape emission, minimal guard decisions and explicit evidence-driven authority-evaluator inputs, rights-aware local storage, canonical revision/clustering proposals and correction retention. The [canonical cache](../packages/canonical-cache/README.md) has a deterministic JSON-file backend for local/dev persistence and fixture replay; it is not a database-backed corpus service. The [pipeline entrypoint](../packages/rosetta-pipeline/src/lib/pipeline-runner.ts) executes the local semantic stages; it does not establish universal semantic interpretation or normative optional-layer adoption.

**Implemented bounded adapter surfaces.** The [refinery](../packages/ingress-refinery/README.md) supports supplied fixture GitHub text and issue inputs and a separate bounded bearer REST GitHub issue/PR acquisition path with exact caller-supplied read grant, limits and captured raw bytes. Host authentication, grant issuer, currentness, durable custody and source rights are separate responsibilities. Its presence does not establish a live deployment or broad provider acquisition. [Projection contracts](../packages/projection-adapters/README.md) generate immutable read-only views and include pinned graph-backend proof instructions; these do not establish connected OB1, Prism or Mission Control runtimes.

**Fixture-backed.** The curated source registry, bootstrap trust axes, guarded local `builtin.echo`, CLI and API demo/inspection, deterministic cache replay and source/trace fixtures exercise real code over staged evidence. [CLI](../apps/rosetta-cli/README.md) and [API](../apps/rosetta-api/README.md) share the scoped proof report; successful inspection is not a grant to execute, redrive, write cache/recorder state or promote. The [bootstrap receipt-law proof](spec/BOOTSTRAP_RECEIPT_LAW.md) distinguishes a receipt claim from final closure readiness. Signed-demo verification and local unsigned echo proof are separate.

**Modeled or proposed.** Source profiles and trust-matrix shapes, broader receipt lifecycle, candidate interoperability/authority/governance profiles and optional semantic layers have representations or fixture-backed APIs; current normative ratification, deployment and owner authority remain separate. Consult the exact owner issue and accepted Core/Pack/Profile contract before consuming a proposal as normative.

**Not yet established as current production capability.** Live DataCite, Crossref, OpenAlex, Zenodo, Figshare, Dataverse, SWISSUbase and DaSCH acquisition; a durable Postgres/object/database-backed canonical corpus cache; full standards-grade SHACL execution over RDF; evidence-derived trust scoring and multi-source conflict arbitration; real OB1/Prism/Mission Control runtime synchronization; large-scale live corpus ingestion. The existing bounded GitHub adapter and local JSON persistence are narrowly implemented exceptions to historical blanket statements about live acquisition and persistence. They do not establish the broader product readiness described here.

## Shared Done Language

Use the source architecture's four categories consistently in #901 contributor guidance and #842/#1116 phase-gate/demo reporting:

- **Implemented:** an executable mechanism or validated contract exists in code, at the scope actually verified.
- **Modeled:** a shape, type or tile representation exists, with no implied live evidence producer.
- **Fixture-backed:** the executable path consumes staged or bootstrap inputs; report the exact fixture and output.
- **Not yet implemented:** the named behavior is still conceptual or deferred. State the actual missing capability; do not erase a bounded implementation that exists.

Where a candidate design, test, or deployment evidence differs, identify the separately governing artifact and owner. Report `pass`, `block`, `deny`, `fail`, receipt verdicts and closure as their distinct source-owned results; publication or a passing fixture does not define admission authority.

## Contributor entrypoint and verification

Read the [root README](../README.md), this placard, and the [current handoff](handoffs/CURRENT_HANDOFF.md), then read the live assigned issue/PR and exact branch state. The handoff's old campaign ledger is historical; current authority is the actual repository and issue positions.

From the repository root, use the existing checked-in verification commands for documentation status and the workbench (after installing pinned workspace dependencies):

```sh
pnpm run docs:registry:check
pnpm run governance:authority
pnpm run governance:semantic
pnpm exec nx build rosetta-cli
node apps/rosetta-cli/dist/main.js inspect bootstrap-gate --scenario=pass
```

The final command is a bounded fixture-backed inspection, not a deployment or execution authorization. The current repository no longer has the earlier `docs:intake` script or `docs/intake` ledger path; use the present registry/authority/semantic gates instead of assuming the historical pipeline exists. Check `git diff --check` before publication and verify the source-owned package/app link path at the exact branch revision.
