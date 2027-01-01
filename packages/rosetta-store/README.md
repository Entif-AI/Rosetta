packages/rosetta-store/README.md[2K[1G# rosetta-store

## Purpose

Provides a simple in-memory tile store with rights checks.

## Working Today

- stores tiles by CID
- guards reads by rights scopes
- resolves multiple tiles by CID

## Fixture Status

- executable
- the direct CID store remains in memory; the [Text-Core PostgreSQL/pgvector migration and disposable restart fixture](../../docs/spec/TEXT_CORE_POSTGRES_PARITY.md) provides the first separate local durable witness

## Not Yet

- production durable store adapter (the local TC-007 proof is separate)
- indexing beyond direct CID lookup
- audit logging

## Roadmap

- replace or sit in front of durable storage once the canonical corpus cache grows past bootstrap scope
