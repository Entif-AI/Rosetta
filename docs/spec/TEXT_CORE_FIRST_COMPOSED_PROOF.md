# First composed Text-Core source-to-retrieval proof

Scope: #1963, the first bounded S2 proof leaf of #11 under execution spine
#1449. Use the landed #158 minimum [receipt family](RECEIPT_FAMILY_CONTRACT.md)
and #10 [promotion transition](PROMOTION_TRANSITION_CONTRACT.md) contracts.
ROCK-3001's canonical content, immutable CID, source versus interpretation
and provenance roles, the Source Substrate and RRP remain the authorities.

## Run the headless fixture

From the pinned checkout:

```sh
pnpm exec nx test ingress-refinery
```

The focused `packages/ingress-refinery/src/lib/text-core-first-composed-proof.spec.ts`
uses synthetic offline source text and explicit fixture scopes. It exercises
existing producers and direct store reads, not a new production retrieval
API:

1. Create a source record and manifestation with exact 22-byte UTF-8 input
   and byte hash. The actual refinery emits canonical artifact, Observation,
   derived extract and fetch, normalization, evaluation and transform
   receipt evidence. The extract's span resolves to the original fixture
   bytes; the source record, manifestation and canonical artifact remain
   separate from the derivative.
2. The existing lifecycle receipt attests the scoped fixture check. Record
   an active promotion genesis for the derived extract and run the existing
   `createPromotionTransition` with the explicit fixture evidence and policy.
   The new promoted state links the exact predecessor and subject CIDs.
3. `buildReceiptBundle` and `compileReceiptBundleTapestry` package the
   declared subjects, evidence and policy CIDs. Resolve the emitted manifest
   and its referenced members using `InMemoryTileStore.resolveMany` with
   the explicitly supplied synthetic consumer scope.
4. Assert unchanged source tiles, correct exact span and byte digest,
   receipt bundle membership, Tile integrity, stable-prefix/dynamic-tail
   references and identical whole-fixture replay.

## Actual result on signed owner baseline 115a26db

| Case                               | Result                                                                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Permitted explicit scope           | 19 requested/returned references (Tapestry plus 18 direct promotion-receipt members), including exact source, manifestation, derived extract and promotion receipts. Deterministic replay. |
| Missing promotion policy           | Existing hard block; typed refusal receipt verdict `deny`; no promoted-state output.                                                                                                       |
| Denied consumer scope              | Direct receipt membership is present; actual store read refuses, returns no result array.                                                                                                  |
| Present inaccessible source member | Tapestry root is readable, direct receipt membership verifies; actual member read refuses, returns no result array.                                                                        |
| Missing canonical member           | Direct receipt membership fails on exact CID; actual read refuses, returns no result array.                                                                                                |

The raw fixture byte SHA-256 is
`c7bf1495cdd56e4a1086d030c363d7de6d571e9601e7f732374505833b0d562e`.
Complete typed fixture Tile-set digest is
`a37b6c04f32eae396d4ac32cdabc566e19612cf7f441b434913dec891d7d032e`.
The test emits structured `TEXT_CORE_PROOF_*` evidence and verifies every
named result using the existing production receipt/Tile/read APIs.

## Remaining #11 contract and downstream sequence

The existing direct receipt-bundle verifier tests membership, not rights or
recursive closure validation. The test deliberately distinguishes a readable
Tapestry root from inaccessible members and invokes the existing per-Tile
scope check. No returned result array is an observed outcome of the current
API in these fixtures; this does not establish that every consumer withholds
manifest IDs or other metadata prior to member resolution. The supplied raw
bytes are the fixture oracle, not a durable raw-source persistence claim.

Existing `requiredScope` and bootstrap tenant metadata, per-Tile rights scopes
and cache policy/entitlement/source version metadata are not yet one
governed task/tenant/sensitivity/purpose domain contract. #11 still owns
the accepted complete manifest, composed rights-before-return and
cache-domain behavior, scope inheritance and explicit treatment of
unavailable members. The first fixture records a complete-member refusal
using current reads and does not choose a universal omission/failure policy,
invent new access semantics, add a live provider or write to durable storage.
The scoped fixture pass is an actual next proof, not full #11 acceptance.

Next owner steps: #11 bounded contract admission, then #1194 equivalent
backend fixture and restart/refusal evidence before #1159's Postgres/pgvector
baseline. #12 adds chat and arXiv/paper source families to the same path,
#1160 English accompaniment, and #43/#1205 applicable acceptance/reporting.
This order follows the Rosetta Protocol Roadmap and #1449.
