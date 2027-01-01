-- Disposable fictional fixture; variables quoted as identifiers/data.
CREATE SCHEMA :"schema";
SET LOCAL search_path TO :"schema", public;
\i :migration
WITH packet AS (SELECT value AS p FROM pg_temp.fixture_packet)
INSERT INTO tile (cid, envelope, envelope_bytes, envelope_sha256)
SELECT x->'tile'->>'cid', x->'tile', decode(x->>'bytes', 'hex'), x->>'sha256'
FROM packet, jsonb_array_elements(p->'tiles') AS x;
WITH packet AS (SELECT value AS p FROM pg_temp.fixture_packet)
INSERT INTO tile_scope
SELECT t.cid,
  CASE WHEN t.cid = p->>'hiddenCid' OR
    (:'scenario' = 'store_denied' AND t.cid = p->>'missingCid')
    THEN 'tenant:fixture-beta' ELSE p->'request'->>'scope' END,
  CASE WHEN t.cid = p->>'hiddenCid' OR
    (:'scenario' = 'store_denied' AND t.cid = p->>'missingCid')
    THEN 'fixture-beta' ELSE p->'request'->'domain'->>'tenantId' END,
  p->'request'->'domain'->>'classification',
  p->'request'->>'purposeRef', p->'request'->>'consumerRef',
  p->'request'->>'taskRef', p->'request'->>'rightsDomainRef',
  p->>'policyRef', p->'request'->>'policyVersion',
  p->'request'->>'sourceBundleHash', p->'request'->>'semanticIntent',
  p->'request'->'domain'
FROM tile t CROSS JOIN packet;
WITH packet AS (SELECT value AS p FROM pg_temp.fixture_packet)
INSERT INTO source_bytes
SELECT p->>'manifestationCid', decode(p->>'rawHex', 'hex'), p->>'rawSha256'
FROM packet;
WITH packet AS (SELECT value AS p FROM pg_temp.fixture_packet)
INSERT INTO cache_snapshot
SELECT p->'request'->>'manifestCid', p->'cacheState',
  decode(p->>'cacheBytes', 'hex'), p->>'cacheSha256' FROM packet;
WITH packet AS (SELECT value AS p FROM pg_temp.fixture_packet)
INSERT INTO recall_projection
SELECT p->>'baseCid', '[1,0,0]'::public.vector FROM packet
WHERE :'scenario' <> 'no_recall'
UNION ALL
SELECT p->>'hiddenCid', '[0,0,0]'::public.vector FROM packet
WHERE :'scenario' <> 'no_recall';
WITH packet AS (SELECT value AS p FROM pg_temp.fixture_packet)
DELETE FROM tile USING packet
WHERE (:'scenario' = 'missing_member' AND cid = p->>'missingCid')
   OR (:'scenario' = 'missing_root' AND cid = p->'request'->>'manifestCid');
-- A fictional reader role has only this fixed resource scope. The actual
-- current owner decisions are independently checked before invoking read.sql.
CREATE POLICY fixture_scope_select ON tile_scope FOR SELECT TO fixture_reader
USING (scope = 'tenant:fixture-alpha' AND tenant_id = 'fixture-alpha'
  AND classification = 'internal'
  AND purpose_ref = 'urn:fixture:purpose:inspect-source');
CREATE POLICY fixture_tile_select ON tile FOR SELECT TO fixture_reader
USING (EXISTS (SELECT 1 FROM tile_scope s WHERE s.cid = tile.cid));
CREATE POLICY fixture_raw_select ON source_bytes FOR SELECT TO fixture_reader
USING (EXISTS (SELECT 1 FROM tile_scope s WHERE s.cid = source_bytes.manifestation_cid));
CREATE POLICY fixture_recall_select ON recall_projection FOR SELECT TO fixture_reader
USING (EXISTS (SELECT 1 FROM tile_scope s WHERE s.cid = recall_projection.cid));
GRANT USAGE ON SCHEMA :"schema" TO fixture_reader;
GRANT SELECT ON tile_scope, tile, source_bytes, recall_projection
TO fixture_reader;
WITH packet AS (SELECT value AS p FROM pg_temp.fixture_packet)
SELECT json_build_object(
 'scenario', :'scenario', 'tiles', (SELECT count(*) FROM tile),
 'rawRows', (SELECT count(*) FROM source_bytes),
 'cacheRows', (SELECT count(*) FROM cache_snapshot),
 'recallRows', (SELECT count(*) FROM recall_projection),
 'ownerNearestDenied', (
   SELECT cid = p->>'hiddenCid' FROM recall_projection
   ORDER BY embedding <-> '[0,0,0]'::public.vector, cid LIMIT 1
 )) FROM packet;
