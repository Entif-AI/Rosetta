# Text-Core TC-007 PostgreSQL/pgvector local baseline (#1159)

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

## Actual bounded proof

At the signed owner-integrated base 97b30b24 (the #1194 acceptance), the first
executed candidate f4d4049 ran the exact checked-in command in a nonroot,
no-network Linux arm64 guest with Node 24.14.1, PostgreSQL 17.12 and native
pgvector 1.0.0. Producer PID 123 and fresh reader PID 154 were distinct;
postmasters 113 and 144 used the same PGDATA, and both stopped cleanly with the
previous PID absent and control state shut down. The producer was not rerun.

- Exact original 19-reference Tapestry (root plus 18 receipt members), same
  fixture digest
  a37b6c04f32eae396d4ac32cdabc566e19612cf7f441b434913dec891d7d032e.
  Every returned original serialized envelope byte hash and JSONB semantic
  equivalent passed existing CID/integrity and exact receipt closure checks.
- Separately recovered original source bytes (22 UTF-8 bytes) from actual
  PostgreSQL bytea; SHA-256
  c7bf1495cdd56e4a1086d030c363d7de6d571e9601e7f732374505833b0d562e,
  equal to the stored manifestation and immutable source span. No JSONB-to-raw
  inference or original text in the readback oracle.
- Five actual SQL refusals (missing member, stored denied member, missing root,
  wrong stored scope, wrong purpose) and two owner preflight refusals (changed
  purpose, denied member before SQL); outward unavailable result contains only
  status. RLS test role saw 19 of 20 stored Tiles and one of two stored vector
  rows; the closer hidden candidate did not appear. No recall projection
  preserves the same exact canonical retrieval.
- A separate trusted owner fresh read compared the #1194 full cache state
  d860ee6c591c28f4efc414fe0c94656e8518ec8b2138d48c8bb8c130fb2aa6ed
  and view 96939dcf599ace5efa260b4d27d2d7448ee553cce76d00ac12e8ea6787704df1,
  listing package/manifestation/record and revision/correction custody.
  Six policy outcomes matched: hit, entitlement/policy/source change, TTL
  expired, and source superseded. The Tapestry role had no snapshot SELECT
  grant; this owner read is not a descendant of root permission.

Existing 352 tests across 21 suites and catalog/Core descent/registry/authority
and semantic governance passed on the executed candidate. The first typecheck
exposed that newly extracted fixture-only helpers needed the same production
build exclusion as the existing composed fixture; this was corrected without
excluding them from the spec typecheck. Exact final source is revalidated
before review.

## Reproduce locally

The root-level fixture composes ingress, store and canonical-cache without introducing a reverse package dependency.

Use source-qualified PostgreSQL 17.12 and pgvector 1.0.0, with the existing frozen Node/pnpm dependencies. From the repo as a nonroot user, run:

```bash
node tools/text-core-postgres/run.mjs /absolute/postgresql/bin
```

Specify the directory containing the matching native postgres, initdb, psql, pg_isready and pg_controldata binaries with pgvector installed. The command creates an exclusive OS-temporary rtc- directory, a new disposable cluster, peer authentication, a private per-run Unix socket (TCP disabled), and fictional identities. It never connects to an existing cluster or uses provider credentials. It exits the producer and first postmaster cleanly, restarts the same PGDATA in a distinct new postmaster, then runs a different consumer using only persisted DB content and the reference/digest oracle. No producer payload is in that oracle. Both actual postmasters must stop cleanly; the runner removes only its own temporary directory. Failure aborts the fixture. Use a short OS temporary path if the Unix socket path limit is reached.

The test migrates the existing exact 19-reference fixture and #1194 snapshot; independent schemas cover complete read, missing member, present denied member, missing root, and recall omitted. Additional controls change current owner purpose/decision before SQL access, and independently exercise actual SQL scope/purpose refusal. The inaccessible extra recall candidate is closer than the allowed candidate but excluded; removing recall leaves exact canonical state unchanged.

This local-db proof targets same-directory server process restart; it does not claim host/VM reboot persistence, general migration of arbitrary production stores, physical database security or acceptance of #11's live authorization contract. #12 source family implementation is downstream.
