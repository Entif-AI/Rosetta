import { describe, it, expect } from 'vitest';
import { readFile, mkdtemp, cp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import process from 'node:process';
import { readSourceReferencePack } from './source-reference-pack.mjs';
import { computePackId } from '../pack-conformance/validate-packs.mjs';
const sha = (b) => createHash('sha256').update(b).digest('hex');
async function actualReference(slug) {
  const root = join(process.cwd(), 'packs', 'vocabpack-' + slug),
    manifest = JSON.parse(await readFile(join(root, 'pack.json'))),
    evidence = JSON.parse(
      await readFile(join(root, 'references/source-evidence.json'))
    );
  const rec = evidence.find((t) => t.kind === 'source.record').payload;
  const expected = {
    pin: rec.metadataBlob.sourcePin,
    locator: rec.stableLocators[0],
    recordLocalId: rec.recordLocalId,
    claimedVersion: rec.claimedVersion,
    members: rec.metadataBlob.members,
    rightsReference: rec.metadataBlob.rightsReference,
    sourceCommit: rec.metadataBlob.sourceCommit,
    recordedAt: '2027-01-02T10:06:23.791Z',
  };
  return { root, manifest, expected };
}
describe('actual draft source-reference Pack metadata, no corpus transfer', () => {
  it('reopens distinct source record/package and Pack IDs under exact existing manifest verification', async () => {
    const a = await actualReference('oewn-reference'),
      b = await actualReference('bilqis-skos-reference');
    const x = await readSourceReferencePack(a.root, a.manifest, a.expected),
      y = await readSourceReferencePack(b.root, b.manifest, b.expected);
    expect(x).toBeDefined();
    expect(y).toBeDefined();
    expect(
      new Set([
        x.pack_id,
        x.sourcePackageCid,
        x.sourceRecordCid,
        y.pack_id,
        y.sourcePackageCid,
        y.sourceRecordCid,
      ]).size
    ).toBe(6);
    expect(x.source).toEqual(a.expected.pin);
    expect(y.source).toEqual(b.expected.pin);
  });
  it('rejects stale expected identity and cross-owner source changes', async () => {
    const a = await actualReference('oewn-reference'),
      b = await actualReference('bilqis-skos-reference');
    expect(
      await readSourceReferencePack(a.root, b.manifest, a.expected)
    ).toBeUndefined();
    expect(
      await readSourceReferencePack(a.root, a.manifest, b.expected)
    ).toBeUndefined();
    expect(
      await readSourceReferencePack(a.root, a.manifest, {
        ...a.expected,
        pin: { ...a.expected.pin, releaseTag: 'wrong' },
      })
    ).toBeUndefined();
  });
  it('rejects a rehashed Pack with a detached or missing native source member', async () => {
    const a = await actualReference('bilqis-skos-reference'),
      temp = await mkdtemp(join(tmpdir(), 'rosetta-reference-pack-'));
    try {
      const root = join(temp, 'pack');
      await cp(a.root, root, { recursive: true });
      const p = join(root, 'references/source-evidence.json');
      const rows = JSON.parse(await readFile(p));
      rows.splice(1, 1);
      const bytes = JSON.stringify(rows) + '\n';
      await writeFile(p, bytes);
      const m = {
        ...a.manifest,
        exports: [{ ...a.manifest.exports[0], hash: 'sha256-' + sha(bytes) }],
      };
      const mp = join(root, 'pack.json');
      await writeFile(mp, JSON.stringify(m));
      m.pack_id = await computePackId(root);
      await writeFile(mp, JSON.stringify(m));
      expect(
        await readSourceReferencePack(root, m, a.expected)
      ).toBeUndefined();
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  });
});

it('uses an immutable owner snapshot across asynchronous Pack and export reads', async () => {
  const a = await actualReference('oewn-reference');
  const selected = { ...a.manifest },
    expected = globalThis.structuredClone(a.expected);
  const pending = readSourceReferencePack(a.root, selected, expected);
  selected.pack_id = 'invalid';
  expected.pin.releaseTag = 'wrong';
  expected.members[0].sha256 = '0'.repeat(64);
  expected.recordedAt = '2026-04-13T00:00:00.000Z';
  const actual = await pending;
  expect(actual?.pack_id).toBe(a.manifest.pack_id);
  expect(actual?.source).toEqual(a.expected.pin);
});

it('requires a separately pinned actual recording instant, not an inherited bootstrap date or replay clock', async () => {
  const a = await actualReference('oewn-reference');
  expect(
    await readSourceReferencePack(a.root, a.manifest, {
      ...a.expected,
      recordedAt: undefined,
    })
  ).toBeUndefined();
  expect(
    await readSourceReferencePack(a.root, a.manifest, {
      ...a.expected,
      recordedAt: '2026-04-13T00:00:00.000Z',
    })
  ).toBeUndefined();
  expect(
    await readSourceReferencePack(a.root, a.manifest, {
      ...a.expected,
      recordedAt: 'not-an-instant',
    })
  ).toBeUndefined();
  const rows = JSON.parse(
    await readFile(join(a.root, 'references/source-evidence.json'))
  );
  expect(rows.every((t) => t.createdAt === a.expected.recordedAt)).toBe(true);
});
it('rejects even a rehashed Pack when its noncanonical envelope recording time changes', async () => {
  const a = await actualReference('bilqis-skos-reference'),
    temp = await mkdtemp(join(tmpdir(), 'rosetta-reference-time-'));
  try {
    const root = join(temp, 'pack');
    await cp(a.root, root, { recursive: true });
    const p = join(root, 'references/source-evidence.json'),
      rows = JSON.parse(await readFile(p));
    const canonical = rows[1].canonical,
      cid = rows[1].cid;
    rows[1].createdAt = '2026-04-13T00:00:00.000Z';
    expect(rows[1].canonical).toBe(canonical);
    expect(rows[1].cid).toBe(cid);
    const bytes = JSON.stringify(rows) + '\n';
    await writeFile(p, bytes);
    const m = {
        ...a.manifest,
        exports: [{ ...a.manifest.exports[0], hash: 'sha256-' + sha(bytes) }],
      },
      mp = join(root, 'pack.json');
    await writeFile(mp, JSON.stringify(m));
    m.pack_id = await computePackId(root);
    await writeFile(mp, JSON.stringify(m));
    expect(m.pack_id).not.toBe(a.manifest.pack_id);
    expect(await readSourceReferencePack(root, m, a.expected)).toBeUndefined();
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
