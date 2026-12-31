# Derived artifact source span offset validation

Scope: #1955, one malformed-offset conformance leaf of #1068. The existing
`SourceSpanRef` declares numeric `startOffset` and `endOffset` with source
record, manifestation and text hash references. Source Substrate StdPack
requires `sourceSpans` on the existing derived artifact shape. ROCK-3001 Core
Spine identity/provenance and Source Substrate §5.2 preserve the source objects.
The canonical source-span parent #1068 explicitly calls for rejecting
malformed span offsets.

## Existing lightweight validator

`validatePayload('source.derived_artifact', payload)` checks each existing
source span's offset values in addition to the already required fields.

- A present offset must be a nonnegative JavaScript safe integer. No coercion
  of strings, null, fractional, non-finite, negative or imprecisely
  representable coordinates.
- When both offsets are valid, `endOffset >= startOffset` is required. Equal
  endpoints remain valid for an empty extent.
- Missing fields continue to produce the existing missing-required-field
  error; a malformed value or reversed interval yields a specific span-indexed
  diagnostic. Multiple spans are evaluated independently.

This is structural validation of existing derived-artifact numeric offsets.
It does not resolve source bytes, prove hash/record identity, reinterpret
other coordinate families, change Core or Pack schemas, or establish storage,
rights, policy or source admission. #1949's exact UTF-8 extent and #1951's
source-record relation repairs remain separate. The broader #1068 stays open.

## Reproduction

From the pinned checkout:

```sh
pnpm exec nx test rosetta-schemas
```

The focused synthetic `derived-source-span-offsets.spec.ts` reproduces eleven
malformed offsets previously admitted by the existing validator on signed
baseline `ff3a1fa1`. It also verifies ordinary/equal endpoints, exactly
representable maximum values, multi-span diagnostics and the original missing
field refusal. After the guard all eleven malformed cases refuse and both
original controls retain their exact result.
