# Rosetta

**Rosetta is Entif AI's open semantic and provenance constitution for meaning that has to survive change.**

Models change. Tools change. Schemas change. Organizations disagree. A source is corrected after a summary has already been reused. A system translates the same event through text, graphs, APIs, memories, plans, and actions. Rosetta exists so those transformations do not quietly erase the distinctions that determine what a result actually means, where it came from, or what authority it carries.

The governing image is the Rosetta Stone, not a universal language. The Stone mattered because materially corresponding content survived across different scripts. It did not make those scripts identical. Rosetta applies the same idea to machine and institutional cognition: **plural representations, explicit correspondence, preserved provenance, and no silent promotion of one representation into another kind of authority.**

If Babel is the problem, the goal is not to abolish the tongues. It is to make Babel interoperable.

This repository is the constitutional monorepo for the Rosetta provenance kernel, the Source Substrate, the Ingress Refinery, the canonical corpus cache, conformance surfaces, and read-only projection adapters.

Think of it like a shipyard, not a showroom. The hull, engine mounts, and navigation rules matter first. Pretty passenger cabins come later.

## The constitutional job

Rosetta's Core is intentionally narrower than the larger Entif cognitive architecture. Its job is to preserve interoperable meaning and the evidence needed to reason about change.

That means keeping distinctions such as these explicit:

- **source is not interpretation;**
- **interpretation is not evaluation;**
- **evaluation is not permission;**
- **a plan is not an effect;**
- **an effect request is not evidence that the world changed;**
- **repetition is not independent corroboration;**
- **confidence is not authority;**
- **a receipt records an event or relationship, not metaphysical truth.**

Rosetta provides stable identity, provenance, uncertainty, ambiguity, rights, lineage, receipts, governed transformation, and extension points. Packs and Profiles can add domain structure or map external standards without forcing every useful concept into Core.

The protocol should let two systems say, in machine-readable form, not only "we agree," but also "we are talking about the same source through different interpretations," "this mapping is lossy," "these claims remain in conflict," or "this derived artifact lost a property the consumer needs."

## Rosetta inside the Unified Cognitive Architecture

Rosetta is the semantic narrow waist beneath a larger set of research programs. It does **not** become their proprietary brain merely because they use Rosetta-shaped information.

- **Bilqis** investigates whether explicit developmental semantics can make relational and compositional structure cheaper to learn.
- **GNOSIS** treats cognition as dependency-aware reusable computation.
- **Akasha / Forget Me Not** governs persistent state, inheritance, correction, revalidation, and rollback.
- **Codito** studies the metacognitive and orchestration connective tissue that composes those capabilities into task-local cognition.
- **OMoC** explores capability selection among deterministic operators, bounded learned functions, specialists, general models, tools, and humans.
- **Commitment, Guard, and Tripwire** separate recommendation, commitment, admission to effect, and independent interruption.
- **Swarm Gnosis** extends rights-aware reuse and correction across independently bounded participants.
- **IndraNet** provides a relational fabric among those participants, called **Jewels** at the UCA layer; its current reference work specializes that fabric for qualified physical context, sensing, simulation, rendering, and actuation.

`Jewel` is a UCA participant-level term, **not a Rosetta Core kind**. Rosetta may represent artifacts exchanged by a Jewel without requiring Core to absorb the architecture that produced them.

That boundary matters. Public Rosetta defines interoperable meaning. Private or project-specific implementations may optimize, specialize, route, learn, or outperform the public contract, but they may not silently redefine it.

## Governing orientation

- [`docs/RFCs/Rosetta v3.0.0 Core Spine Specification.md`](docs/RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) is the paramount internal authority for Rosetta/Entif meaning, nomenclature, identity, provenance, execution semantics, interoperability, and conformance until explicitly superseded.
- [`docs/governance/Genesis.md`](docs/governance/Genesis.md) defines the lean cross-project operating doctrine.
- [`docs/governance/genesis/SEMANTIC_ALIGNMENT.md`](docs/governance/genesis/SEMANTIC_ALIGNMENT.md) defines the terminology-inheritance and reconciliation process.
- [`docs/governance/genesis/SEMANTIC_AUDIT.md`](docs/governance/genesis/SEMANTIC_AUDIT.md) records current schema/document mappings and unresolved semantic debt.
- [`docs/governance/PUBLIC_COMMONS_AND_PRIVATE_OPERATION_BOUNDARY.md`](docs/governance/PUBLIC_COMMONS_AND_PRIVATE_OPERATION_BOUNDARY.md) separates the public interoperable contract from implementation-specific operational advantage.
- [`docs/governance/AUTHORITY_CLOSURE_AND_REQUIREMENTS_TRACEABILITY.md`](docs/governance/AUTHORITY_CLOSURE_AND_REQUIREMENTS_TRACEABILITY.md) defines how public and protected requirements remain coherent without collapsing their disclosure boundary.

