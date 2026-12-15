#!/bin/bash
# Base caída SIN tocar el Postgres compartido: la app se conecta a través de proxy.js (puerto 5611) y el proxy simula puerto cerrado / no contesta / corte.
cd "$(dirname "$0")"; M=/tmp/a2perf/proxy_mode; P=4111
node proxy.js > /tmp/a2perf/proxy.log 2>&1 & PX=$!; sleep 0.5
DBPORT=5611 ./srv2.sh $P a2_perf_m6 >/dev/null
curl -s -o /dev/null -c /tmp/a2perf/ck -X POST -d clave=prueba 127.0.0.1:$P/login
q() { curl -s -m ${2:-75} -o /dev/null -w "%{http_code} en %{time_total}s" -b /tmp/a2perf/ck "127.0.0.1:$P$1"; }
w() { curl -s -m ${1:-75} -o /dev/null -w "%{http_code} en %{time_total}s" -b /tmp/a2perf/ck -H 'Content-Type: application/json' -d "{\"ops\":[{\"k\":\"k\",\"op\":\"set\",\"col\":\"mov\",\"id\":\"caida-$RANDOM$RANDOM\",\"data\":{\"t\":\"aj\",\"prod\":1,\"cant\":1,\"por\":\"Paula\"}}]}" 127.0.0.1:$P/api/write; }
alive() { kill -0 $(cat /tmp/a2perf/srv-$P.pid) 2>/dev/null && echo "servidor vivo" || echo "SERVIDOR MUERTO"; }
echo "1) normal:            healthz $(q /healthz) | docs $(q '/api/docs?since=999999') | write $(w)"
echo refuse > $M; sleep 1
echo "2) puerto cerrado:    healthz $(q /healthz) | docs $(q '/api/docs?since=999999') | write $(w) | página $(q /) | $(alive)"
echo ok > $M; sleep 1
echo "3) vuelve:            healthz $(q /healthz) | docs $(q '/api/docs?since=999999') | write $(w)"
( for i in 1 2 3 4 5 6; do q '/api/docs?since=999999' >/dev/null & done; wait )   # en subshell: un 'wait' suelto esperaba también al proxy
echo cut > $M; sleep 2
echo "4) corte de conexiones abiertas: $(alive) | docs $(q '/api/docs?since=999999') | write $(w)"
echo blackhole > $M; for s in $(ss -tnp 2>/dev/null | grep -c 5611); do :; done
echo "5) base que acepta y no contesta (conexiones nuevas): healthz $(q /healthz 20) | docs $(q '/api/docs?since=999999' 20)"
( for i in 1 2 3 4 5 6 7; do q '/api/docs?since=999999' 30 >/dev/null & done; wait ) ; echo "   7 pedidos más lanzados y vencidos; healthz $(q /healthz 20)"
echo ok > $M; sleep 1
echo "6) vuelve tras no contestar: healthz $(q /healthz 20) | docs $(q '/api/docs?since=999999' 20) | $(alive)"
sleep 12; echo "   12 s después:    healthz $(q /healthz 20) | docs $(q '/api/docs?since=999999' 20)"
echo "7) pg_terminate_backend sobre MI base:"; psql -h 127.0.0.1 -p 5433 -U postgres -d postgres -tAc "select count(pg_terminate_backend(pid)) from pg_stat_activity where datname='a2_perf_m6' and pid<>pg_backend_pid()"
sleep 1; echo "   $(alive) | docs $(q '/api/docs?since=999999') | write $(w) | healthz $(q /healthz)"
echo "--- log del servidor:"; grep -v "^Farmacia\|^Base lista\|freno de" /tmp/a2perf/srv-$P.log | cut -c1-160 | sort | uniq -c | sort -rn | head -12
kill $PX
