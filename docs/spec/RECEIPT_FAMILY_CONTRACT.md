# Minimum receipt-family contract

Status: bounded companion contract, version 0.1.0; originally drafted in #1545.
Owner and adoption record: #158. Scope: the existing S0 lifecycle mapping and
its bounded executable seam consumed by #10 and subsequent Text-Core proofs;
not completion of all receipt emitters, retention, runtime sinks, signing/key
lifecycle, or conformance Profiles. The exact mapping's adoption depends on the
owner's explicit recorded ratification and integration, not this status label.

Authority: [Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md),
the existing [RRP payload](../../packs/rrp/schema/receipt.schema.json), and
[source substrate](../../packages/source-substrate/README.md). Core meaning wins
over this companion. This document defines the bounded `rrp:lifecycle.v1`
receipt convention; it adds no Core kind or mandatory field to existing receipts.

## Lifecycle crosswalk

| Lifecycle term | Representation                                                      | Boundary                                                                                                                   |
| -------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| session        | `rosetta.run`                                                       | One invocation/trace root; multi-run application sessions are an external grouping.                                        |
| task           | Run-scoped intent, represented by an action or action grouping      | A role, not a new first-wave tile. An application task identifier is not a CID.                                            |
| step           | `rosetta.action`                                                    | References its run; external execution is represented separately by `rosetta.toolcall`.                                    |
| artifact       | Existing observation or source artifact                             | Preserve raw observations, canonical artifacts, derived summaries/extracts, packages and episodes as distinct kinds.       |
| check          | `rosetta.evaluation`, or a source-layer `source.evaluation_receipt` | An assessment with explicit evidence, not a rewrite of an observation. The executable seam below uses the core evaluation. |
| outcome        | Verdict-bearing assessment plus the subject's resulting state       | A role, not a free-floating outcome object. Receipt claims attest the bounded result.                                      |
| receipt        | `rosetta.receipt`                                                   | Subject/evidence/policy/digest payload; the signed attestation and direct closure are distinct verification obligations.   |

`source.trust_matrix` is an input to assessment. It is neither a receipt stage
nor permission to promote. Source fetch/normalization/transformation receipts
remain evidence of their particular transformations, not duplicates of the
final lifecycle attestation. Later summaries, trajectories, memory, persona,
procedures and compiled context consume this ladder; they do not add peer stages.

## Verdicts and refusal

| Outcome              | Receipt verdict | Meaning of this bounded claim                                                         |
| -------------------- | --------------- | ------------------------------------------------------------------------------------- |
| pass                 | `pass`          | The named check succeeded for the exact subjects.                                     |
| fail                 | `fail`          | The named check was performed and failed.                                             |
| partial              | `partial`       | Only the stated portion completed; describe what remains.                             |
| deny                 | `deny`          | Policy explicitly refused the attempted operation.                                    |
| blocked-precondition | `unknown`       | A required prerequisite was unavailable; the requested completion is not established. |
| unknown              | `unknown`       | The assessment cannot determine the result for the stated reason.                     |

Every claim uses `rrp:lifecycle.<outcome>` and a nonempty statement explaining
the bounded result. `blocked-precondition` is a reason-qualified outcome, never
a sixth receipt verdict. An explicit policy refusal uses `deny`, not an
ambiguous missing-prerequisite result. A blocked operation can have a receipt
without a tool call: do not fabricate execution evidence. Its artifact subject
is the candidate/input, not a fabricated output. Missing prerequisite identifiers
belong in the check summary/statement; do not fabricate resolvable policy tiles.