Before introducing a durable term, schema, artifact family, state, relationship, or identifier, search those authorities and adopted external standards first. Repetition in code or prose does not grant semantic authority.

## Public commons, not mandatory implementation

Rosetta's public surface should be open enough for independent implementers to construct, interpret, validate, exchange, and challenge Rosetta-shaped artifacts without needing Entif's private machinery.

That normally includes semantic and data models, provenance and uncertainty structures, schemas and serializations, compatibility and migration rules, conformance profiles and fixtures, interoperability mappings, lifecycle/failure semantics, and the public governance constraints necessary for ecosystem trust.

It does **not** require publication of every scoring formula, routing algorithm, model-selection strategy, optimization heuristic, private dataset, deployment topology, or adaptive-learning method used by one operator.

> **Open the language. Protect the cognition.**

## What Exists Today

This bootstrap is intentionally headless and receipts-first:

- Rosetta tiles are canonicalized, hashed, and given stable content IDs.
- RRP receipts can be created, signed, bundled, and verified.
- Source systems, records, manifestations, packages, corrections, and trust matrices are modeled as first-class artifacts.
- The refinery turns fixture-backed source artifacts plus raw text into a canonical artifact and linked provenance receipts.
- [Supplied-text source-record binding](docs/spec/INGRESS_SOURCE_RECORD_BINDING.md): refuse mismatched immutable record and manifestation CIDs before emitting ingress lineage.
- The canonical cache clusters artifacts across byte, manifestation, record-family, and conceptual lanes without auto-merging the broader matches.
- OB1, Prism, and Mission Control are projected as read-only sidecar, shadow, and operator-shell views.

## What Does Not Exist Yet

This is not yet a production ingestion platform:

- Live source adapters for DataCite, Crossref, Zenodo and other listed scholarly providers are not yet implemented. The bounded [GitHub bearer REST acquisition adapter](packages/ingress-refinery/README.md) is implemented; host read-grant, deployment and durable custody remain separate.
- No durable database-backed cache exists yet; local JSON-file persistence and fixture replay are implemented.
- No evidence-derived trust scoring engine exists yet; the trust matrix is currently a formal model plus bootstrap fixture values.
- No full SHACL or RDF execution engine is running yet; conformance is currently a lightweight required-field validator plus emitted SHACL-like shapes.
- No real OB1 or Prism runtime integration exists yet beyond projection contracts.

The honest label is: a working provenance-kernel prototype with source-aware bootstrap fixtures.

## Canonical JSON conformance

The [JCS-001 acceptance replay](docs/spec/JCS_CONFORMANCE_REPLAY.md) documents the historical integer-key repair, complete RFC 8785 numeric and UTF-8 octet vectors, and the focused canonicalizer/Core/CID/trace verification command.

The [Pack-ID locale differential witness](docs/spec/PACK_ID_DIFFERENTIAL_CONFORMANCE.md) compares actual Core JCS and Pack-root identity over the same synthetic inputs across two locales, with reproducible commands and exact evidence.

The [source-scoped closure witness](docs/spec/SOURCE_SCOPED_CLOSURE_WITNESS.md) compares missing, explicit-negative, rule-derived and scoped-closure answers against actual bounded-query absence evidence in a clean-room fixture.

The [owner identity role conformance check](docs/spec/OWNER_IDENTITY_ROLE_CONFORMANCE.md) runs the existing typed and executable Tapestry/ABAC checks so verified manifest CIDs, local lookup fingerprints, structured equality, and raw byte hashes cannot be casually interchanged.

## Semantic interchange research

