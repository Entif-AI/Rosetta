docs/spec/TEXT_CORE_POSTGRES_PARITY.md[2K[1G# Text-Core TC-007 PostgreSQL/pgvector local baseline (#1159)

## Authority and scope

TC-007 implements the first local database fixture beneath #11's immutable Tapestry and resource-domain retrieval law, after #10 promotion, the signed #1964/#1966 composed proofs, and the owner-merged #1194 cache parity. It consumes Core Spine v3.0.0 Tile identity, Tapestry references and receipt membership, ROCK-3111-C/RRP and the checked-in source/derived schemas, and #711 domain comparison. ROCK-3002 and ROCK-3005 are presently suite declarations in the DocID registry, not additional checked-in storage law. Normative Staging Doctrine §5.1 names PostgreSQL JSONB/RLS and pgvector at Text-Core; Genesis Security, Rights and Agentic Control §3 requires rights before retrieval. No protected selection, ranking, cache policy, rights or production admission (#994/#1295/#1296) is changed.

## First migration and trust boundary

The existing in-memory direct CID store remains unchanged. Apply [text-core-v1.sql](../../packages/rosetta-store/sql/text-core-v1.sql) in an owner-controlled dedicated schema after creating the vector extension in public.

| Record            | Meaning                                                                                                                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| tile              | Exact CID and original serialized envelope bytes plus SHA-256; JSONB equivalent for relational inspection. The Core verifier validates actual CID/semantic integrity; the byte hash is not a replacement CID.               |
| tile_scope        | Owner-materialized existing resource scope, tenant, classification, purpose, task, consumer, rights domain, policy and source bundle refs/domain. Metadata is queried before payload; it is not a grant or decision issuer. |
| source_bytes      | Separately held original bytea under the exact manifestation CID and justified source byte hash; JSONB reserialization does not recover these bytes.                                                                        |
| cache_snapshot    | Separate trusted owner-side #1194 typed snapshot, including revision/dedupe/correction/source-package refs. No fixture reader grant/policy: a Tapestry root cannot authorize other cache members.                           |
| recall_projection | Subordinate vector lookup, keyed to canonical Tile. Removing it cannot remove canonical truth or change required membership.                                                                                                |

The migration enables default-deny RLS without roles or policies. The runnable fictional fixture explicitly creates its non-superuser SELECT role and fixed scope policies in its disposable DB, and verifies actual role/RLS. These synthetic policies do not authenticate a live consumer or determine production scope. Trusted fixture preflight compares the independent owner snapshot with the current request using the existing #11/#711 equality and requires a complete exact decision for every required CID. The SQL reader starts a read-only repeatable-read transaction, checks authorized stored member metadata and existence of the exact manifestation byte row, then issues the payload query only after complete admission. A hidden or missing member fails the whole read with the metadata-free unavailable response. Fresh reader validates stored bytes/hash, JSONB equivalent, exact CIDs, manifest roles and receipt closure using existing verification APIs; it does not reconstruct missing payloads or re-run ingestion. Vector recall is restricted to the required set and RLS. A separate trusted read-only owner query compares the existing cache snapshot and all six invalidation outcomes; it is not consumer-facing Tapestry data. The SQL role and fixed test case do not establish generic operational authorization or adversarial database metadata protection.

## Reproduce locally

Use source-qualified PostgreSQL 17.12 and pgvector 1.0.0, with the existing frozen Node/pnpm dependencies. From the repo as a nonroot user, run:

```bash
node packages/ingress-refinery/tools/text-core-postgres/run.mjs /absolute/postgresql/bin
```

Specify the directory containing the matching native postgres, initdb, psql, pg_isready and pg_controldata binaries with pgvector installed. The command creates an exclusive OS-temporary rtc- directory, a new disposable cluster, peer authentication, a private per-run Unix socket (TCP disabled), and fictional identities. It never connects to an existing cluster or uses provider credentials. It exits the producer and first postmaster cleanly, restarts the same PGDATA in a distinct new postmaster, then runs a different consumer using only persisted DB content and the reference/digest oracle. No producer payload is in that oracle. Both actual postmasters must stop cleanly; the runner removes only its own temporary directory. Failure aborts the fixture. Use a short OS temporary path if the Unix socket path limit is reached.

The test migrates the existing exact 19-reference fixture and #1194 snapshot; independent schemas cover complete read, missing member, present denied member, missing root, and recall omitted. Additional controls change current owner purpose/decision before SQL access, and independently exercise actual SQL scope/purpose refusal. The inaccessible extra recall candidate is closer than the allowed candidate but excluded; removing recall leaves exact canonical state unchanged.

This local-db proof targets same-directory server process restart; it does not claim host/VM reboot persistence, general migration of arbitrary production stores, physical database security or acceptance of #11's live authorization contract. #12 source family implementation is downstream.