In particular, the Core Spine glossary's Receipt is a signed attestation, and
Genesis security §5 preserves that role. The current local constructor creates
content-addressed receipt payload evidence without signing it. This explicitly
bounded unsigned fixture is not a verified signed attestation. The existing
[#722 signature boundary](BOOTSTRAP_RECEIPT_LAW.md#signature-and-verification-boundaries)
requires actual CID/signature verification for a required signed route;
`signReceiptEd25519` and `verifySignedReceipt` remain separate from the
constructor and direct membership check. #801 owns the additional typed
evidence, policy resolution, trusted key lifecycle and claim consistency
contract. No assertion of those gates follows from a local receipt or its
passing claim.

These claims do not aggregate multiple checks into universal success. A caller
must describe partial work and unresolved conditions honestly. The helper checks
structure and agreement, not the factual truth of prose or execution authority.

## Executable minimum seam

`createLifecycleReceipt` in `@entif-ai/rosetta-receipts` accepts an existing run,
action step, nonempty artifact subjects, core evaluation, explicit policy-evidence
array, outcome and statement. It rejects corrupted tiles, invalid supported
payloads, wrong run lineage, contradictory check verdicts and checks whose parents
do not bind the step and every artifact subject. Source-layer evaluation receipts
may be artifact evidence assessed by that core evaluation; the helper does not
silently reinterpret their lane-specific payloads.

The output uses existing RRP fields:

- `receiptType`: `rrp:lifecycle.v1`.
- `subjects`: exact run, step and artifact CIDs with session/step/artifact roles.
- `claims`: one reason-qualified claim referencing the check CID.
- `policyRefs`: exact supplied policy/decision evidence CIDs, possibly empty when
  unavailable or inapplicable. Presence is not proof of authority or validity.
- `digests`: SHA-256 of each distinct supplied tile's canonical body.

The direct bundle contains the receipt and all subject, check and policy CIDs.
Missing any required member fails the existing closure check. That check proves
local membership only; it does not recursively traverse source ancestry, authorize
disclosure, validate a caller-altered bundle, or verify policy validity. Consumers
must apply their rights and admission gates before retrieval or mutation.

Identical ordered inputs produce identical canonical receipt bytes and CID.
Changing a subject, check, policy, outcome or statement produces a different
receipt. The helper does not execute side effects, persist state or allocate a
new random identity; replay is construction of the same evidence object.

Supersession creates new subject/check/receipt artifacts while retaining the old
ones. Use the owning source or revision contract for explicit supersession
relationships. A changed receipt does not revoke its predecessor, nor does a
signature certify current rights, objective truth or profile conformance.

## Validation and ownership

The receipt package's executable fixtures cover all six outcome cases, loss of
each closure member, deterministic replay, contradictory verdicts, unrelated
checks, wrong run lineage, corrupted evidence and empty inputs. They are synthetic
and require no provider or model. Existing signing and termination tests remain.

#10 owns promotion transition law and refusal policy; #921 owns instrumentation
and sinks; #1056 owns privacy/retention; #240 and #1205 own conformance reporting.
#42's existing structural validation is retained. This seam neither completes
those issues nor certifies Light/Full/Auditor/Forge coverage.

Run `pnpm demo` and inspect `lifecycleDemo`: six synthetic outcomes expose their
canonical check, receipt, closure bundle, replay comparison and deliberately
missing-evidence result. A negative fixture is expected to fail closure; this
does not turn the entire demo into a failed operation. No provider is contacted.

Preflight: public governance, Core Spine, RRP, source substrate and the public
bridge were reviewed. The protected inverse-map review identified no operational
edge controlling this method-neutral receipt convention. No protected mechanism
or authority-map change is introduced. Validate with receipt fixtures,
`pnpm run governance:authority`, and `pnpm run verify` against `origin/main`.

## Current acceptance crosswalk and downstream consumption (#158)

This is the reviewable bounded companion mapping already implemented in
[#1545](https://github.com/Entif-AI/Rosetta/pull/1545), not a replacement for
ROCK-3001 or a ratification of the broader RRP Pack. ROCK-3001's Glossary (Run,
Action, ToolCall, Observation, Evaluation, Receipt), Data Model (immutable
content identities, provenance and revisions) and Conformance sections govern
these roles; the existing RRP manifest/schema and ROCK-3111-C own the Pack
artifact contract. The [Source Substrate](../../packages/source-substrate/README.md)
continues to distinguish source identity, manifestations, episodes, observations,
canonical material and derivatives. The first public mapping is #158's owner
contract; the maintained receipt implementation is
[`rosetta-receipts`](../../packages/rosetta-receipts/src/lib/rosetta-receipts.ts).

The ten [#158 acceptance criteria](https://github.com/Entif-AI/Rosetta/issues/158)
map to existing evidence:

| Owner criterion                           | Actual current contract or evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lifecycle role map                        | The seven crosswalk roles above reuse Run, run/action intent, Action, existing artifacts, Evaluation or source evaluation receipt, evaluated outcome and Receipt. No new peer role Tile.                                                                                                                                                                                                                                                                                               |
| Artifact and evidence boundary            | Existing source-aware records, manifestations, episodes, observation, canonical/derived artifacts and packages preserve their distinct meaning. A referenced artifact is a lifecycle subject only when it is the actual object of the bounded check; evaluation/source-transform receipts and trust matrices can support it without becoming the final attestation or a new stage. The current Text-Core promotion receipts name the actual derived subject and source/check evidence. |
| Verdicts                                  | Existing five verdicts and explicit blocked-precondition reason over `unknown`, as independently witnessed below. `deny` is an actual refusal, not missing evidence disguised as permission.                                                                                                                                                                                                                                                                                           |
| Normative ownership                       | ROCK-3001 governs semantic roles, RRP governs its receipt schema and Pack, and #158 owns this companion lifecycle mapping. #801 owns the separate semantic/key evidence hardening.                                                                                                                                                                                                                                                                                                     |
| #42 schema groundwork                     | [Closed #42](https://github.com/Entif-AI/Rosetta/issues/42) supplies existing required-field/receipt/source schema groundwork; the mapping neither reopens it nor asserts full SHACL execution.                                                                                                                                                                                                                                                                                        |
| #921 runtime recorder                     | [#921](https://github.com/Entif-AI/Rosetta/issues/921) consumes the mapping when recording runtime and passive source lineage, sinks and retention; it does not define a parallel receipt ladder.                                                                                                                                                                                                                                                                                      |
| #1056 privacy                             | [#1056](https://github.com/Entif-AI/Rosetta/issues/1056) consumes the same artifact/receipt lineage for privacy, retention and purge. A receipt never grants access or overrides the source owner.                                                                                                                                                                                                                                                                                     |
| #240 conformance                          | [#240](https://github.com/Entif-AI/Rosetta/issues/240) consumes bounded receipt verification as conformance evidence. The accepted [#1205 local report](BOOTSTRAP_CONFORMANCE_REPORT.md) preserves the receipt's claim vs the final closure outcome; no full Profile certification.                                                                                                                                                                                                    |
| Derivative lanes                          | Summaries, trajectory, memory, persona, procedures and compiled context reference existing source/evidence/assessment/receipt lineage; they do not create new peer lifecycle stages. The current [compiled-context public representation](../../packages/rosetta-schemas/docs/compiled-context-v1.md) is a consumer, not a replacement.                                                                                                                                                |
| Write, execution and derivation consumers | Current #994 and public successors of #946/#1015 use the existing lifecycle roles, exact evidence and receipt references through the concrete boundaries below.                                                                                                                                                                                                                                                                                                                        |

### Current public consumer handoff

- **#10 promotion (closed):** the [promotion transition contract](PROMOTION_TRANSITION_CONTRACT.md) consumes this receipt-family mapping and separately owns transition/state/refusal law. The actual [first composed Text-Core proof](TEXT_CORE_FIRST_COMPOSED_PROOF.md) and [two source families](TEXT_CORE_SOURCE_FAMILIES.md) use the existing Run/Action/Evaluation/lifecycle receipt over a source-linked extract as evidence for the distinct promotion receipt and Tapestry. Corrected source/evaluation produces new objects; original evidence remains.
- **#994 write admission (open):** the existing public [write-admission consumer](../../packages/rosetta-guard/src/lib/write-admission.ts) invokes `createLifecycleReceipt` over Run, Action, exact affected subjects and a verdict-bearing Evaluation. The receipt describes the observed bounded outcome; admission/checkpoint, execution and authority stay with [#994](https://github.com/Entif-AI/Rosetta/issues/994). This receipt map does not authorize writes, synthesize policy grants, or prescribe a runtime sequence.
- **#946 public successor #1513 (open):** [#946](https://github.com/Entif-AI/Rosetta/issues/946) is a closed migration tombstone. [#1513](https://github.com/Entif-AI/Rosetta/issues/1513) owns public guarded-execution representation: capability request, scope/policy/IAM decision, actual outcome, executor/ToolCall/Action/Observation/Incident refs, write-admission and existing receipt/closure/run/provenance references. Consume this mapping rather than invent a different attestation ladder. The draft public record's own field definitions and admission stay with #1513; no private transport, confinement, retry or execution logic is required here.
- **#1015 public successor #1516 (open):** [#1015](https://github.com/Entif-AI/Rosetta/issues/1015) is a closed migration tombstone. [#1516](https://github.com/Entif-AI/Rosetta/issues/1516) owns public multivalent assessment and derivation representation: existing source/evidence/evaluation, uncertainty/conflict, result, receipt and supersession references. A derivative assessment cites its existing evidence and bounded attestation; no new peer lifecycle stage, truth computation, ranking, or merge algorithm follows from this map.
- **#801 and #1295:** [#801](https://github.com/Entif-AI/Rosetta/issues/801) owns typed evidence/policy/key validity; [#1295](https://github.com/Entif-AI/Rosetta/issues/1295) consumes the common representation for halt/recovery and refusal evidence under its own authority. Neither is ratified by adopting #158's lifecycle map.

These are public representational handoffs. No migration tombstone is reopened
or private implementation commitment introduced.

### Exact current acceptance witness

The technical #1947 payload snapshot child was accepted and integrated independently; its [one-hop receipt](https://github.com/Entif-AI/Rosetta/issues/158#issuecomment-8256380771) confirms construction-time custody without changing this broader mapping.

The original #1545 contract was integrated by the owner at signed commit
`e8ee4b4c73b8fe0664589326a7de1e6b0b84a756` on 2026-09-07. Its original
companion document blob was unchanged at signed main
[`a53d225613f6d451e46e415790bd5ee24d5f9a6a`](https://github.com/Entif-AI/Rosetta/commit/a53d225613f6d451e46e415790bd5ee24d5f9a6a)
(2027-01-01); owner-integrated #10 and the scoped Text-Core technical proofs
make this first shared mapping independently concrete. The broader downstream
owner contracts remain open.

The existing `buildLifecycleDemo` was invoked once from that exact signed
source in a bounded offline Node 24.14.1 guest. Every observed receipt uses
`rrp:lifecycle.v1`, the exact session/step/artifact subject roles, the actual
Evaluation CID as claim evidence, exact supplied policy reference, five digested
canonical inputs, and six distinct direct closure members including the
receipt. Actual result:

| Outcome              | Claim verdict | Complete direct closure | Missing check closure | Identical replay |
| -------------------- | ------------- | ----------------------- | --------------------- | ---------------- |
| pass                 | pass          | pass                    | fail                  | yes              |
| fail                 | fail          | pass                    | fail                  | yes              |
| partial              | partial       | pass                    | fail                  | yes              |
| deny                 | deny          | pass                    | fail                  | yes              |
| blocked-precondition | unknown       | pass                    | fail                  | yes              |
| unknown              | unknown       | pass                    | fail                  | yes              |

The actual owner test source separately exercises every missing direct evidence
member, mismatched verdict/run/parent lineage, corrupted evidence and correction
preservation. Its 33 receipt tests and nine promotion-profile tests passed in
the prior bounded regression on exact read-only candidate tree `126f127e`;
receipt/Core/schema/Guard tracked source trees are byte-identical to signed
main for that verification. The exact signed-main workbench
[verification](https://github.com/Entif-AI/Rosetta/actions/runs/53116950696)
and [semantic governance](https://github.com/Entif-AI/Rosetta/actions/runs/53116950848)
were independently green. These actual evidence families are separate from
any future signed-route/Pack/profile release claim.

From the pinned workspace:

```sh
pnpm install --frozen-lockfile
pnpm exec nx test rosetta-receipts
pnpm demo
```

Review `lifecycleDemo`, exact claim outcome, direct evidence members,
`closure`, `missingEvidence` and replay. A failing/denied/unknown result can
have complete verified structural closure; it is not an execution success.
Only the owner may ratify this bounded companion map for #158. The proposed
adoption covers these ten criteria, not the broader recorder, signature/key,
policy, privacy, operational enforcement, source-authority or release gates.
