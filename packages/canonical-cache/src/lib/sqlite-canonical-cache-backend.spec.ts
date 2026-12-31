import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  acquireGitHubTextThroughRefinery,
  refineTextArtifact,
} from '@entif-ai/ingress-refinery';
import { buildCompoundCacheKey } from '@entif-ai/rosetta-schemas';
import {
  createCorrectionEventTile,
  createSourceManifestationTile,
  createSourceRecordTile,
} from '@entif-ai/source-substrate';
import {
  CanonicalCorpusCache,
  JsonFileCanonicalCacheBackend,
  type CanonicalCacheBackend,
  type PersistedCanonicalCacheState,
} from './canonical-cache.js';
import { SqliteCanonicalCacheBackend } from './sqlite-canonical-cache-backend.js';
import type {
  CurrentOwnerCacheRead,
  ScopedCacheReadRequest,
} from './scoped-cache-read.js';

const digest = (value: string | Uint8Array) =>
  createHash('sha256').update(value).digest('hex');
const alphaScope = 'tenant:fixture-alpha';
const betaScope = 'tenant:fixture-beta';
const raw = 'Alpha β. Source text.';
function fixture() {
  const record = createSourceRecordTile({
    sourceSystemId: 'fixture.local',
    recordLocalId: 'cache-parity',
    stableLocators: ['local://cache-parity'],
    recordType: 'text',
    publicationStatus: 'fixture',
    metadataBlob: { title: 'Cache parity fixture' },
  });
  const refine = (id: string, source: string) =>
    refineTextArtifact(
      record,
      createSourceManifestationTile(
        {
          sourceRecordCid: record.cid,
          manifestationId: id,
          manifestationKind: 'text',
          mediaType: 'text/plain',
          byteHashes: { sha256: digest(source) },
          accessRequirements: [alphaScope],
          structureProfile: 'text/plain@v1',
        },
        [record.cid]
      ),
      source
    ).canonicalArtifact;
  const base = refine('base', raw);
  const formatted = refine('formatted', '  ' + raw + '  ');
  const revised = refine('revision', 'Alpha β. Revised source text.');
  const bytes = Buffer.from(raw);
  const blobSha = createHash('sha1')
    .update(Buffer.concat([Buffer.from('blob ' + bytes.length + '\0'), bytes]))
    .digest('hex');
  const treeEntry = Buffer.concat([
    Buffer.from('100644 source.txt\0'),
    Buffer.from(blobSha, 'hex'),
  ]);
  const treeSha = createHash('sha1')
    .update(
      Buffer.concat([Buffer.from('tree ' + treeEntry.length + '\0'), treeEntry])
    )
    .digest('hex');
  const listing = acquireGitHubTextThroughRefinery({
    acquisitionMode: 'fixture',
    blobSha,
    capturedAt: '2026-12-31T00:00:00Z',
    mediaType: 'text/plain',
    owner: 'fixture',
    path: 'source.txt',
    ref: 'fixture',
    repo: 'cache-parity',
    text: raw,
    treeEntries: [
      { path: 'source.txt', sha: blobSha, size: bytes.length, type: 'blob' },
    ],
    treeSha,
  });
  const correction = createCorrectionEventTile({
    subjectCid: revised.cid,
    eventKind: 'correction',
    recordedAt: '2026-12-31T01:00:00Z',
    summary: 'Fixture revision metadata corrected.',
  });
  return { base, formatted, revised, listing, correction };
}

