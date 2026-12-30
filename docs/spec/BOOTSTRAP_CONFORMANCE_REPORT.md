# Bootstrap conformance report — first four-row slice (#1205)

A deterministic, read-only local report composes existing bootstrap proof sources beneath #240 (ROCK-3005 conformance harness). This is a bounded implementation and fixture evidence, not the full conformance program, certificate, release gate, accepted profile declaration, source rights or write authority. The current independent #43 acceptance-matrix/release thresholds, #790 Pack release report, #680 schema-pack scope and #1038 run-evidence ownership remain unchanged. #722's mandatory receipt/closure law is consumed after its technical acceptance; #158/#801 retain receipt and authority/key semantics. #907 and Light/Full/Auditor/Forge profile negotiation remain parent work.

## Execute from a pinned dependency checkout

```sh
pnpm install --frozen-lockfile
pnpm exec nx run bootstrap-conformance:report
pnpm exec nx run bootstrap-conformance:test
node tools/bootstrap-conformance/report.mjs --scenario=pass
node tools/bootstrap-conformance/report.mjs --scenario=missing-policy
node tools/bootstrap-conformance/report.mjs --scenario=deny
node tools/bootstrap-conformance/report.mjs --scenario=fail
```

The CLI writes one JSON report to stdout. Exit `0` iff all four observed local rows pass, `1` when any row fails, blocks, or cannot be executed, and `2` for an invalid invocation. The last three explicit synthetic scenarios intentionally return `1`; no network/provider, deployment, production signature, user credential, or source mutation is used. The root is the actual source checkout of the runner. The runner's internal `workspaceRoot` argument supports controlled fixture-root data inspection for tests; source modules are always loaded from the runner's owning checkout. It does not change process cwd or execute a caller's source tree. Nx runs the same test and report entrypoints; no additional release threshold is introduced.

## Rows and evidence boundaries

| Row | Actual source helper | Meaning and owner |
| --- | --- | --- |
| `workspace-root` | `inspectWorkspaceBootstrapContract(root)` in [workspace contract source](../../packages/rosetta-schemas/src/lib/workspace-contract.ts), consumed by [existing workspace test](../../packages/rosetta-schemas/src/lib/workspace-contract.spec.ts) | Required governance/manifest path presence and expected bootstrap IDs; shared single list, no harness-local copy. #43 remains matrix policy owner. |
| `pack-root-integrity` | [validateWorkspacePacks](../../tools/pack-conformance/validate-packs.mjs) | Actual repo-local Pack root integrity, declared and computed IDs, typed errors including dependency cycles, schema/export path checks; #790/#74 own these checks, no external resolution or release. Missing/empty evidence is not a passing report row. |
| `schema-conformance` | [buildBootstrapDemoSnapshot](../../packages/ingress-refinery/src/lib/ingress-refinery.ts), which invokes [emitConformanceBundle](../../packages/rosetta-schemas/src/lib/rosetta-schemas.ts) | Actual ten bootstrap Tile payload-conformance entries, summary and emitted starter SHACL shape graph CID. Unknown kind/entry count does not become a passing row. Shapes are emitted, not executed over RDF; no content identity or normative Profile certification inferred. The demo's ephemeral signed receipt is not exported or used by this row. |
| `guarded-bootstrap-proof` | [buildBootstrapGateSnapshot](../../packages/ingress-refinery/src/lib/ingress-refinery.ts), [#722 law](BOOTSTRAP_RECEIPT_LAW.md) | Actual ordered steps, artifact CIDs, independent guard decision, process status/verdict, receipt CID and each final receipt claim verdict, bundle verification and compiled closure existence. The row cannot pass without actual required receipt and verified closure. The current local echo is unsigned; #158/#801 and any required signed external route remain separate. |

Each ordered row records `id`, `source`, `ownership` (role and upstream issue IDs), harness row `status` (`pass`, `fail`, `blocked`, `error`), `errors`, `evidenceRefs` (root-relative paths or CIDs) and exact `observed` source projection, or `null` on unavailable proof. Pack ordering/root paths are deterministic and workspace-path-qualified details are kept portable. Row status is distinct from the `BootstrapGateStatus` and from `receiptClaimVerdicts`: the missing-policy fixture preserves an emitted receipt's `pass` claim and a present closure artifact, yet the actual missing bundle member makes `verify-chain` and final process result `block`, so the harness guarded row is `blocked`. Denial and failed echo preserve explicit process states and absent receipt/closure rather than fabricating a receipt verdict. `allRowsPass` is only a summary of these four reports and does not make release, publication, remote execution, or certification decisions.

The public fixture test exercises repeat-exact current pass, an actual unresolved external policy closure member, the existing explicit deny/fail inspection scenarios before receipt creation (an empty guard rule list is not substituted for explicit denial), missing workspace/Pack proof while the other rows remain independently inspectable, and CLI exit/report behavior. The shared workspace test also covers missing path, malformed manifest and wrong Pack ID. #1295 safe-hold may admit these read-only fixture checks subject to its own policy; no #994 durable write or #1296 identity-sensitive operation is introduced.
