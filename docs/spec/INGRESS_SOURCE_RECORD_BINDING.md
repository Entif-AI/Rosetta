# Supplied-text source-record binding

Scope: #1951 (bounded implementation child of #1068; Source Substrate owner
#506). ROCK-3001 Core Spine identifier hygiene distinguishes immutable content
IDs from stable handles. The [Source Substrate addendum §5.2](../governance/20260412%20-%20Entif%20Source%20Substrate%20and%20Repository%20Provenance%20Addendum.md#52-artifact-and-manifestation-objects)
defines a manifestation as a concrete manifestation of a record. The existing
typed `SourceManifestation.sourceRecordCid` and source-substrate schema already
carry that relationship.

## Existing producer contract

`createParseOnlySourceEpisode(record, manifestation, request)` and
`refineTextArtifact(record, manifestation, rawText, policyRefs, lineage)` compare
`manifestation.payload.sourceRecordCid` with `record.cid` before classification,
fingerprinting or artifact/receipt construction. A mismatch throws exactly:

```text
Source manifestation record CID does not match supplied source record CID.
```

`refineTextToObservationArtifacts` uses the same existing refinement entrypoint,
so a mismatched pair cannot yield an observation, derived artifact, source span
or transform receipt. The supplied source record must be the exact immutable
record version identified by the manifestation, even when two records share a
stable/local handle or identical supplied text bytes. The existing parse-only
mode refusal and original valid matching results are preserved.

## Reproduction

From the repository checkout, run:

```sh
pnpm exec nx test ingress-refinery
pnpm exec nx test canonical-cache
```

The focused synthetic `source-record-binding.spec.ts` exercises individually
content-addressed records and manifestations, exact matching pairs, different
local handles, and distinct immutable records sharing one local handle. The
test-only baseline at signed main `ff3a1fa1` reproduced all three existing
entrypoints emitting lineage for incompatible record/manifestation identities.
The matching-pair control passed on that baseline. The correction preserves
the matching-pair outputs and refuses the inconsistent pairs.

This repairs the existing relation, without redefining source-record or
manifestation identity. It does not implement capture, arbitrary envelope
validation, raw hash/encoding admission, chunking, durable materialization or
context selection. Those existing owner contracts remain separate. The
independent UTF-8 byte extent defect is #1949.
