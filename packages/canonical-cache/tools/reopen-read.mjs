import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { loadCache, loadReadback } from './reopen-fixtures.mjs';

const directory = process.argv[2];
assert.ok(process.argv.length === 3 && path.isAbsolute(directory));
assert.deepEqual(readdirSync(directory).sort(), [
  'oracle.json',
  'state.json',
  'state.sqlite',
]);
const oracle = JSON.parse(
  readFileSync(path.join(directory, 'oracle.json'), 'utf8')
);
assert.equal(oracle.format, 'cache-parity-fixture-v1');
assert.notEqual(process.pid, oracle.producerPid);
const {
  CanonicalCorpusCache,
  JsonFileCanonicalCacheBackend,
  SqliteCanonicalCacheBackend,
} = await loadCache();
const { digest, persistedReadView, readFor, betaScope, policyOutcomeView } =
  await loadReadback();
const jsonPath = path.join(directory, 'state.json'),
  sqlitePath = path.join(directory, 'state.sqlite');
assert.equal(digest(readFileSync(jsonPath)), oracle.jsonFileSha256);
assert.equal(digest(readFileSync(sqlitePath)), oracle.sqliteFileSha256);
const jsonBackend = new JsonFileCanonicalCacheBackend(jsonPath),
  sqliteBackend = new SqliteCanonicalCacheBackend(sqlitePath);
const jsonState = jsonBackend.load(),
  sqlState = sqliteBackend.load();
assert.ok(jsonState && sqlState);
assert.deepEqual(sqlState, jsonState);
assert.equal(digest(JSON.stringify(sqlState)), oracle.stateSha256);
assert.equal(digest(JSON.stringify(jsonState)), oracle.stateSha256);
const json = CanonicalCorpusCache.load({ backend: jsonBackend }),
  sqlite = CanonicalCorpusCache.load({ backend: sqliteBackend });
const jView = persistedReadView(json, oracle.descriptor),
  sView = persistedReadView(sqlite, oracle.descriptor);
assert.deepEqual(sView, jView);
assert.equal(digest(JSON.stringify(sView)), oracle.viewSha256);
assert.equal(sView.base.cid, oracle.descriptor.baseCid);
assert.equal(sView.listing.payload.sourcePackageCid, oracle.listingPackageCid);
assert.equal(
  sView.listing.payload.provenanceRefs.sourcePackageCid,
  oracle.listingPackageCid
);
assert.equal(sView.listing.payload.sourceRecordCid, oracle.listingRecordCid);
assert.equal(
  sView.listing.payload.sourceManifestationCid,
  oracle.listingManifestationCid
);
for (const item of [sView.base, sView.formatted, sView.revised, sView.listing])
  assert.deepEqual(readFor(sqliteBackend, item.cid), item);
assert.equal(
  readFor(sqliteBackend, oracle.descriptor.baseCid, betaScope),
  undefined
);
assert.equal(readFor(sqliteBackend, 'fixture-missing'), undefined);
assert.equal(sView.denied, undefined);
assert.equal(sView.missing, undefined);
const jPolicy = policyOutcomeView(
    json,
    oracle.policyLookupKey,
    oracle.policyMeta
  ),
  sPolicy = policyOutcomeView(
    sqlite,
    oracle.policyLookupKey,
    oracle.policyMeta
  );
assert.deepEqual(sPolicy, jPolicy);
assert.equal(digest(JSON.stringify(sPolicy)), oracle.policyOutcomeSha256);
assert.equal(digest(readFileSync(jsonPath)), oracle.jsonFileSha256);
assert.equal(digest(readFileSync(sqlitePath)), oracle.sqliteFileSha256);
console.log(
  'CACHE_1194_FRESH_READER ' +
    JSON.stringify({
      pid: process.pid,
      producerPid: oracle.producerPid,
      baseCid: sView.base.cid,
      stateSha256: oracle.stateSha256,
      viewSha256: oracle.viewSha256,
      sqliteFileSha256: oracle.sqliteFileSha256,
      listingPackageCid: sView.listing.payload.sourcePackageCid,
      actualSQLRefusals: 2,
      beforeReingest: true,
      readOnlyBytesUnchanged: true,
      policyOutcomes: sPolicy.map((result) => result.reasonCode),
    })
);
