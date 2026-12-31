# Candidate nonReplayable Conjecture justification and audit fallback (#563)

This narrowly scoped candidate follows [#563](https://github.com/Entif-AI/Rosetta/issues/563), the Conjecture semantics in [ROCK-3001 Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md), and actual [`createConjecture`/`createEvaluation`](../../packages/rosetta-core/src/lib/rosetta-core.ts). Runtime replay cassette classes are #1035; authoritative execution tape and capture coverage are #1038; receipt-family ownership is #158. The optional-layer emission/profile decisions remain #1126/#932. Apply the proposed semantic rule to any admitted Conjecture layer; the fixture uses only current Core L1–L3 kinds and does not introduce Layer 4 emission or promotion authority.

## Concrete gap and proposed minimum record

A current actual `rosetta.conjecture` can have `nonReplayable: true` and valid Core content integrity with no structured justification. It remains an immutable historical artifact including original source, layer, alternatives, weights, selected reference and method. A later review may change weights/selection, even retain the same label, but it creates a different content CID with explicit lineage; it cannot rewrite the original or make its historical evaluation reproducible by assertion.

A proposed content-addressed companion justification binds the exact original Conjecture CID, source CID, method and version. It is a candidate record, not a new Core kind or revised schema. Retain the exact input snapshot CID even when some transient context or external dependency is unavailable; snapshot means the preserved inputs/known omissions, not a claim of full reproduction. Bind the actual versioned dependency observation and the separate unavailability evidence reference, a reason class, explicit unavailable component and human-readable explanation; missing or unverifiable references fail closed. If a version is genuinely unavailable, preserve that observed missing fact for review; do not mint an invented version or treat an unbound justification as admitted.

| Proposed reason class | Required observed unavailability and dependency linkage |
| --- | --- |
| `external_model_dependency` | Pinned method/model or system revision and evidence exact dependency bytes/artifact cannot be obtained for reproduction. |
| `randomized_sampler` | Pinned sampler/configuration and evidence exact random/entropy state required to reproduce is unavailable. |
| `missing_reproducible_environment` | Pinned runtime/known environment and evidence the exact required lock/environment artifact cannot be reconstructed. |
| `unavailable_transient_context` | Captured input snapshot and exact missing transient dependency/context with evidence of unavailability. |

A runtime recording gap alone is not one of these reasons. It must name the actual semantic dependency and separately retain the runtime coverage gap under #1038. An unresolved/missing justification does not erase the recorded Conjecture, but prevents this proposed replayability audit from treating it as admitted complete evidence.

## Material downstream use and fallback

Materiality is a source-owner determination about a decision or evaluation that depends on the conjecture; the checker cannot infer it solely from a graph edge. Preserve direct reference to the original exact Conjecture and exact justification, not just its label or successor. For a materially dependent replayability audit, emit or reference an existing `rosetta.evaluation` with direct parents for the original and justification; do not invent verdicts or encode audit status in a weight. Use `unknown` when the reproduction or relevant assessment remains undetermined; use `partial` only where a separately identified independent check establishes a specific bounded portion and the audit explicitly references that evidence. A full `pass` on replayability/material completion cannot derive from the non-replayable original alone. A separately supported pass/fail/deny claim about another exact property is its own evaluation, not this replayability fallback. Historical-only inspection may preserve an exact justified artifact without asserting a material downstream result.

New source evidence, model version, snapshot, or later assessment produces a distinct linked evaluation/conjecture if warranted; replaying an old audit record reproduces its original evidence/meaning, not the missing inference. The original remains inspectable and its `nonReplayable` state is preserved. #240 may generalize fixture coverage after semantic-owner review; future schema/catalog validation consumes the agreed field set.

## Reproduce

```sh
pnpm install --frozen-lockfile
node docs/spec/NONREPLAYABLE_CONJECTURE_WITNESS.mjs
```

The [actual-source witness](NONREPLAYABLE_CONJECTURE_WITNESS.mjs) uses shared Rosetta JCS/CID, actual `createObservation`, `createConcept`, `createConjecture`, `createEvaluation` and integrity verification with independently authored synthetic inputs and a deliberately bounded companion checker. Its [20-case machine-readable receipt](NONREPLAYABLE_CONJECTURE_RECEIPT.json) records all expected and actual scoped outcomes. Two complete guarded Node 24.14.1/Jiti 2.4.2 runs matched exactly; registry, authority, semantic and nine registry/authority tests passed. It demonstrates the bare boolean Core integrity gap, explicit reason and exact source/snapshot/dependency/evidence binding, direct audit fallback, independent partial evidence, rejection of stale/wrong/tampered records and old justification reused for a newer revision. It preserves a separate historical source with original exact alternatives; no model execution, external data acquisition, Core schema change or new authority is introduced. The fixture proves structure/binding and named test outcomes, not real source trust or completeness or general execution/replay semantics.
