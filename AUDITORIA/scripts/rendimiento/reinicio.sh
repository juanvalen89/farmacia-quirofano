#!/bin/bash
# Reinicio como en un despliegue: cuánto tarda en volver, qué ven los pedidos en curso (no hay apagado ordenado: SIGTERM corta todo).
# Uso: ./reinicio.sh <base a2_perf*>
cd "$(dirname "$0")"; P=4111; DB=$1
./srv2.sh $P $DB >/dev/null
curl -s -o /dev/null -c /tmp/a2perf/ck -X POST -d clave=prueba 127.0.0.1:$P/login
# pedido largo en curso (carga completa) + escritura, y en el medio SIGTERM
( curl -s -m 30 -o /dev/null -w "pedido en curso (docs desde 0; ya estaba en el búfer del sistema, no prueba el corte): http %{http_code}, %{size_download} bytes, error curl %{exitcode}\n" -b /tmp/a2perf/ck "127.0.0.1:$P/api/docs?since=0" --limit-rate 200k ) &
sleep 0.4; T0=$(date +%s.%N); kill -TERM $(cat /tmp/a2perf/srv-$P.pid); wait
sleep 0.2; echo "tras SIGTERM: healthz $(curl -s -m 2 -o /dev/null -w '%{http_code} (curl %{exitcode})' 127.0.0.1:$P/healthz)"
T1=$(date +%s.%N)
cd /home/user/farmacia-quirofano
env DATABASE_URL=postgres://postgres@127.0.0.1:5433/$DB APP_PASSWORD=prueba DIR_PASSWORD=dir SESSION_SECRET=secreto-de-prueba TRUST_PROXY=1 PORT=$P nohup node server.js > /tmp/a2perf/srv-$P.log 2>&1 &
echo $! > /tmp/a2perf/srv-$P.pid
# durante el arranque: ¿atiende antes de terminar de preparar la base?
for i in $(seq 1 200); do c=$(curl -s -m 2 -o /dev/null -w '%{http_code}' 127.0.0.1:$P/healthz); d=$(curl -s -m 2 -o /dev/null -w '%{http_code}' -b /tmp/a2perf/ck "127.0.0.1:$P/api/docs?since=99999999"); now=$(date +%s.%N); echo "$(echo "$now - $T1" | bc) s: healthz $c docs $d"; [ "$c" = 200 ] && [ "$d" = 200 ] && break; sleep 0.05; done | awk '!seen[$4$5$6]++'
grep -n "Base lista\|escuchando" /tmp/a2perf/srv-$P.log
echo "sesión tras reinicio (cookie vieja): docs $(curl -s -o /dev/null -w '%{http_code}' -b /tmp/a2perf/ck "127.0.0.1:$P/api/docs?since=99999999")"
