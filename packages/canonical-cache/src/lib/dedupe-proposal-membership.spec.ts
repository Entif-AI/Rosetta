import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { verifyTileIntegrity } from '@entif-ai/rosetta-tile';
import { refineTextArtifact } from '@entif-ai/source-refinement';
import {
  createSourceManifestationTile,
  createSourceRecordTile,
} from '@entif-ai/source-substrate';

import {
  CanonicalCorpusCache,
  JsonFileCanonicalCacheBackend,
  type DedupeProposal,
} from './canonical-cache.js';

const raw = 'One canonical source fixture.';
const rawHash = createHash('sha256').update(raw, 'utf8').digest('hex');
const absentCid = 'cidv1-sha256-' + '0'.repeat(64);

function artifacts() {
  const record = createSourceRecordTile({
    sourceSystemId: 'fixture',
    recordLocalId: 'cache-proposal',
    stableLocators: ['fixture://cache-proposal'],
    recordType: 'fixture-text',
    publicationStatus: 'published',
    metadataBlob: { title: 'Cache source' },
  });
  const manifestation = createSourceManifestationTile(
    {
      sourceRecordCid: record.cid,
      manifestationId: 'cache-proposal',
      manifestationKind: 'local-snapshot',
      mediaType: 'text/plain',
      byteHashes: { sha256: rawHash },
      accessRequirements: ['public'],
      structureProfile: 'plain-text',
    },
    [record.cid]
  );
  return ['2026-12-31T00:01:00.000Z', '2026-12-31T00:02:00.000Z'].map(
    (fetchedAt) =>
      refineTextArtifact(record, manifestation, raw, undefined, { fetchedAt })
        .canonicalArtifact
  );
}

function corruptCallerOnly(proposals: DedupeProposal[]): void {
  for (const proposal of proposals) {
    proposal.memberArtifactCids.splice(
      0,
      proposal.memberArtifactCids.length,
      absentCid
    );
  }
}

function expectMembers(proposals: DedupeProposal[], ids: string[]): void {
  expect(proposals.map((proposal) => proposal.layer)).toEqual([
    'byte',
    'manifestation',
    'record-family',
    'conceptual',
  ]);
  for (const proposal of proposals) {
    expect(proposal.memberArtifactCids).toEqual(ids);
    expect(proposal.mergeEligible).toBe(
      ids.length > 1 &&
        (proposal.layer === 'byte' || proposal.layer === 'manifestation')
    );
  }
}

describe('dedupe proposal membership custody', () => {
  it('retains the existing four-layer behavior for unmodified proposals', () => {
    const [first, second] = artifacts();
    expect(verifyTileIntegrity(first).ok).toBe(true);
    expect(verifyTileIntegrity(second).ok).toBe(true);
    expect(first.cid).not.toBe(second.cid);
    expect(second.payload.dedupe).toEqual(first.payload.dedupe);
    const cache = new CanonicalCorpusCache();

    expectMembers(cache.ingest(first), [first.cid]);
    expectMembers(cache.ingest(second), [first.cid, second.cid]);
    expectMembers(cache.ingest(second), [first.cid, second.cid]);
    expect(cache.getCanonicalArtifactCids()).toEqual([first.cid]);
    expect(cache.getRawEvidenceCids(first.cid)).toEqual([
      first.cid,
      second.cid,
    ]);
  });

  it('does not let edits to returned proposal lists rewrite in-memory indexes', () => {
    const [first, second] = artifacts();
    const cache = new CanonicalCorpusCache();
    const firstProposals = cache.ingest(first);
    expectMembers(firstProposals, [first.cid]);

    corruptCallerOnly(firstProposals);
    const secondProposals = cache.ingest(second);
    expectMembers(secondProposals, [first.cid, second.cid]);
    corruptCallerOnly(secondProposals);

    expectMembers(cache.ingest(second), [first.cid, second.cid]);
    expect(cache.getRawEvidenceCids(first.cid)).toEqual([
      first.cid,
      second.cid,
    ]);
  });

  it('does not turn a singleton into a merge-eligible match through caller edits', () => {
    const [first] = artifacts();
    const cache = new CanonicalCorpusCache();
    const proposals = cache.ingest(first);
    for (const proposal of proposals) {
      proposal.memberArtifactCids.push(absentCid);
    }

    expectMembers(cache.ingest(first), [first.cid]);
  });

  it('preserves index memberships through actual JSON file replay after proposal edits', () => {
    const [first, second] = artifacts();
    const tmp = mkdtempSync(join(tmpdir(), 'rosetta-cache-membership-'));
    try {
      const backend = new JsonFileCanonicalCacheBackend(
        join(tmp, 'cache.json')
      );
      const cache = CanonicalCorpusCache.load({ backend });
      const proposals = cache.ingest(first);
      expectMembers(proposals, [first.cid]);
      corruptCallerOnly(proposals);

      cache.save();
      const stored = backend.load();
      const dedupe = first.payload.dedupe;
      expect(stored?.byteIndex).toEqual([
        [dedupe.byteIdentityKey, [first.cid]],
      ]);
      expect(stored?.manifestationIndex).toEqual([
        [dedupe.manifestationKey, [first.cid]],
      ]);
      expect(stored?.recordFamilyIndex).toEqual([
        [dedupe.recordFamilyKey, [first.cid]],
      ]);
      expect(stored?.conceptualIndex).toEqual([
        [dedupe.conceptualClusterKey, [first.cid]],
      ]);
      expect(stored?.artifacts.map(([cid]) => cid)).toEqual([first.cid]);

      const reloaded = CanonicalCorpusCache.load({ backend });
      expectMembers(reloaded.ingest(second), [first.cid, second.cid]);
      expect(reloaded.getRawEvidenceCids(first.cid)).toEqual([
        first.cid,
        second.cid,
      ]);
    } finally {
      rmSync(tmp, { force: true, recursive: true });
    }
  });
});
