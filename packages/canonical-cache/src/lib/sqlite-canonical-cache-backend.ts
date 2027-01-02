import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import { verifyTileIntegrity, type TileEnvelope } from '@entif-ai/rosetta-tile';
import type { CanonicalArtifact } from '@entif-ai/source-refinement';
import type {
  CanonicalCacheBackend,
  PersistedCanonicalCacheState,
} from './canonical-cache.js';
import {
  hasCurrentScopedRead,
  scopedArtifactResult,
  type CurrentOwnerCacheRead,
  type ScopedCacheReadRequest,
} from './scoped-cache-read.js';

// Keep the current workspace's Node 20 type surface and JSON-file baseline.
// The optional SQLite backend uses the qualified Node 24 builtin only when
// explicitly selected; no new runtime dependency or default change.
type SqlValue = string | number;
interface SqlStatement {
  get(...values: SqlValue[]): unknown;
  all(...values: SqlValue[]): unknown[];
  run(...values: SqlValue[]): unknown;
}
interface SqlConnection {
  exec(sql: string): void;
  prepare(sql: string): SqlStatement;
  close(): void;
}
interface SqliteBuiltin {
  DatabaseSync: new (
    path: string,
    options: { readOnly: boolean; allowExtension: false }
  ) => SqlConnection;
}
const builtin = createRequire(import.meta.url);

const schema = `
  CREATE TABLE IF NOT EXISTS cache_snapshot (
    singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
    state_json TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS canonical_artifacts (
    cid TEXT PRIMARY KEY,
    ordinal INTEGER NOT NULL UNIQUE,
    envelope_json TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS artifact_scopes (
    cid TEXT NOT NULL REFERENCES canonical_artifacts(cid),
    scope TEXT NOT NULL,
    PRIMARY KEY(cid, scope)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS artifact_scope_lookup ON artifact_scopes(scope, cid);
`;

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('Invalid canonical cache database row.');
  return value as Record<string, unknown>;
}
function text(row: Record<string, unknown>, field: string): string {
  const value = row[field];
  if (typeof value !== 'string')
    throw new Error('Invalid canonical cache database column.');
  return value;
}
function checkStoredArtifact(
  cid: string,
  artifact: TileEnvelope<CanonicalArtifact>
): void {
  if (
    artifact.cid !== cid ||
    artifact.kind !== 'source.canonical_artifact' ||
    !verifyTileIntegrity(artifact).ok ||
    !Array.isArray(artifact.payload.rightsScopes) ||
    !artifact.payload.rightsScopes.every(
      (s) => typeof s === 'string' && s.trim().length > 0
    )
  ) {
    throw new Error(
      'Invalid canonical artifact identity or scope in cache snapshot.'
    );
  }
}
function readStoredArtifact(
  row: Record<string, unknown>
): [string, TileEnvelope<CanonicalArtifact>] {
  const cid = text(row, 'cid');
  const artifact = JSON.parse(
    text(row, 'envelope_json')
  ) as TileEnvelope<CanonicalArtifact>;
  checkStoredArtifact(cid, artifact);
  return [cid, artifact];
}

/** First local DB implementation of the existing synchronous backend boundary.
 * load/save remain trusted owner operations, not product-visible queries.
 * Tenant/rights authentication, write admission and safe hold remain with
 * their existing owners; selecting this adapter does not activate live data.
 */
export class SqliteCanonicalCacheBackend implements CanonicalCacheBackend {
  constructor(private readonly persistencePath: string) {}

  private connect(readOnly: boolean): SqlConnection {
    const sqlite = builtin('node:sqlite') as SqliteBuiltin;
    if (typeof sqlite.DatabaseSync !== 'function')
      throw new Error(
        'The selected canonical cache backend requires Node SQLite.'
      );
    return new sqlite.DatabaseSync(this.persistencePath, {
      readOnly,
      allowExtension: false,
    });
  }

