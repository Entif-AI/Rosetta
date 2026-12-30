# Pack-ID v1 differential conformance: locale witness

**Research slice:** [#1598](https://github.com/Entif-AI/Rosetta/issues/1598), under [#1562](https://github.com/Entif-AI/Rosetta/issues/1562). **Public, candidate-only evidence.** Inspected signed main `33ece274f721c3616ee077295ea2a30afc28f677` after #1899 and #1914. The broader translator identity contract #934 remains open; this bounded witness neither introduces a translator Profile nor decides a Pack migration.

## Observed difference

The actual Core `buildTile` uses `canonicalizeJson` and `makeContentId`. [RFC 8785 §3.2.3](https://www.rfc-editor.org/rfc/rfc8785.html#section-3.2.3) orders object properties by UTF-16 code units independent of locale. The actual [`computePackId`](../../tools/pack-conformance/validate-packs.mjs) separately uses default-locale `localeCompare` to order object keys and file paths. [ECMA-402 §20](https://tc39.es/ecma402/2026/#sec-locale-sensitive-functions-of-the-ecmascript-language-specification) defines locale-sensitive comparison. [ROCK-3111-C §4.2](../RFCs/ROCK-3111-C-RRP-Pack-Filesystem-Contract-v0.2.0.md) specifies recursively sorted JSON keys and sorted file paths for `rosetta-pack-id-v1`, but does not fix a platform-independent comparator or call that Pack hash profile RFC 8785. #528 retains the wider byte/hash contract; #1118 and #240 retain Pack and harness admission authority.

The synthetic Pack [`PACK_ID_DIFFERENTIAL_VECTOR.json`](PACK_ID_DIFFERENTIAL_VECTOR.json) contains only two regular text files, `examples/ä.txt` and `examples/z.txt`. The manifest is validated by the actual Pack-root checker. A single Pack-ID declared during the first run is written verbatim in the next two runs. Actual manifest SHA-256 and both file paths, byte lengths and SHA-256 hashes are identical across all runs. No existing Pack artifact is modified.

Actual guarded **Node v24.14.1 / ICU 78.2** results:

| Locale | Actual file-path order | Actual Pack-ID digest (after `cidv1-sha256-`) | `validatePackRoot` |
| --- | --- | --- | --- |
| `en-US` | `ä.txt`, `z.txt` | `0a8ba4d16d0a7dc6e6871e4b668df857628cb71f67b4d4b4c7569131ba01c66d` | pass |
| `sv-SE` | `z.txt`, `ä.txt` | `a1ab6ee826fec647c11fe73e59aaec27995d47e89a2f92b5beb504945047ec62` | `pack-id-mismatch` only |
| `en-US` repeat | `ä.txt`, `z.txt` | `0a8ba4d16d0a7dc6e6871e4b668df857628cb71f67b4d4b4c7569131ba01c66d` | pass |

Identical Pack manifest bytes: SHA-256 `030cf83dc64f9385b4a095e15ce2226b1fb28a2b1d8af5a77d468e85fc0ebe51`. The actual Core Tile's canonical bytes, including integer-key order `10` / `2`, composed/decomposed Unicode and multibyte keys, and computed CID `cidv1-sha256-4c981239e185e18d143f3850a810e0448824e29572a52882beaa74b8d31fe40c` agree in all three runs. The checked-in Pack positive vector `pack-id-v1-synthetic` also verifies in both locales. [Machine-readable receipt](PACK_ID_DIFFERENTIAL_RECEIPT.json) records the exact outputs and source bindings.

The observed Pack result is **PROFILE_UNDERSPECIFIED**: identical declared inputs produce different Pack CIDs and a real verification refusal just by changing the default locale. This distinguishes an actual observable divergence from a conformance claim about two independent implementations under a complete shared Profile. The Core control is **BYTE_EQUIVALENT**. The Pack fixture establishes a comparator authority gap, not an authorized replacement comparator. The existing Pack manifests/IDs, `computePackId`, Core JCS implementation and public contracts are unchanged.

## Reproduce the bounded witness

Use the repository's pinned Node and frozen workspace dependencies, and a runtime whose `Intl.Collator` resolves the specified locales. Set the output directory via the normal shell temporary-directory mechanism. The witness actually creates and removes only its own synthetic temporary Pack. No source acquisition, live network, private capture, persistent store, Pack mutation or deployment is involved.

```sh
out="$(mktemp -d)"
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 node docs/spec/PACK_ID_DIFFERENTIAL_WITNESS.mjs > "$out/en.json"
id="$(node --input-type=module -e 'import {readFileSync} from "node:fs"; console.log(JSON.parse(readFileSync(process.argv[1])).pack.computed)' "$out/en.json")"
LANG=sv_SE.UTF-8 LC_ALL=sv_SE.UTF-8 node docs/spec/PACK_ID_DIFFERENTIAL_WITNESS.mjs "$id" > "$out/sv.json"
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 node docs/spec/PACK_ID_DIFFERENTIAL_WITNESS.mjs "$id" > "$out/repeat.json"
node docs/spec/PACK_ID_DIFFERENTIAL_COMPARE.mjs "$out/en.json" "$out/sv.json" "$out/repeat.json"
```

The comparator consumes the three actual reports, verifies identical content inputs, complete repeat and Core bytes, and distinguishes Pack comparator underspecification from equality. It currently asserts the observed divergence for this pinned environment. It is a characterization witness, not a normative Pack conformance gate. A maintainer-approved versioned comparator and migration/compatibility lane must replace this characterization if the Pack owner ratifies a new rule. A locale-neutral file-path comparator and canonical JSON profile may be considered independently, with exact old-ID positive and negative fixtures and explicit preservation/migration of existing Pack IDs. No silent rehash is appropriate.

## Remaining #1598 scope

A versioned corpus/run/report schema, second independent implementation, raw-JSON duplicate-key preparse admission, complete number/refusal corpus, migration and semantic equivalence Profiles remain part of #1598 and its owners. The initial source-qualified witness advances the exact Pack/Core first-release boundary without claiming the full corpus, upstream authority or interoperability certification.
