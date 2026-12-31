# Single-scenario fixture bootstrap inspection (#1945)

The [existing API inspection contract](../../apps/rosetta-api/README.md) accepts one deterministic `scenario` for `GET /inspect/bootstrap-gate`. The [CLI parser](../../apps/rosetta-cli/src/lib/rosetta-cli.ts) already rejects repeated `--scenario` values. Both consume the [same owner fixture report helper](../../packages/ingress-refinery/src/lib/bootstrap-gate-inspection.ts); this repair makes the HTTP query selection honor that existing singular contract. [#1200](https://github.com/Entif-AI/Rosetta/issues/1200) owns the broader API/CLI inspection surface and remains independently pending source-owner acceptance.

| Parsed query input                              | HTTP response                                                                                             |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| No `scenario`                                   | 200; the existing `pass` fixture report                                                                   |
| One `scenario=pass`, `block`, `deny`, or `fail` | 200; the exact existing selected fixture report                                                           |
| One explicitly empty or unknown value           | Existing 400 error and accepted scenario list                                                             |
| More than one `scenario` occurrence             | 400, error `inspect accepts only one scenario value.`, existing accepted scenario list, no fixture report |

Occurrence count uses the URL parser's decoded parameter names, so identical values, contradictory values, valid/invalid in either order, and `scenario=pass&%73cenario=fail` are all repeated selections. Refuse the request before choosing or constructing a report. Parameter order does not resolve conflicting selection. This is request-level validation of a read-only synthetic fixture, not a new gate or receipt verdict. Other paths, unrelated query parameters, `/demo` and `/schemas` keep their existing behavior. The [Core Spine](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) validation/provenance/Receipt semantics, [bootstrap receipt law](BOOTSTRAP_RECEIPT_LAW.md), and [RRP Pack](../../packs/rrp/pack.json) remain unchanged. No live execution or operational authority is added.

## Actual red witness and reproduction

At signed main `ff3a1fa136636353f5016690c4847bc8811808f2`, a bounded pure route probe returned actual 200 reports for `scenario=pass&scenario=deny`, `scenario=block&scenario=block`, `scenario=pass&scenario=unknown`, and `scenario=pass&%73cenario=fail`; the reverse unknown-first case returned the unknown-value error. Single valid/default full report objects matched the actual owner helper. A test-only exact branch (`35dea59942df32c28f383c3b3188e3bb3510b000`) failed all five new repeated-parameter assertions while nine other API tests passed. The corrected tests verify unchanged valid/default complete reports and existing empty/unknown behavior, plus the five explicit duplicate refusals. The CLI source is unchanged; the tests invoke the pure route and existing owner fixture helper, not any server or external provider.

Run from the repository root with pinned dependency checkout:

```sh
pnpm exec vitest run apps/rosetta-api/src/lib/rosetta-api.spec.ts
```

Issue: [#1945](https://github.com/Entif-AI/Rosetta/issues/1945). This fix has no effect on existing process-stage status, receipt verification, closure proof, or operator/transport authority.

## Verified corrected behavior

The exact implementation candidate `5b103bc4c73d0d0f424a782e03ed50c32effc9dd` passed all 14 pure API tests using pinned Node 24.14.1 / Vitest 4.1.4 in a bounded offline Linux arm64 guest. The independent repeat probe confirmed the same complete valid/default report SHA-256 digests, unchanged single-invalid responses and explicit 400 responses with no report for all five duplicate selections. Specification catalog/Pack Map, Core descent, DocID registry, authority closure and genesis semantics also passed. [Source-linked technical evidence](https://github.com/Entif-AI/Rosetta/issues/1945#issuecomment-8241891977).
