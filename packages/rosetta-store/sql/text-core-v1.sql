-- First local Text-Core storage migration (#1159).
-- Apply in an owner-controlled schema after CREATE EXTENSION vector WITH SCHEMA
-- public. This migration does not create, grant or authenticate roles.
CREATE TABLE tile (
  cid text PRIMARY KEY,
  envelope jsonb NOT NULL,
  envelope_bytes bytea NOT NULL,
  envelope_sha256 text NOT NULL,
  CHECK (jsonb_typeof(envelope) = 'object' AND envelope ? 'cid'),
  CHECK (jsonb_typeof(envelope->'cid') = 'string' AND envelope->>'cid' = cid),
  CHECK (convert_from(envelope_bytes, 'UTF8')::jsonb = envelope),
  CHECK (encode(sha256(envelope_bytes), 'hex') = envelope_sha256)
);
-- Owner-materialized resource scope, not a decision issuer.
CREATE TABLE tile_scope (
  cid text PRIMARY KEY REFERENCES tile(cid) ON DELETE CASCADE,
  scope text NOT NULL,
  tenant_id text NOT NULL,
  classification text NOT NULL,
  purpose_ref text NOT NULL,
  consumer_ref text NOT NULL,
  task_ref text NOT NULL,
  rights_domain_ref text NOT NULL,
  policy_ref text NOT NULL,
  policy_version text NOT NULL,
  source_bundle_hash text NOT NULL,
  semantic_intent text NOT NULL,
  domain_ref jsonb NOT NULL
);
-- Independent original source stream, not JSONB reserialization.
CREATE TABLE source_bytes (
  manifestation_cid text PRIMARY KEY REFERENCES tile(cid) ON DELETE CASCADE,
  original_bytes bytea NOT NULL,
  source_sha256 text NOT NULL,
  CHECK (encode(sha256(original_bytes), 'hex') = source_sha256)
);
-- Existing #1194 snapshot, including revision/dedupe/correction references.
CREATE TABLE cache_snapshot (
  manifest_cid text PRIMARY KEY REFERENCES tile(cid) ON DELETE CASCADE,
  snapshot jsonb NOT NULL,
  snapshot_bytes bytea NOT NULL,
  snapshot_sha256 text NOT NULL,
  CHECK (convert_from(snapshot_bytes, 'UTF8')::jsonb = snapshot),
  CHECK (encode(sha256(snapshot_bytes), 'hex') = snapshot_sha256)
);
-- Disposable lookup aid, never identity, receipt, policy or merge authority.
CREATE TABLE recall_projection (
  cid text PRIMARY KEY REFERENCES tile(cid) ON DELETE CASCADE,
  embedding public.vector(3) NOT NULL
);
-- No visible records for nonowners until the actual owner defines policies.
ALTER TABLE tile ENABLE ROW LEVEL SECURITY;
ALTER TABLE tile_scope ENABLE ROW LEVEL SECURITY;
ALTER TABLE source_bytes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cache_snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE recall_projection ENABLE ROW LEVEL SECURITY;
