import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createObservation, createFormToken, createLexeme, createConcept, verifyTileIntegrity } from '../../packages/rosetta-core/src/index.ts';
import { computePackIdFromHashInput } from '../pack-conformance/validate-packs.mjs';

// Research-only coordinate and resolver: neither a registered Profile nor a runtime lookup.
const fixture = JSON.parse(readFileSync(new URL('./release-anchor-fixture.json', import.meta.url), 'utf8'));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const key = ({ resourceRef, release, kind, id }) => JSON.stringify([resourceRef, release, kind, id]);
function exactCandidate(ref) {
  if (![ref.resourceRef, ref.release, ref.kind, ref.id].every((value) => typeof value === 'string' && value.length > 0)) throw new Error('incomplete external coordinate');
  const matches = fixture.syntheticRecords.filter((record) => key(record) === key(ref));
  if (matches.length !== 1) throw new Error('missing or ambiguous exact candidate');
  return matches[0];
}
function syntheticPackHash(releaseMetadata) {
  // The only file hash below is of a synthetic metadata record, NOT the unseen OEWN asset.
  const bytes = Buffer.from(JSON.stringify(releaseMetadata));
  return computePackIdFromHashInput({ algorithm: 'rosetta-pack-id-v1', manifest: { id: 'synthetic-vocab-witness', kind: 'vocabpack', version: '0.0.1' }, files: [{ path: 'metadata.json', size: bytes.length, sha256: sha(bytes) }] });
}
const [editionA, editionB] = fixture.sourceEvidence.releaseEvidence;
const [first, second, revised, deprecated, successor, kindCollision] = fixture.syntheticRecords;
const obs = createObservation('synthetic lexical witness', 'bank');
const form = createFormToken('bank', 0, 4, 'word', obs.cid);
const lexeme = (record) => createLexeme(record.lemma, record.pos, 'en', [{ senseId: 'synthetic-sense-a', definition: record.definition, lexId: record.id, weight: 1 }], [form.cid]);

describe('candidate external release anchor evidence (#685, not an adopted contract)', () => {
  it('retains distinct provider-published release pins without treating them as downloaded source evidence', () => {
    expect(editionA.tag).toBe('2025-edition');
    expect(editionB.tag).toBe('2026-edition');
    expect(editionA.providerReportedSha256).toMatch(/^[0-9a-f]{64}$/u);
    expect(editionB.providerReportedSha256).not.toBe(editionA.providerReportedSha256);
    expect([editionA.assetBytesDownloaded, editionB.assetBytesDownloaded]).toEqual([false, false]);
  });
  it('shows a bare stable external ID cannot identify one release-specific lexical record', () => {
    expect(fixture.syntheticRecords.filter((r) => r.id === first.id && r.kind === 'sense')).toHaveLength(2);
    expect(exactCandidate(first)).toEqual(first);
    expect(exactCandidate(revised)).toEqual(revised);
    expect(first.id).toBe(revised.id);
    expect(first.definition).not.toBe(revised.definition);
    expect(() => exactCandidate({ id: first.id })).toThrow(/incomplete/iu);
  });
  it('does not fall forward across a missing source release or confuse lexical entity kinds', () => {
    expect(() => exactCandidate({ ...first, release: 'missing' })).toThrow(/missing/iu);
    expect(exactCandidate(kindCollision).kind).toBe('synset');
    expect(exactCandidate(revised).kind).toBe('sense');
    expect(key(revised)).not.toBe(key(kindCollision));
  });
  it('preserves ambiguous lexical occurrences and explicit deprecation without silent replacement', () => {
    expect(fixture.syntheticRecords.filter((r) => r.kind === 'sense' && r.release === 'r1' && r.lemma === 'bank').map((r) => r.id)).toEqual([first.id, second.id]);
    const historical = exactCandidate(deprecated);
    expect(historical.status).toBe('deprecated');
    expect(historical.id).toBe(second.id);
    expect(historical.replacementRef).toBe(successor.id);
    expect(exactCandidate(successor).id).not.toBe(historical.id);
  });
  it('characterizes current native lexeme identity when the release binding is absent', () => {
    const a = lexeme(first); const b = lexeme({ ...first, release: revised.release });
    expect(a.payload.senses[0].lexId).toBe(b.payload.senses[0].lexId);
    expect(a.canonical).toBe(b.canonical);
    expect(a.cid).toBe(b.cid);
    expect(verifyTileIntegrity(a).ok).toBe(true);
    const changed = lexeme(revised);
    expect(changed.payload.lexemeId).toBe(a.payload.lexemeId);
    expect(changed.cid).not.toBe(a.cid);
    expect(verifyTileIntegrity(changed).ok).toBe(true);
  });
  it('uses the existing pack hash primitive to distinguish two explicit source-metadata versions', () => {
    const pa = syntheticPackHash(editionA); const pb = syntheticPackHash(editionB);
    expect(syntheticPackHash(JSON.parse(JSON.stringify(editionA)))).toBe(pa);
    expect(pa).not.toBe(pb);
    const a = createConcept('Synthetic financial concept', 'fixture', { xid: first.conceptRef, xidPack: pa });
    const b = createConcept('Synthetic financial concept', 'fixture', { xid: first.conceptRef, xidPack: pb });
    expect(a.payload.xid).toBe(b.payload.xid);
    expect(a.payload.xidPack).not.toBe(b.payload.xidPack);
    expect(a.payload.rid).toBeUndefined(); expect(b.payload.rid).toBeUndefined();
    expect(a.cid).not.toBe(b.cid);
    expect(verifyTileIntegrity(a).ok).toBe(true); expect(verifyTileIntegrity(b).ok).toBe(true);
  });
});
