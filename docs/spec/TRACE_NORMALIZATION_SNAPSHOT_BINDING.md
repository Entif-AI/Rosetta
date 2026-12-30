# Trace normalization snapshot-to-record admission

**Owner:** [#1666](https://github.com/Entif-AI/Rosetta/issues/1666), existing [`trace.normalization.v1`](../../packages/rosetta-schemas/docs/trace-normalization-v1.md) fixture-only derived Profile. Inspected signed main `33ece274f721c3616ee077295ea2a30afc28f677`. This is an internal-coherence validator repair; the source/fixture contract #1665, shared JCS helper #528/#1693 and downstream graph/kinematics ownership remain unchanged. No new schema fields or Core kinds; no private source used.

## Observed red evidence

The exact prior `parseTraceNormalization` already rehashes the report, checks record order, dictionary identity, snapshot membership and reconstructed bytes, delta predecessor and all five lifecycle dispositions. It nevertheless accepted all six independently corrupted report fields when the mutated report digest was recomputed: unbound snapshot sequence, unrelated run reference, unrelated window reference, false cumulative record count, nonadvancing cumulative source bytes and zero bytes at first materialization. Actual prior source with new tests: 6 failed (expected rejection did not occur), 20 passed, including the noncontiguous sequence positive control. The fixture is the checked-in synthetic `generated-edges.json` (no actual capture).

The validator accepts internally inconsistent claims that downstream projection and kinematics consume: each can report snapshot source sequence, run/window, source bytes and record count without re-reading the original source. A digest asserts byte identity of the report, not internal consistency of its fields.

## Contract and repair

At admission, join each snapshot to a report record with the **exact** `sourceSequence`. Require run and window identities to equal that record’s identities; cumulative `recordCount` must equal its one-based position in ordered report records. Cumulative source byte count must be positive for first materialization and strictly advance for later distinct snapshot boundaries. These rules follow the existing normalization producer and complete-materialization boundary. A sparse source-sequence history remains valid; sequence numbering does not equal record count. Tests mutate only the specified fields, preserve shape, rehash actual canonical report bytes, and require the owning validator’s refusal.

Exact source-byte counts and record-to-snapshot fidelity remain independently verifiable against source evidence. The validation operates exclusively on the supplied report and does not certify original source authenticity, producer identity, rights, observation truth or causality. The existing JSON schema shape, original generated fixture bytes and all previously valid normalization semantics remain unchanged.

## Reproduce

From a clean checkout, using pinned Node and frozen dependencies:

```sh
pnpm exec vitest run packages/rosetta-schemas/src/lib/trace-normalization.spec.ts
```

The actual existing package test target includes the regression file (`pnpm exec nx run rosetta-schemas:test`). The owning validator and synthetic public fixture are used rather than a substitute parser. For a strictly synthetic producer replay (no captured derivative), run:

```sh
pnpm exec vitest run packages/ingress-refinery/src/lib/trace-normalizer.spec.ts --testNamePattern 'replays exact deltas|physical source bytes|retains malformed'
```

Regenerate derived authority projections with the actual repository governance generators and verify with `pnpm exec nx sync:check` and `pnpm run governance:descent`. The generated projection hashes and checked-in acceptance vectors bind the exact updated authority and test files. Source-byte observations and all existing receipt/projection contracts remain independent of this repair.
