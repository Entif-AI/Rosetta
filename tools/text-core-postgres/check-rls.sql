-- Internal synthetic assertion: RLS hides a stored extra vector and Tile.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL ROLE fixture_reader;
SET LOCAL search_path TO allowed, public;
SELECT json_build_object('visibleTiles',(SELECT count(*) FROM tile),
  'visibleRecall',(SELECT count(*) FROM recall_projection),
  'cacheReadDenied',NOT has_table_privilege(current_user,'cache_snapshot','SELECT'));
ROLLBACK;
