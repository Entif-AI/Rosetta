import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { TextEncoder } from 'node:util';
import { loadCache, loadReadback, root, source } from './reopen-fixtures.mjs';

const directory = process.argv[2];
assert.ok(process.argv.length === 3 && path.isAbsolute(directory));
assert.deepEqual(readdirSync(directory), []);
const {
  CanonicalCorpusCache,
  JsonFileCanonicalCacheBackend,
  SqliteCanonicalCacheBackend,
} = await loadCache();
const { fixture, populate, captureBackend, describeFixture, readView } =
  await source.import(
    path.join(
      root,
      'packages/canonical-cache/src/lib/canonical-cache-source.fixture.ts'
    )
  );
const { digest, policyOutcomeView } = await loadReadback();
const { composeFixture, rawText } = await source.import(
  path.join(
    root,
    'packages/ingress-refinery/src/lib/text-core-first-composed.fixture.ts'
  )
);
const original = composeFixture();
const canonical = original.refined.canonicalArtifact;
assert.equal(new TextEncoder().encode(rawText).length, 22);
assert.equal(
  canonical.cid,
  'cidv1-sha256-106f44e39769a8e3a481c868bbb635fca9b17688af5d1e3bd445e91fe96580cd'
);
assert.equal(
  digest(JSON.stringify(original.tiles)),
  'a37b6c04f32eae396d4ac32cdabc566e19612cf7f441b434913dec891d7d032e'
);
assert.equal(original.requested.length, 19);
const f = fixture({
  record: original.record,
  canonicalArtifact: canonical,
  rawText,
});
const memoryBackend = captureBackend();
const jsonBackend = new JsonFileCanonicalCacheBackend(
  path.join(directory, 'state.json')
);
const sqliteBackend = new SqliteCanonicalCacheBackend(
  path.join(directory, 'state.sqlite')
);
const memory = new CanonicalCorpusCache({ backend: memoryBackend });
const json = new CanonicalCorpusCache({ backend: jsonBackend });
const sqlite = new CanonicalCorpusCache({ backend: sqliteBackend });
const input = populate(memory, f);
assert.deepEqual(populate(json, f), input);
assert.deepEqual(populate(sqlite, f), input);
for (const cache of [memory, json, sqlite]) cache.save();
const state = memoryBackend.snapshot();
const view = readView(memory, f);
assert.deepEqual(view.canonical, [f.base.cid, f.revised.cid]);
assert.deepEqual(view.evidence, [
  f.base.cid,
  f.formatted.cid,
  f.listing.canonicalArtifact.cid,
]);
assert.equal(
  view.listing.payload.sourcePackageCid,
  f.listing.listingSnapshot.cid
);
assert.equal(view.denied, undefined);
const oracle = {
  format: 'cache-parity-fixture-v1',
  producerPid: process.pid,
  descriptor: describeFixture(f),
  originalFixtureSha256: digest(JSON.stringify(original.tiles)),
  originalSourceBytes: 22,
  listingPackageCid: f.listing.listingSnapshot.cid,
  listingRecordCid: f.listing.record.cid,
  listingManifestationCid: f.listing.manifestation.cid,
  stateSha256: digest(JSON.stringify(state)),
  viewSha256: digest(JSON.stringify(view)),
  policyLookupKey: input.key,
  policyMeta: input.meta,
  policyOutcomeSha256: digest(
    JSON.stringify(policyOutcomeView(memory, input.key, input.meta))
  ),
  jsonFileSha256: digest(readFileSync(path.join(directory, 'state.json'))),
  sqliteFileSha256: digest(readFileSync(path.join(directory, 'state.sqlite'))),
};
// Only immutable oracle digests and source/index locators, not producer
// raw text or any canonical artifact payload. The consumer reopens both DBs.
writeFileSync(
  path.join(directory, 'oracle.json'),
  JSON.stringify(oracle) + '\n',
  { flag: 'wx', mode: 0o600 }
);
console.log(
  'CACHE_1194_FRESH_PRODUCER ' +
    JSON.stringify({
      pid: process.pid,
      originalFixtureSha256: oracle.originalFixtureSha256,
      baseCid: canonical.cid,
      stateSha256: oracle.stateSha256,
      viewSha256: oracle.viewSha256,
      sqliteFileSha256: oracle.sqliteFileSha256,
      listingPackageCid: oracle.listingPackageCid,
    })
);
