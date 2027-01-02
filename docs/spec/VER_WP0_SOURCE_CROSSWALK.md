# VER WP0-A: source-bound trace and calibration evidence review candidate

[#1987](https://github.com/Entif-AI/Rosetta/issues/1987) is the bounded executable child of #1466 and its existing [#1853](https://github.com/Entif-AI/Rosetta/pull/1853) transport roll-up. [The independent VER authors' exact assessment of c9aebd4f](https://github.com/Entif-AI/Rosetta/pull/1853#issuecomment-6145979308) established 40/40 frozen-core tests and original transport integrity, but lost all prefixed event forms, 17 native parent edges, construction metadata, and typed quantitative evidence when the existing adapter received the 15 unmodified Tiles. The local artifact below is a review candidate addressing those four observed losses at the Rosetta source boundary. It is not an implemented or approved VER-side input contract.

## Run

From repository root, with existing pinned dependencies and the native dependency builds:

```sh
pnpm exec nx run ver-interop:test
node tools/ver-interop/native-verify.mjs
node tools/ver-interop/source-crosswalk.mjs
node tools/ver-interop/source-crosswalk.mjs --emit
shasum -a 256 -c tools/ver-interop/SOURCE_SHA256SUMS
```

The first command runs the existing and new tests together; the native project builds current Core, schema, receipt, store and Tapestry dependencies. The crosswalk CLI verifies the checked-in proposal independently against the original exact bytes, and the optional emit command reproduces it for inspection. The original four source artifacts and historical sourceCommit are unchanged. The versioned JSON schema is a local proposal shape, not a registered Pack/Profile, Core Tile kind, or alternate canonical identity. Actual source-byte SHA, native Tile integrity and exact replay all must agree; passing shape alone is insufficient.

## Exact translation evidence

| Observed loss | Rosetta-side repair | Scope |
| --- | --- | --- |
| All 15 prefixed kinds became generic | Each original record retains role, exact native kind and Tile CID in original traversal order | Event kinds use the exact CID as occurrence identifier; Receipt and Tapestry remain integrity/context aggregates, not synthetic physical events |
| 17 source parent relations dropped | Reproduce every native parent CID in order; both repeated tool calls share toolCallId but have different parented CIDs | No inferred causal or temporal relation |
| Created time ignored | Literal createdAt with historical constructor basis; eventTime explicitly null | All15 inherited the April13 bootstrap default; no physical timing or invented audit timestamp |
| Measurement fields unavailable | Two explicit source-bound transcription entries, 112/100 and 100/100, computed differences 12 and 0; correction -12, separate action/tool/observation/evaluation CIDs | Generic declared units; physical unit and uncertainty not supplied. Arithmetic difference is not a diagnosed VER residual family. The recorded correction application is a fixture declaration, not physical execution |

The scientific source record remains the version publicly cited in #1461 (Version 3, arXiv [2606.13172v4](https://arxiv.org/abs/2606.13172v4)) per [the authors' source-governance comment](https://github.com/Entif-AI/Rosetta/issues/1461#issuecomment-5815054919). The public [v5](https://arxiv.org/abs/2606.13172v5) distinguishes trace, evidence, insufficiency, hypotheses, transition assessment, vigilance and probe, and preserves non-identifiability. Frozen Core v1.1 must enter the owner-controlled WP0 source and crosswalk review as its own versioned citable artifact before we claim its accepted semantics. The same author's subsequent [review of #1853](https://github.com/Entif-AI/Rosetta/pull/1853#issuecomment-6145979308) requests the four precise corrections above; none establishes persistence, explanatory resistance, insufficiency, transition or TBER activation. This proposal intentionally does not define a partner mapping enum or diagnose the constructed episode.

[Core Spine v3.0.0](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) terminology, provenance, time and identifier hygiene require immutable evidence with distinct identities; [ROCK-3111-C](../RFCs/ROCK-3111-C-RRP-Pack-Filesystem-Contract-v0.2.0.md) reserves actual Pack extensions for its existing gates. Native Receipt signature and Tapestry closure verify the declared bounded fixture integrity only. No Core semantics, actual external runtime, third-party source, physical measurement, or scientific claim is modified or adopted. Independent authors' precisely supported input mapping and replay remain next WP0 review; #1466 broader representation/domain, schema, constructor and controls remain separate.
