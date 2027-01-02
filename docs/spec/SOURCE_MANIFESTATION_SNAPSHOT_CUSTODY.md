# Source manifestation snapshot custody

Scope: #1961, a bounded first-wave conformance leaf of #506. ROCK-3001
Core Spine's immutable Tile content identity, canonicalization and
provenance rules, Source Substrate addendum §5.2 and the existing draft
Source Substrate StdPack govern the source record and concrete
manifestation distinction. The existing typed `SourceManifestation`
represents scalar source identity and metadata, a string-valued byte-hash
map and an access-requirement string list.

## Existing producer custody

`createSourceManifestationTile` captures its own typed payload record,
byte-hash map and access-requirement list before computing canonical
content and CID. Reusing mutable caller staging for a changed candidate
does not rewrite a previously returned manifestation. Normal scalar
metadata, optional fields, hash/reference values, list order, explicit
parents and record-versus-manifestation distinction stay unchanged.
Identical inputs yield identical canonical bytes and CID; changed input
has its own identity.

Direct mutation of a returned Tile remains detectable by the existing
`verifyTileIntegrity` check, without changing caller staging or another
independently produced manifestation. The existing supplied-text
source/manifestation binding and ingress outputs retain their normal
identities and receipt evidence.

This is existing typed representation custody only. No generic Tile
freezing or arbitrary payload-copy policy, change to Core or Pack law,
source authentication or hash grammar, new interpretation of access
requirements, rights/policy decision or live acquisition/storage
operation. #506 owns broader substrate hardening; #1068 owns the wider
ingestion and source-span acceptance contract.

## Verification

From the pinned checkout:

```sh
pnpm exec nx test source-substrate
pnpm exec nx test ingress-refinery
```

The synthetic `manifestation-snapshot.spec.ts` reproduces four staging
and sibling aliasing failures on signed baseline `f197f23a`, with
an unchanged ordinary control. It verifies caller scalar, hash-map and
list mutations preserve the previous exact manifestation, and direct
edits invalidate only the edited Tile. The direct normal manifestation,
source and full ingress output digests are compared before and after.
