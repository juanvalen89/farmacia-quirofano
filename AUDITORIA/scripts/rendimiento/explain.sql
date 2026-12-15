\timing off
\echo == Q1 tope de la ventana (/api/docs, since=0)
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT COALESCE(MAX(seq),0) AS m, COUNT(*)::int AS n FROM (SELECT seq FROM docs WHERE seq > 0 ORDER BY seq LIMIT 5000) x;
\echo == Q2 ventana sin filtro
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT col, id, data FROM docs WHERE seq > 0 AND seq <= 5000 ORDER BY seq;
\echo == Q3 ventana con filtro de perfil (circulante)
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT col, id, data FROM docs WHERE seq > 0 AND seq <= 5000 AND NOT (col = 'mov' AND COALESCE(data->>'t','') = ANY('{egr,ingr,transf,arqueo,sueliq,mcargo,mcobro,mhist,mficha,mmail,cierre,fac,pago,xubio}')) ORDER BY seq;
\echo == Q4 sondeo incremental (since = último)
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT COALESCE(MAX(seq),0) AS m, COUNT(*)::int AS n FROM (SELECT seq FROM docs WHERE seq > 99999999 ORDER BY seq LIMIT 5000) x;
\echo == Q5 portal médico: alias (cada sondeo)
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT data->>'de' AS de, data->>'a' AS a FROM docs WHERE col = 'mov' AND data->>'t' = 'malias' AND data->'anul' IS NULL;
\echo == Q6 portal médico: docs since=0
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT col, id, data, seq FROM docs WHERE col = 'mov' AND seq > 0 AND ((data->>'t' = 'cx' AND (data->>'cirujano' = ANY('{Dr. Prueba A}') OR data->>'cobra' = ANY('{Dr. Prueba A}'))) OR (data->>'t' IN ('mcargo','mcobro','mficha','mhist') AND data->>'med' = ANY('{Dr. Prueba A}')) OR (data->>'t' = 'mhist' AND data->>'cobra' = ANY('{Dr. Prueba A}')) OR (data->>'t' = 'malias' AND data->>'a' = ANY('{Dr. Prueba A}'))) ORDER BY seq LIMIT 5000;
\echo == Q7 escritura: registro previo FOR UPDATE
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT data FROM docs WHERE col = 'mov' AND id = 'no-existe' FOR UPDATE;
\echo == Q8 mail de liquidación: ficha del médico
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT data FROM docs WHERE col='mov' AND data->>'t'='mficha' AND data->>'med'='Dr. Prueba A' AND data->>'campo'='mail' AND data->'anul' IS NULL ORDER BY data->>'ts' DESC LIMIT 1;
\echo == Q9 Xubio: ya enviada
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT data FROM docs WHERE col='mov' AND data->>'t'='xubio' AND data->>'fac'='x' AND data->'anul' IS NULL LIMIT 1;
\echo == Q10 arranque: mayor número de OC
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT COALESCE(MAX((substring(data->>'nro' from '(\d+)\s*$'))::int),0) AS m FROM docs WHERE col='mov' AND data->>'t'='oc';
\echo == Q11 backup
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT col, id, data, created_at, updated_at FROM docs ORDER BY seq;
\echo == Q12 cuota de archivos (cada subida)
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT count(*)::int AS n, COALESCE(sum(length(data)),0)::bigint AS b FROM blobs WHERE dueno = 'Agustina Piccoli' AND created_at > now() - interval '24 hours';
\echo == Q13 sesión (cada pedido con usuario propio)
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT u.nombre, u.rol FROM sesiones s JOIN usuarios u ON u.nombre = s.nombre WHERE s.id = 'x' AND s.vence > now() AND u.activo;
\echo == Q14 blob del médico (EXISTS sobre docs)
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) SELECT b.ctype FROM blobs b WHERE b.id = 'x' AND EXISTS (SELECT 1 FROM docs d WHERE d.col = 'mov' AND d.data->>'t' = 'mficha' AND d.data->>'med' = 'Dr. Prueba A' AND d.data->>'blob' = 'x');
\echo == índices y tamaños
SELECT indexrelname, idx_scan, pg_size_pretty(pg_relation_size(indexrelid)) FROM pg_stat_user_indexes ORDER BY 1;
SELECT relname, pg_size_pretty(pg_total_relation_size(relid)) total, pg_size_pretty(pg_relation_size(relid)) heap, n_live_tup FROM pg_stat_user_tables ORDER BY pg_total_relation_size(relid) DESC;
