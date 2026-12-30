# Contributor Done Language

Before writing or reviewing a capability claim in Rosetta, read the [architecture/status placard](../../ARCHITECTURE.md#shared-done-language). The placard is the current canonical orientation source from #1111, curating the [original architecture/status document](../../live/Entif.AI%20-%20Rosetta%20Pasigraphy%20Protocol%20-%20v3%20-%20Architecture.md). This contributor guide repeats its definitions verbatim for visibility; it does not own a second readiness taxonomy.

- **Implemented:** an executable mechanism or validated contract exists in code, at the scope actually verified.
- **Modeled:** a shape, type or tile representation exists, with no implied live evidence producer.
- **Fixture-backed:** the executable path consumes staged or bootstrap inputs; report the exact fixture and output.
- **Not yet implemented:** the named behavior is still conceptual or deferred. State the actual missing capability; do not erase a bounded implementation that exists.

## Use the actual evidence scope

| Term | Example from the current architecture/status source |
| --- | --- |
| **Implemented** | [Canonicalization and content identity](../../../packages/rosetta-canon/README.md) have executable mechanics and deterministic regression vectors. Describe the exact verified byte contract, rather than asserting all Rosetta semantic conformance. |
| **Modeled** | The [Source Substrate](../../../packages/source-substrate/README.md) models source profiles and trust-matrix shapes. A representation of trust is not evidence of a live trust-scoring service. |
| **Fixture-backed** | The [guarded bootstrap `builtin.echo` proof](../../spec/BOOTSTRAP_RECEIPT_LAW.md) executes existing local code over staged inputs; name the fixture and actual gate result. A passing local report is a fixture-backed result, not a live deployment claim. |
| **Not yet implemented** | [Durable database-backed canonical corpus cache](../../../packages/canonical-cache/README.md) remains deferred in the architecture placard; the implemented local JSON-file persistence is a separate bounded capability. |

For PRs, issues and docs, use the most specific of these four terms rather than generic “done.” Cite the actual implementation, schema, fixture or missing-capability owner and exact evidence when claiming a transition. Reviewers should check that the stated scope follows the source-linked evidence and that separate receipt outcomes (`pass`, `block`, `deny`, `fail`) and unresolved normative/release gates are not collapsed into a readiness claim. #842 phase-gate and #1116 demo-slice reporting consume the same vocabulary from the architecture placard; this guide does not alter those issues or their acceptance scope.

For the guarded fixture example, from a lockfile-prepared checkout:

```sh
pnpm exec nx build rosetta-cli
node apps/rosetta-cli/dist/main.js inspect bootstrap-gate --scenario=pass
```

The exact current fixture/command contract is documented in the [CLI README](../../../apps/rosetta-cli/README.md). For changes to this guidance, run `pnpm run docs:registry:check`, `pnpm run governance:authority`, `pnpm run governance:semantic`, and check every link and the four quoted terms against the current placard.
