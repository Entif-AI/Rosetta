# Source-qualified English Form reference candidates

A local pipeline seam for the existing #685/#1028 and #1044 owners. It brings the two source families into one bounded request while preserving their distinct semantics. It is not a new normative Tile, Profile, Pack admission, semantic ID registry, translation or cognitive Tapestry proof.

[Core Spine ROCK-3001](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md#meaning-pipeline-normative) separates raw Observation, exact Form, lexical sense and Concept/Frame/Lattice interpretation. Identifier hygiene and Pack rules at lines 63–69, 183–195 and 276–290 require the source's external identity and version to remain distinct from a native RID or Tile CID. The source owner for New Ithkuil meaning is the Bilqis SKOS/RDF release ([ADR-096](https://github.com/Entif-AI/Bilqis-MLX/blob/6b4225acc72e3cfe63c577ee16db0e1e1a26d0c2/ADR.md#L1337-L1375)), with separate immutable release, stable source IRI and provider identities; its derived source-attested Atlas is not the canonical RDF graph, neural mastery or consumer permission. English OEWN supplies source-native lexical sense keys and synset keys from an explicit release, not an Ithkuil translation.

## Local usage

```ts
import { readEnglishFormReferenceCandidates } from '@entif-ai/rosetta-pipeline';

const references = readEnglishFormReferenceCandidates(
  admittedObservation,
  admittedForm,
  independentlyVerifiedReferenceOwners
);
```

Call with existing actual immutable Observation/Form, already admitted for local read. The owners independently authenticate exact source views and enforce applicable source rights before supplying lookups: the local implementation checks pin/record bindings but does not authenticate an arbitrary caller or issue permissions. The English lexical source uses the existing English L2 lowercase operation, while Bilqis SKOS receives the original exact label and `en`. The SKOS lookup is the existing source-owner preferred-label projection, not a New Ithkuil morphological analysis or translation.

The candidate result carries separately the OEWN release/archive provenance, lexical sense/synset references and exact source record digests, and the Bilqis stable concept IRI, scheme, source bundle/release/derived Atlas provenance and exact source record/locus references. Each source is separately available (including actually admitted empty results bound to their exact source pin) or unavailable. The adapter verifies both Tile identities and exact UTF-8 Form substring/range before either lookup, not the authority of the tokenizer that minted the supplied Form; mismatched pin, duplicate sense/concept identity, incorrect label, missing scheme/locus or missing evidence refuses that source. It returns sorted unranked candidates, no probability, selected meaning or cross-source equivalence. Do not coerce a missing/excluded source into an empty full-corpus assertion.

The present Core Lexeme constructor exposes `LexemeSense.lexId` with mandatory `weight` but lacks an explicit source Pack field; #685/#1044 own Pack-context representation and registered exports. The local boundary therefore does not write fake `LexemeSense.weight`, overload `lexId`, mint a Concept/RID or invoke the demo lexeme/frame heuristics as though they were production semantic interpretation. #573/#1308 own native semantic identities; #1123/#1125 own source-evidence-linked frame binding and compositional hypothesis acceptance, #1126/#932 separate optional epistemic assessment. #11 cognitive Tapestry remains open.

## Verify

Run `pnpm exec nx test rosetta-pipeline` and `pnpm exec nx run rosetta-pipeline:typecheck`. Synthetic public tests cover same-form distinct sources, exact Unicode range, refusal, source-release mismatch, missing joins/scheme/locus, malformed sparse arrays and detached records, including pins on admitted empty results. The package spec build explicitly references its existing Core/Canon production projects so the existing relative-source imports typecheck against the declared owner project boundaries. The separately qualified real source references are the pinned Open English WordNet 2026 release and the signed Bilqis owner-registered source-attested Atlas export; the actual local data read retains its precise source attribution and rights disposition and does not republish Ithkuil donor material.
