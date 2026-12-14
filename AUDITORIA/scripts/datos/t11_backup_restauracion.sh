#!/bin/bash
# PRUEBA COMPLETA DE RESPALDO Y RESTAURACIÓN (local, datos sintéticos). Requiere haber corrido antes: DB=a2_dat_bk node t10_sembrar.js
# Usa el backup.sh DEL PROYECTO (copiado a /tmp para que no escriba dentro del repo) con DATABASE_URL de prueba.
D=$(cd "$(dirname "$0")" && pwd); PG=postgres://postgres@127.0.0.1:5433; O=a2_dat_bk; R=a2_dat_rest; J=a2_dat_restjson
q() { psql $PG/$1 -AtF'|' -c "$2"; }; ms() { echo $(( ($(date +%s%N) - $1) / 1000000 )); }
S=/tmp/a2dat/siembra.json; js() { node -e "const s=require('$S');console.log($1)"; }
rm -rf /tmp/a2dat/bk; mkdir -p /tmp/a2dat/bk; cp /home/user/farmacia-quirofano/scripts/backup-mac/{backup.sh,config} /tmp/a2dat/bk/
sed -i 's|^DESTINO=.*|DESTINO="/tmp/a2dat/bk/copias"|' /tmp/a2dat/bk/config
$D/up.sh $O >/dev/null
echo "== 1. ORIGEN ($O)"; $D/huella.sh $O | tee /tmp/a2dat/h_origen.txt
echo; echo "== 2. COPIA con scripts/backup-mac/backup.sh (el del proyecto), con la app encendida"
t=$(date +%s%N); (cd /tmp/a2dat/bk && DATABASE_URL=$PG/$O bash backup.sh --ya); echo "tiempo de la copia: $(ms $t) ms · salida $?"
F=$(ls -t /tmp/a2dat/bk/copias/*.dump | head -1); echo "archivo: $(basename $F) · $(du -h $F | cut -f1) · tablas con datos dentro: $(pg_restore --list $F | grep -c 'TABLE DATA') · secuencias: $(pg_restore --list $F | grep -c 'SEQUENCE SET')"
echo "¿cifrado?: $(head -c 5 $F) (cabecera PGDMP legible = sin cifrar) · registro: $(tail -1 /tmp/a2dat/bk/backup.log)"
echo; echo "== 3. Se sigue trabajando DESPUÉS de la copia (100 registros que la copia no tiene)"
CK=$(js "s.usuarios.adm.cookie")
node -e "const L=require('$D/lib');(async()=>{const r=await L.raw('$CK',Array.from({length:100},(_,i)=>L.op('post-'+i,{t:'ingr',fecha:'2026-12-14',monto:1000,medio:'Efectivo',por:'x',ts:new Date().toISOString()})));console.log('escritura posterior a la copia:',r.status);await L.closeDb()})()" 
SEQ_CEL=$(q $O "select max(seq) from docs"); echo "un celular al día quedó en seq $SEQ_CEL"
echo; echo "== 4. RESTAURACIÓN en una base nueva ($R), como dice LEEME.md"
psql $PG/postgres -qc "DROP DATABASE IF EXISTS $R"
t=$(date +%s%N); createdb -h 127.0.0.1 -p 5433 -U postgres $R && pg_restore --no-owner --dbname=$PG/$R $F; echo "tiempo de restauración: $(ms $t) ms · salida $?"
$D/huella.sh $R > /tmp/a2dat/h_rest.txt; cat /tmp/a2dat/h_rest.txt
echo "COMPARACIÓN origen (al momento de la copia) vs restaurada: $(diff -q /tmp/a2dat/h_origen.txt /tmp/a2dat/h_rest.txt >/dev/null && echo 'IDÉNTICAS en las 8 tablas, secuencias y sumas' || { echo DIFERENCIAS; diff /tmp/a2dat/h_origen.txt /tmp/a2dat/h_rest.txt; })"
echo; echo "== 5. La APP levantada contra la base restaurada"
: > /tmp/audit2/srv-4109.log; $D/up.sh $R >/dev/null; cat /tmp/audit2/srv-4109.log
B=http://127.0.0.1:4109
echo "sesión personal anterior (Admin Prueba) sigue valiendo: $(curl -s -o /dev/null -w '%{http_code}' -H "cookie: $CK" $B/api/docs?since=999999999)"
echo "registros que lee la app: $(curl -s -H "cookie: $CK" "$B/api/docs?since=0" | node -e "let s='';process.stdin.on('data',c=>s+=c).on('end',()=>{const j=JSON.parse(s);console.log(j.docs.length,'· seq',j.seq)})")"
for i in 0 3; do id=$(js "s.blobs[$i].id"); echo "archivo $i: sha256 esperado $(js "s.blobs[$i].sha.slice(0,16)")… obtenido $(curl -s -H "cookie: $CK" $B/_blob/$id | sha256sum | cut -c1-16)… tipo $(curl -s -o /dev/null -w '%{content_type}' -H "cookie: $CK" $B/_blob/$id)"; done
echo "código del médico sigue valiendo (303 = entra): $(curl -s -o /dev/null -w '%{http_code}' -X POST --data-urlencode "codigo=$(js s.codigo)" $B/medico)"
CC=$(curl -s -i -X POST -d 'clave=prueba' $B/login | grep -i '^set-cookie' | sed 's/.*\(fq=[^;]*\).*/\1/'); CD=$(curl -s -i -X POST -H "cookie: $CC" -H 'content-type: application/json' -d '{"clave":"dir"}' $B/api/dir/login | grep -i '^set-cookie' | sed 's/.*\(fqd=[^;]*\).*/\1/')
echo "tablero de Dirección: $(curl -s -H "cookie: $CC; $CD" $B/api/dir | node -e "let s='';process.stdin.on('data',c=>s+=c).on('end',()=>console.log(JSON.parse(s).log.length,'renglones'))")"
echo; echo "== 6. Los celulares después de restaurar una copia MÁS VIEJA que lo que ya habían leído"
echo "celular al día (since=$SEQ_CEL, la base restaurada va por $(q $R 'select last_value from doc_seq')): $(curl -s -H "cookie: $CK" "$B/api/docs?since=$SEQ_CEL" | cut -c1-60)  ← le pide releer todo: BIEN"
node -e "const L=require('$D/lib');(async()=>{const r=await L.raw('$CK',Array.from({length:150},(_,i)=>L.op('nuevo-'+i,{t:'ingr',fecha:'2026-12-15',monto:2000,medio:'Efectivo',por:'x',ts:new Date().toISOString()})));console.log('se cargan 150 registros nuevos en la base restaurada:',r.status);await L.closeDb()})()"
echo "la base restaurada ahora va por seq $(q $R 'select last_value from doc_seq'); un celular que estuvo apagado o sin wifi mientras tanto vuelve con since=$SEQ_CEL:"
curl -s -H "cookie: $CK" "$B/api/docs?since=$SEQ_CEL" | node -e "let s='';process.stdin.on('data',c=>s+=c).on('end',()=>{const j=JSON.parse(s);console.log('   reset:',!!j.reset,'· recibe',j.docs.length,'de los 150 nuevos → NO VE', 150-j.docs.length, 'y conserva en pantalla los 100 registros posteriores a la copia, que ya no existen en el servidor')})"
echo; echo "== 7. RESTAURAR DESDE EL JSON de /api/backup"
$D/up.sh $O >/dev/null
echo "sin clave de Dirección: $(curl -s -o /dev/null -w '%{http_code}' -H "cookie: $CC" $B/api/backup) · con usuario personal de Dirección pero sin la clave de Dirección puesta: ver informe"
t=$(date +%s%N); curl -s -H "cookie: $CC; $CD" $B/api/backup -o /tmp/a2dat/bk/backup.json; echo "descarga: $(ms $t) ms · $(du -h /tmp/a2dat/bk/backup.json | cut -f1)"
node -e "const j=require('/tmp/a2dat/bk/backup.json');console.log('claves del JSON:',Object.keys(j).join(', '),'· docs',j.docs.length,'· dir',(j.dir||[]).length,'· campos de cada doc:',Object.keys(j.docs[0]).join(','))"
echo "herramienta de restauración del JSON en el proyecto: $(grep -rl 'api/backup\|backup.json' /home/user/farmacia-quirofano/scripts /home/user/farmacia-quirofano/*.js 2>/dev/null | grep -v server.js | wc -l) archivos (0 = no existe; se usa restaurar_json.js de la auditoría)"
$D/up.sh --nueva $J >/dev/null; t=$(date +%s%N); node $D/restaurar_json.js /tmp/a2dat/bk/backup.json $J; echo "tiempo: $(ms $t) ms"
$D/up.sh $J >/dev/null   # reinicio: la app recalcula el contador de OC
$D/huella.sh $J > /tmp/a2dat/h_json.txt
echo "--- origen (ahora, con los 100 posteriores) vs restaurada desde JSON:"; $D/huella.sh $O > /tmp/a2dat/h_origen2.txt; paste -d'\n' /tmp/a2dat/h_origen2.txt /tmp/a2dat/h_json.txt | cut -c1-150
echo "contenido de docs igual (sin contar seq): $([ "$(q $O "select md5(string_agg(col||id||data::text, ',' order by col,id)) from docs")" = "$(q $J "select md5(string_agg(col||id||data::text, ',' order by col,id)) from docs")" ] && echo SI || echo NO)"
echo "facturas que apuntan a un archivo que ya no existe: $(q $J "select count(*) from docs d where data->>'t'='fac' and not exists (select 1 from blobs b where b.id=d.data->>'foto')") de $(q $J "select count(*) from docs where data->>'t'='fac'")"
echo; echo "== 8. Fallas del backup: ¿se entera alguien?"
(cd /tmp/a2dat/bk && DATABASE_URL=postgres://postgres@127.0.0.1:5433/no_existe bash backup.sh --ya; echo "base inaccesible → salida $? · $(tail -1 backup.log | cut -c1-90)")
echo "aviso fuera de la Mac (mail, mensaje) si falla o si pasan días sin copia: $(grep -c 'mail\|curl\|slack\|telegram' /tmp/a2dat/bk/backup.sh) (0 = solo una notificación en la pantalla de esa Mac)"
echo "prueba automática de restauración en el script: $(grep -c 'createdb\|--dbname=.*prueba' /tmp/a2dat/bk/backup.sh) (0 = solo mira el índice del archivo)"
$D/up.sh a2_dat >/dev/null
