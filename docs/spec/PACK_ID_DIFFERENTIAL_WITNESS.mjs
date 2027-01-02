import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createJiti } from 'jiti';
import { computePackId, computePackIdFromHashInput, validatePackRoot } from '../../tools/pack-conformance/validate-packs.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const cid = bytes => `cidv1-sha256-${hash(bytes)}`;
const root = fileURLToPath(new URL('../../', import.meta.url));
const fixture = JSON.parse(await readFile(new URL('./PACK_ID_DIFFERENTIAL_VECTOR.json', import.meta.url), 'utf8'));
const locale = new Intl.Collator().resolvedOptions().locale;
assert(fixture.requestedLocales.includes(locale), `Unsupported witness locale: ${locale}`);
assert(process.argv.length <= 3, 'Supply at most one declared Pack ID.');
const externallyDeclared = process.argv[2];
if (externallyDeclared) assert.match(externallyDeclared, /^cidv1-sha256-[0-9a-f]{64}$/u);
const alias = Object.fromEntries(['rosetta-canon','rosetta-cid','rosetta-core','rosetta-tile'].map(name => [`@entif-ai/${name}`,path.join(root, 'packages',name,'src/index.ts')]));
const jiti = createJiti(import.meta.url,{alias,moduleCache:false});
const { buildTile, verifyTileIntegrity } = await jiti.import(path.join(root,'packages/rosetta-core/src/index.ts'));
const actualTile = buildTile(fixture.tile.kind, fixture.tile.payload, {createdAt:'2026-01-01T00:00:00.000Z'});
assert.equal(actualTile.canonical, fixture.tile.expectedCanonical);
assert.equal(actualTile.cid, cid(fixture.tile.expectedCanonical));
assert.equal(verifyTileIntegrity(actualTile).ok,true);
const positive = JSON.parse(await readFile(path.join(root,'packs/rrp/test-vectors/pack-id-v1.expected.json'),'utf8'));
assert.equal(computePackIdFromHashInput(positive.input),positive.expected_pack_id);
const temp = await mkdtemp(path.join(tmpdir(),'rosetta-pack-1598-'));
try {
  for (const file of fixture.pack.files) {
    assert.match(file.path,/^examples\/[^/]+\.txt$/u);
    await mkdir(path.dirname(path.join(temp,file.path)),{recursive:true});
    await writeFile(path.join(temp,file.path),file.utf8,'utf8');
  }
  // Placeholder establishes exact hash input; the declared Pack ID is omitted by the actual algorithm.
  const packFile = path.join(temp,'pack.json');
  await writeFile(packFile,JSON.stringify({...fixture.pack.manifest,pack_id:'cidv1-sha256-'+'0'.repeat(64)},null,2)+'\n');
  const computed = await computePackId(temp);
  const declared = externallyDeclared ?? computed;
  const manifestBytes=JSON.stringify({...fixture.pack.manifest,pack_id:declared},null,2)+'\n';
  await writeFile(packFile,manifestBytes);
  assert.equal(await computePackId(temp),computed);
  const validation = await validatePackRoot(temp);
  const errorCodes=validation.errors.map(x=>x.code);
  assert.deepEqual(errorCodes,computed===declared?[]:['pack-id-mismatch']);
  assert.equal(validation.ok,computed===declared);
  const fileInventory=fixture.pack.files.map(x=>({path:x.path,sha256:hash(x.utf8),size:Buffer.byteLength(x.utf8)}));
  const byLocale=fileInventory.map(x=>x.path).sort((a,b)=>a.localeCompare(b));
  console.log(JSON.stringify({formatVersion:1,vector:fixture.id,runtime:{node:process.version,icu:process.versions.icu,locale},tile:{canonical:actualTile.canonical,cid:actualTile.cid,integrity:true},publishedPackVector:{id:positive.vector_id,expected:positive.expected_pack_id,verified:true},pack:{manifestSha256:hash(manifestBytes),fileInventory,observedLocaleOrder:byLocale,declared,computed,valid:validation.ok,errorCodes}}));
} finally { await rm(temp,{recursive:true,force:false}); }
