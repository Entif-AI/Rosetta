packages/ingress-refinery/tools/text-core-postgres/read.mjs[2K[1Gimport assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import console from 'node:console';
import { Buffer } from 'node:buffer';
import {
  root,
  source,
  loadCache,
  loadReadback,
  digest,
  bytes,
  sql,
  psql,
  stageArgs,
} from './common.mjs';
const ctx = stageArgs(),
  oracle = JSON.parse(
    readFileSync(path.join(ctx.directory, 'oracle.json'), 'utf8')
  );
assert.equal(oracle.format, 'text-core-postgres-proof-v1');
assert.notEqual(process.pid, oracle.producerPid);
const { matchesOwnerRequest, hasAllMemberDecisions } = await source.import(
  path.join(
    root,
    'packages/ingress-refinery/src/lib/text-core-domain-admission.fixture.ts'
  )
);
const { normalizeDomainRef, unavailableQueryResponse, buildCompoundCacheKey } =
  await source.import('@entif-ai/rosetta-schemas');
const { verifyTileIntegrity } = await source.import('@entif-ai/rosetta-core');
const { buildReceiptBundle, verifyReceiptBundle } = await source.import(
  '@entif-ai/rosetta-receipts'
);
const { InMemoryTileStore } = await source.import('@entif-ai/rosetta-store');
const { CanonicalCorpusCache } = await loadCache();
const { persistedReadView, policyOutcomeView } = await loadReadback();
let sqlCalls = 0;
function queryDb(name, request, owner = oracle.owner) {
  const query = {
    ...request,
    domain: normalizeDomainRef(request.domain),
    required: oracle.required,
    policyRef: owner.policyRef,
    manifestationCid: oracle.manifestationCid,
  };
  sqlCalls++;
  const actual = JSON.parse(
    psql(ctx, sql('read.sql'), { schema: name, query: JSON.stringify(query) })
  );
  if (actual.status === 'unavailable')
    assert.deepEqual(actual, unavailableQueryResponse());
  return actual;
}
function read(name, request = oracle.request, owner = oracle.owner) {
  if (
    owner.policyRef !== oracle.owner.policyRef ||
    owner.receiptCid !== oracle.owner.receiptCid ||
    !matchesOwnerRequest(request, owner) ||
    !hasAllMemberDecisions(oracle.required, request, owner)
  )
    return unavailableQueryResponse();
  return queryDb(name, request, owner);
}
function unavailable(result) {
  assert.deepEqual(result, unavailableQueryResponse());
  assert.equal(JSON.stringify(result), '{"status":"unavailable"}');
}
const available = read('allowed'),
  noRecall = read('no_recall');
function verify(result, expectRecall) {
  assert.equal(result.status, 'available');
  assert.equal(result.consumer, 'fixture_reader');
  assert.equal(result.readOnly, 'on');
  assert.equal(result.rowSecurity, 'on');
  assert.equal(result.tiles.length, 19);
  assert.deepEqual(
    result.tiles.map((t) => t.cid),
    oracle.required
  );
  const recalledTiles = result.tiles.map((r) => {
    const data = Buffer.from(r.bytes, 'hex');
    assert.equal(digest(data), r.sha256);
    assert.equal(r.sha256, oracle.tileHashes[r.cid]);
    const tile = JSON.parse(data.toString('utf8'));
    assert.deepEqual(tile, r.json);
    assert.equal(tile.cid, r.cid);
    assert(verifyTileIntegrity(tile).ok);
    return tile;
  });
  const byCid = new Map(recalledTiles.map((t) => [t.cid, t]));
  assert.equal(
    digest(bytes(oracle.tileOrder.map((cid) => byCid.get(cid)))),
    oracle.fixtureSha
  );
  const manifest = byCid.get(oracle.request.manifestCid),
    receipt = byCid.get(oracle.owner.receiptCid);
  assert.equal(manifest.kind, 'rosetta.tapestry');
  assert.equal(receipt.kind, 'rosetta.receipt');
  assert.equal(manifest.payload.requiredScope, oracle.request.scope);
  const bundle = buildReceiptBundle(receipt),
    payload = manifest.payload;
  assert.deepEqual(receipt.payload.policyRefs, [oracle.owner.policyRef]);
  assert.equal(payload.receiptCid, bundle.receiptCid);
  assert.deepEqual(payload.tapestries, [bundle.receiptCid]);
  assert.deepEqual(payload.subjectCids, bundle.subjectCids);
  assert.deepEqual(payload.stablePrefix, bundle.subjectCids);
  assert.deepEqual(payload.dynamicTail, [
    ...bundle.evidenceCids,
    ...bundle.policyCids,
  ]);
  assert.deepEqual([manifest.cid, ...bundle.closureCids], oracle.required);
  const receivedStore = new InMemoryTileStore();
  for (const tile of recalledTiles)
    receivedStore.put(tile, [oracle.request.scope]);
  assert(verifyReceiptBundle(bundle, receivedStore).ok);
  const raw = Buffer.from(result.raw.bytes, 'hex');
  assert.equal(raw.length, oracle.rawLength);
  assert.equal(digest(raw), oracle.rawSha256);
  assert.equal(result.raw.sha256, oracle.rawSha256);
  const manifestation = byCid.get(oracle.manifestationCid),
    extract = byCid.get(oracle.extractCid),
    observation = byCid.get(oracle.observationCid);
  assert.equal(manifestation.payload.byteHashes.sha256, oracle.rawSha256);
  assert.equal(byCid.get(oracle.baseCid).payload.byteHash, oracle.rawSha256);
  const span = extract.payload.sourceSpans[0];
  assert.deepEqual(span, {
    startOffset: 0,
    endOffset: raw.length,
    sourceRecordCid: oracle.recordCid,
    sourceManifestationCid: oracle.manifestationCid,
    textHash: digest(raw),
  });
  assert.equal(
    digest(raw.subarray(span.startOffset, span.endOffset)),
    span.textHash
  );
  assert.deepEqual(observation.payload.sourceSpans, [span]);
  assert.equal(
    byCid.get(oracle.promotionStateCid).payload.previousStateCid,
    oracle.priorCid
  );
  if (expectRecall)
    assert.deepEqual(result.recall, { cid: oracle.baseCid, distance: 1 });
  else assert.equal(result.recall, null);
  const lookup = buildCompoundCacheKey({
    dataClassification: normalizeDomainRef(oracle.request.domain)
      .classification,
    rightsDomain: oracle.request.rightsDomainRef,
    semanticIntent: oracle.request.semanticIntent,
    policyVersion: oracle.request.policyVersion,
    sourceBundleHash: oracle.request.sourceBundleHash,
  });
  return {
    returned: recalledTiles.length,
    fixtureSha256: oracle.fixtureSha,
    rawSha256: digest(raw),
    rawBytes: raw.length,
    cacheLookupKey: lookup.lookupKey,
  };
}
function verifyOwnerCache(name) {
  const stored = JSON.parse(
    psql(ctx, sql('read-owner-cache.sql'), {
      schema: name,
      manifest: oracle.request.manifestCid,
    })
  );
  assert.equal(stored.role, ctx.user);
  assert.equal(stored.readOnly, 'on');
  assert.equal(stored.readerCannotReadCache, true);
  const storedCacheBytes = Buffer.from(stored.bytes, 'hex');
  assert.equal(digest(storedCacheBytes), oracle.cacheSha256);
  assert.equal(stored.sha256, oracle.cacheSha256);
  const state = JSON.parse(storedCacheBytes.toString('utf8'));
  assert.deepEqual(state, stored.json);
  const cache = CanonicalCorpusCache.load({
    backend: {
      load: () => state,
      save: () => {
        throw Error('Read-only persisted cache fixture');
      },
    },
  });
  const view = persistedReadView(cache, oracle.descriptor);
  assert.equal(digest(bytes(view)), oracle.cacheViewSha256);
  assert.equal(view.listing.payload.sourcePackageCid, oracle.listingPackageCid);
  assert.equal(
    view.listing.payload.provenanceRefs.sourcePackageCid,
    oracle.listingPackageCid
  );
  assert.equal(view.listing.payload.sourceRecordCid, oracle.listingRecordCid);
  assert.equal(
    view.listing.payload.sourceManifestationCid,
    oracle.listingManifestationCid
  );
  assert.equal(view.denied, undefined);
  assert.equal(view.missing, undefined);
  const policy = policyOutcomeView(
    cache,
    oracle.policyLookupKey,
    oracle.policyMeta
  );
  assert.equal(digest(bytes(policy)), oracle.policySha256);
  return {
    cacheSha256: oracle.cacheSha256,
    cacheViewSha256: oracle.cacheViewSha256,
    policyOutcomes: policy.map((x) => x.reasonCode),
  };
}
const first = verify(available, true),
  withoutRecall = verify(noRecall, false);
assert.deepEqual(first, withoutRecall);
const ownerCache = verifyOwnerCache('allowed');
assert.deepEqual(ownerCache, verifyOwnerCache('no_recall'));
const rls = JSON.parse(psql(ctx, sql('check-rls.sql')));
assert.deepEqual(rls, {
  visibleTiles: 19,
  visibleRecall: 1,
  cacheReadDenied: true,
});
for (const name of ['missing_member', 'store_denied', 'missing_root'])
  unavailable(read(name));
const before = sqlCalls;
unavailable(
  read('allowed', {
    ...oracle.request,
    purposeRef: 'urn:fixture:wrong-purpose',
  })
);
unavailable(
  read('allowed', oracle.request, {
    ...oracle.owner,
    memberDecisions: oracle.owner.memberDecisions.map((x, i) =>
      i === 1 ? { ...x, allowed: false } : x
    ),
  })
);
assert.equal(sqlCalls, before);
// Independently exercise actual SQL resource scope/metadata refusals even
// when called directly by the trusted fixture harness, not by a client.
unavailable(
  queryDb('allowed', { ...oracle.request, scope: 'tenant:fixture-beta' })
);
unavailable(
  queryDb('allowed', {
    ...oracle.request,
    purposeRef: 'urn:fixture:wrong-purpose',
  })
);
console.log(
  'TEXT_CORE_PG_FRESH_READER ' +
    JSON.stringify({
      pid: process.pid,
      producerPid: oracle.producerPid,
      ...first,
      ...ownerCache,
      sqlCalls,
      actualSqlRefusals: 5,
      ownerPreflightRefusals: 2,
      unavailableHasNoMetadata: true,
      recallOmissionSameCanonical: true,
      rlsHiddenCandidateExcluded: true,
      cacheIsSeparateOwnerRead: true,
      rawRecoveredFromPgBytea: true,
      producerRerun: false,
    })
);