Inspect the source-qualified [research witness and fit/gap report](docs/spec/SEMANTIC_INTERCHANGE_RESEARCH.md) for comparisons among natural languages, formal proofs, program representations, and algebraic interfaces. The companion JSON includes exact source byte digests, scoped mapping contrasts and attempted judgments; the report also links actual Lean checker receipts and repeatable source-recovery and native trace-to-graph witnesses.

## Workspace Commands

```bash
pnpm install --no-frozen-lockfile
pnpm run sync
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
pnpm run verify
pnpm run governance:semantic
pnpm run governance:semantic:test
pnpm run demo
pnpm run api
```

## Try The Guarded Research Workbench

The first researcher-facing workbench is fixture-backed and JSON-first. It lets you verify the bounded bootstrap chain, inspect explicit non-pass outcomes, and prove that two deliberate integrity defects are rejected.

```bash
pnpm install --no-frozen-lockfile
pnpm exec nx build rosetta-cli

node apps/rosetta-cli/dist/main.js verify
node apps/rosetta-cli/dist/main.js inspect bootstrap-gate --scenario=pass
node apps/rosetta-cli/dist/main.js tamper
```

The `tamper` command changes only cloned in-memory fixture artifacts. It passes when Rosetta detects both a signature-to-CID binding mismatch and a missing receipt-bundle closure member. See the [bootstrap receipt-law proof](docs/spec/BOOTSTRAP_RECEIPT_LAW.md) for the separate step, closure and final gate outcomes; local missing-receipt and missing-closure-artifact fixtures require a blocked gate.

Machine-readable variants are available for scripting and notebooks:

```bash
node apps/rosetta-cli/dist/main.js verify --json
node apps/rosetta-cli/dist/main.js tamper --json
```

See [`apps/rosetta-cli/README.md`](apps/rosetta-cli/README.md) for the command contract, exit codes, readiness limits, and API parity route.

## Starting A New Agent Session

New Codex or agent sessions should start here:

1. Read this `README.md`.
2. Read the [architecture/status placard](docs/ARCHITECTURE.md). Use the [contributor Done Language guide](docs/workflows/agentic-development/CONTRIBUTOR_DONE_LANGUAGE.md) when describing readiness in docs, issues or PRs.
3. Read `docs/handoffs/CURRENT_HANDOFF.md`.
4. Check branch state with `git status --short --branch`.
5. If continuing merged work, sync `main` with `git fetch origin` and `git pull --ff-only origin main`.
6. Read the active GitHub issue/PR named in the handoff.
7. Run the narrowest validation that matches the changed surface.

Every stable branch should update `docs/handoffs/CURRENT_HANDOFF.md` before its final push. For documentation changes, run the current `pnpm run docs:registry:check`, `pnpm run governance:authority`, and `pnpm run governance:semantic` checks. The historical `docs:intake` command is no longer in the current workspace.

## Handoff And Branch Protocol

- Work on focused `codex/` feature branches.
- Compartmentalize unrelated work into separate branches and separate PRs. Do not bundle independent fixes, planning docs, feature work, and cleanup unless one change is required to validate the other.
- Treat each stable branch as a handoff boundary.
- Commit only coherent, validated slices.
- Follow Conventional Commits for every commit. Use scopes when they clarify ownership, for example `docs(handoff): ...`, `test(doc-intake): ...`, or `feat(source-substrate): ...`.
- Shape commit history for future semantic versioning and changelog automation. `nx release` is not configured yet, but commit types should remain compatible with that path.
- Use red/green TDD for code changes: add or update failing tests first, implement the smallest change that makes them pass, and keep those tests in the normal validation path.
- Do not add or refine functionality without tests covering the behavior and important failure/resilience cases.
- Keep `docs/handoffs/CURRENT_HANDOFF.md` current enough that a new account or machine can resume without rereading the whole docs corpus.
- [Traceability-header pilot](docs/governance/TRACEABILITY_HEADERS.md): run the source-owned Nx header check and inspect explicit diagnostics before broadening coverage.
- Use [secure contract-aware PR closeout](docs/workflows/agentic-development/SECURE_PR_CLOSEOUT.md) for the trusted status, exact recovery commands and human activation gate. See [immutable technical closeout](docs/workflows/agentic-development/IMMUTABLE_TECHNICAL_CLOSEOUT.md) for the optional v2 same-repo technical disposition candidate and exact manifest workflow.
- Record published GitHub issue URLs and state changes in `docs/intake/github-issue-ledger.json`.
- Use local issue drafts under `docs/intake/issue-drafts/` as the review gate before creating remote GitHub issues.
- Do not perform large-scale Rosetta-native semantic corpus ingest until the Ingress Refinery and canonical corpus cache are ready.
- Do perform docs-intelligence extraction for planning now: read the repo's source documents for intent, requirements, architecture, technology choices, priorities, contradictions, dependencies, and issue candidates. This planning lane is not blocked by runtime ingestion readiness and must not be routed through Rosetta-native tile/tapestry conversion unless a specific issue asks for that product behavior.
- Prefer targeted validation during development; use `pnpm run verify` when a branch changes shared contracts or before claiming a broad green state.
- Before adding a durable semantic term or schema family, run `pnpm run governance:semantic` and update the governing crosswalk in the same change.

