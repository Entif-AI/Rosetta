# PRD-003A first durable canonical-cache parity

Scope: #1194, first executable child of #793. The existing #1194 owner
contract permits a local durable backend substitute when it preserves the
existing adapter and fixture semantics. It does not replace #1159's actual
PostgreSQL JSONB, rights enforcement and pgvector baseline. Staging Doctrine
§5.1 and ADR-0005 permit SQLite for the bootstrap local stage; ROCK-3001
immutable exact CIDs, Genesis §11 rights-before-retrieval/cache/disclosure,
#711 domain comparison, #449 compound lookup key and #453 invalidation
remain authoritative. Existing #994 write admission, #1295 safe hold and
#1296 identity-sensitive gates remain independent; this feature does not
activate a live database, source or provider.

The source listing/package contract #1141 and acquisition owner #799
(including the existing #1121 fixture), promotion #10, receipt family #158,
source trust #803, registry/correction propagation #809 and imported-resource
lifecycle #1065 retain their own authority. This adapter preserves their
references and retained outcomes without re-owning acquisition, promotion,
trust, registry or import decisions.

## Optional local adapter and operation

The default `CanonicalCacheBackend.load()/save()` and JSON-file path remain
unchanged. `SqliteCanonicalCacheBackend(path)` is an explicit optional
implementation using the repository's Node 24.14.1 `node:sqlite` builtin.
No external dependency or user database is needed for the synthetic proof.
It is loaded only when the SQLite backend is selected. Do not point the
fixture commands at any existing or live database.

```sh
pnpm exec nx test canonical-cache
node packages/canonical-cache/tools/reopen-parity.mjs
```

The standalone tool creates its own temporary directory, runs a producer
and a separate fresh consumer, then deletes only that disposable directory.
It uses the existing exact shared Text-Core #1964/#1966 fixture producer,
a source-aware contrast revision and real fixture-mode #1141/#1121 bounded
GitHub listing package. It makes no network or provider calls.

Bootstrap and trusted owner migration remain the existing cache owner
boundary; `load` is intentionally an owner read of the complete snapshot,
not a product-visible query. State metadata, four-layer indices, membership,
revision, correction and policy-cache records remain the same
`PersistedCanonicalCacheState` shape. SQLite stores metadata separately
from exactly ordered original canonical artifact envelopes; an index of
scopes is derived from each immutable artifact. An explicit write transaction
updates all three relations atomically and rolls back on failure. One read
transaction recovers its coherent metadata/artifact/scope-index generation
and checks indexed scopes against the actual canonical payloads. No
canonical identity, content dedupe, revision fingerprint, source package,
correction or merge authority is recalculated by the persistence adapter.
The exact SQLite file is not a portable canonical serialization standard.

## First owner-scoped query

The minimum query is the exact persisted canonical artifact CID, with
separate request coordinates and an independently supplied current owner
admission. The caller must already establish and authenticate current
source/rights/policy authority. These TypeScript method inputs are local
implementation parameters, not new Rosetta authorization Profiles or
self-authorizing strings. The method verifies the exact owner decision
reference, consumer, task, purpose, scope, rights/policy references and
normalized #711 cache-resource domain without any bridge exception. The
existing direct-store `public` or exact scope posture applies only after
that independently supplied current admission. No historical hash, public
source flag or cache hit grants current rights. No vector ranking, generic
redaction or fallback is performed.

The SQLite query uses bound CID/scope parameters and the stored scope index
before materializing an envelope, then validates its actual canonical CID,
integrity and scope prior to return. Memory/JSON-restored cache uses the same
owner-scope admission and existing artifact-scope posture at its trusted
boundary. Returned artifact values are detached snapshots, not a mutable
handle into the cache. Missing, denied, malformed or unusable results
uniformly yield `undefined`; external consumer diagnostics remain with the
existing owner (the existing #11 synthetic fixture demonstrates the fixed
outward unavailable shape). Trusted `load()` remains available to the owner
for explicit integrity and storage diagnostics. Normal scope-index
consistency depends on the trusted database/transaction boundary; adversarial
database or side-channel protection is not asserted. A deliberately corrupted
extra scope index is detected on trusted load and cannot return an ineligible
artifact through the query's actual envelope scope check.

The existing direct-CID `rosetta-store` remains separate. This first cache
query is exact artifact inspection, not a durable Tile store for every
source, receipt or Tapestry member.

## Acceptance evidence

- Compare the same four artifacts (canonical source, equivalent whitespace
  variant, listing-bearing equivalent evidence, material revision) through
  current memory, existing JSON-file, and real SQLite backend. Compare all
  persisted metadata and original canonical artifact envelopes, two canonical
  content identities, three raw-evidence members, four-layer proposal
  semantics, record-family revision links and corrections; no implicit
  conceptual or family merge. Retained canonical artifact record,
  manifestation, listing/package and provenance CIDs remain inspectable.
- Compare independently admitted allowed and denied/missing exact queries;
  seven refusal controls show zero JSON payload parses in the tested SQL/
  admission preflight; actual scoped query returns no wrong-scope or missing
  payload. Verify prior database bytes/state and query unchanged after an
  intentionally duplicated artifact fails inside a write transaction.
- The source proof writer first saves each durable representation and
  exits. Its only separate oracle is exact expected digests, locators and
  fixture-supplied current policy metadata. The fresh read-only consumer
  imports no source producer, invokes no ingest/refinement before readback,
  compares entire reopened state/view and source identity from persisted
  inputs, uses actual SQLite exact scoped reads and checks the existing
  cache hit, entitlement/policy/source changes, TTL and supersession
  outcomes. The JSON and SQLite file digests remain unchanged.

Initial adapter proof (candidate b99ce816) passed 318/318 guarded tests over
twenty suites, exact same memory/JSON/SQLite state and four artifacts, scope
filter and rollback; production TypeScript5.9.3 project-reference build
passed. A **provisional feature-composition** (not owner-integrated trunk)
fresh process proof over merge-tree `9149e2db` of independently reviewed
#1966 exact `0dfec3be` and #1194 `8209c09` succeeded: actual producer 105,
reader 113, state SHA256 `d860ee6c591c28f4efc414fe0c94656e8518ec8b2138d48c8bb8c130fb2aa6ed`,
read view `96939dcf599ace5efa260b4d27d2d7448ee553cce76d00ac12e8ea6787704df1`,
SQLite file `760270ef7d2458fe10822c93f509cf650fb5b90506d0187fbb2758b01be63cad`.
The actual owner-integrated baseline `6a990e0388a2396faf75f0a85cad19eda5db9326`
(#1966 signed merge, #1965 technical closeout) now reproduces exactly those
state, read-view and SQLite file digests. A new producer process (211) exited
before the fresh consumer (218) read both persisted representations. The
original TC-006 fixture and canonical artifact identity and all eleven
#1964/#1966 measured evidence records remain identical. Actual guarded
352/352 tests across 21 suites, the two persisted-only processes, four-layer
cache parity, current scope refusal and transactional rollback succeeded.
Pinned TypeScript 5.9.3 production project-reference compilation and the
canonical-cache spec typecheck both succeeded on that exact source tree.
There is no raw 22-byte source recovery claim from canonical or serialized
envelopes; source raw persistence has its own owner evidence.

#1159 must separately qualify actual PostgreSQL with pgvector subordinate
recall and prove an actual clean server restart and fresh persisted-only
consumer that resolves exact original Tapestry root and all 18 receipt
members (19 total), byte/CID and rights/refusal evidence without producer
rerun. #1194 local SQLite parity is not that PostgreSQL baseline or its
raw-source persistence. No live operations or large-scale deployment are
asserted here.
