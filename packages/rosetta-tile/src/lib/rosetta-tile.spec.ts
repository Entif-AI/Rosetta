import { describe, expect, it } from 'vitest';
import { buildTile, verifyTileIntegrity } from './rosetta-tile.js';

describe('native Tile primitive compatibility', () => {
  const canonical = '{"kind":"rosetta.action","pack":"rosetta.core","parents":["cid.a","cid.z"],"payload":{"a":{"x":1,"y":2},"z":"last"},"version":"0.1.0"}';
  const cid = 'cidv1-sha256-5c84f6ebebfb3f5925666dca640f9550b51923b118229ca000312c19c4ca4c41';

  it('preserves the existing canonical bytes, CID, defaults and parent ordering', () => {
    const tile = buildTile('rosetta.action', { z: 'last', a: { y: 2, x: 1 } }, { parents: ['cid.z', 'cid.a'] });
    expect(tile.canonical).toBe(canonical);
    expect(tile.cid).toBe(cid);
    expect(tile.pack).toBe('rosetta.core');
    expect(tile.version).toBe('0.1.0');
    expect(tile.createdAt).toBe('2026-04-13T00:00:00.000Z');
    expect(tile.parents).toEqual(['cid.a', 'cid.z']);
    expect(verifyTileIntegrity(tile)).toEqual({ ok: true, errors: [], expectedCanonical: canonical, expectedCid: cid });
  });

  it('preserves CID across key/parent order and recorded-time differences', () => {
    const tile = buildTile('rosetta.action', { a: { x: 1, y: 2 }, z: 'last' }, { parents: ['cid.a', 'cid.z'], createdAt: '2027-01-02T00:00:00.000Z' });
    expect(tile.cid).toBe(cid);
    expect(tile.canonical).toBe(canonical);
    expect(tile.createdAt).toBe('2027-01-02T00:00:00.000Z');
    expect(buildTile(tile.kind, tile.payload, { parents: tile.parents, version: '0.2.0' }).cid).not.toBe(cid);
  });

  it('reports unchanged independent canonical and CID integrity failures', () => {
    const tile = buildTile('rosetta.action', { a: { x: 1, y: 2 }, z: 'last' }, { parents: ['cid.a', 'cid.z'] });
    expect(verifyTileIntegrity({ ...tile, canonical: '{}' })).toEqual({
      ok: false, errors: ['Tile canonical representation drifted from payload.'], expectedCanonical: canonical, expectedCid: cid
    });
    expect(verifyTileIntegrity({ ...tile, cid: 'cid.invalid' })).toEqual({
      ok: false, errors: ['Tile CID no longer matches canonical payload.'], expectedCanonical: canonical, expectedCid: cid
    });
    expect(verifyTileIntegrity({ ...tile, payload: { ...tile.payload, z: 'changed' } }).errors).toEqual([
      'Tile canonical representation drifted from payload.',
      'Tile CID no longer matches canonical payload.'
    ]);
  });
});
