-- One read-only stable snapshot. Metadata-only all-member admission precedes
-- any payload query; non-superuser role and RLS, no self-set grants.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL ROLE fixture_reader;
SET LOCAL search_path TO :"schema", public;
WITH query AS (SELECT :'query'::jsonb AS q),
required AS (
  SELECT cid, position FROM query,
  jsonb_array_elements_text(q->'required') WITH ORDINALITY AS r(cid, position)
),
admitted AS (
  SELECT r.cid FROM required r JOIN tile_scope s ON s.cid = r.cid CROSS JOIN query
  WHERE s.scope = q->>'scope' AND s.tenant_id = q->'domain'->>'tenantId'
    AND s.classification = q->'domain'->>'classification'
    AND s.purpose_ref = q->>'purposeRef' AND s.consumer_ref = q->>'consumerRef'
    AND s.task_ref = q->>'taskRef' AND s.rights_domain_ref = q->>'rightsDomainRef'
    AND s.policy_ref = q->>'policyRef' AND s.policy_version = q->>'policyVersion'
    AND s.source_bundle_hash = q->>'sourceBundleHash'
    AND s.semantic_intent = q->>'semanticIntent' AND s.domain_ref = q->'domain'
)
SELECT (count(admitted.cid) = jsonb_array_length(q->'required')
  AND count(admitted.cid) = count(DISTINCT admitted.cid)
  AND count(admitted.cid) > 0
  AND EXISTS (SELECT 1 FROM source_bytes s JOIN required r
    ON r.cid = s.manifestation_cid WHERE s.manifestation_cid = q->>'manifestationCid')) AS complete
FROM query LEFT JOIN admitted ON true GROUP BY q
\gset
\if :complete
WITH query AS (SELECT :'query'::jsonb AS q),
required AS (
  SELECT cid, position FROM query,
  jsonb_array_elements_text(q->'required') WITH ORDINALITY AS r(cid, position)
),
payload AS (
  SELECT json_agg(json_build_object('cid', t.cid, 'json', t.envelope,
    'bytes', encode(t.envelope_bytes, 'hex'), 'sha256', t.envelope_sha256)
    ORDER BY r.position) AS tiles
  FROM required r JOIN tile t ON t.cid = r.cid
),
raw AS (
  SELECT json_build_object('bytes',encode(s.original_bytes,'hex'),
    'sha256',s.source_sha256) AS entry
  FROM source_bytes s JOIN required r ON r.cid = s.manifestation_cid
  CROSS JOIN query WHERE s.manifestation_cid = q->>'manifestationCid'
),
recall AS (
  SELECT json_build_object('cid',v.cid,'distance',embedding <-> '[0,0,0]'::public.vector) AS candidate
  FROM recall_projection v JOIN required r ON r.cid = v.cid
  ORDER BY embedding <-> '[0,0,0]'::public.vector, v.cid LIMIT 1
)
SELECT CASE WHEN json_array_length(payload.tiles) = jsonb_array_length(q->'required')
  AND raw.entry IS NOT NULL
  THEN json_build_object('status','available','tiles',payload.tiles,'raw',raw.entry,
    'recall',recall.candidate,'consumer',current_user,
    'readOnly',current_setting('transaction_read_only'),
    'rowSecurity',current_setting('row_security'))
  ELSE json_build_object('status','unavailable') END
FROM query CROSS JOIN payload LEFT JOIN raw ON true
LEFT JOIN recall ON true;
\else
SELECT '{"status":"unavailable"}'::json;
\endif
ROLLBACK;
