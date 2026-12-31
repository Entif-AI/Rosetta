# Activation candidate evaluation evidence v1 (#1500)

Proposed fixture-only exchange Profile `activation.candidate-evaluation.v1`, version `1.0.0`, owned by `@entif-ai/rosetta-schemas`. The public record is a derived projection of attributed Observation/Evaluation/Receipt evidence; no Core kind is added. The exported creator/parser and JSON schema record the selection outcome and visible constraints without standardizing the private ranking mechanism. #1036 retains memory typing, #1478 route planning, #1479 context budgets, #158 generic Receipts, and #573 semantic identity. The content digest uses the existing governed-record helper and commits metadata, not the truth or authorization behind refs.

## Existing Core and evaluation-Profile composition

[ROCK-3001](../../../docs/RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) already owns Evaluation, epistemic assessment, immutable identity and provenance. The checked-in draft [Evaluation Profiles Schema Pack](../../../packs/schema-pack-evaluation-profiles/pack.json) (ROCK-3010-SALIENCE-EVALUATION v0.1.0) exports [salience.evaluation.v1](../../../packs/schema-pack-evaluation-profiles/schema/salience-evaluation.schema.json) (#1694) and [counterfactual.evaluation.v1](../../../packs/schema-pack-evaluation-profiles/schema/counterfactual-evaluation.schema.json) (#1695) as version 1.0.0 Profile schemas over Core Evaluation. Their [Core-descent and semantic crosswalk](../../../docs/governance/genesis/SEMANTIC_AUDIT.md#321-pack-defined-evaluation-profiles) explicitly preserves their different authority and draft status.

- Salience expresses attributed Impact, Exigency and Novelty assessment over declared scope and evidence; it does not decide selection, activation, ranking or execution. The owning [Salience validator](../src/lib/salience-profile.ts) supplies its existing assessment and evidence semantics.
- Counterfactual expresses a historical, bounded comparison with evidence cutoff/frontier, candidate version, replay posture, comparison evidence and validity scope; the owning [Counterfactual validator](../src/lib/counterfactual-profile.ts) preserves the distinct Core verdict and comparison disposition.
- This proposed activation candidate record projects a producer-reported selection/defer/reject disposition for an exact request/candidate along with public freshness, rights, hydration and ambiguity observations. It uses its existing `evaluationRefs`, `evidenceRefs`, `provenanceRefs` and `receiptRefs` to refer to existing source-owned assessments where relevant. A named factor observation or alternative comparison ref does not become, replace or validate a Salience or Counterfactual Evaluation. Keep their exact source scope, version, evidence and separate verdict with those owners: the derived projection alone does not establish them.

This crosswalk documents composition of current contracts, not a new universal assessment family, normative Profile admission or a rule requiring either optional source Profile in every activation result. The existing parser/schema, public observation fields and private ranking boundary remain unchanged; #1500 retains owner acceptance.

## Public exchange

- `evaluationRef` identifies the producer's logical assessment. Query/task/concept-signature refs identify its request. Candidate identity is a stable reference plus exact version or CID; candidate Profile may be unknown. `observedAt` and `recordedAt` distinguish observation from record time. Changed metadata is a new `recordId`, with exact `supersedesRef`; storage/chain resolution stays external.
- Optional factor observations are named by dimension ref, observed or unknown, bounded scalar value and nullable unit ref, evidence and reason refs. Numeric observations need a declared unit; zero and false are values, unknown is null. The schema neither orders nor weights factors. Producers can omit undisclosed factors. Reason/rationale references name bounded public explanations; inspect their disclosure rights separately.
- Freshness, rights and their source evidence are independent fields; a known rights outcome needs scope, named policy and evidence. Denied/restricted/unknown may be suppressed, rejected, deferred or abstained, but this bounded Profile refuses an attributed selected outcome unless rights are explicitly admissible. It does not decide rights or validate external authority.
- Hydration requirement is separate from observed outcome. Token estimate (integer tokens) and latency (milliseconds) distinguish zero from null. Cost is an external evidence ref, never a ranking coefficient. Required hydration must complete before selection; unknown, failed or declined hydration cannot support a selected record. Ordinary cache/resource observations confer no authority.
- Clear, near-tie, ambiguous, and insufficient-evidence outcomes are separate. Near-tie/ambiguity cite alternatives and evidence; insufficient evidence cannot be selected under this candidate Profile. Historical stale or near-tie records retain their stated disposition and rationale rather than being rewritten by an external ranking policy.
- The disposition is a producer-reported selected/rejected/suppressed/deferred/abstained result, not a truth, execution, publication or mutation decision. Evaluation, policy, provenance and receipt refs are distinct. Independent authorities must resolve and validate them before relying on the output. Unknown fields and incompatible Profile versions fail closed; no coefficients, normalization, thresholds, private scores, calibration or ranking logic are required or admitted as extra fields. This is not a requirement to publish protected evidence.

## Run the public fixture conformance

```sh
pnpm install --frozen-lockfile
pnpm exec nx test rosetta-schemas
pnpm exec nx sync:check
pnpm run governance:descent
```

The synthetic tests cover current selection, near-tie, stale rejection despite relevance, rights denial, measured hydration, failed hydration/defer, unknown evidence/abstention, different synthetic producers with the same public projection, invalid truth/weights, opaque rights/selection contradiction, exact candidate/request, unknown and numeric missingness, comparison scope, append-only metadata identity, tampering/rehashed contradiction, and exact JSON schema/catalog linkage. No learned ranking, protected calibration, private memory, provider lookup, live authority or execution is used. The broader owner must separately establish supersession lineage, evidence authenticity and downstream admissibility.