type Fixture = ReturnType<typeof fixture>;
function ownerRead(
  cid: string,
  scope = alphaScope
): { request: ScopedCacheReadRequest; current: CurrentOwnerCacheRead } {
  const request: ScopedCacheReadRequest = {
    artifactCid: cid,
    consumerRef: 'urn:fixture:consumer',
    taskRef: 'urn:fixture:task',
    purposeRef: 'urn:fixture:purpose',
    scope,
    domain: {
      tenantId: scope === alphaScope ? 'alpha' : 'beta',
      classification: 'internal',
      abacLabels: [{ key: 'dataset', value: 'synthetic' }],
    },
    policyRef: 'urn:fixture:policy',
    rightsRef: 'urn:fixture:rights',
  };
  return {
    request,
    current: {
      ...request,
      allowed: true,
      decisionRef: 'urn:fixture:current-owner-decision',
    },
  };
}
function readFor(
  cache: Pick<CanonicalCorpusCache, 'readScopedArtifact'>,
  cid: string,
  scope = alphaScope
) {
  const { request, current } = ownerRead(cid, scope);
  return cache.readScopedArtifact(request, current);
}
function populate(cache: CanonicalCorpusCache, f: Fixture) {
  const proposals = [
    f.base,
    f.formatted,
    f.listing.canonicalArtifact,
    f.revised,
  ].map((artifact) => cache.ingest(artifact));
  cache.applyCorrectionEvent(f.correction);
  const meta = {
    authoritativeTimestamp: '2026-12-31T00:00:00Z',
    entitlementFingerprint: 'fixture-entitlement',
    policyVersion: 'fixture-v1',
    sourceBundleHash: digest(
      JSON.stringify([f.base.cid, f.listing.listingSnapshot.cid])
    ),
    sourceVersion: 'fixture-source-v1',
  };
  const key = buildCompoundCacheKey({
    dataClassification: 'internal',
    rightsDomain: 'urn:fixture:domain',
    semanticIntent: 'inspect',
    policyVersion: meta.policyVersion,
    sourceBundleHash: meta.sourceBundleHash,
  }).lookupKey;
  cache.putPolicyCacheEntry({
    answerCid: f.base.cid,
    cacheKey: key,
    createdAt: '2026-12-31T00:00:00Z',
    expiresAt: '2026-12-31T02:00:00Z',
    metadata: meta,
  });
  cache.evaluatePolicyCacheEntry(key, {
    now: '2026-12-31T01:00:00Z',
    requestId: 'fixture-hit',
  });
  cache.evaluatePolicyCacheEntry(key, {
    now: '2026-12-31T03:00:00Z',
    requestId: 'fixture-expired',
  });
  return { proposals, key, meta };
}
function readView(cache: CanonicalCorpusCache, f: Fixture) {
  return {
    canonical: cache.getCanonicalArtifactCids(),
    evidence: cache.getRawEvidenceCids(f.base.cid),
    family: cache.getRevisionChain(f.base.payload.dedupe.recordFamilyKey),
    content: cache.getCanonicalCidForContentFingerprint(
      f.base.payload.contentFingerprint
    ),
    correction: cache.getLifecycleEvents(f.revised.cid),
    audit: cache.getPolicyCacheAudit(),
    base: readFor(cache, f.base.cid),
    formatted: readFor(cache, f.formatted.cid),
    revised: readFor(cache, f.revised.cid),
    listing: readFor(cache, f.listing.canonicalArtifact.cid),
    denied: readFor(cache, f.base.cid, betaScope),
    missing: readFor(cache, 'fixture-missing'),
  };
}
function captureBackend(): CanonicalCacheBackend & {
  snapshot(): PersistedCanonicalCacheState;
} {
  let state: PersistedCanonicalCacheState | undefined;
  return {
    load: () => state && structuredClone(state),
    save: (value) => {
      state = structuredClone(value);
    },
    snapshot: () => {
      if (!state) throw new Error('Missing fixture snapshot.');
      return structuredClone(state);
    },
  };
}

const builtin = createRequire(import.meta.url);
interface FixtureSqlConnection {
  prepare(sql: string): { run(...values: string[]): unknown };
  close(): void;
}
function mutateFixtureDb(path: string, sql: string, ...values: string[]) {
  const sqlite = builtin('node:sqlite') as {
    DatabaseSync: new (
      path: string,
      options: { allowExtension: false }
    ) => FixtureSqlConnection;
  };
  const db = new sqlite.DatabaseSync(path, { allowExtension: false });
  try {
    db.prepare(sql).run(...values);
  } finally {
    db.close();
  }
}

