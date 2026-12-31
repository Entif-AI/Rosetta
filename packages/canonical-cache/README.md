# canonical-cache

## Purpose

Provides the first canonical corpus cache behavior for clustering and lifecycle retention.

## Working Today

- ingests canonical artifacts into an in-memory cache
- indexes artifacts by byte identity, manifestation identity, record family, and conceptual cluster
- dedupes repeated normalized content by content fingerprint while retaining each raw evidence artifact CID
- links materially changed content into a record-family revision chain
- persists and reloads bootstrap cache state through a narrow backend interface
- ships a deterministic JSON-file backend for local/dev durability and fixture replay
- offers an explicit optional SQLite backend behind the same synchronous adapter, with atomic snapshots and exact stored-scope lookup under independently supplied owner admission
- marks only byte and manifestation matches as merge-eligible
- returns [detached four-layer dedupe proposal membership lists](../../docs/spec/CACHE_DEDUPE_PROPOSAL_MEMBERSHIP.md), so editing the returned proposal cannot rewrite index membership or the subsequent JSON-file replay
- retains correction events without deleting prior state

## Fixture Status

- executable
- in-memory operation, backend-backed persistence, and legacy local-path persistence are exercised through bootstrap fixtures

Run `pnpm exec nx test canonical-cache` or `node packages/canonical-cache/tools/reopen-parity.mjs` in the pinned Node 24.14.1 checkout. The proof uses a disposable local directory; the [detailed scoped parity contract](../../docs/spec/CANONICAL_CACHE_SQLITE_PARITY.md) separates local adapter proof, current owner admission and the later PostgreSQL restart.

## Not Yet

- the separate Text-Core PostgreSQL JSONB/pgvector baseline
- rich retrieval APIs
- evidence-gated merge workflows
- large-scale corpus operations

## Roadmap

- carry the verified local backend parity into the actual PostgreSQL JSONB/pgvector baseline before bulk ingest begins
- add richer query interfaces once durable storage semantics are broader than bootstrap replay
