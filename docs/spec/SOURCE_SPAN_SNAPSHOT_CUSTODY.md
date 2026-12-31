# Source span snapshot custody

Scope: #1959, one source-span conformance leaf of #1068. ROCK-3001 Core
Spine's Tile canonicalization, immutable content identity and provenance
rules, Source Substrate §5.2 and the existing draft Source Substrate
StdPack's required derived-artifact spans govern this path. The existing
`SourceSpanRef` is a flat typed record of scalar offsets, record and
manifestation references and text hash. A derived artifact remains distinct
from the original Observation and source manifestation.

## Existing capture and projection

`createSourceObservation` captures its own span list and scalar span
records before computing observation identity, parents and canonical
content. Reusing or mutating the caller's list or span records does not
alter the previously returned Observation. The supplied order, repeated
spans, reference values, derived source-parent set, signal, observation ID,
CID and canonical bytes retain their existing semantics.

`refineTextToObservationArtifacts` independently captures the same
source-span values for its Observation, summary and extract. Each Tile's
span has independent custody. Direct mutation of one returned Tile
continues to be detected by `verifyTileIntegrity`; it does not change
untouched siblings or the separately emitted transform receipt. Normal
raw UTF-8 extents, source-record/manifestation binding, byte hash, summary
and extract identity, parent relationships and receipt identity remain
unchanged.

This implements existing typed representation custody. No generic Tile
freezing or deep-copy rule, Core/Pack/schema revision, new reference/hash
format, source-resolution claim, acquisition, durable storage, rights or
policy behavior. The wider source ingestion and acceptance contract #1068
remains open.

## Verification

From the pinned checkout:

```sh
pnpm exec nx test rosetta-core
pnpm exec nx test ingress-refinery
```

The focused synthetic `source-span-snapshot.spec.ts` files in each
package reproduce five aliasing failures on signed baseline `f197f23a`:
two caller-list/record edits and three sibling span edits. Two existing
normal/replay controls pass before and after the repair. Direct mutation
of an output is detected only for the changed output; untouched siblings
and the existing transform receipt retain their exact original content.
The same normal whole-ingress and Core fixture canonical, CID and receipt
readback are compared before and after.
