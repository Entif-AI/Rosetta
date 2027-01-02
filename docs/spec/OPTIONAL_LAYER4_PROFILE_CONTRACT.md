# Candidate optional Layer 4 Episteme posture (#932)

[ROCK-3001 Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md), Meaning Pipeline, explicitly calls formal Layer 4 optional and centers the Core pipeline on 0–3. Its Profile discussion distinguishes Light, Full, Auditor and Forge but leaves precise conformance criteria to ROCK-3005. #932 owns this proposed trigger/profile interpretation; #907 owns declaration/negotiation, #1126 owns downstream runtime emission, #934 owns translators, #563 owns non-replayable Conjecture audit, and #1015 owns Veracity Vector carrier/derivation. No new normative Profile, axis, Core kind or runtime/default change is introduced by this candidate.

## Reconcile actual default with optionality

The checked-in [runner](../../packages/rosetta-pipeline/src/lib/pipeline-runner.ts) calls `runEpistemeLayer` unconditionally after Layer 3; current [options](../../packages/rosetta-pipeline/src/lib/pipeline-types.ts) have no Layer 4 profile switch. The actual [Layer 4 implementation](../../packages/rosetta-pipeline/src/lib/episteme-layer.ts) constructs `rosetta.episteme` from concept/frame/lattice references and a heuristic confidence based on coverage/conjecture presence. The `rosetta.matrix` subject is the observation CID; current output does not consume a separate Evaluation or emit the optional post-evaluation Conjecture. These are reference pipeline mechanics, not evidence of truth, an accepted Profile or universal Layer 4 obligation. Explicit invocation of current L0–L3 stages yields the same lower-layer outputs and no Layer 4; ordinary `rosetta.evaluation` can exist independently.

Proposed first release: retain the current default only as reference/demo compatibility; introduce explicit owner-approved profile/extension posture and per-request trigger in #1126 after #932/#907 ratification, without changing current behavior in this branch. Light/bootstrap conformance can omit Layer 4 generation. An implementation calling the default runner has not thereby declared an official conformance Profile.

| Profile role | Proposed Layer 4 consumption and generation posture |
| --- | --- |
| Light | May parse/retain/inspect known valid Layer 4 artifacts within its read scope; no Layer 4 generation requirement. Lower-layer and ordinary evaluation obligations remain intact. |
| Full | Core 0–3 support plus optionally selected explicit Layer 4 extension; `permitted` generation requires trigger and explicit request. A separately declared `required_on_trigger` extension has a scoped evidence obligation when trigger holds. Without opt-in, omit generation. Full alone is not automatic L4. |
| Auditor | Inspect/validate existing L4 and emit independent ordinary audit evidence under its own authority; no new domain Episteme generation by profile label. Absence in omitted profile is not a failed compliance row. |
| Forge | Full posture plus its own governed writer/extension rights; Layer 4 capability/trigger does not grant publication, promotion, ontology change or write authority. |

An unknown, unsupported, unadmitted or incompatible profile/extension state remains unresolved; no guessing. The candidate role/posture terms are fixture-local and #907/ROCK-3005 own eventual IDs/negotiation/certification. `required_on_trigger` is an evidence obligation within an explicitly selected extension, not automatic code execution or a requirement on every named role.

## Trigger and artifact flow

A single bounded check belongs in existing `rosetta.evaluation`. Layer 4 is justified when an explicitly requested epistemic assessment needs evidence aggregation across independently admitted evaluations, unresolved semantic ambiguity, or conflicting scoped evaluations, under an applicable selected extension. Distinct evaluation CIDs alone do not prove independence. Exact subject, source and evidence scope must match; unavailable or conflicting source bindings remain unresolved. Missing trigger or explicit request does not create an Episteme merely because an implementation can. In the explicitly required-trigger mode, missing requested generation/evidence is an incomplete applicable row, not a grant to act or false proof of fulfillment.

Preserve ordinary Evaluation verdict and evidence as their own CIDs; Episteme may consume evidence/evaluation references for an explicit claim, preserving supporting and contradicting references, contestability and unresolved uncertainty. Matrix is a separately scoped axis assessment with its own exact subject and version; no generic equivalence between a matrix, epistemic confidence, and an authoritative verdict. The fixture uses the current observation-subject convention and explicit parent crosswalk, leaving #1126’s matrix-subject and semantic-hypothesis lifecycle decisions intact. An optional post-evaluation Conjecture retains ambiguity/unresolved alternatives, subject to #1126 emission and #563 justification where applicable. No forced selection, source/semantic completeness inference, generic truth arbitration, Veracity Vector carrier decision, or write-admission change.

## Reference example and verification

```sh
pnpm install --frozen-lockfile
node docs/spec/OPTIONAL_LAYER4_PROFILE_WITNESS.mjs
```

The [actual-source witness](OPTIONAL_LAYER4_PROFILE_WITNESS.mjs) and [18-case machine-readable receipt](OPTIONAL_LAYER4_PROFILE_RECEIPT.json) exercise the existing pipeline, separate L0–L3 path, and actual Evaluation/Episteme/Matrix constructors. Plain `fern` with conjecture emission disabled still emits default L4; lower-only stages match without L4. Ambiguous synthetic input has actual L3 conjecture(s) and heuristic L4 contestability, but no separate Evaluation or L4 Conjecture emitted. A separate synthetic conflict example binds two explicit Evaluation CIDs as supporting and contradicting evidence to Episteme and retains a Matrix with declared observation subject and parents. It is a fixture, not a claim the source is true or that the current default runner already aggregates Evaluation records. The proposed policy fixture covers omitted/present Light, Auditor inspection versus generation, explicit Full/Forge opt-in, ordinary check, ambiguity, conflict, independent aggregation versus distinct IDs, required-but-missing evidence and wrong-source/duplicate/unknown input. Two complete guarded Node 24.14.1/Jiti 2.4.2 executions matched exactly; registry, authority, semantic and nine registry/authority tests passed. This checker does not execute downstream actions, fetch or admit authority.

ROCK-3002, #680/ROCK-3010 and #240/ROCK-3005 should retain first-wave 0–3/bootstrap evidence rows without requiring L4 when omitted. Optional/required profile fixture rows must follow the eventual accepted declaration and preserve applicability distinct from pass/fail. #43 retains release-blocking matrix policy; #994 retains actual write admission. #1126 consumes the accepted boundary, not a rival Episteme family or profile policy.
