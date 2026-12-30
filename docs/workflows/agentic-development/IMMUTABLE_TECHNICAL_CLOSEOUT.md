# Immutable technical issue closeout (version 2 candidate, #1928)

Owner: repository-local lifecycle governance #1815; the current [secure boundary](SECURE_PR_CLOSEOUT.md) and [v1 closeout policy](PR_CLOSEOUT.md) remain authoritative. The maintainer requested ordinary completed technical implementation issues close on human integration after review, without a second acceptance click for the same work. The v1 marker remains necessary for mutable body-only declarations. This optional v2 protocol makes the reviewed technical disposition part of the immutable integrated content, so the recorded human merge is the technical acceptance event. It does not change GitHub event policy, required status context, default-branch execution, normative Core/Pack authority, or the separate human review of a genuinely unresolved design, semantic, accessibility, or publication decision. No retrospective v1 conversion is supported.

## Authoring and eligibility

Use v2 only for fully evidenced, same-repository, `general` technical implementation. Do not use it for `core-engineering`, a change touching existing semantic-gate paths (`packs/`, normative Core/ROCK RFCs), or any semantic approval. This mode also excludes modification or rename of the closeout authority itself (trusted/signal workflows, checker/trigger and their tests, and governing closeout documents). Renames from protected normative or authority paths remain protected. The reviewer must independently judge the source issue's actual acceptance conditions; a self-authored `accepted` field is a **proposal until the recorded human merge**. If a separate standards decision remains outstanding, select `pending_human` or `blocked` as appropriate and leave that issue open. Existing v1 contracts and their exact marker path remain supported. Public forks use v1.

Create a new regular, nonexecutable UTF-8 JSON file at `docs/governance/closeout/contracts/<unique-kebab-name>.json` (1–80 lowercase alphanumeric/hyphen characters in the name), with one terminal LF. Do not edit or reuse a previous contract manifest. Paste its exact pretty JSON (two spaces, excluding the final LF) in the PR body's single `closeout-contract` fence. Use `Refs #...` for all listed issues and the same non-closing issue references in commits. The file is an immutable data declaration and historical source, not a mutable worklog. Never encode the candidate SHA inside itself: the trusted verifier binds the actual Git blob to that candidate after commit.

Example only (replace the issue and evidence URLs with real source and test evidence):

```json
{
  "version": 2,
  "program": "general",
  "approvalMode": "immutable-technical-merge",
  "manifestPath": "docs/governance/closeout/contracts/example-technical-issue.json",
  "issues": [
    {
      "number": 100,
      "disposition": "accepted",
      "closureAuthority": "explicit-merge-closeout",
      "acceptanceScope": "technical-implementation",
      "authorityUrl": "https://github.com/Entif-AI/Rosetta/issues/100",
      "sourceIssueBodySha256": "<actual 64 lowercase hex SHA-256 of exact issue body UTF-8>",
      "evidence": ["https://github.com/Entif-AI/Rosetta/actions/runs/EXAMPLE"]
    }
  ]
}
```

`authorityUrl` binds the accepted entry to its exact same-repo source issue; the trusted job reads the exact same-repository numeric issue via the API and compares `sourceIssueBodySha256` over its body UTF-8 at admission and reconciliation. Generate that digest from the exact current GitHub `body` field, excluding tool-added newline; an issue-body edit requires a newly reviewed manifest/head. This binds source scope but does not prove its substantive criteria. It is never fetched as an arbitrary URL. Include existing parent/synopsis requirements and other referenced issues, including independently `pending_human` authorities, as needed. The v2 contract is closed to unsupported top-level/issue fields and does not carry a `semanticGate`, worklog or Core-engineering checkpoint. The v1 rule stays applicable to changes requiring these. The Git manifest path must be the sole changed file under the contract namespace and it must be added, with no rename or prior base manifestation.

## Trusted verification and merger action

The existing unprivileged signal is only a wake-up. The trusted status lane adds only issue read permission, to verify the bound source issue contract; issue mutation remains restricted to the trusted reconciliation lane. The default-branch admission job independently binds exact current open PR identity, same-repo source/head, current base, changed-file/commit perimeter and typed declaration. It walks the exact provider Git commit/tree objects in the trusted repository, rejects missing or truncated/ambiguous trees and nonregular file modes, requires the manifest newly absent at the exact base and bound to the exact `pulls.listFiles` blob SHA. Bound to 64 KiB, it decodes canonical base64, independently recomputes Git blob SHA-1 including header, checks declared and actual byte lengths and UTF-8, and demands exact pretty JSON bytes matching the body contract. No PR tree is checked out; bytes are data, never an executed program or caller-supplied URL. The existing status snapshot binds file/blob metadata, exact PR identity, body, base/head and ordered commit messages. Recheck immutable source-issue body digest immediately before and after status publication to revoke observed scope drift; the existing same-SHA ambiguity, fork/approval waiting and stale status rules remain unchanged. GitHub does not atomically bind a mutable issue description to the SHA status; a later unseen edit cannot create new authority and reconciliation checks it again.

Before merging, the maintainer reviews the actual source issue criteria, immutable manifest as a changed file, complete ordinary hosted checks and current matching trusted candidate-head status. Select normal merge or squash as supported; the actual integrated commit must be signed by the provider and reachable from current default main. Version 2 does not support a multi-step rebase where the manifest already exists in the final commit's first parent. In that case use the established v1 marker route, not an exception. The recorded human merge is the v2 ordinary acceptance of the new manifest's immutable technical dispositions: no second merger comment is required. For v1, the exact authenticated pre-merge marker remains mandatory.

The trusted post-merge job independently verifies exact prior successful admission run/timing and live metadata/merge ancestry as before, re-reads the candidate manifest and the signed integrated commit tree, and requires byte-identical exact manifest. Two-parent merge must bind the exact feature head as second parent; squash has one parent. The actual first parent must not already contain this manifest. This excludes reused/changed/bypassed or post-hoc manifests and unsigned or unassociated integrations. The actual human merger identity, source/parent issue data, native subissues, prior bot receipts and immutable exact scope preflight still govern issue writes. Re-read accepted source scope immediately before the receipt and again before closure; an observed later edit leaves the issue open. These separate provider operations are not an atomic issue-body compare-and-swap. Only explicitly `accepted` technical issues close; pending/blocked stay open, and idempotent one-hop parent synopsis remains. A green status alone remains insufficient. A body edit or missing signal cannot manufacture prior admission, and a version 1 historical contract cannot become v2 after integration.

## Verify and recovery

```sh
node --test tools/github/contract-closeout.spec.mjs tools/github/closeout-trigger.spec.mjs
pnpm run verify
```

Synthetic tests exercise full trigger, provider reads and idempotent reconciliation for normal merge/squash, exact manifest identity, newness, malformed/foreign/semantic contract, symlink-like modes, byte corruption, incomplete trees, base reuse, changed integrated data, unsigned/incorrect integration, missing prior status, mutable body and legacy marker requirements. They do not execute a privileged PR checkout or real issue mutations. Keep the existing default-ref exact admission/reconciliation recovery commands and human legacy policy. A historical missed status cannot be reconstructed retrospectively; v2 activation/actual authorized technical closure is an independent live gate after human integration. There is no repo/org policy or ruleset change in this candidate.
