# Exact Tapestry membership and scoped disclosure preflight

Scope: #1965 (TC-006B), canonical parent #11 under execution spine #1449.
This follows the signed owner integration of #1964/#1963 and preserves the
same [first composed Text-Core proof](TEXT_CORE_FIRST_COMPOSED_PROOF.md).
ROCK-3001 immutable Tile/CID semantics (definitions, lines 57–59 and Tapestry
line 95), Genesis §11, security companion §§3–4, accepted staging ADR-0010,
the [RRP receipt family](RECEIPT_FAMILY_CONTRACT.md), #711 domain comparison,
#449 compound lookup key and the #11 canonical boundary govern this
fixture. #1729's separately identified, currently admitted compiled-context
representation remains its own Profile.

## Run the two headless fixture suites

```sh
pnpm exec nx test ingress-refinery
```

The original one-scope proof and the new `text-core-domain-preflight.spec.ts`
use the same `text-core-first-composed.fixture.ts` producer, excluded from
`tsconfig.lib.json` and not exported in the production package barrel. The
original five structured outputs and full fixture hash are unchanged.

The new fixture-side trusted component accepts independent, synthetic current
owner decisions and the existing immutable receipt and Tapestry. It is a
consumer-boundary proof, not a public permission API or owner/source authority
resolver. It proceeds in this order:

1. Match the exact intended consumer, task, purpose, fixture scope, manifest,
   opaque owner-bound rights-domain reference, policy/version, source
   bundle input and semantic intent. Use the existing normalized #711 domain
   comparator in both directions for this exact owner-declared resource
   domain: the consumer cannot widen classification, drop the required
   classification or ABAC labels, change tenant or remove/change route.
   Equivalent canonical ABAC order works. No general #711 change, new
   classification law or implicit cross-domain bridge.
2. Verify the existing original manifest and receipt integrity, exact sole
   fixture policy, and actual role references (receipt, subjects, stable prefix,
   evidence/policy tail). Derive the complete required direct set from the
   actual RRP receipt. An integrity-valid new manifest with incomplete
   receipt membership is not an accepted retrieval of that receipt.
3. Require one explicit attributable affirmative fixture-owner decision
   for every required CID, including the root, with exact consumer/task/
   purpose/scope/domain/policy bindings and no ambiguous or missing claims.
   Only after the owner-side membership check succeeds call the existing store
   `resolveMany` for the complete manifest in one returned result, preserving
   the actual per-Tile rights checks and exact CID/integrity verification.
4. Return only the complete available result and existing compound lookup key,
   or exactly `{"status":"unavailable"}` using the existing proposed
   fixture-only #1877 `unavailableQueryResponse()` helper. Denied/missing
   scenarios do not return any internal CID, payload, count, partial result,
   diagnostic or lookup key. No new #1877 adoption or result schema.

## Actual scoped proof on signed owner baseline ee1e1f8e

- 22-byte original fixture, 18 direct required receipt members and 19 total
  returned exact references (root plus all members), identical replay. The
  whole input Tile-set SHA-256 remains
  `a37b6c04f32eae396d4ac32cdabc566e19612cf7f441b434913dec891d7d032e`.
- Sixteen independently changed request dimensions and ten missing,
  denied, ambiguous or misbound member decisions refuse before actual
  consumer-side store reads. Two controls permit the exact resource domain
  and equivalent canonical ABAC ordering.
- Readable root plus present inaccessible member: direct receipt membership
  succeeds, known denial withholds the entire outward result before any
  consumer read. If a stale supplied fixture decision disagrees with the
  actual store rights, its real member-read refusal is normalized to the
  identical outward unavailable object; no partially read array is returned.
- Missing root and missing canonical member, altered manifest integrity and
  a distinct validly hashed incomplete manifest all fail identically before
  consumer reads. There is no claim that authorized internal preflight cannot
  inspect protected fixture metadata, or of side-channel resistance.
- Actual existing compound key function creates six distinct identities from
  the baseline and one change each of the five dimensions; separate purpose
  mismatch refuses before read. The source-bundle fixture input is an
  observation over the original supplied references, not new canonicalization
  law or a self-grant. Cache operation, persistence and invalidation parity
  remain downstream. `#1965` adds 34 focused tests; the bounded local run
  covered 344/344 in nineteen suites including the unchanged original
  five structured outputs and existing #1729/#1877 conformance tests.

## Remaining execution sequence

This is the bounded existing-authority synthetic proof, not a deployed #11
source permission issuer, production composed query gate, or new security
policy. The full #11 domain/cache and independently authenticated current
source rights remain at their existing owners. Exact immutable full
membership cannot silently become a subset; a separately identified
reduced output has its own explicit #1729 omission/current-rights
representation and separate authority. No generic redaction or fallback is
implemented. The fixture does not assert original raw source persistence.

#1194 next compares identical cache identity/dedupe/revision/correction,
source-package/listing provenance and scoped query outcomes across the
existing memory/JSON-file and independently qualified durable backend, with
fresh-process reopen and no producer rerun before the readback. #1159
separately proves an actual Postgres/pgvector server restart and fresh
consumer from persisted-only exact Tapestry plus 18 receipt-member references
(19 total); original 22 raw bytes are separate persistence evidence, not
JSONB reserialization. PostgreSQL remains canonical retrieval custody,
pgvector only candidate recall. No database/provider work or new admission
law is performed by this fixture.