## Repository Guide

- [Bootstrap conformance report](docs/spec/BOOTSTRAP_CONFORMANCE_REPORT.md): run the four existing workspace, Pack, schema and guarded local fixture proof rows as one deterministic report (#1205).
- [Bootstrap acceptance matrix](docs/spec/BOOTSTRAP_ACCEPTANCE_MATRIX.md): run the named current contract rows, inspect their finite behavioral thresholds and separate local, hosted and Text-Core evidence (#43).
- [Receipt payload snapshot custody](docs/spec/RECEIPT_PAYLOAD_SNAPSHOT.md): preserves an existing receipt's canonical identity and evidence when a producer reuses typed JSON staging inputs (#1947).
- [Receipt-bundle Tapestry snapshot integrity](docs/spec/TAPESTRY_SUBJECT_SNAPSHOT.md): unchanged content identity when caller-owned lists mutate, with focused synthetic fixture replay (#1932).
- [DocID registry source-dependency validation](docs/spec/DOCID_SOURCE_DEPENDENCY_OCCURRENCES.md): reject duplicate source occurrences before registry projection and verify unchanged Core-suite registry (#1934).
- [Architecture and implementation status](docs/ARCHITECTURE.md)
  Brief layer map, current execution model, and explicit implemented / modeled / fixture-backed / deferred status.
- `docs/governance/Genesis.md`
  Lean cross-project operating doctrine.
- `docs/governance/genesis/README.md`
  Companion index for semantic alignment, engineering, security, assurance, delivery, interface, publication, and research practice.
- `docs/governance/genesis/SEMANTIC_AUDIT.md`
  Current semantic/schema crosswalk and duplication-debt ledger.
- `docs/governance/AUTHORITY_STACK.md`
  Scoped semantic, operating, and bootstrap execution authority.
- `docs/governance/REPO_SHAPE_AND_CONSTRAINTS.md`
  Monorepo structure and boundaries.
- `docs/governance/DONOR_FIT_MAP.md`
  What was seeded from donor patterns and what was not.
- `docs/governance/SERVICE_INVENTORY.md`
  Current services, packages, and roles.
- `docs/governance/UPSTREAM_AND_BACKUP_PLAN.md`
  Upstream authority posture and backup expectations.
- [Bootstrap receipt law and guarded proof](docs/spec/BOOTSTRAP_RECEIPT_LAW.md)
  Required receipt and closure evidence, exact guarded proof steps, failure reasons and replay commands.
- `docs/packs/PACK_SUITE_INDEX.md`
  Pack inventory.
- [Pack dependency-graph validation](docs/packs/PACK_DEPENDENCY_GRAPH.md)
  Run the local Pack graph checks and repair reported dependency paths.
- `docs/handoffs/2026-04-13-bootstrap-handoff.md`
  Historical bootstrap handoff record.
- `docs/handoffs/CURRENT_HANDOFF.md`
  Active handoff record for future Codex and agent sessions.
- `docs/intake/README.md`
  Documentation intake workflow, local issue drafts, and GitHub issue ledger policy.
- `docs/intake/DOCS_INTELLIGENCE_WORKFLOW.md`
  Requirements-mining workflow for turning repository docs into extracted knowledge, roadmap maps, GitHub issues, and project-board coordination.

## Package Map

- `packages/rosetta-canon`
  Deterministic JSON and text normalization helpers.
- `packages/rosetta-cid`
  Content hashing and CID string helpers.
- `packages/rosetta-core`
  Tile envelope construction and integrity verification. See the [candidate translator version contract](docs/spec/TRANSLATOR_VERSION_CONTRACT_PROPOSAL.md) and fixture-only applicability witness for #934. See also [candidate nonReplayable Conjecture justification](docs/spec/NONREPLAYABLE_CONJECTURE_CONTRACT.md) and scoped audit-fallback witness for #563.
- `packages/rosetta-schemas` (see [candidate activation evaluation Profile and public fixtures](packages/rosetta-schemas/docs/activation-candidate-evaluation-v1.md) for #1500); see [compiled-context metadata snapshot custody](docs/spec/COMPILED_CONTEXT_METADATA_SNAPSHOT.md) for #1938.
  Lightweight payload validation and conformance bundle emission. See [structured ABAC-label comparison parity](docs/spec/DOMAIN_REF_STRUCTURED_LABEL_PARITY.md) for the existing domain normalization and cross-consumer refusal contract. See [derived-artifact source span offset validation](docs/spec/DERIVED_ARTIFACT_SPAN_OFFSET_VALIDATION.md) for the existing derived artifact malformed-offset refusal. See [derived-artifact source span reference validation](docs/spec/DERIVED_ARTIFACT_SPAN_REFERENCE_VALIDATION.md) for the three existing reference and hash fields. See [trace normalization snapshot binding](docs/spec/TRACE_NORMALIZATION_SNAPSHOT_BINDING.md) for synthetic-only report admission regression checks.
- `packages/rosetta-receipts`
  Receipt creation, signing, bundle construction, and verification. See the [canonical receipt-family companion](docs/spec/RECEIPT_FAMILY_CONTRACT.md) for the existing lifecycle crosswalk, six-outcome replay and public consumer handoff (#158).
- `packages/rosetta-guard`
  Minimal parse-only policy evaluator.
- `packages/rosetta-tapestry`
  Receipt-bundle tapestry compilation.
- `packages/rosetta-store`
  In-memory tile store with rights checks.
- `packages/source-substrate` (see [source manifestation snapshot custody](docs/spec/SOURCE_MANIFESTATION_SNAPSHOT_CUSTODY.md) for existing typed conformance)
  Source-system, record, manifestation, package, correction, and trust-matrix models. See [TRACE-SRC disclosure admission](docs/governance/TRACE_SRC_DISCLOSURE_ADMISSION.md) for synthetic-only checks and immutable fixture custody.
- `packages/source-registry`
  Bootstrap registry/profile fixtures for Tier 0 and Tier 1 sources.
- `packages/ingress-refinery` (see [source span snapshot custody](docs/spec/SOURCE_SPAN_SNAPSHOT_CUSTODY.md) for existing Observation and derived-artifact conformance); see [first composed Text-Core proof](docs/spec/TEXT_CORE_FIRST_COMPOSED_PROOF.md) and [exact Tapestry scoped preflight](docs/spec/TEXT_CORE_DOMAIN_PREFLIGHT.md); for the first local PostgreSQL/pgvector migration and disposable restart command, see [TC-007 Text-Core durable proof](docs/spec/TEXT_CORE_POSTGRES_PARITY.md)
  Fixture-backed parse-only refinement from source artifacts plus raw text into canonical artifacts and receipts. See [whole-document UTF-8 source spans](docs/spec/INGRESS_WHOLE_TEXT_UTF8_SPANS.md) for the exact supplied-text byte extent shared across observation, derived artifacts and transform-receipt evidence (#1949).
- `packages/canonical-cache`
  In-memory clustering and lifecycle event retention, JSON-file and optional local SQLite cache persistence. See [dedupe proposal membership custody](docs/spec/CACHE_DEDUPE_PROPOSAL_MEMBERSHIP.md) and [first durable local cache parity](docs/spec/CANONICAL_CACHE_SQLITE_PARITY.md) for the scoped inspection and fresh-process fixture.
- `packages/projection-adapters`
  Read-only OB1, Prism, and Mission Control projection contracts. See [TC-009 evidence-linked English accompaniment](docs/spec/TEXT_CORE_ENGLISH_ACCOMPANIMENT.md) for the local read-only source/receipt consumer and `pnpm exec nx test projection-adapters`.

- `packages/rosetta-pipeline`
  Local observation-to-semantic-stage pipeline and typed run context. [VocabPack external release-anchor witness](docs/spec/VOCABPACK_RELEASE_ANCHOR_WITNESS.md) records candidate interoperability evidence for #685. See [native form-token UTF-8 source coordinates](docs/spec/FORM_TOKEN_UTF8_SOURCE_COORDINATES.md) for the existing byte contract and focused verification (#1936). See the [candidate optional Layer 4 profile and trigger contract](docs/spec/OPTIONAL_LAYER4_PROFILE_CONTRACT.md) for actual reference-runner characterization and bounded fixture posture (#932).
- `packages/nx-governance`
  Source-owned repository mechanics and evidence gates, separate from runtime semantic authority.

Package READMEs and source entrypoints describe current scope; see the [complete architecture/status inventory](docs/ARCHITECTURE.md).

For the two-family Text-Core supplied chat-turn and paper-section proof, see [TC-008 source-family intake](docs/spec/TEXT_CORE_SOURCE_FAMILIES.md) and run `pnpm exec nx test ingress-refinery`.

For the existing exact scoped Tapestry consumer, see [TC-006C owner-scoped read](docs/spec/TEXT_CORE_OWNER_SCOPED_TAPESTRY.md); the trusted application supplies current owner decisions. The typed local `ScopedTapestryCacheLookup` partitions independently admitted contexts using the existing Rosetta JCS canonical-vector constructor, and preserves the typed #449 compound key as a component. `pnpm exec nx test rosetta-tapestry`, `ingress-refinery` and `projection-adapters` exercise the bounded consumer.

For the [source-qualified English Form reference-candidate seam](docs/spec/TEXT_CORE_EXTERNAL_REFERENCE_CANDIDATES.md), use independently verified OEWN and Bilqis SKOS source references; local candidates are distinct, unranked and not an adopted translation or cognitive Tapestry.

## Current Apps

- `apps/rosetta-cli`
  Runs the aggregate demo, guarded-bootstrap inspection, verification, and tamper-negative proof.
- `apps/rosetta-api`
  Serves `/health`, `/registry`, `/demo`, `/inspect/bootstrap-gate`, and `/schemas` as read-only bootstrap inspection surfaces. See [single-scenario fixture inspection](docs/spec/BOOTSTRAP_INSPECTION_SINGLE_SCENARIO.md) for deterministic request selection and refusal behavior.
- `apps/rosetta-operator`
  Placeholder operator-shell surface, not the constitutional center.
- `apps/entif-site`
  Static public publication site, not a protocol execution surface.

## Commit Protocol

- Local commits follow Conventional Commits.
- Commit-message enforcement is wired through Husky and commitlint.
- `nx release` is not configured yet, but the commit history is being shaped so changelog/release automation can land cleanly later.

- [Draft source-reference VocabPack context](docs/spec/VOCABPACK_SOURCE_REFERENCE_CONTEXT.md): exact Pack/source evidence context for independently qualified local lexical and SKOS reference candidates.

- [Conditional source-reference Frame binding research seam](docs/spec/TEXT_CORE_REFERENCE_FRAME_BINDING.md): typed source-qualified candidate roles and exact evidence spans without semantic selection.

- [VER WP0 source-bound crosswalk review candidate](docs/spec/VER_WP0_SOURCE_CROSSWALK.md): provider-free replay preserving native trace identity, provenance, construction time and typed constructed calibration evidence.

- [Structural debt ratchet](docs/governance/STRUCTURAL_DEBT_RATCHET.md): enforce the owner-directed file/direct-directory budgets through the named Nx check and exact non-growth ledger.

- [Core Tile primitive library](docs/governance/TILE_PRIMITIVE_LIBRARY.md): existing Core envelope/build/verify semantics and narrower native dependency targets.

- [Source refinement library](docs/governance/SOURCE_REFINEMENT_LIBRARY.md): independently buildable existing parse-only canonical text owner, stable original ingress API, direct Nx operation.
