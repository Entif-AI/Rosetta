# TC-006E: current-owner documentary receipt retrieval

[Issue #1982](https://github.com/Entif-AI/Rosetta/issues/1982), bounded child of [#11](https://github.com/Entif-AI/Rosetta/issues/11). The [Core Spine ROCK-3001](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) distinguishes immutable observations, exact provenance and a Tapestry working set. [Genesis security §§3–4](../governance/genesis/SECURITY_RIGHTS_AND_AGENTIC_CONTROL.md) requires rights before retrieval and that rights follow derived material. The existing [#1972/#1975 current-owner Tapestry](TEXT_CORE_OWNER_SCOPED_TAPESTRY.md), typed [owner identity conformance](OWNER_IDENTITY_ROLE_CONFORMANCE.md), [#12 indexed supplied source families](TEXT_CORE_SOURCE_FAMILIES.md), [RRP promotion](PROMOTION_TRANSITION_CONTRACT.md) and [#1160 English accompaniment](TEXT_CORE_ENGLISH_ACCOMPANIMENT.md) remain the owners of their existing representations. This is one bounded production consumer composition, not a new Tile, Profile, permissions issuer, storage contract, source constructor, or live provider.

## Documentary scope and cognitive semantic boundary

This read-side composition is specifically for the existing **receipt-bundle** working set over a promoted documentary extract. The existing compiler groups the receipt's subject, evidence and policy CIDs, and the English view explains that documentary source evidence. The twenty-reference fixtures contain no Form, Lexeme, Concept/Pasigram, semantic Frame, Lattice Edge, or Conjecture output from the meaning pipeline. They prove immutable complete retrieval and separately admitted raw source, not cognitive decomposition of prose or a thought-bearing Tapestry.

[ROCK-3001](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md#meaning-pipeline-normative) requires the distinct signal, Form, Lexeme, and Concept/Frame/Lattice stages. An admitted observation/extract and its documentary provenance are inputs to those distinct semantic stages; a receipt is evidence, not a substitute for a cognitive semantic unit. #11 remains open for the actual thought-bearing composed Tapestry. The existing semantic substrate owners are #685/#1028 (release-qualified lexical references), #1123 (evidence-linked frame/role substrate), #1125 (semantic hypotheses), and #1126/#932 (separate optional epistemic assessment). The archived #1124 has public successor #1531 for disambiguation/prior evidence representation, not an implemented contextual-prior engine. None is implemented by this PR.

## Use the current-owner read

```ts
import { readOwnerScopedTextCoreEnglishAccompaniment } from '@entif-ai/projection-adapters';

const view = readOwnerScopedTextCoreEnglishAccompaniment(
  scopedRequest,
  readCurrentTextCoreOwner,
  scopedTileStore,
  readCurrentWholeManifestation
);
```

The trusted application supplies both callbacks; neither can be derived from consumer arguments, a previous result, a cache key, a CID, or fixture decisions.

1. The existing `ScopedTapestryReadRequest` names the exact manifest and current consumer/task/purpose/scope/domain/policy version. The independently trusted Tapestry owner callback returns its existing current owner snapshot, exact manifest and receipt, and the independently resolved current subject, promotion-state, source-episode and transform-receipt locators. The consumer does not supply raw text or self-assert current state.
2. Read the whole exact owner-admitted direct Tapestry through the current scoped store. Missing/denied/misbound decisions or actual store refusal produce the existing opaque unavailable result without raw-source access. Check receipt and promotion state/digests, actual source-derived extract/Observation/record/manifestation/episode and transform/canonical evidence links, the existing exact source metadata scope, raw whole digest and half-open byte span. The new path consumes current indexed, promoted source units with an explicitly bound episode; the prior already-admitted projection still supports its existing historical/refusal cases.
3. The current indexed Observation already contains the exact raw unit, so verify its UTF-8 extent/hash and normalized extract before any whole-source access. Only after those checks, invoke the separate trusted current whole-manifestation callback with the admitted typed request (normalized existing domain), exact owner selection, copied SourceSpanRef, exact receipt policy and whole-text SHA-256. **This callback must independently authorize access to the entire original UTF-8 manifestation under that current context before fetching it.** Authorization to a span, derived Tile, or Tapestry is not authorization to the whole source. The callback returns the admitted whole manifestation text or undefined. It remains responsible for authenticating both source authority and caller, privacy, retention and any actual storage/provider boundary; #1056 and #1068 are not superseded. This package supplies no live authority or data retrieval adapter.
4. The existing #1160 raw-byte checks verify whole digest, exact UTF-8 round trip and selected source span/hash, existing Observation and normalization, then produce the unchanged evidence-linked English view. Any unavailable/malformed/inconsistent source result yields only `{ "status": "unavailable" }`; there is no partial view, raw text, membership list, or cache key returned to the consumer.

The previous `projectTextCoreEnglishAccompaniment` function remains the lower-level presentation over fully independently admitted inputs. The new entry point composes the existing bounded read and that same presentation logic rather than having applications manually assemble source context or copy validation. The whole-source callback receives detached exact request/selection/span data. Currentness remains the trusted application owner's responsibility; the consumer verifies the supplied state is bound to the exact admitted receipt, not the latest state of an external system. No new rights policy or operational authority is inferred.

## Reproduce

```sh
pnpm exec nx test projection-adapters
pnpm exec nx run projection-adapters:typecheck
pnpm exec nx test rosetta-tapestry
pnpm exec nx test ingress-refinery
```

The actual constructed source→documentary extract promotion→receipt-bundle Tapestry path uses the existing fictional indexed chat and paper second native source units. The proof compares every returned view field and citation with the previously verified deterministic English view, checks exact source citations, real scoped Tile read, independent admitted whole-source access and ordering. Negatives exercise owner and store refusal, stale/misbound owner locators, integrity-valid source metadata mismatch, source-declared different scope, missing index/episode authority, separately denied or incorrect raw source, consumer override and callback mutation custody. No external source, network, user data or live provider is used. Cognitive semantic Tapestry acceptance in #11, #1056 source privacy, #1068 ingestion lineage, #1490 public reuse authority and #1159 durable storage remain distinct.
