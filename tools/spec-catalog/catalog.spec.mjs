import { describe, expect, it } from 'vitest';
import { generateProjections, buildCatalog, validateCatalog } from './catalog.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, URL } from 'node:url';
import { Buffer } from 'node:buffer';
describe('specification catalog #1700', () => {
  it('regenerates stable bytes and keeps Profile, Pack, schema and DocID identity separate', async () => {
    const outputs = await generateProjections();
    expect(await generateProjections()).toEqual(outputs);
    const catalog = JSON.parse(outputs['docs/governance/ROSETTA_SPEC_CATALOG.json']);
    expect(validateCatalog(catalog)).toEqual([]);
    const pack = catalog.packs.find((pack) => pack.id === 'rrp');
    expect(pack.docId).toBe('ROCK-3111-C');
    expect(pack.profiles[0]).toMatchObject({ id: 'rrp.promotion-state.v1', coreKind: 'rosetta.observation' });
    expect(catalog.schemas.find((entry) => entry.schemaId === 'rrp.promotion-state.v1').coreDescent).toBe('core-tile-profile');
    expect(catalog.packMap.overlay.fields).toContain('decisionNotes');
    expect(outputs['docs/governance/ROSETTA_PACK_MAP.csv']).not.toContain('decisionNotes');
  }, 15_000);
  it('rejects duplicate, unresolved, cyclic and false Profile descent identities', async () => {
    const catalog = await buildCatalog();
    catalog.packs.push({ ...catalog.packs[0] });
    expect(validateCatalog(catalog).join(';')).toMatch(/duplicate/i);
    catalog.packs.pop();
    catalog.packs[0].dependsOn = [{ doc_id: 'MISSING' }];
    expect(validateCatalog(catalog).join(';')).toMatch(/missing/i);
    catalog.packs[0].dependsOn = [{ doc_id: catalog.packs[0].docId }];
    expect(validateCatalog(catalog).join(';')).toMatch(/cycle/i);
    catalog.packs.find((pack) => pack.id === 'rrp').profiles[0].coreKind = 'rosetta.promotion_state';
    expect(validateCatalog(catalog).join(';')).toMatch(/Core|parent/i);
  });
  it('projects the declared Evaluation Pack example and keeps Profile and schema IDs distinct', async () => {
    const catalog = await buildCatalog();
    const pack = catalog.packs.find((entry) => entry.id === 'schema-pack-evaluation-profiles');
    expect(catalog.packMap.rows.find((row) => row.identity === pack.docId).examples).toEqual([
      'packs/schema-pack-evaluation-profiles/examples/salience-evaluation.json'
    ]);
    for (const profile of pack.profiles) {
      const definition = JSON.parse(await readFile(new URL(`../../${profile.provenance[1].path}`, import.meta.url), 'utf8'));
      expect(profile).toMatchObject({ schemaId: definition.$id, coreKind: 'rosetta.evaluation', coreDescent: 'core-tile-profile', version: '1.0.0' });
      expect(profile.schemaId).not.toBe(profile.id);
      expect(catalog.schemas.find((entry) => entry.schemaId === profile.id)).toMatchObject({ coreDescent: 'core-tile-profile', relatedCoreKinds: ['rosetta.evaluation'] });
    }
    expect(pack.profiles.map((profile) => profile.id).sort()).toEqual(['counterfactual.evaluation.v1', 'salience.evaluation.v1']);
    expect(validateCatalog(catalog)).toEqual([]);
    pack.profiles[0].provenance[1].path = catalog.packs.find((entry) => entry.id === 'rrp').profiles[0].provenance[1].path;
    expect(validateCatalog(catalog).join(';')).toMatch(/Core|parent/i);
  });
  it('discovers manifest roots, detects changed authority and never reads planning overlays', async () => {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    const before = await generateProjections();
    const after = await generateProjections({ readFile: async (file) => {
      expect(file).not.toMatch(/planning-overlay/);
      const bytes = await readFile(`${root}/${file}`);
      if (file === 'packs/rrp/pack.json') {
        const pack = JSON.parse(String(bytes)); pack.summary += ' Changed source.';
        return Buffer.from(JSON.stringify(pack));
      }
      return bytes;
    } });
    expect(after).not.toEqual(before);
    const catalog = JSON.parse(before['docs/governance/ROSETTA_SPEC_CATALOG.json']);
    expect(catalog.packs.map((pack) => pack.id).sort()).toEqual([
      'rrp',
      'schema-pack-evaluation-profiles',
      'stdpack-source-substrate',
      'vocabpack-bilqis-skos-reference',
      'vocabpack-oewn-reference',
      'vocabpack-source-taxonomy',
    ]);
    for (const [id, docId] of [
      ['vocabpack-bilqis-skos-reference', 'PACK-BILQIS-SKOS-REFERENCE'],
      ['vocabpack-oewn-reference', 'PACK-OEWN-REFERENCE'],
    ]) {
      const reference = catalog.packs.find((entry) => entry.id === id);
      expect(reference).toMatchObject({ docId, family: 'VocabPack', status: 'draft', profiles: [], assets: { vocab: [], schema: [], shacl: [] } });
      expect(reference.exports).toHaveLength(1);
      expect(reference.exports[0]).toMatchObject({ kind: 'source-evidence', path: 'references/source-evidence.json', source: { availability: 'checked-in' } });
    }
    expect(catalog.schemas.find((entry) => entry.schemaId === 'source.fetch_receipt')).toMatchObject({ exposureStatus: 'fixture-only', publicAuthority: 'see-owning-contract' });
    expect(catalog.documents.find((entry) => entry.docId === 'ROCK-3002').availability).toBe('declared-only');
  });
});

describe('SpecOps compatible successor catalog #1720', () => {
  it('projects spec/plan identity and explicit relationships with exact source digests', async () => {
    const outputs = await generateProjections();
    const substrate = JSON.parse(outputs['docs/governance/ROSETTA_SUBSTRATE_CATALOG.json']);
    expect(substrate.role).toBe('derived-specops-catalog-projection');
    expect(substrate.nodes.find(n => n.id === 'entif:specops-context')).toMatchObject({kind: 'plan', task: 'T1720', issues: [1720]});
    expect(substrate.relationships).toContainEqual({from: 'entif:development-substrate', kind: 'governed-by', to: 'entif:substrate-principles'});
    for (const node of substrate.nodes) expect(node.source.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
});
