# Plural semantic interchange: source-qualified witness and fit/gap report

**Research disposition:** PARTIAL — native source constructors, bounded source recovery, five observed Lean checks and a native trace-to-graph projection with independent graph readback are proven. A governed semantic correspondence Profile and independent implementation conformance remain open.

**Owner:** [Rosetta #1911](https://github.com/Entif-AI/Rosetta/issues/1911) · **Inspected baseline:** `4212f416a5a52608a722bd2c992a312ad320f5ab` · **Date:** 2026-12-30

The same expression is admissible under several interpretive frames. The arithmetic judgment for `1 + blue` can fail while the association between a numeral depiction and a color remains expressible. Interchange should preserve the attempted expression, the intended operator and operand roles, alternate interpretations, and evidence for each mapping. Type checking is a property of a representation in a specified environment, rather than a prerequisite for retaining an expression.

## 1. Inspect the witness

Open [SEMANTIC_INTERCHANGE_WITNESSES.json](SEMANTIC_INTERCHANGE_WITNESSES.json). All original strings except the identified New Ithkuil root are independently authored synthetic examples. The file is a research vector, not a new Rosetta schema: each source has an exact UTF-8 string, digest, record-local label, origin XID and source revision. For the New Ithkuil excerpt, the revision labels the fixture transcription; the website revision was not established. The mapping records select source and target by fixture revision and digest; no target is manufactured for an unavailable mapping.

For a manual inspection:

1. Select M1, M5, M10, M12, M15 and M16 in `roundTrip.requestedMappings`. Resolve each endpoint by `id@revision`; compare the stored digest with the SHA-256 of the UTF-8 text bytes (no trailing newline or normalization is added).
2. Compare each scoped operation, operand, domain, result/attempt and declared loss against the source and target. Verify that the source can be retrieved byte-for-byte even where the target is lossy or absent.
3. Apply the adversarial cases in `roundTrip.adversarial`. Same meaning does not make two source identities interchangeable; changed source bytes, omitted loss, a silently supplied unavailable target and invented checker output are distinct rejection cases.
4. Read both revisions of `ambiguous`. The second is an attributed clarification; it does not replace the first. Retain the competing candidate interpretation until a subsequent interpretation record resolves it.
5. Preserve the original prediction in `attempt.observed` (null with `executed: false`). The later [actual checker receipt](SEMANTIC_INTERCHANGE_CHECKER_RECEIPT.json) records the five executed cases, exact version, artifact and input digests, imported environment, exit, stdout and stderr. The witness constructs distinct ToolCall, Observation and Evaluation tiles from that recorded evidence. The initial fixture remains unchanged.

### Execute the bounded source/receipt witness

From the repository root using Node **24.14.1** (the repository's `.nvmrc`), run:

```sh
node docs/spec/SEMANTIC_INTERCHANGE_WITNESS.mjs
```

The script resolves four package names to the actual checked-in TypeScript sources using Node's built-in module hook; no dependency installation is required. It creates canonical Source System, Record, Manifestation and Observation tiles, reconstructs checker-event tiles from the actual receipt, and verifies exact byte recovery and negative cases. The [machine-readable execution receipt](SEMANTIC_INTERCHANGE_WITNESS_RECEIPT.json) records the exact source-packet hashes, toolchain, complete reported CIDs, both run IDs and 12 passing assertions; the two reported result objects were identical.

To repeat the native Lean check independently, obtain the official **v4.37.1** release corresponding to the receipt, confirm its version and artifact digest, write each referenced source's exact UTF-8 bytes to its own `Witness.lean` (no extra newline/import), and run `lean Witness.lean` in that case's directory. Capture exit, stdout and stderr separately. The actual official ARM64 release yielded four exit-0 proofs and one exit-1 elaboration diagnostic, `HAdd Nat Colour ?m.4`. The Evaluation pass for that last case means the anticipated failure was observed; the attempted term itself failed to elaborate.

The original vector and actual checker receipt are intentionally separate: the former records the prior prediction and the latter records an observed execution.

### Execute the cross-representation witness

With the repository's pinned Node 24.14.1 and lockfile-resolved Ajv 8.17.1 dependencies available:

```sh
node docs/spec/SEMANTIC_INTERCHANGE_PROJECTION_WITNESS.mjs
node docs/spec/SEMANTIC_INTERCHANGE_PROJECTION_WITNESS.mjs --emit-graph
```

The script constructs a new *explicit synthetic trace snapshot* of the 22 source evidence objects and 17 candidate mapping assertions. It binds the full physical trace bytes to a native Source Record and Manifestation, then executes existing `normalizeTrace` (`trace.normalization.v1`) and `buildTraceProjection` (`trace.projection.v1`) against the checked-in schema validators. A separately implemented read side consumes serialized graph JSON, not the producer's normalized object list. It follows the exact source-artifact lineage, snapshot membership and dictionary relations; checks raw UTF-8 byte spans, source/manifestation/Observation CIDs, correction predecessor, and exact candidate scope/loss/unavailable posture against the independently retained input vector and prior source witness receipt.

The [projection receipt](SEMANTIC_INTERCHANGE_PROJECTION_RECEIPT.json) records both bounded executions and exact source/lockfile digests. Both executions reported the same normalized and graph-closure digests, 85 graph nodes, 121 edges, 39 externalized dictionary entries, all 22 exact source occurrences and all 17 correspondence candidates recovered, and 14 passing assertions. The optional flag includes the inspectable complete graph after the checks.

The adversarial evidence distinguishes three gates: stale changes fail native graph closure; newly minted, schema-valid projections with the wrong source identity, wrong span unit, lost scope/loss, invented unavailable target, silent authority promotion or correction substitution fail the independent read side; structurally closed graphs with missing source lineage, corrupt dictionary payload or incomplete membership also fail readback. These are bounded fixture assertions, not adoption of new mapping semantics by either Trace Profile.

The digest verifies the exact fixture text bytes. Rosetta CIDs must instead be derived from the canonical Tile content by the repository's actual contract. Fixture aliases and text digests must never occupy CID-typed fields.

## 2. Canonical authority and reuse

[Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md): Terminology Lock, Four-Layer Meaning Pipeline, Provenance and Lineage Encoding, Pack System Architecture and Projections and Interoperability Strategy. [Extension Pack index](../live/Entif.AI%20-%20Rosetta%20Pasigraphy%20Protocol%20-%20v3%20-%20Extension%20Packs.md) and [semantic audit](../governance/genesis/SEMANTIC_AUDIT.md) govern extension/descent alongside the [public/private boundary](../governance/PUBLIC_COMMONS_AND_PRIVATE_OPERATION_BOUNDARY.md) and [authority closure](../governance/AUTHORITY_CLOSURE_AND_REQUIREMENTS_TRACEABILITY.md). The public bridge was inspected for this research scope; this report introduces no private behavior, protected dependency, new normative authority edge or Core change.

| Witness element | Existing Rosetta authority and exact executable seam | Fit and seam |
| --- | --- | --- |
| Original text, script, source context, revision | Source Substrate; `source.record` and `source.manifestation` in `packs/stdpack-source-substrate/schema/source-substrate.schema.json`; `createSourceRecordTile` / `createSourceManifestationTile` in `packages/source-substrate/src/lib/source-substrate.ts` | Reuse record/manifestation identity; separate byte digest and native XID from derived CIDs. |
| Observed expression and exact location | Core Observation; `createSourceObservation` and `SourceSpanRef` in `packages/rosetta-core/src/lib/rosetta-core.ts`; `createParseOnlySourceEpisode` in `packages/ingress-refinery/src/lib/ingress-refinery.ts` | Reuse Observation even for invalid or unresolved expression; source-derived artifact retains transformation lineage. Current Core span shape has no explicit unit; the observed ingress path uses `rawText.length`. The proposed #1905 Profile binds those native observation offsets explicitly as UTF-16 code units. Keep fixture UTF-8 byte offsets separate; convert and validate before using native string-index slots. |
| Glyphs, lexemes, and senses | Core Form and Lexeme; `createFormToken`, `createLexeme`, `LexemeSense.lexId` | Token or lexical association only where defined; external AST symbols and proof syntax require a version-scoped source/adapter interpretation, not invented part-of-speech tags. |
| Numerical 1, depicted mark, blue, typed operation | Core Concept and Frame; `createConcept`, optional XID, `createFrame`, roles and expected types | Compose distinct concepts and Frame role bindings for each context. Naming a role or expected type does not execute a type checker. |
| Competing readings and later clarification | Core Conjecture, `createConjecture` / `selectedCid`, content-addressed lineage | Reuse Conjecture for alternatives; retain ambiguity rather than fabricate distribution weights. Clarification is a new attributable source and a separate derived resolution. |
| Failed proof/type-check and successful witness | Core Run, Action, ToolCall, Observation, Evaluation; `createEvaluation` | Execute once in a pinned environment; capture actual result independently from subsequent assessment. No proof attempt may be promoted merely because a fixture predicts failure or success. |
| Cross-system correspondence | Core Relation/LatticeEdge; `createLatticeEdge` has endpoints, family, relation, weight and optional bidirectionality | Edge plus provenance parents supports typed relations; an unconstrained relation string alone does not define portable mapping entailment. Versioned scope, semantic loss, failed/unavailable state and proof-checker environment still need a governed composition/contract. |
| Cross-representation transport | `normalizeTrace` in `packages/ingress-refinery/src/lib/trace-normalizer.ts`; `buildTraceProjection` in `packages/projection-adapters/src/lib/trace-projection.ts`; existing `trace.normalization.v1` and `trace.projection.v1` schema parsers | Executed producer and independent serialized-graph reader. Candidate content travels as explicitly non-authoritative payload; graph projection and closure do not define correspondence semantics. |
| CID and artifact retrieval | `buildTile`, `verifyTileIntegrity`, `canonicalizeJson`, `makeContentId` in the Core, Canon and CID packages | Reuse canonical byte hashing and source closure. The source SHA-256 in this vector is not a substitute for a canonical CID. |

The Core unit tests in `packages/rosetta-core/src/lib/rosetta-core.spec.ts` exercise these constructors and integrity checks. Source ingress and projection proof precedents are `packages/ingress-refinery/src/lib/ingress-refinery.spec.ts` and `packages/projection-adapters/src/lib/trace-projection.ts`. They are implementation evidence from the inspected source; their tests were not rerun for this report. The existence of a flexible edge relation or metadata field does not establish independent interoperability.

**Owner map.** [#506](https://github.com/Entif-AI/Rosetta/issues/506) retains source-substrate authority; [#1068](https://github.com/Entif-AI/Rosetta/issues/1068) retains imported source-span preservation; [#1221](https://github.com/Entif-AI/Rosetta/issues/1221) and its [draft #1905](https://github.com/Entif-AI/Rosetta/pull/1905) own native projection provenance and inspection receipts; [#1778](https://github.com/Entif-AI/Rosetta/issues/1778) owns candidate translations and representational-gap diagnostics returned from external workers. #1911 owns the heterogeneous-language witness and fit/gap findings; consume those contracts rather than invent parallel source/projection or candidate-translation owners. [#1625](https://github.com/Entif-AI/Rosetta/issues/1625) and [draft #1904](https://github.com/Entif-AI/Rosetta/pull/1904) retain correction/adoption distinctions. Do not rely on draft Profiles as admitted contracts.

## 3. Contrast matrix

The Lean outcomes are observed in the actual checker receipt. Other compiler, proof-system and assembly outcomes remain expected from their stated semantics or explicit research hypotheses.

| Group | Concrete contrast | What survives; what does not |
| --- | --- | --- |
| Exact proposition | English and Japanese authored equations with Nat domain; Lean `example : (1 : Nat) + 2 = 3 := rfl` | Proposition can correspond exactly within the chosen arithmetic interpretation. Distinct source wording, syntax and proof representation remain distinct. |
| Formal representation | AnTT named Nat computation vs Lean equation/proof | Named computation can map to arithmetic concept/Frame; proof witness and checker judgments must retain independent provenance. AnTT's `ℕ`, spaced operators and named definitions follow its primer; imports and full file checking remain open. |
| Bounded integer | C++ unsigned 32-bit `4294967295u + 1u` vs Lean Nat addition; x86-64 `mov eax, 0xffffffff` followed by `add eax, 1` | Expected unsigned result 0 vs Nat 4294967296; x86 result EAX=0 and carry flag set. Result-only projection loses flags and machine-state changes. Addition equivalence is conditional on bounds and which result components are compared. |
| Rattle strict addition | `1u8 + 2u8` compared with `255u8 + 1u8`; both schematic candidate inputs | The strict dialect asks for a no-overflow proof; the Rust dialect has its own overflow behavior. Rattle's proof boundary covers MIR and stated assumptions; frontend surface-to-MIR translation remains trusted. A claim about the source alone cannot stand in for an MIR proof. |
| Algebraic interface | Explicit BigInt Sum adapter with `fantasy-land/concat` | Result correspondence depends on the chosen operation; abstract Semigroup laws alone cannot identify concatenation with arithmetic addition. A checked associativity claim is another witness, not inferred from method name. |
| Ill-typed attempted expression | `1 + blue`; proposed Lean `Colour.blue` operand; SVG colored numeral | Preserve expression and typed attempted roles; mathematical addition and color-of-depiction are separate Frames. A rejected target judgment does not reject the Observation or decide that another interpretation exists. |
| Partial division | ordinary real division, Lean `Nat.div`, integer C++ `1 / 0` | Ordinary real division by zero has no value; Lean Nat division returns 0 by definition; evaluated C++ integer division by zero has undefined behavior. Domain, convention and attempted execution status travel with the expression. Never execute the C++ case. |
| Ambiguity and correction | `Make the one blue.` with numeral-mark versus object-index interpretation; explicit later correction | Retain both possible referents, original source, source-authored revision and supported resolved frame. No intrinsic blue property is assigned to the abstract number. |
| Partial/unavailable language mapping | New Ithkuil numeral root `-LL-` in grammar §13.2 | Root-level association with one is available. The grammar distinguishes ordinary centesimal counting and planned mathematical usage; morphological roles matter. A complete native arithmetic sentence is unavailable for this witness. |

## 4. Smallest discrimination and next gate

The executed source witness establishes the principal distinction for this fixture: exact source-byte recovery and semantic recoverability are different obligations. Recovering the exact text by its qualified source handle does not imply we can regenerate that text from a target expression. Conversely, losing source wording does not imply loss of the scoped mathematical proposition. The contrast matrix is a fit assessment, not a claim of universal coverage.

The remaining semantic contract gap is interoperable **assertion-specific correspondence evidence**: source and target manifestations/revisions and offset units; comparison direction and scope, assumptions, relation version, exact fields preserved/lost/unavailable; evidence and authority for the mapping; actual checker attempt separately from appraisal; additive correction/adoption. A qualified crosswalk can compose existing source, Observation, Frame, Conjecture, Evaluation and Relation primitives. The current unconstrained relation label, scalar weight and lineage cannot alone make this full contract recoverable across independent implementations. First co-design a narrow composition with #1778 and #1221, without changing Core or making their drafts normative. The current #1905 head [proposed projection-provenance contract at 5e65902](https://github.com/Entif-AI/Rosetta/blob/5e65902ef7fa4f5066fa817ea9a4a7f9cc942c85/packages/rosetta-schemas/docs/projection-provenance-v1.md) already specifies exact native artifact identity and `utf16-code-unit` span support, access/currentness and receipt binding; do not create a competing support-handle shape. #1778 owns returned candidate-translation and gap diagnostics; its remaining correspondence-specific work should distinguish exact/directional/lossy/contextual/failed/unavailable assertions, preserve their explicit comparison scope and losses, and retain evidence for both endpoint bindings. The existing trace carrier demonstrates transport fit, not admission of that candidate contract.

Acceptance for the protocol-ready implementation slice (the repository-local witnesses exercise the constructor, recovery, correction, native trace projection and negative cases):

- In an independent local fixture-backed run, construct canonical Source Record and Manifestation tiles from the exact source vector bytes, create source Observations and preserve their CIDs; resolve the explicit span unit (particularly Japanese multibyte text).
- Derive both candidate Frames for the ambiguous source and produce a distinct correction-linked record; traverse source and derived history after round-trip.
- Emit candidate mapping records for M1/M5/M10/M12/M15/M16 with explicit direction/scope and loss. Reconstruct the original exact source, independently of the projected representation; reject each adversarial transformation. Assert both occurrence identity and content hash, not just matching strings.
- Preserve the actual pinned Lean checker result and its source-qualified reconstructed trace; execute any additional native checker only on trusted synthetic inputs. Intentionally undefined C++ execution remains a modeled case. Verify proposed AnTT imports and Rattle literal syntax before representing either as successfully checked. Repeat the fixture through a separately implemented mapping-semantic adapter consuming the governed correspondence contract before claiming independent Profile conformance.

**Validation:** two separate Node executions produced identical output: 22 source entries, 67 canonical source tiles, 17 research inspection views, separate competing Frames and a correction-linked resolved Frame, five canonical reconstructed checker-event chains and 12 passing assertions. Four positive Lean checks and the incompatible addition diagnostic were observed in the separately recorded native run. Actual Core integrity rejected the stale mutated Observation; freshly rehashed, self-consistent but incorrectly bound source/span records still passed that helper and were rejected by the witness recovery checks. The latter distinguishes content integrity from source-binding and span-unit validation. Two further separate Node executions exercised the actual Trace Profiles and independent graph readback with identical 14-check results. The local transport/recovery path is demonstrated; governed mapping-semantic admission, an independent implementation and normal repository-conformance checks remain outstanding.

## 5. Primary donors and consumers

- [Lean v4.37.1 source](https://github.com/leanprover/lean4/tree/v4.37.1), [Lean natural-number reference](https://lean-lang.org/doc/reference/latest/Basic-Types/Natural-Numbers/), [Lean syntax documentation](https://lean-lang.org/doc/reference/latest/Notations-and-Macros/Defining-New-Syntax/).
- [Rattle source snapshot](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56), [Rattle guide](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/GUIDE.md) (dialects, strict obligations), [AnTT primer](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/antt/docs/primer.md). Research preview only; no upstream dependency.
- C++ current working draft, retrieved 2026-12-30: [fundamental types](https://eel.is/c++draft/basic.fundamental), [multiplicative operators](https://eel.is/c++draft/expr.mul). x86 semantics: [Intel Software Developer's Manuals](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html), Vol. 2 ADD/MOV.
- [Fantasy Land specification at inspected commit](https://github.com/fantasyland/fantasy-land/tree/0fc5ba5b3699046b024d21fe023c8bfef8d482d0), Semigroup associativity; the Sum adapter in the fixture is independently authored.
- [New Ithkuil grammar, §13.2](https://ithkuil.net/newithkuil_13_numbers.htm), retrieved 2026-12-30; native arithmetic translation pending.

Consumer trace: [Bilqis #1688](https://github.com/Entif-AI/Bilqis-MLX/issues/1688) needs incompatible/ambiguous representations without losing attempted semantics; [Codito #98](https://github.com/Entif-AI/Codito/issues/98) owns cross-project synthesis, especially separate interpretation, judgment, execution and evidence; [IndraNet #4](https://github.com/Entif-AI/IndraNet/issues/4) needs qualified native witness and loss transfer between heterogeneous peers. This report supplies a shared, bounded set of public stimuli, contrast expectations and unresolved authority seams for those investigations.

## 6. Current-base requalification — 2026-12-31

The original evidence and conclusions above remain a bounded research report at the historical baseline. The [current-base receipt](SEMANTIC_INTERCHANGE_REQUALIFICATION_RECEIPT.json) records two fresh, separately isolated executions of the original source and native trace-graph scripts against signed main `ff3a1fa136636353f5016690c4847bc8811808f2` (normal feature reconciliation `b574d163feb64a3b1e7eff04d0d72e37d7bcd301`). All reported result objects equal the respective historical receipts exactly: 22 sources, 67 source tiles, 17 candidates, 12 source checks; 85 graph nodes, 121 edges, 39 dictionary entries and 14 graph checks. Both runs also passed the current catalog/Pack Map, 72-entry Core descent, nine-identity Core suite registry, authority closure, semantic governance and the registry/authority unit suites (5/5 each). The original native Lean receipt is still the observed four proofs and one failed elaboration; Lean was not rerun.

Current [ROCK-3001 Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md), Terminology Lock, Content Identifier Roles and Hygiene, Provenance and Lineage Encoding, Pack Architecture and Projections and Interoperability Strategy already prescribe source-preserving interpretation and Pack-mediated mapping. Its companion table declares ROCK-3002, ROCK-3003, ROCK-3004, ROCK-3005 and ROCK-3010; the [current registry projection](../governance/ROSETTA_SPEC_CATALOG.md) records their availability without inventing standalone editions. [ROCK-3111-C](../RFCs/ROCK-3111-C-RRP-Pack-Filesystem-Contract-v0.2.0.md), the [RRP manifest](../../packs/rrp/pack.json), [Source Substrate manifest](../../packs/stdpack-source-substrate/pack.json) and [semantic audit](../governance/genesis/SEMANTIC_AUDIT.md) retain their respective receipt, source and extension authority. The current [candidate translator declaration for #934](TRANSLATOR_VERSION_CONTRACT_PROPOSAL.md) already explores exact revision identity, applicability and composition. Its proposed declaration is a complementary candidate, not a competing correspondence wire contract or adopted Pack.

Since the historical baseline, the native [trace normalization Profile](../../packages/rosetta-schemas/docs/trace-normalization-v1.md) and [parser](../../packages/rosetta-schemas/src/lib/trace-normalization.ts) have tightened snapshot source-record scope, cumulative record count and byte advancement (#1920); the unchanged witnesses pass them on the current base. [Native Form-token UTF-8 source coordinates](FORM_TOKEN_UTF8_SOURCE_COORDINATES.md) (#1936/#1937) are a separate Layer 1 repair. They do not change the native Observation `SourceSpanRef` contract or settle the imported-source/projection coordinate decision owned by #1068/#1221.

**Research disposition remains PARTIAL.** The current result confirms compatibility of the original synthetic source recovery and trace transport evidence with the revised implementation. It supports review of this research deliverable without assuming #1776/#1777 package and contract admission, #1778 candidate-result proposal ([draft #1913](https://github.com/Entif-AI/Rosetta/pull/1913)), #1221 projection provenance ([draft #1905](https://github.com/Entif-AI/Rosetta/pull/1905)) or a governed mapping-semantic Profile. Independent implementation conformance and cross-project synthesis remain separate. No new semantic law or production dependency is proposed by this requalification.


## 2026-12-31 owner-integrated baseline replay

The owner integrated the existing cold bootstrap CI correction #1943 via
[#1944](https://github.com/Entif-AI/Rosetta/pull/1944), signed merge
`61791994125a39a96c0c8f79bc58e612f2612f1a`, retaining the full existing report
and raising the bounded cold test timeout to 15 seconds. This addresses the
unrelated repository test timeout that affected the prior Ready #1912 candidate.
The signed owner baseline `9835929e29cfa26ad09e1f88f0101a1dc8108d42` (tree
`987fed7edaf568e7110dc91283cb5d83b0ada976`) now includes the previously reviewed
source-span, source relation, derived-offset, cache and receipt corrections.

Normal feature-side reconciliation `c162dcad575be036d197967495d96e7b4176b981` (tree
`73caaaaacbf9d14868e3394b5cf1301744028b29`) retains every prior research file
byte-identically. The same bounded offline Node 24.14.1/pnpm 10.34.10 launcher
replayed both original witnesses: 22 source entries, 67 source tiles, 17
candidate views and 12 source checks; 85 graph nodes, 121 edges, 39 dictionary
entries and 14 graph checks. Both full results equal the original qualified
current-base outputs, including all identities and negative readbacks.
Repository-native catalog, Core descent (72), Core suite registry (9),
authority/semantic gates and both five-case unit suites passed.

[Exact owner-main replay receipt](SEMANTIC_INTERCHANGE_OWNER_MAIN_REPLAY_RECEIPT.json)
records the two original result digests, original file digests, signed baseline
and feature merge. The research result remains PARTIAL: the bounded Rosetta
representational fit/gap report is complete; mapping-owner contracts #1778 and
#1221 and Codito's independent cross-project synthesis remain their owners'
work. No normative adoption, new vendor checker execution, independent
implementation-conformance claim, or production dependency is implied. Actual
fresh hosted repository and trusted merge gates remain separate.
