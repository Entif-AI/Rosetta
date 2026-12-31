# Derived artifact source span reference validation

Scope: #1957, a bounded conformance leaf of #1068. The existing
`SourceSpanRef` declares string-valued `sourceRecordCid`,
`sourceManifestationCid` and `textHash` with numeric start/end offsets.
ROCK-3001 Core Spine's identifier-role and provenance rules distinguish
immutable evidence; Source Substrate §5.2 defines source records and their
concrete manifestations. The existing draft Source Substrate StdPack derived
artifact shape requires `sourceSpans`. The parent #1068 requires deterministic
source-manifestation references and explicit failure for missing hashes and
ambiguous source identity.

## Existing lightweight validator

`validatePayload('source.derived_artifact', payload)` already requires each of
the three fields. It now applies the existing nonempty-string check to present
values at each source span, with a span-indexed diagnostic for a malformed
value. It retains the prior missing-required-field diagnostic for absent keys,
the existing numeric-offset and interval checks, and the original ordinary
and equal-endpoint results.

This is structural conformance to an existing typed surface. The check does
not coerce, trim, rewrite or interpret the supplied references, impose hash
syntax or algorithms, prove identity resolution or source bytes, or change
Core, Pack schemas, ingestion, storage, rights, policy or authority. Existing
opaque but nonempty string fixtures continue to pass. #1949, #1951 and #1955
remain separate already integrated producer/offset repairs. The broader #1068
remains open.

## Reproduction

From the pinned checkout:

```sh
pnpm exec nx test rosetta-schemas
```

The focused synthetic `derived-source-span-references.spec.ts` reproduces 21
malformed reference values on signed baseline `9835929e`: null, numeric,
boolean, structured, empty and blank values for each required reference/hash.
It also verifies missing-field diagnostics for each key, unchanged valid
opaque references and an empty extent. The existing source-span offset suite
and source/ingress regression fixtures remain unchanged.