  load(): PersistedCanonicalCacheState | undefined {
    if (!existsSync(this.persistencePath)) return undefined;
    const db = this.connect(true);
    try {
      db.exec('BEGIN');
      try {
        const row = db
          .prepare('SELECT state_json FROM cache_snapshot WHERE singleton = 1')
          .get();
        if (row === undefined) {
          db.exec('COMMIT');
          return undefined;
        }
        const metadata = asRecord(
          JSON.parse(text(asRecord(row), 'state_json'))
        );
        if ('artifacts' in metadata)
          throw new Error(
            'Unexpected canonical artifact payload in cache metadata.'
          );
        const artifacts = db
          .prepare(
            'SELECT cid, envelope_json FROM canonical_artifacts ORDER BY ordinal'
          )
          .all()
          .map((value) => readStoredArtifact(asRecord(value)));
        // Verify the derived scope projection against owner-side canonical
        // snapshots within the same read transaction as the state metadata.
        const expected = new Set(
          artifacts.flatMap(([cid, artifact]) =>
            artifact.payload.rightsScopes.map((scope) =>
              JSON.stringify([cid, scope])
            )
          )
        );
        const indexed = new Set(
          db
            .prepare('SELECT cid, scope FROM artifact_scopes')
            .all()
            .map((value) => {
              const item = asRecord(value);
              return JSON.stringify([text(item, 'cid'), text(item, 'scope')]);
            })
        );
        if (
          expected.size !== indexed.size ||
          [...expected].some((value) => !indexed.has(value))
        )
          throw new Error(
            'Canonical cache scope index does not match its artifacts.'
          );
        db.exec('COMMIT');
        return { artifacts, ...metadata } as PersistedCanonicalCacheState;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    } finally {
      db.close();
    }
  }

  save(state: PersistedCanonicalCacheState): void {
    // Validate and serialize existing snapshots before any material mutation.
    const { artifacts, ...metadata } = state;
    const rows = artifacts.map(([cid, artifact], ordinal) => {
      checkStoredArtifact(cid, artifact);
      return {
        cid,
        ordinal,
        envelope: JSON.stringify(artifact),
        scopes: [...new Set(artifact.payload.rightsScopes)],
      };
    });
    const json = JSON.stringify(metadata);
    mkdirSync(dirname(this.persistencePath), { recursive: true });
    const db = this.connect(false);
    try {
      db.exec(
        'PRAGMA foreign_keys=ON; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;'
      );
      db.exec('BEGIN IMMEDIATE');
      try {
        db.exec(schema);
        db.exec(
          'DELETE FROM artifact_scopes; DELETE FROM canonical_artifacts; DELETE FROM cache_snapshot;'
        );
        const putArtifact = db.prepare(
          'INSERT INTO canonical_artifacts(cid, ordinal, envelope_json) VALUES (?, ?, ?)'
        );
        const putScope = db.prepare(
          'INSERT INTO artifact_scopes(cid, scope) VALUES (?, ?)'
        );
        for (const row of rows) {
          putArtifact.run(row.cid, row.ordinal, row.envelope);
          for (const scope of row.scopes) putScope.run(row.cid, scope);
        }
        db.prepare(
          'INSERT INTO cache_snapshot(singleton, state_json) VALUES (1, ?)'
        ).run(json);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    } finally {
      db.close();
    }
  }

  /** Query the persisted snapshot, not an in-memory load followed by filtering.
   * The supplied current owner decision and exact cache domain are checked first.
   * SQL filters the existing scope index before materializing an envelope. No
   * result differentiates denial, missing or unusable persisted material.
   */
  readScopedArtifact(
    request: ScopedCacheReadRequest,
    current: CurrentOwnerCacheRead
  ): TileEnvelope<CanonicalArtifact> | undefined {
    if (
      !hasCurrentScopedRead(request, current) ||
      !existsSync(this.persistencePath)
    )
      return undefined;
    try {
      const db = this.connect(true);
      try {
        const value = db
          .prepare(
            `SELECT a.cid, a.envelope_json FROM canonical_artifacts a
          WHERE a.cid = ? AND EXISTS(SELECT 1 FROM cache_snapshot WHERE singleton = 1) AND EXISTS (SELECT 1 FROM artifact_scopes s
            WHERE s.cid = a.cid AND (s.scope = ? OR s.scope = 'public'))`
          )
          .get(request.artifactCid, request.scope);
        if (value === undefined) return undefined;
        const [, artifact] = readStoredArtifact(asRecord(value));
        return scopedArtifactResult(artifact, request);
      } finally {
        db.close();
      }
    } catch {
      // Deliberate unavailable posture at the consumer boundary. Trusted
      // owner load/reconciliation still surfaces storage errors separately.
      return undefined;
    }
  }
}
