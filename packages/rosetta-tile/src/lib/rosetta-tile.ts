// Purpose Summary: Build and verify content-addressed Core Tile envelopes.
// Rosetta Relevance: Preserve canonical artifact identity and explicit provenance.
// Governing References: ROCK-3001; GitHub issue #160

import { canonicalizeJson, type JsonValue } from '@entif-ai/rosetta-canon';
import { makeContentId } from '@entif-ai/rosetta-cid';

export type CoreKind =
  | 'rosetta.run'
  | 'rosetta.action'
  | 'rosetta.toolcall'
  | 'rosetta.observation'
  | 'rosetta.evaluation'
  | 'rosetta.receipt'
  | 'rosetta.tapestry'
  | 'rosetta.form.token'
  | 'rosetta.form.phoneme'
  | 'rosetta.form.image_patch'
  | 'rosetta.form.datetime'
  | 'rosetta.lexeme'
  | 'rosetta.concept'
  | 'rosetta.frame'
  | 'rosetta.lattice_edge'
  | 'rosetta.conjecture'
  | 'rosetta.episteme'
  | 'rosetta.matrix'
  | 'rosetta.policy'
  | 'rosetta.policy.deprecation'
  | 'rosetta.incident'
  | 'rosetta.delta_capsule'
  | 'rosetta.speciation'
  | 'rosetta.axis_translator'
  | 'guard.decision_token'
  | 'source.system_profile'
  | 'source.record'
  | 'source.manifestation'
  | 'source.package'
  | 'source.registry_entry'
  | 'source.fetch_receipt'
  | 'source.normalization_receipt'
  | 'source.identity_resolution_receipt'
  | 'source.evaluation_receipt'
  | 'source.correction_event'
  | 'source.trust_matrix'
  | 'source.canonical_artifact'
  | 'source.ingress_job'
  | string;

export interface TileEnvelope<P = unknown> {
  cid: string;
  kind: CoreKind;
  pack: string;
  version: string;
  parents: string[];
  createdAt: string;
  canonical: string;
  payload: P;
}

export interface TileBuildOptions {
  createdAt?: string;
  pack?: string;
  parents?: string[];
  version?: string;
}

export interface TileIntegrityResult {
  errors: string[];
  expectedCanonical: string;
  expectedCid: string;
  ok: boolean;
}

function deriveTileBody<P>(kind: CoreKind, payload: P, options: TileBuildOptions): Omit<TileEnvelope<P>, 'cid' | 'canonical' | 'createdAt'> {
  return {
    kind,
    pack: options.pack ?? 'rosetta.core',
    parents: [...(options.parents ?? [])].sort(),
    payload,
    version: options.version ?? '0.1.0'
  };
}

export function buildTile<P>(kind: CoreKind, payload: P, options: TileBuildOptions = {}): TileEnvelope<P> {
  const body = deriveTileBody(kind, payload, options);
  const canonical = canonicalizeJson(body as unknown as JsonValue);

  return {
    ...body,
    canonical,
    cid: makeContentId(canonical),
    createdAt: options.createdAt ?? new Date('2026-04-13T00:00:00.000Z').toISOString()
  };
}

export function verifyTileIntegrity<P>(tile: TileEnvelope<P>): TileIntegrityResult {
  const body = deriveTileBody(tile.kind, tile.payload, {
    pack: tile.pack,
    parents: tile.parents,
    version: tile.version
  });
  const expectedCanonical = canonicalizeJson(body as unknown as JsonValue);
  const expectedCid = makeContentId(expectedCanonical);
  const errors: string[] = [];

  if (tile.canonical !== expectedCanonical) {
    errors.push('Tile canonical representation drifted from payload.');
  }

  if (tile.cid !== expectedCid) {
    errors.push('Tile CID no longer matches canonical payload.');
  }

  return {
    errors,
    expectedCanonical,
    expectedCid,
    ok: errors.length === 0
  };
}

