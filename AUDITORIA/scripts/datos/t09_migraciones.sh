#!/bin/bash
# Migraciones al arrancar: (1) base con el esquema VIEJO (versión auditada el 12/12, commit 297cc43) + datos,
# (2) arranque de la versión actual sobre esa base, (3) segundo y tercer arranque (idempotencia).
# El código viejo se extrae con: git archive 297cc43 | tar -x -C /tmp/a2dat/old  (no toca el repo)
D=$(cd "$(dirname "$0")" && pwd); PG=postgres://postgres@127.0.0.1:5433; DB=a2_dat_old
q() { psql $PG/$DB -AtF'|' -c "$1"; }
echo "== 1. Base nueva con el servidor VIEJO (297cc43)"
: > /tmp/audit2/srv-4109.log
SRV=/tmp/a2dat/old/server.js $D/up.sh --nueva $DB >/dev/null
echo "columnas de doc_history (viejo): $(q "select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_name='doc_history'")"
echo "tablas (viejo): $(q "select string_agg(tablename, ',' order by tablename) from pg_tables where schemaname='public'")"
CK=$(curl -s -i -X POST -d 'clave=prueba' http://127.0.0.1:4109/login | grep -i '^set-cookie' | sed 's/.*\(fq=[^;]*\).*/\1/')
curl -s -X POST -H "cookie: $CK" -H 'content-type: application/json' http://127.0.0.1:4109/api/write -d '{"ops":[
 {"k":"1","op":"set","col":"mov","id":"viejo-oc1","data":{"t":"oc","nro":"OC-0041","prov":"Proveedor Prueba SA","por":"Paula"}},
 {"k":"2","op":"set","col":"mov","id":"viejo-oc2","data":{"t":"oc","nro":"OC-0057","prov":"Proveedor Prueba SA","por":"Paula"}},
 {"k":"3","op":"set","col":"mov","id":"viejo-oc3","data":{"t":"oc","nro":"sin numero","prov":"Proveedor Prueba SA"}},
 {"k":"4","op":"set","col":"mov","id":"viejo-ing","data":{"t":"ing","prod":1}},
 {"k":"5","op":"set","col":"mov","id":"viejo-cx","data":{"t":"cx","cirujano":"Dr. Prueba A"}},
 {"k":"6","op":"update","col":"mov","id":"viejo-cx","data":{"anul":null}}]}'; echo
curl -s -X POST -H "cookie: $CK" -H 'content-type: image/svg+xml' --data-binary '<svg xmlns="http://www.w3.org/2000/svg"/>' http://127.0.0.1:4109/api/blob >/dev/null
echo "datos viejos: docs $(q 'select count(*) from docs') · historial $(q 'select count(*) from doc_history') · archivos $(q 'select count(*) from blobs') · doc_seq $(q 'select last_value from doc_seq')"
md5a=$(q "select md5(string_agg(col||id||data::text||seq, ',' order by seq)) from docs")
echo "== 2. Arranque de la versión ACTUAL sobre la base vieja"
: > /tmp/audit2/srv-4109.log
$D/up.sh $DB >/dev/null; cat /tmp/audit2/srv-4109.log
echo "columnas de doc_history (actual): $(q "select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_name='doc_history'")"
echo "tablas (actual): $(q "select string_agg(tablename, ',' order by tablename) from pg_tables where schemaname='public'")"
echo "datos previos intactos (md5 de docs igual): $([ "$md5a" = "$(q "select md5(string_agg(col||id||data::text||seq, ',' order by seq)) from docs")" ] && echo SI || echo NO)"
echo "contador de OC tras migrar (esperado 57, el número más alto que ya existía): $(q 'select last_value, is_called from oc_seq')"
echo "historial viejo sin usuario/ip/antes (no se puede completar): $(q 'select count(*) from doc_history where usuario is null and antes is null')"
echo "archivo SVG viejo sigue en la base: $(q "select ctype||' dueno='||coalesce(dueno,'(vacío)') from blobs")"
echo "registros viejos inválidos que siguen vivos (ingreso sin cantidad, cirugía sin fecha): $(q "select count(*) from docs where (data->>'t'='ing' and data->'cant' is null) or (data->>'t'='cx' and data->'fecha' is null)") (la migración no revisa los datos existentes)"
echo "usuarios sembrados: $(q 'select count(*) from usuarios') · con clave: $(q 'select count(*) from usuarios where clave_hash is not null')"
echo "== 3. Segundo y tercer arranque (idempotencia)"
e1=$(pg_dump --schema-only $PG/$DB | grep -v "restrict" | md5sum); s1="$(q 'select last_value from oc_seq')/$(q 'select last_value from doc_seq')/$(q 'select count(*) from usuarios')"
: > /tmp/audit2/srv-4109.log; $D/up.sh $DB >/dev/null; $D/up.sh $DB >/dev/null; cat /tmp/audit2/srv-4109.log | sort | uniq -c
e2=$(pg_dump --schema-only $PG/$DB | grep -v "restrict" | md5sum); s2="$(q 'select last_value from oc_seq')/$(q 'select last_value from doc_seq')/$(q 'select count(*) from usuarios')"
echo "esquema idéntico tras 2 arranques más: $([ "$e1" = "$e2" ] && echo SI || echo NO) · contadores/usuarios: $s1 → $s2"
echo "== 4. Un usuario inicial desactivado o renombrado ¿vuelve a aparecer al reiniciar?"
psql $PG/$DB -qc "update usuarios set activo=false where nombre='Johana'"
$D/up.sh $DB >/dev/null; echo "Johana activo tras reiniciar: $(q "select activo from usuarios where nombre='Johana'") (bien: no se reactiva)"
echo "== 5. ¿Hay tabla o número de versión del esquema?: $(q "select count(*) from pg_tables where schemaname='public' and tablename ~ 'migra|version|schema'") (0 = no; no se sabe qué versión del esquema tiene una base)"
echo "== 6. Volver a la versión VIEJA sobre la base ya migrada (marcha atrás de un despliegue)"
: > /tmp/audit2/srv-4109.log
SRV=/tmp/a2dat/old/server.js $D/up.sh $DB >/dev/null; tail -2 /tmp/audit2/srv-4109.log
echo "escritura con el servidor viejo sobre el esquema nuevo: $(curl -s -o /dev/null -w '%{http_code}' -X POST -H "cookie: $CK" -H 'content-type: application/json' http://127.0.0.1:4109/api/write -d '{"ops":[{"k":"1","op":"set","col":"mov","id":"viejo-oc1","data":{}}]}') → viejo-oc1 queda: $(q "select data::text from docs where id='viejo-oc1'") (el servidor viejo no tiene ninguna protección: vacía el registro)"
kill $(cat /tmp/audit2/srv-4109.pid) 2>/dev/null
