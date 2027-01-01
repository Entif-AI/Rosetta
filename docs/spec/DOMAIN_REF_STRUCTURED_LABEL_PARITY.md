# Structured ABAC-label comparison parity (#1977)

The accepted [#711 structured resource-domain contract](https://github.com/Entif-AI/Rosetta/issues/711) and [owner clarification](https://github.com/Entif-AI/Rosetta/issues/711#issuecomment-4347917015) require normalized structured tenant/classification/ABAC/optional route comparisons, not a concatenated identity. [Core Spine ROCK-3001](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) Terminology Lock, Data Model canonicalization/identifier hygiene and Genesis Security, Rights and Agentic Control §3 govern source-exact representations and rights-before-retrieval. #630, #1490 and the existing authority-envelope Profile retain their own authority. No new public wire field, identifier, bridge permission, schema, Pack, Profile or authorization policy is introduced.

The previous implementation deduplicated and compared labels with a flattened key=value string. Distinct structured pairs (key a=b/value c and key a/value b=c) could erroneously alias. The same legacy delimiter also made a set with both pairs lossy. The existing #711 owner implementation now uses the existing RFC 8785 canonicalizer over the typed normalized DomainLabel pair for deduplication and equality; the delimiter text remains only to preserve legacy order of valid nonambiguous normalized labels, detect legacy ambiguity, and report the existing reason family. Preserve existing trim/lowercase, classification and tenant/route comparison, genuine duplicate normalization and explicit bridge posture, not historical identity rewriting or new normalized wire sorting. A set containing distinct pairs that would collapse under the legacy representation fails closed, as does malformed canonical material. An invalid or uninterpretable domain cannot acquire validity through a bridge. Classification validation uses only the existing four declared own enum members, not inherited JavaScript prototype property names. Two individually valid distinct structured pairs never compare equal merely because their delimiter text matches.

The same existing normalizeDomainRef/compareDomainRefs seam is consumed by current owner-scoped memory/SQLite cache reads, exact Tapestry retrieval, Agentic Messaging and authority-envelope attenuation. The corrected #1976 typed local lookup identity remains subordinate and does not supply authorization. PostgreSQL fixture compares stored domain structure and reuses the same normalized DomainRef; no live database or provider is touched. Previously recorded valid normalized vectors and exact Tile identities remain intact; this repair refuses ambiguous legacy input rather than rewriting stored artifacts. The historic locale-based normalized ordering for nonambiguous sets is retained for compatibility; a different interoperable wire ordering, if ever needed, remains an explicit owner decision.

## Reproduce

Run with the repository's frozen dependencies:

```sh
pnpm exec nx test rosetta-schemas
pnpm exec nx test canonical-cache
pnpm exec nx test ingress-refinery
pnpm exec nx test rosetta-tapestry
```

The synthetic cache fixture uses a disposable SQLite file and the actual existing in-memory and persisted owner-scoped interfaces. On exact signed baseline 1ef62af9, supplying a different structured label with the same legacy spelling produced an actual returned artifact in both memory and SQLite, with one SQLite payload parse. All other request/owner metadata and the scope were exact and both input pairs individually valid. This is a synthetic matching defect in the current boundary, not evidence of actual external disclosure. The corrected expected result is no artifact and zero payload parses, with the genuinely matching read retained. The existing current #711 messaging and authority-envelope consumers must refuse analogous mismatches; current Tapestry must refuse before any store read. Genuine normalized duplicates and reordered same labels preserve existing valid behavior.
