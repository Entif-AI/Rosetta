# TRACE-SRC disclosure input admission

Authority: [#1665](https://github.com/Entif-AI/Rosetta/issues/1665), the existing [TRACE-SRC plan](../../plans/trace-src.md), the Source Substrate artifact boundary, and the [public/private operation boundary](PUBLIC_COMMONS_AND_PRIVATE_OPERATION_BOUNDARY.md). This is a narrow input-admission repair to the existing `trace-src-redaction-v1` fixture derivative. It adds no provider protocol semantics and does not authorize live capture or publication. [#1188](https://github.com/Entif-AI/Rosetta/issues/1188) retains consent/retention authority and [#1666](https://github.com/Entif-AI/Rosetta/issues/1666) retains normalization.

## Disclosure input contract

The derivative uses a disclosure allowlist. Known string identifiers and ordinary strings handled by the structural sanitizer become deterministic ordinals; known enum fields stay explicit. Unknown field names and values are dropped and counted without copying them into the manifest. The existing time substitution remains relative to the input's first observed time. Identical admitted input preserves v1 fixture bytes and manifest behavior; rejected input yields neither a derivative nor its manifest.

The prior generic recursive fallback returned numbers, booleans and null unchanged even when they were untyped root values or nested in an otherwise permitted container. A control-looking object nested within free-text parts could also preserve arbitrary numeric and boolean fields. This repair rejects unsupported untyped primitives rather than redacting them into apparently valid structural facts. In particular:

- A scalar string handled by the sanitizer remains substituted; a generic JSON number, boolean or null is refused. A recognized root enum remains as before.
- `parts` is admitted as an array of strings for this structural fixture profile; a nontext or structured payload must be handled by a separately reviewed profile, not traversed as free text.
- The raw numeric `c` structural counter is admitted only at the root envelope with `v`, as a nonnegative safe integer strictly below the bounded input's frame count. This is a conservative fixture admission check, not a claim about provider-wide counter semantics.
- An explicit boolean `end_turn` belongs to a known message envelope (`message`/`input_message`, directly or within root `v`). The explicit `error` and `error_code` null sentinels remain valid. This preserves known structure without making generic primitive values public.
- A recognized `p` structural pointer remains root-only, must match the entire string (including absence of trailing line delimiters), and numeric segments must be canonical nonnegative safe integers. Malformed or unsupported pointer strings refuse the window rather than being silently omitted. The pointer and counter checks do not interpret values as source truth.
- Invalid JSON or unsupported disclosure input throws the fixed diagnostic `Unsupported trace fixture disclosure input.` and never includes the rejected value. The complete requested window must pass before any result is returned; a late invalid frame does not yield an earlier partial fixture.

The v1 deterministic output rules and checked-in historical captured derivative, redaction manifest and source-bundle identities are unchanged. The more conservative admission boundary refuses inputs previously passed through, rather than rewriting their bytes under the same profile. Previously admitted published bytes are independent source evidence; a future authorized regeneration or changed profile requires its own immutable manifestation and receipt. The synthetically reproduced defect is not evidence about unavailable private originals. This fixture admission check complements, rather than replaces, source rights and review.

## Read-only verification

Run these with normal workspace setup:

```sh
pnpm exec vitest run packages/source-substrate/src/lib/trace-source.spec.ts packages/source-substrate/src/lib/trace-disclosure.spec.ts
pnpm exec nx run source-substrate:test
```

The new cases use only synthetic values: raw root primitives, nested scalar/structured parts, malformed/nested counter or termination controls, nested or non-safe pointer, a malformed JSON diagnostic that previously exposed the parser input, and a late rejected frame. A literal admitted fixture establishes byte equality with the prior implementation and preserves typed controls and dropped-field evidence; existing fixtures verify published byte/digest identity separately.

Do not run `tools/trace-graph/derive-source.mjs` for these checks: it takes an operator-authorized private input/receipt path and writes the historical public derivative files. This change does not run that tool, read a private capture, write a new derivative, or accept any live data. The currently stored public v1 artifacts remain untouched.
