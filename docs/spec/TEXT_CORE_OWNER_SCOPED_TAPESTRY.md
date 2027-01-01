# TC-006C: exact owner-scoped receipt-bundle Tapestry consumer (#1972)

The existing [Core Spine ROCK-3001](../RFCs/Rosetta%20v3.0.0%20Core%20Spine%20Specification.md) defines immutable Tile identity, provenance and the Tapestry as a bounded context working set. [Genesis security §§3–4](../governance/genesis/SECURITY_RIGHTS_AND_AGENTIC_CONTROL.md) requires rights before retrieval and fail closed. The existing [RRP receipt contract](RECEIPT_FAMILY_CONTRACT.md), #711 domain comparison, #449 compound cache key, #11 and its accepted [TC-006B full-manifest proof](TEXT_CORE_DOMAIN_PREFLIGHT.md) govern the current direct receipt-bundle read. This is a production library extraction of the proven same exact first scope, not a new Tile, Profile, rights evaluator, release decision, provider, or live database integration. #10 owns promotion. #1159 owns durable storage and restart. #1729 is an independent compiled context Profile.

## Existing manifest custody

The source-owned `validateReceiptBundleTapestry(manifest, receipt, scope)` consumes the actual RRP receipt, checks existing receipt payload and both content identities, builds its direct closure, and recompiles the existing `compileReceiptBundleTapestry` representation. The exact CID/canonical comparison enforces its ordered stable subject prefix, dynamic evidence/policy tail, receipt references, explicit required scope, bootstrap tenant marker and deterministic count estimate (8 per subject, 6 per evidence, 4 per policy). This marker is not an authenticated tenant, and the estimate is not measured tokenizer cost. The existing compiler, Tile kind and canonical bytes are unchanged. A different validly hashed manifest must not be substituted for the requested exact output. This helper checks the current direct compiler representation, not recursively complete arbitrary Tapestries, signed receipt authority, external authentication or semantic truth; the existing receipt owner remains responsible.

## Trusted application read seam

Use `readOwnerScopedReceiptBundleTapestry(request, readCurrentOwner, store)` from the owning trusted application. The consumer supplies the exact immutable manifest CID, consumer/task/purpose/scope, governed domain, source bundle hash, policy version and semantic intent. The application supplies its independently trusted synchronous current-owner callback and the existing scoped store. The callback must actually resolve current authority, return the exact manifest, receipt and a fresh current owner snapshot with one affirmative attributable decision per unique required direct member, or no result. Do not implement that callback from untrusted consumer-provided snapshots, a previous read, content identity, cache key, or fixture decisions. No generic authority issuer or provider callback is implemented by Rosetta here.

The read:

1. snapshots request and owner response, checks nonblank exact current owner bindings, both directions of #711 exact resource domain comparison and the current sole receipt-policy binding already proven by TC-006B; no change to classification, tenant, route or ABAC policy;
2. checks exact compiler representation and requires exact root+direct member owner decisions, including scope, consumer/task, purpose and policy; missing/duplicated/denied/misbound evidence refuses before content retrieval;
3. uses the existing store metadata presence check only after independent owner preflight, then invokes its scoped `resolveMany` once for the whole required direct closure; validates returned order, exact CIDs and integrity and returns an independent result copy;
4. builds the existing compound lookup key for the same admitted request; it is lookup identity, never permission to read. Any owner/validation/store failure yields exactly `{"status":"unavailable"}`, without partial content, IDs, counts, diagnostics or key.

The first scope intentionally consumes a single policy-backed receipt, preserving TC-006B's accepted bounded contract. There is no general multi-policy or omission/redaction policy. A source-complete #1160 hard refusal receipt with no promotion policy can still be rendered through its separately owner-admitted existing input; structural manifest checking is shared, not a new grant to read it. Existing return callers must keep actual current authorization and no-side-effect constraints; this function is not remote service or signature/permission authentication, freshness is independently the owner callback's obligation.

## Actual consumer and reproduction

```sh
pnpm install --frozen-lockfile
pnpm exec nx test rosetta-tapestry
pnpm exec nx test ingress-refinery
pnpm exec nx test projection-adapters
```

Existing #1965 full-closure tests now call the production seam, and the historical PostgreSQL fixture imports are retained as aliases of the single implementation (no new database run or migration). The existing #1160 English presentation consumer uses the structural compiler validator rather than reimplementing part of the manifest check. The actual #12 indexed two-unit chat/paper producer supplies a nonzero second source span through the existing promotion, Tapestry and scoped read into #1160. The test checks actual 20-member closure for each; exact source citations, scope and token metadata; owner-denied, stale/misbound request, unavailable owner, actual denied store, validly hashed altered estimate/tenant/prefix and false store results fail opaque. Caller result mutation does not rewrite the source Tile. Historical independent fixtures still retain their existing results. No new semantic namespace, operational owner, network or live rights claim. Broader #11 source/rights owner acceptance remains separate.

Actual candidate evidence: [#1972 receipt](https://github.com/Entif-AI/Rosetta/issues/1972#issuecomment-8278949393) at semantic candidate `25472a5debdea5a4671729a41259164a54b0686c`, tree `126f127e006ee63ee5860ea359b21c3cb911a270` on signed main `a53d2256`. The two admitted indexed families each returned 20 members, prefix 2, tail 16, and estimated 110 tokens from the unchanged compiler; exact second source spans [32,81) and [25,64). Expected refusal cases and the six malformed valid-hash receipt specimens passed, with 415/415 tests across 23 suites and guarded dependency production builds plus tapestry/ingress spec and focused projector/spec typechecks. Prior 5 composed, 6 scoped domain and 6 two-family emitted records were identical. Both the source and final technical scope were independently reviewed. No production or external-run receipt.
