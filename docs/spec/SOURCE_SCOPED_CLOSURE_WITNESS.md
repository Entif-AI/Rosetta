# Source-scoped closure evidence: clean-room candidate (#1895)

This is the first bounded fixture proposed in [#1895](https://github.com/Entif-AI/Rosetta/issues/1895). The issue's research question is how Rosetta distinguishes missing information from an explicit negation, a rule-derived positive, and a negative under an explicitly locally closed predicate. The inputs are original synthetic greenhouse/field-note records, not ClosureBench's dataset or source code. Native format, licensing, translation/round-trip and semantic Profile adoption are deferred to their owners.

## Evidence contract crosswalk

| Fixture artifact | Required identity / meaning |
| --- | --- |
| Source snapshot | `ref`, owner version token and content CID of exact finite facts/rules; presence is a synthetic fixture, not verified real source completeness. |
| Closure assertion/contract | Immutable CID, exact source tuple, OWA/CWA/LCWA mode, explicit complete predicates, separately supplied evidence reference, predecessor when changed. Even matching predicate name cannot reuse authority across source or revision. |
| Query/result | Exact query CID and actual existing #1877 `query.result.v1` candidate record with admitted universe, source identity, bounded coverage, termination and currentness. `OBSERVED_EMPTY_COMPLETE` means the declared query frontier yielded no candidates; it does not establish open/closed-world predicate truth. |
| Reasoned answer | `TRUE`, `FALSE`, `UNKNOWN`, or fixture `REFUSED`; exact reason distinguishes asserted/derived positive, explicit negative, scoped closure, no/mismatched contract, unresolved coverage and unsupported/contradictory evidence. Exact source/contract/query/result references are preserved. |
| Evaluation | Separate fixture expected-vs-actual case receipt; it checks the known synthetic oracle, not a model, authoritative source, actual operator decision or permission to mutate. |

The ground reference oracle permits only finite unary atoms and positive ground Horn rules, up to 32 facts and 16 rules (1–4 antecedents). It computes forward closure without inventing facts or inferring backwards. Contradictions, malformed or unsupported fixture logic, changed source/contract bytes and wrong scope are refused or explicitly unresolved. For a missing target, OWA remains unknown; CWA is false only within the explicitly supplied exact snapshot contract; LCWA is false only for its named complete predicate. A partial query remains unknown. Missing contract remains unknown even after actual #1877 reports a complete empty query. Later narrowing that retains the predicate preserves false; narrowing that removes it reopens the answer to unknown. The old contract and result are immutable and replayable. This is a source/revision-bound test model, not authority to assert a complete real world or a full rule engine.

## Reproduce and review

```sh
pnpm install --frozen-lockfile
node docs/spec/SOURCE_SCOPED_CLOSURE_WITNESS.mjs
```

The [witness](SOURCE_SCOPED_CLOSURE_WITNESS.mjs) runs actual Rosetta shared JCS/CID and `createBoundedQueryResult`/`queryAbsenceEvidence`, alongside the independent, deliberately bounded oracle. Its [machine-readable 19-case receipt](SOURCE_SCOPED_CLOSURE_RECEIPT.json) records each exact expected/actual case and separate query observation, original immutable source/contract records and repeated equality. Two complete guarded executions with Node 24.14.1/Jiti 2.4.2 matched exactly; registry, authority and semantic checks passed. The actual query helper reports `OBSERVED_EMPTY_COMPLETE` in the same missing-atom triple and without a closure contract, yet the latter remains `UNKNOWN`. The old LCWA contract replays to its exact prior false result after the narrowing sequence. Direct candidate #1877 is already integrated in #1899, still pending human normative ratification; it does not decide completeness. #1810 retains native source admission, #1561 compatibility search, #1800 claim verdicts, #158 canonical receipt and #240 conformance-report ownership. No Pack or schema registry kind, action mapping, external code/data import, network, or mutation is introduced. Before native interoperability, resolve license and field-level mapping, unknown/extension preservation and evidence-owner ratification; do not silently infer a production Profile from fixture identities.
