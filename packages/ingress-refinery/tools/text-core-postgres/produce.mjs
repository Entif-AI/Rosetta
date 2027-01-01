packages/ingress-refinery/tools/text-core-postgres/produce.mjs[2K[1Gimport assert from 'node:assert/strict';
import path from 'node:path';
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import process from 'node:process';
import console from 'node:console';
import { Buffer } from 'node:buffer';
import {
  root,
  source,
  loadCache,
  loadReadback,
  scenarios,
  digest,
  bytes,
  hex,
  sql,
  psql,
  stageArgs,
} from './common.mjs';
const ctx = stageArgs(),
  oracleFile = path.join(ctx.directory, 'oracle.json');
assert(!existsSync(oracleFile));
const fixtureModule = path.join(root, 'packages/ingress-refinery/src/lib');
const { composeFixture, rawText } = await source.import(
  path.join(fixtureModule, 'text-core-first-composed.fixture.ts')
);
const { fixtureReadRequest, fixtureOwnerSnapshot } = await source.import(
  path.join(fixtureModule, 'text-core-domain-inputs.fixture.ts')
);
const { normalizeDomainRef } = await source.import('@entif-ai/rosetta-schemas');
const { createSourceRecordTile } = await source.import(
  '@entif-ai/source-substrate'
);
const { verifyTileIntegrity } = await source.import('@entif-ai/rosetta-core');
const { CanonicalCorpusCache } = await loadCache();
const { fixture, populate, captureBackend, describeFixture, readView } =
  await source.import(
    path.join(
      root,
      'packages/canonical-cache/src/lib/canonical-cache-source.fixture.ts'
    )
  );
const { policyOutcomeView } = await loadReadback();
const original = composeFixture(),
  request = fixtureReadRequest(original),
  owner = fixtureOwnerSnapshot(original);
const fixtureSha = digest(bytes(original.tiles));
assert.equal(
  fixtureSha,
  'a37b6c04f32eae396d4ac32cdabc566e19612cf7f441b434913dec891d7d032e'
);
assert.equal(original.requested.length, 19);
assert.equal(new Set(original.requested).size, 19);
assert(
  original.requested.every((cid) => original.tiles.some((t) => t.cid === cid))
);
const raw = Buffer.from(rawText, 'utf8');
assert.equal(raw.length, 22);
assert.equal(
  digest(raw),
  'c7bf1495cdd56e4a1086d030c363d7de6d571e9601e7f732374505833b0d562e'
);
const base = original.refined.canonicalArtifact;
assert.equal(
  base.cid,
  'cidv1-sha256-106f44e39769a8e3a481c868bbb635fca9b17688af5d1e3bd445e91fe96580cd'
);
const f = fixture({
  record: original.record,
  canonicalArtifact: base,
  rawText,
});
const backend = captureBackend(),
  cache = new CanonicalCorpusCache({ backend }),
  input = populate(cache, f);
cache.save();
const state = backend.snapshot(),
  view = readView(cache, f),
  policy = policyOutcomeView(cache, input.key, input.meta);
assert.equal(
  digest(bytes(state)),
  'd860ee6c591c28f4efc414fe0c94656e8518ec8b2138d48c8bb8c130fb2aa6ed'
);
assert.equal(
  digest(bytes(view)),
  '96939dcf599ace5efa260b4d27d2d7448ee553cce76d00ac12e8ea6787704df1'
);
const hidden = createSourceRecordTile({
  sourceSystemId: 'fixture.local',
  recordLocalId: 'inaccessible-recall-control',
  stableLocators: ['local://fixture/inaccessible-recall-control'],
  recordType: 'text',
  publicationStatus: 'fixture',
  metadataBlob: { title: 'Synthetic denied recall candidate' },
});
assert(!original.tiles.some((t) => t.cid === hidden.cid));
const tiles = [...original.tiles, hidden].map((tile) => {
  assert(verifyTileIntegrity(tile).ok);
  return { tile, bytes: hex(tile), sha256: digest(bytes(tile)) };
});
const packet = {
  tiles,
  request: { ...request, domain: normalizeDomainRef(request.domain) },
  policyRef: owner.policyRef,
  hiddenCid: hidden.cid,
  missingCid: base.cid,
  baseCid: base.cid,
  manifestationCid: original.manifestation.cid,
  rawHex: raw.toString('hex'),
  rawSha256: digest(raw),
  cacheState: state,
  cacheBytes: hex(state),
  cacheSha256: digest(bytes(state)),
};
const extension = psql(
  ctx,
  "CREATE EXTENSION vector WITH SCHEMA public; CREATE ROLE fixture_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT; SELECT extversion,current_setting('server_version'),(current_setting('listen_addresses')='') FROM pg_extension WHERE extname='vector';"
);
assert(extension.startsWith('1.0.0|17.12') && extension.endsWith('|t'));
const migration = readFileSync(
  path.join(root, 'packages/rosetta-store/sql/text-core-v1.sql'),
  'utf8'
);
const seed = sql('seed.sql').replace('\\i :migration', migration);
assert(!seed.includes('\\i :migration') && seed.includes('CREATE TABLE tile'));
const packetCsv = '"' + JSON.stringify(packet).replaceAll('"', '""') + '"';
const seedPrefix =
  'BEGIN;\nCREATE TEMP TABLE fixture_packet(value jsonb) ON COMMIT DROP;\nCOPY fixture_packet(value) FROM STDIN WITH (FORMAT csv);\n' +
  packetCsv +
  '\n\\.\n';
const seedResults = scenarios.map((name) =>
  JSON.parse(
    psql(ctx, seedPrefix + seed + '\nCOMMIT;\n', {
      schema: name,
      scenario: name,
    })
  )
);
for (const result of seedResults) {
  const missing = ['missing_member', 'missing_root'].includes(result.scenario);
  assert.equal(Number(result.tiles), missing ? 19 : 20);
  assert.equal(Number(result.rawRows), 1);
  assert.equal(
    Number(result.cacheRows),
    result.scenario === 'missing_root' ? 0 : 1
  );
  assert.equal(
    Number(result.recallRows),
    result.scenario === 'no_recall'
      ? 0
      : result.scenario === 'missing_member'
      ? 1
      : 2
  );
  assert.equal(
    result.ownerNearestDenied,
    result.scenario === 'no_recall' ? null : true
  );
}
const oracle = {
  format: 'text-core-postgres-proof-v1',
  producerPid: process.pid,
  fixtureSha,
  request,
  owner,
  required: original.requested,
  tileOrder: original.tiles.map((t) => t.cid),
  tileHashes: Object.fromEntries(
    tiles.slice(0, 19).map((t) => [t.tile.cid, t.sha256])
  ),
  baseCid: base.cid,
  manifestationCid: original.manifestation.cid,
  recordCid: original.record.cid,
  extractCid: original.extract.cid,
  observationCid: original.refined.observation.cid,
  promotionStateCid: original.promotion.nextStateTile.cid,
  priorCid: original.prior.cid,
  rawLength: raw.length,
  rawSha256: digest(raw),
  descriptor: describeFixture(f),
  listingPackageCid: f.listing.listingSnapshot.cid,
  listingRecordCid: f.listing.record.cid,
  listingManifestationCid: f.listing.manifestation.cid,
  cacheSha256: digest(bytes(state)),
  cacheViewSha256: digest(bytes(view)),
  policyLookupKey: input.key,
  policyMeta: input.meta,
  policySha256: digest(bytes(policy)),
};
// Oracle contains digests, locators, exact fictional request/owner inputs only:
// no tile envelopes, raw source bytes, cache state, or producer payload.
writeFileSync(oracleFile, JSON.stringify(oracle) + '\n', {
  flag: 'wx',
  mode: 0o600,
});
console.log(
  'TEXT_CORE_PG_PRODUCER ' +
    JSON.stringify({
      pid: process.pid,
      originalFixtureSha256: fixtureSha,
      rawBytes: raw.length,
      rawSha256: oracle.rawSha256,
      cacheSha256: oracle.cacheSha256,
      extension,
      scenarios: seedResults,
    })
);
