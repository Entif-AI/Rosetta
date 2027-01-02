# Traceability-header check (issue #160)

**Authority:** [#160](https://github.com/Entif-AI/Rosetta/issues/160) defines the first-wave file-level traceability contract and [authority closure](AUTHORITY_CLOSURE_AND_REQUIREMENTS_TRACEABILITY.md) governs its use. The checked-in [header policy](TRACEABILITY_HEADERS.json) is a repository-local engineering aid, not a new Core kind, reference vocabulary, Pack or permission. The policy checks the presence and textual shape of a declaration, not whether a referenced authority is true or accepted.

## Source-owned contract

The existing Nx governance plugin registers a dedicated `headers-check` executor. Its [options schema](../../packages/nx-governance/src/executors/headers-check.schema.json) selects a workspace-relative policy and a text or JSON diagnostic mode. The [policy schema](../../packages/nx-governance/src/headers-check-config.schema.json) owns required/optional fields, search depth, bounded traversal, path rules, optional-field promotions, and explicit exemptions. The runtime validates this schema before any source scan; error, unknown option, ambiguous rule or uninspectable input cannot produce success. The authoring/lint/generator work in [#1217](https://github.com/Entif-AI/Rosetta/issues/1217) consumes this same policy. Baseline corpus reference truth and broader governance composition remain with [#98](https://github.com/Entif-AI/Rosetta/issues/98) and [#1062](https://github.com/Entif-AI/Rosetta/issues/1062).

The initial rule covered exactly the Core identity implementation file. The #1991 primitive extraction preserves that declaration on both the Core semantic implementation and the independently buildable Tile primitive source; the exact two paths are checked by the same rule. It requires three nonempty fields, with one optional field, each appearing at most once:

```ts
// Purpose Summary: Build and verify content-addressed Core Tile envelopes.
// Rosetta Relevance: Preserve canonical artifact identity and explicit provenance.
// Governing References: ROCK-3001; GitHub issue #160
// Implementation Notes: Optional; local implementation guidance.
```

A field is a single leading-comment line containing its exact configured label, a colon and nonempty text. Additional descriptive comments are allowed. The scanner accepts leading JS/TS line or block comments and Python hash comments, optional BOM/shebang, and blank lines, stopping at the first program text or configured maximum depth. It does not find a header inside strings or later code. Governing References is intentionally a nonempty declaration, not a URL fetch, DocID registry replacement, or authority-truth oracle.

Rules use root-relative POSIX path segments, literal names, `*`, `?`, and whole-segment `**`; no absolute paths, traversal, brace/negation/class syntax, or hidden exclusion conventions. Static glob prefixes bound traversal; selected traversal encountering a symlink is a diagnostic rather than dereferencing it. Unmatched rules, overlapping rules or exemptions, malformed configuration, malformed or duplicated fields, unsupported selected files, read errors and exceeded traversal cap fail closed. A selected file is exempted only by a named policy glob with a nonempty reason, included in the report. Configuration is read with a 1 MiB input bound; directory entries are charged while enumerated and before sorting, and wildcard matching uses dynamic programming rather than backtracking regex. The scanner reads at most 128 KiB of each selected regular file and only the configured leading lines. No source mutation or build is performed by the scanner.

## Pilot and operation

After normal dependency setup:

```sh
pnpm exec nx build @entif-ai/nx-governance
pnpm exec nx run rosetta-core:headers-check
pnpm exec nx run rosetta-core:headers-check --format=json
pnpm exec nx run @entif-ai/nx-governance:test
```

The explicit pilot target is uncached and invoked from the existing Semantic governance hosted workflow after the local plugin build. A failure blocks that pilot job. No blanket header rule is added to `verify` / `verify:full` or all projects; broader blocking coverage follows owner-approved path classes, documented exemptions, and a green baseline audit. The rule originally added a comment to the existing Core implementation; the #1991 extraction keeps the comment on the relocated primitive owner and the compatible Core source. It does not alter canonicalization, identity, or behavior. The package-release plan is unreleased and does not authorize a version release or publication.

## Acceptance evidence

The fixtures cover passing leading comments and Python, BOM and shebang, explicit exemption, out-of-scope file, missing/empty/duplicate labels, code-body counterexample, optional promotion, malformed config, path traversal, unsupported glob syntax, ambiguous overlap, unmatched rule, symlink refusal, traversal limit, and header depth/unclosed block. The same scanner is the Nx executor's sole policy implementation. The local package target and ordinary hosted CI consume it; the downstream authoring rule may use the shared config/schema without duplicating field or path law.
