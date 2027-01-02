# TC-008: supplied chat turns and paper sections

Scope: [#12](https://github.com/Entif-AI/Rosetta/issues/12), the first two Text-Core source families in [execution spine #1449](https://github.com/Entif-AI/Rosetta/issues/1449). ROCK-3001 Core Spine (canonical Tile identity, Observation versus interpretation, provenance, Terminology Lock), the Source Substrate addendum §5.2 and existing `stdpack-source-substrate` representation, [receipt-family contract](RECEIPT_FAMILY_CONTRACT.md) and [promotion transition contract](PROMOTION_TRANSITION_CONTRACT.md) remain authoritative. This is a bounded implementation over the existing model, not a new source profile, Tile kind, identity scheme, receipt vocabulary or access law.

## Run the fixture

From the pinned checkout with the repository's Node/pnpm workspace installed:

```sh
pnpm exec nx test ingress-refinery
```

The focused `packages/ingress-refinery/src/lib/supplied-text-family.spec.ts` calls the exported `refineSuppliedTextFamily` adapter for fictitious, non-sensitive chat-transcript and arXiv/paper text. It uses the existing Text-Core source and receipt corridor; test policy/transition material is fictional and local. It never fetches a live export or publication.

## Host-supplied source boundary

`refineSuppliedTextFamily` receives one exact `source.record`, one `source.manifestation`, supplied UTF-8 text, an existing parse-only source-episode request and a source-native ordered index. The two supported families are `chat-transcript` (units are turns) and `arxiv-paper` (units are sections). This narrow textual implementation accepts a supplied index with unique literal first-line headers: for example, turn headers in a text transcript or section headings in already extracted paper text. An upstream adapter that knows the original format must supply that index. This does not parse arbitrary provider exports, PDF or TeX, invent an arXiv ID, infer a person or ground a claim of actual provider acquisition.

The caller supplies canonical UTC `intakeAt` and `evaluatedAt` instants (the latter not before intake); these populate the existing local supplied-text import/evaluation receipt fields and are distinct from the source episode chronology. Identical supplied inputs replay deterministically. A declared scope must match the manifestation's supplied scope exactly; this is consistency of source declarations, not authenticated rights or a permission grant. The current local path consumes the default parse-only policy references in both the ingress job and evaluation receipt. Source packages and current provider/acquisition/retention authority are separate owners.

Each index entry has its native literal header, turn/section kind, inclusive start and exclusive end UTF-8 byte offsets, and SHA-256 of that exact raw slice. The existing `SourceSpanRef` is the content-bearing source coordinate; the result's header/kind mapping is a local adapter return value, not a new durable protocol identifier. Bounds are at most 1,000,000 supplied bytes and 1,024 units, with nonempty content, unique headers, ordered adjacent complete coverage, valid scalar UTF-8 boundaries and matching raw-slice hashes. A repeated speaker name alone is not a unique native turn label. Text with preambles or repeated headings requires a source-owned explicit index suited to this bounded input; it is not silently relabeled or omitted. The sole matching raw-evidence reference binds its source-declared locator, ID and whole-source digest to the exact manifestation's SHA-256. The record, manifestation and raw bytes are individually checked. An incorrect record, family, missing segment, wrong hash, unbound locator, unknown package, missing chronology receipt instant, non-parse-only mode or split codepoint refuses the entire call before any reusable result. No partial extract handoff.

## Existing Tile and receipt flow

1. The existing `createParseOnlySourceEpisode` classifier records `chat-transcript` or `arxiv-paper`, preserving exact record/manifestation identity, source chronology, raw evidence and scope. The existing ingress job stays parse-only.
2. Existing `refineTextArtifact` performs the whole supplied-text normalization, fingerprinting and evaluation exactly once. The canonical artifact retains the source identities, original byte hash, normalized-text hash and existing fetch, normalization and trust/evaluation receipt relationships. `supplied-text` is a local intake method, not a network fetch claim.
3. For each verified native unit, the existing `createSourceObservation` preserves the exact raw selected signal (including CRLF and original Unicode), half-open span, source/manifestation parents, episode and canonical-artifact parents. Its identity is existing Core CID/Observation identity. The shared observation-artifact builder emits the same existing `summary` and `extract` variants separately, with a copied source-span record and Observation CID. Their plain-text normalized interpretation can differ from exact raw bytes; they never replace the source.
4. Each existing RRP `rrp:transform.source-observation` receipt attests the exact manifestation byte range, canonical artifact and source episode, and digests the exact Observation. Tests verify current payload schemas, Tile integrity and direct receipt bundle membership. A fixture-side lifecycle receipt and existing #10 transition/refusal consume the exact extract and evidence. A missing policy receives the existing `deny` refusal and no promoted state. The adapter itself has no operation that promotes, retrieves or persists artifacts. The separate fixture compiles each existing promotion receipt using `compileReceiptBundleTapestry` and resolves its exact emitted reference set via `InMemoryTileStore.resolveMany` for the explicit synthetic scope. A wrong scope, missing member and present-but-inaccessible member each refuse without returning a result array. That is reuse of the existing #11 direct scope API; it does not implement a metadata-free outward response, new rights-domain selection or persistence.

The old `refineTextToObservationArtifacts` uses the same shared constructor with its original whole-text normalized signal and original receipt evidence. Existing whole-text semantics, canonical CIDs, receipt and composed-fixture results remain unchanged.

## Acceptance evidence

| Family                                        | Raw bytes | Native unit ranges           |
| --------------------------------------------- | --------: | ---------------------------- |
| Fictional chat transcript with CRLF, β and 🚀 |        85 | turns `[0,39)`, `[39,85)`    |
| Fictional supplied paper text with β and 🧪   |        57 | sections `[0,25)`, `[25,57)` |

For both, the fixture observes two units, exact original bytes and full original digest, distinct source and derived Tiles, import/evaluation/transform receipt closure, and deterministic replay. Negative cases cover missing or mismatched byte evidence, index/locator, unsupported family/kind, incomplete coverage, false headers, invalid UTF-8, unknown package, scope disagreement and missing policy. The tests emit `TEXT_CORE_FAMILY_SOURCE`, `TEXT_CORE_FAMILY_PROMOTION_ADJACENT` and `TEXT_CORE_FAMILY_COMPOSED` receipts/observations for inspection. The previous single-family Text-Core 22-byte/19-reference proof stays independent.

The [exact source evidence](https://github.com/Entif-AI/Rosetta/issues/12#issuecomment-8275895014) at candidate `41015f43` on signed base `97b30b24` records 382/382 guarded tests across 22 suites (30 new), exact production and ingress-spec TypeScript checks, and independent review. The original 11 structured composed-proof and scoped-domain outputs are unchanged. ROCK-3002 and ROCK-3005 remain the Core suite's declared model/profile authorities; this bounded fixture does not assert full profile conformance.

The [composed fixture supplement](https://github.com/Entif-AI/Rosetta/issues/12#issuecomment-8275928215) at `a3017aaa` observes **26/26 exact Tapestry references returned for each family**. Wrong scope, absent member and present denied member refused without result arrays in both. All four earlier source/promotion records and eleven previous composed/domain records are unchanged; exact guarded 382/382, TypeScript production/spec, and independent review pass. This direct store proof consumes the existing APIs, not the separate production domain/disclosure or PostgreSQL restart contract.

## Owner boundaries and rollout

- #10 retains promotion-state and structured-extract authority. The test's local existing transition is not a live authorization or a new promotion rule.
- #11 retains immutable Tapestry and scoped retrieval authority. #1194 and #1159 retain persistent storage/equivalence and actual reopening; this parse-only proof does not rerun or replace them. The roadmap sequence still expects the owner-integrated #1159 candidate before dependent downstream release acceptance.
- #1068 retains the wider source-span ingestion contract. #1056 retains privacy/admissibility for sensitive or passive inputs. The fixtures are fictional and non-sensitive; a real intake requires the relevant source-owner consent/rights decisions and gates (#994/#1295/#1296 as applicable). This path does not establish operational retention or promotion eligibility.
- #1211/#536 retain extractor-heavy deep-ingest lifecycle. #1160 owns source-linked English accompaniment after the importer proof. Later import families, provider fetching and production publication remain outside #12.
