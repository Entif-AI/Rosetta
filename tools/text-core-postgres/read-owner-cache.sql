-- Trusted fixture owner readback of #1194 state, not Tapestry admission.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path TO :"schema", public;
SELECT json_build_object(
  'json',snapshot,'bytes',encode(snapshot_bytes,'hex'),'sha256',snapshot_sha256,
  'role',current_user,'readOnly',current_setting('transaction_read_only'),
  'readerCannotReadCache',NOT has_table_privilege('fixture_reader',
    'cache_snapshot','SELECT'))
FROM cache_snapshot WHERE manifest_cid = :'manifest';
ROLLBACK;
