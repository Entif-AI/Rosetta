# Secure contract-aware PR closeout: event boundary

**Issue:** [#1815](https://github.com/Entif-AI/Rosetta/issues/1815) · **Owner:** Rosetta repository-local issue lifecycle governance · **Status:** implementation candidate; hosted activation and maintainer ruleset decision remain separate.

## Incident and authority

The contract-aware issue policy in [PR_CLOSEOUT.md](PR_CLOSEOUT.md) and merged [#1817](https://github.com/Entif-AI/Rosetta/pull/1817) governs this work. The actual [GitHub startup failure](https://github.com/Entif-AI/Rosetta/actions/runs/52733611429) blocked the old privileged pull request event on this public repository. The [issue's evidence checkpoint](https://github.com/Entif-AI/Rosetta/issues/1815#issuecomment-8218374016) identifies the unchanged workflow blob, 47 consecutive startup failures and missing head-status publication. The maintainer [chose](https://github.com/Entif-AI/Rosetta/issues/1815#issuecomment-8218437066) to preserve GitHub's default protection.

This changes event ingress and the evidence custody boundary, not Core/Pack acceptance or issue-disposition semantics. The established validator and reconciler remain the sole owners of typed issue dispositions, no native auto-closing keywords, protected Core/Pack authority, human merger approval, parent/subissue gates and idempotent issue writes. No event-policy exception, repository setting change, new secret, external service or paid action is introduced.

Sources: GitHub's [secure event guidance](https://docs.github.com/en/actions/reference/security/secure-use), [workflowRun/default-ref and push semantics](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run), [public repository protection](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target#default-policy-for-pull_request_target), [live workflow run metadata](https://docs.github.com/en/rest/actions/workflow-runs), [pull request metadata limits](https://docs.github.com/en/rest/pulls/pulls), [commit ancestry and associated PRs](https://docs.github.com/en/rest/commits/commits), [commit status history](https://docs.github.com/en/rest/commits/statuses).

## Execution and authority partition

| Lane                   | Trigger / executable ref                                                                              | Permissions                                                         | Inputs and effects                                                                                                                                                                                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR signal              | ordinary pull_request; PR-owned workflow                                                              | empty token permissions; no checkout, secrets, artifacts or caches  | Wake-up only for opened/reopened/synchronize/edited/ready/converted-to-draft. Its outcome, code and emitted content convey no authority. Existing ordinary PR CI continues its own test and governance work.                                                                                                                                         |
| Trusted admission      | workflow_run requested/completed for exact signal workflow, or explicit default-ref workflow_dispatch | read Actions, contents and PR metadata; write commit statuses only  | Pinned checkout of provider default-branch event SHA; independently re-resolve actual workflow/run/repository/attempt/head identity and one live open PR to the default branch. Fetch current body, complete files and commits via provider API. Run established closeout validator and post only the exact candidate head's status. No issue write. |
| Trusted reconciliation | non-forced push advancing main, or explicit default-ref workflow_dispatch                             | read Actions, contents, statuses and PR metadata; write issues only | Independently resolve verified human-merged default-branch PR, exact merge revision, ancestry, prior exact snapshot admission and authenticated merger approval. Use established idempotent reconciler. No status write.                                                                                                                             |

Both trusted jobs use immutable Actions pins and persist no credentials in checkout; they run only checked-out default-branch event code. No untrusted PR checkout, package installation, shell interpolation of PR input, artifact download, cache restore, supplied URL retrieval or script evaluation enters either writer. The earlier workflow event is removed rather than opted out of GitHub protection.

### Admission

1. GitHub's workflow-run event is only a prompt to read. Verify its ID, attempt, named workflow's stable ID/path, base repository ID, event type, source repository ID, source branch and exact head SHA against the current REST run record. Provider execution state is checked only to keep requested, waiting or unapproved signals pending; producer success/failure, artifacts and assertions supply no admission evidence.
2. Read a bounded complete listing of open PRs targeting the provider-reported default branch. Require exact source head/ref/repository and one candidate on the status SHA. When GitHub supplies a PR association, it must agree with the live candidate. A fork with an empty association is resolved using these same exact source coordinates. A stale/foreign/forged signal never writes status. Multiple live default-branch PRs sharing the SHA are ambiguous because GitHub commit statuses are SHA-scoped; explicitly fail the shared status rather than blessing either.
3. Read the actual PR by number and re-bind all source coordinates before posting pending on that SHA. If the live signal is not completed, leave only pending; an approval-required fork does not acquire a success from a requested notification. Independently validate the body/typed dispositions, files and commits with the existing validator. Pagination must yield exactly the declared provider counts and unique file/commit IDs; the maximum inspectable perimeter is 3,000 changed files and 250 commits, matching provider limits. Oversized or incomplete input fails safely.
4. Re-read head, base SHA, body, diff counts and uniqueness before status publication. Publish the existing **rosetta/contract-closeout** status context to the exact current candidate head. Success description contains the PR number plus SHA-256 of the exact base/head/body, canonical sorted file metadata, and ordered commit IDs/messages. Re-read after publishing; observed drift revokes success with failure. The run summary records body/snapshot digest, disposition references and exact head. The default-branch job's own check is not the required candidate-head status.

GitHub's SHA-only status API and mutable PR descriptions are not an atomic transaction. The requested/completed signal pair publishes pending while waiting and revalidates metadata edits; reversed notifications re-read the actual provider run and current PR rather than trusting delivery order. Per-SHA non-cancelling concurrency serializes competing admissions. A delayed, suppressed or missing signal (fork approval, conflicting branch, workflow renamed, startup failure, queue limit, provider delay) cannot produce a new trusted success; use explicit recovery. An existing status is not instantaneously invalidated by an unseen body-only edit. The human merger must require a current matching snapshot, head, body and other normal repository checks immediately before merging. The post-merge gate independently checks that exact snapshot and a successfully completed trusted admission job proven to predate integration. A status never grants semantic/release approval or merger authority.

### Reconciliation

A default-branch push is only a wake-up for real integration. Require provider comparison to prove a normal, non-forced, complete forward range (at most 100 commits), then resolve associated PRs and select only those whose exact GitHub-reported merge SHA is in that range, on this default branch. A direct push or unrelated association cannot create a PR completion. Explicit recovery can identify a single merged PR and exact merge SHA when provider indexing, a large range or an unavailable trigger prevents automatic selection.

Before **any issue mutation**, independently verify closed/merged state, recorded human merger, exact default-branch base repository/ref, merge revision reachable from current main, complete PR metadata, and the same structural contract. A referenced contract must have the latest prior success for the exact candidate SHA, exact body/base/files/commits snapshot, GitHub Actions status creator, and the matching trusted default workflow/run name bound to that exact head, and successfully completed admission job before the recorded merge time. The admission run's trusted default revision must still be in main's ancestry. Ambiguous same-second/missing timestamps, omitted data, a newer prior pending/failure, rewritten metadata or unknown status source hold the contract. For accepted issues under version 1 the authenticated actual merger's exact marker must predate the merge, including its last edit. For eligible version 2 immutable technical approval, independently verify the newly added exact manifest and bound source issue, signed integrated bytes and recorded human integration under the existing [immutable technical closeout contract](IMMUTABLE_TECHNICAL_CLOSEOUT.md). Its separate scope and source/parent preconditions remain mandatory; no v1 marker is required. The existing reconciliation preflights issue/parent relationships, native subissues and prior receipts before mutation, then performs deterministic issue writes and readback. Nonaccepted dispositions remain explicit; no new authority flows from a merged branch.

Default-branch push ranges are bounded and handled sequentially. Provider association lag, ambiguous histories or missing prior admission may require one exact recovery run; there is no unauthenticated fallback or retrospective fabrication of a pre-merge status. A historical merge predating this transport remains subject to the existing human legacy-reconciliation route.

## Operator commands and activation

Run the ordinary repository tests from a lockfile-prepared checkout:

```sh
node --test tools/github/contract-closeout.spec.mjs tools/github/closeout-trigger.spec.mjs
pnpm run verify
```

The normal Semantic governance workflow already invokes all tools/github spec files. The candidate includes synthetic successful, missing, forged, drifted, ambiguous, fork, truncation, wrong-trigger/branch and late-approval cases and checks the workflow credential boundaries.

After human review/merge puts both workflows on default main, verify an actual harmless draft's exact-head positive status, a reversible malformed-contract negative, then restoration and a fresh positive. Confirm the status's description matches the exact candidate snapshot and its linked default-branch contract-admission job completed. Use a safe, explicitly authorized merged case to prove the reconciliation/issue-write path and human approval boundary. Do not enable branch protection before the real provider status is observed; leave GitHub's default public-repo event policy intact. The first bootstrap merge of this implementation cannot retroactively obtain the new pre-merge snapshot receipt and needs human legacy disposition.

For a suppressed/missed signal or after correcting a draft's body, explicit maintainer recovery can request independent validation by exact open PR and feature SHA. For a public fork, the independent provider record must show a completed exact-head signal before manual admission; otherwise status remains pending. This does not approve execution of fork code:

```sh
gh workflow run pr-closeout.yml --repo Entif-AI/Rosetta --ref main \
  -f operation=admission -f pull_number=NUMBER -f expected_sha=EXACT_PR_HEAD
```

For a genuinely merged PR whose valid pre-merge receipt already exists, recovery is by exact merge commit rather than feature head:

```sh
gh workflow run pr-closeout.yml --repo Entif-AI/Rosetta --ref main \
  -f operation=reconciliation -f pull_number=NUMBER -f expected_sha=EXACT_MERGE_SHA
```

These are operational commands for an authorized maintainer after deployment. They do not authorize a merge, create a pre-merge receipt for history, close issues from a proposed PR, or bypass other required checks. The trusted workflow itself verifies default ref and live provider evidence; the inputs only select records to inspect.

## Acceptance boundaries

The branch proves the code/fixture behavior and workflow configuration, not live execution of write-capable default-branch jobs before integration. The existing status context, typed issue disposition and parent/semantic approval gates remain intact. Hosted exact-head standard verification and the maintainer's review can precede integration; actual positive/negative trusted publication, same-head edit/restore with pending observation, fork approval and safe reconciliation after activation remain the #1815 acceptance gate. No ruleset is enabled or modified by the candidate.
