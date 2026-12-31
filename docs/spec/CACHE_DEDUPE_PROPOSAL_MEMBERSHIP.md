# Canonical cache dedupe proposal membership

Scope: #1953, local parity conformance under #1194, with #793 retaining
the broader durable cache owner. The [Source Substrate addendum §10](../governance/20260412%20-%20Entif%20Source%20Substrate%20and%20Repository%20Provenance%20Addendum.md#10-deduplication-model)
defines distinct byte, manifestation, record-family and conceptual
deduplication. ROCK-3001 identifier hygiene keeps tile CIDs bound to immutable
content; clustering remains separate from merge authority.

## Existing producer behavior

`CanonicalCorpusCache.ingest(artifact)` returns the existing four
`DedupeProposal` values. Each `memberArtifactCids` list is a caller-owned
snapshot of its stored index membership at ingest time. Editing a returned
list cannot insert/remove an index member, affect a later merge eligibility
assessment, or corrupt a later persisted JSON-file index. Actual ingests
continue to extend membership in the existing order and repeated ingests
remain idempotent with respect to the four memberships.

The cache's four keys, byte/manifestation merge-eligibility rule, broader
cluster non-merge rule, canonical/raw evidence bookkeeping, correction
retention, revision behavior, public return type and backend serialization
are unchanged. This correction does not alter the backend/query/rights owners
or validate arbitrary historic backend state.

## Reproduction

From a pinned repository checkout:

```sh
pnpm exec nx test canonical-cache
```

The focused synthetic `dedupe-proposal-membership.spec.ts` creates two distinct
valid artifact CIDs with matching four-layer keys. At signed main
`ff3a1fa1`, replacing a returned list member with a nonexistent CID replaced
the actual stored member across all four indexes, including after JSON-file
save/reload; appending a nonexistent CID to a singleton falsely reported
byte and manifestation merge eligibility on repeated ingest. The unmodified
control passed. After the correction, the legitimate original/successor
membership lists and eligibility are preserved; the same unmodified control,
raw evidence and existing ordinary cache tests pass.