describe('PRD-003A first durable SQLite cache parity', () => {
  it('preserves the existing entire snapshot, dedupe/revision/correction, listing and scoped query across memory, JSON and SQLite reopen', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cache-sqlite-parity-'));
    try {
      const f = fixture();
      const memoryBackend = captureBackend();
      const json = new JsonFileCanonicalCacheBackend(join(dir, 'state.json'));
      const sqlite = new SqliteCanonicalCacheBackend(join(dir, 'state.sqlite'));
      expect(sqlite.load()).toBeUndefined();
      const memory = new CanonicalCorpusCache({ backend: memoryBackend });
      const jsonCache = CanonicalCorpusCache.load({ backend: json });
      const dbCache = CanonicalCorpusCache.load({ backend: sqlite });
      const initial = populate(memory, f);
      expect(populate(jsonCache, f)).toEqual(initial);
      expect(populate(dbCache, f)).toEqual(initial);
      for (const cache of [memory, jsonCache, dbCache]) cache.save();
      const state = memoryBackend.snapshot();
      expect(json.load()).toEqual(state);
      expect(sqlite.load()).toEqual(state);
      expect(JSON.stringify(sqlite.load())).toBe(JSON.stringify(json.load()));
      const expected = readView(memory, f);
      const reopenedJson = CanonicalCorpusCache.load({
        backend: new JsonFileCanonicalCacheBackend(join(dir, 'state.json')),
      });
      const reopenedSqlite = CanonicalCorpusCache.load({
        backend: new SqliteCanonicalCacheBackend(join(dir, 'state.sqlite')),
      });
      expect(readView(reopenedJson, f)).toEqual(expected);
      expect(readView(reopenedSqlite, f)).toEqual(expected);
      expect(expected.canonical).toEqual([f.base.cid, f.revised.cid]);
      expect(expected.evidence).toEqual([
        f.base.cid,
        f.formatted.cid,
        f.listing.canonicalArtifact.cid,
      ]);
      expect(expected.family).toEqual([
        {
          artifactCid: f.base.cid,
          revisionFingerprint: f.base.payload.revisionFingerprint,
        },
        {
          artifactCid: f.revised.cid,
          parentArtifactCid: f.base.cid,
          revisionFingerprint: f.revised.payload.revisionFingerprint,
        },
      ]);
      expect(expected.correction).toEqual([f.correction.payload]);
      expect(expected.listing?.payload.sourcePackageCid).toBe(
        f.listing.listingSnapshot.cid
      );
      expect(expected.listing?.payload.provenanceRefs.sourcePackageCid).toBe(
        f.listing.listingSnapshot.cid
      );
      expect(expected.listing?.payload.sourceRecordCid).toBe(
        f.listing.record.cid
      );
      expect(expected.listing?.payload.sourceManifestationCid).toBe(
        f.listing.manifestation.cid
      );
      expect(expected.denied).toBeUndefined();
      expect(expected.missing).toBeUndefined();
      for (const artifact of [
        f.base,
        f.formatted,
        f.revised,
        f.listing.canonicalArtifact,
      ]) {
        expect(readFor(sqlite, artifact.cid)).toEqual(artifact);
      }
      expect(readFor(sqlite, f.base.cid, betaScope)).toBeUndefined();
      expect(readFor(sqlite, 'fixture-missing')).toBeUndefined();
      const context = {
        now: '2026-12-31T01:30:00Z',
        policyVersion: initial.meta.policyVersion,
        sourceBundleHash: initial.meta.sourceBundleHash,
        entitlementFingerprint: initial.meta.entitlementFingerprint,
      };
      for (const query of [
        context,
        { ...context, entitlementFingerprint: 'other' },
        { ...context, policyVersion: 'other' },
        { ...context, sourceBundleHash: 'other' },
        { ...context, now: '2026-12-31T03:00:00Z' },
        { ...context, supersededSourceVersions: [initial.meta.sourceVersion] },
      ]) {
        const expected = memory.evaluatePolicyCacheEntry(initial.key, query);
        expect(
          reopenedJson.evaluatePolicyCacheEntry(initial.key, query)
        ).toEqual(expected);
        expect(
          reopenedSqlite.evaluatePolicyCacheEntry(initial.key, query)
        ).toEqual(expected);
      }
      expect(reopenedSqlite.getPolicyCacheAudit()).toEqual(
        memory.getPolicyCacheAudit()
      );
      expect(reopenedJson.getPolicyCacheAudit()).toEqual(
        memory.getPolicyCacheAudit()
      );
      expect(
        initial.proposals.every((proposals) =>
          proposals
            .filter(
              (p) => p.layer === 'record-family' || p.layer === 'conceptual'
            )
            .every((p) => !p.mergeEligible)
        )
      ).toBe(true);
      console.log(
        'CACHE_1194_LOCAL_PARITY ' +
          JSON.stringify({
            artifacts: state.artifacts.length,
            canonical: expected.canonical.length,
            rawEvidence: expected.evidence.length,
            listingCid: f.listing.listingSnapshot.cid,
            stateSha256: digest(JSON.stringify(state)),
            fullReadViewSha256: digest(JSON.stringify(expected)),
            queryRefusals: 2,
            actualSQLite: true,
            beforeReingest: true,
          })
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('requires explicit matching current owner decisions and filters persisted scopes before parsing payload', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cache-sqlite-scope-'));
    try {
      const f = fixture();
      const db = new SqliteCanonicalCacheBackend(join(dir, 'state.sqlite'));
      const cache = CanonicalCorpusCache.load({ backend: db });
      populate(cache, f);
      cache.save();
      const { request, current } = ownerRead(f.base.cid);
      expect(db.readScopedArtifact(request, current)).toEqual(f.base);
      const parse = vi.spyOn(JSON, 'parse');
      const denied = ownerRead(f.base.cid, betaScope);
      const candidates = [
        db.readScopedArtifact(request, { ...current, allowed: false }),
        db.readScopedArtifact(request, { ...current, decisionRef: '' }),
        db.readScopedArtifact({ ...request, purposeRef: 'other' }, current),
        db.readScopedArtifact(
          {
            ...request,
            domain: { ...request.domain, classification: 'public' },
          },
          current
        ),
        db.readScopedArtifact(
          { ...request, domain: { ...request.domain, abacLabels: [] } },
          current
        ),
        db.readScopedArtifact(denied.request, denied.current),
        readFor(db, 'fixture-missing'),
      ];
      const parseCalls = parse.mock.calls.length;
      parse.mockRestore();
      expect(candidates.every((candidate) => candidate === undefined)).toBe(
        true
      );
      expect(parseCalls).toBe(0);
      console.log(
        'CACHE_1194_SCOPE_BEFORE_PAYLOAD ' +
          JSON.stringify({ refused: candidates.length, parseCalls })
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rolls back an invalid duplicate snapshot without losing the previous persisted state', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cache-sqlite-rollback-'));
    try {
      const path = join(dir, 'state.sqlite');
      const db = new SqliteCanonicalCacheBackend(path);
      const f = fixture();
      const cache = CanonicalCorpusCache.load({ backend: db });
      populate(cache, f);
      cache.save();
      const before = db.load();
      if (!before) throw new Error('Missing committed fixture.');
      const bytes = digest(readFileSync(path));
      expect(() =>
        db.save({
          ...before,
          artifacts: [...before.artifacts, before.artifacts[0]],
        })
      ).toThrow();
      expect(db.load()).toEqual(before);
      expect(digest(readFileSync(path))).toBe(bytes);
      expect(readFor(db, f.base.cid)).toEqual(f.base);
      console.log(
        'CACHE_1194_ROLLBACK ' +
          JSON.stringify({
            previousStateExact: true,
            previousBytesExact: true,
            queryStillEqual: true,
          })
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('detects a mismatched stored scope index on trusted reload and never returns the ineligible envelope', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cache-sqlite-index-'));
    try {
      const path = join(dir, 'state.sqlite');
      const db = new SqliteCanonicalCacheBackend(path);
      const f = fixture();
      const cache = CanonicalCorpusCache.load({ backend: db });
      populate(cache, f);
      cache.save();
      mutateFixtureDb(
        path,
        'INSERT INTO artifact_scopes(cid,scope) VALUES (?,?)',
        f.base.cid,
        betaScope
      );
      expect(() => db.load()).toThrow(
        'Canonical cache scope index does not match its artifacts.'
      );
      expect(readFor(db, f.base.cid, betaScope)).toBeUndefined();
      expect(readFor(db, f.base.cid)).toEqual(f.base);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
