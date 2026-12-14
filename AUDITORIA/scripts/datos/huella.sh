#!/bin/bash
# Huella de una base: conteos, sumas de plata y md5 del contenido de cada tabla. Uso: huella.sh <base>
PG=postgres://postgres@127.0.0.1:5433/$1; q() { psql $PG -AtF'|' -c "$1" 2>&1; }
echo "docs:        $(q "select count(*)||' filas · md5 '||md5(string_agg(col||'/'||id||data::text||seq||created_at||updated_at, ',' order by col,id)) from docs")"
echo "doc_history: $(q "select count(*)||' filas · md5 '||md5(string_agg(hid||col||id||op||body::text||at||coalesce(usuario,'')||coalesce(ip,'')||coalesce(antes::text,''), ',' order by hid)) from doc_history")"
echo "blobs:       $(q "select count(*)||' archivos · '||sum(length(data))||' bytes · md5 '||md5(string_agg(id||md5(data)||ctype||coalesce(dueno,''), ',' order by id)) from blobs")"
echo "usuarios:    $(q "select count(*)||' · con clave '||count(clave_hash)||' · md5 '||md5(string_agg(nombre||rol||coalesce(clave_hash,'')||activo, ',' order by nombre)) from usuarios")"
echo "sesiones:    $(q "select count(*)||' · md5 '||md5(string_agg(id||nombre||vence, ',' order by id)) from sesiones")"
echo "medicos:     $(q "select count(*)||' · md5 '||coalesce(md5(string_agg(nombre||code_hash, ',' order by nombre)),'-') from medicos")"
echo "dir_log:     $(q "select count(*)||' · md5 '||coalesce(md5(string_agg(id||k||v::text||at, ',' order by id)),'-') from dir_log")"
echo "ajustes:     $(q "select count(*) from ajustes")"
echo "secuencias:  doc_seq $(q "select last_value from doc_seq") · oc_seq $(q "select last_value from oc_seq") · hid $(q "select last_value from doc_history_hid_seq")"
echo "plata:       $(q "select string_agg(t||' '||n||' reg \$ '||s, ' · ' order by t) from (select data->>'t' t, count(*) n, sum((coalesce(data->>'monto', data->>'total'))::numeric) s from docs where data->>'t' in ('egr','ingr','mcobro','fac','pago') and data->'anul' is null group by 1) x")"
echo "anulados:    $(q "select count(*) from docs where data->'anul' is not null") · órdenes: $(q "select count(*)||' ('||min(data->>'nro')||'…'||max(data->>'nro')||')' from docs where data->>'t'='oc'")"
