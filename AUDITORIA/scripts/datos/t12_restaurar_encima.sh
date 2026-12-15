#!/bin/bash
# Restaurar ENCIMA de una base en uso con --clean (lo que LEEME.md indica para recuperar un desastre en Render), con la app encendida.
D=$(cd "$(dirname "$0")" && pwd); PG=postgres://postgres@127.0.0.1:5433; R=a2_dat_rest
F=$(ls -t /tmp/a2dat/bk/copias/*.dump | head -1); q() { psql $PG/$R -AtF'|' -c "$1"; }
$D/up.sh $R >/dev/null
echo "antes: docs $(q 'select count(*) from docs') · doc_seq $(q 'select last_value from doc_seq') (tiene 150 registros cargados después de la copia)"
# un celular escribiendo cada 50 ms mientras se restaura
CK=$(node -e "console.log(require('/tmp/a2dat/siembra.json').usuarios.adm.cookie)")
( for i in $(seq 1 60); do curl -s -o /dev/null -w '%{http_code} ' -m 5 -X POST -H "cookie: $CK" -H 'content-type: application/json' http://127.0.0.1:4109/api/write -d "{\"ops\":[{\"k\":\"k\",\"op\":\"set\",\"col\":\"mov\",\"id\":\"durante-$i\",\"data\":{\"t\":\"ingr\",\"fecha\":\"2026-12-15\",\"monto\":1,\"medio\":\"Efectivo\"}}]}"; sleep 0.05; done; echo ) > /tmp/a2dat/durante.txt &
sleep 0.5
t=$(date +%s%N); pg_restore --no-owner --clean --dbname=$PG/$R $F > /tmp/a2dat/clean.log 2>&1; echo "pg_restore --clean: salida $? · $(( ($(date +%s%N) - t) / 1000000 )) ms · errores/avisos: $(grep -c 'error\|ERROR' /tmp/a2dat/clean.log)"; head -3 /tmp/a2dat/clean.log | cut -c1-200
wait
echo "respuestas que recibió el celular que escribía durante la restauración: $(cat /tmp/a2dat/durante.txt | tr ' ' '\n' | sort | uniq -c | tr '\n' ' ')"
echo "después: docs $(q 'select count(*) from docs') · doc_seq $(q 'select last_value from doc_seq') · de los 60 escritos durante la restauración quedaron $(q "select count(*) from docs where id like 'durante-%'")"
echo "la app sigue respondiendo: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4109/healthz) · escribe: $(curl -s -o /dev/null -w '%{http_code}' -X POST -H "cookie: $CK" -H 'content-type: application/json' http://127.0.0.1:4109/api/write -d '{"ops":[{"k":"k","op":"set","col":"mov","id":"tras-clean","data":{"t":"ingr","fecha":"2026-12-15","monto":1,"medio":"Efectivo"}}]}')"
$D/up.sh a2_dat >/dev/null
