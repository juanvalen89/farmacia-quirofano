#!/bin/bash
# Levanta la app en el puerto 4109 contra una base EXISTENTE (no la borra). Uso: up.sh <base> [VAR=valor ...]
# Para crear la base vacía antes: up.sh --nueva <base> [VAR=valor ...]. Código alternativo: SRV=/ruta/server.js
PG=postgres://postgres@127.0.0.1:5433
[ -f /tmp/audit2/srv-4109.pid ] && kill "$(cat /tmp/audit2/srv-4109.pid)" 2>/dev/null; sleep 0.6
if [ "$1" = "--nueva" ]; then shift; psql "$PG/postgres" -qc "DROP DATABASE IF EXISTS $1" -c "CREATE DATABASE $1" 2>/dev/null; fi
DB=$1; shift
cd "$(dirname "${SRV:-/home/user/farmacia-quirofano/server.js}")"
env DATABASE_URL=$PG/$DB APP_PASSWORD=prueba DIR_PASSWORD=dir SESSION_SECRET=secreto-de-prueba TRUST_PROXY=1 PORT=4109 "$@" nohup node "${SRV:-server.js}" >> /tmp/audit2/srv-4109.log 2>&1 &
echo $! > /tmp/audit2/srv-4109.pid
for i in $(seq 1 40); do curl -sf http://127.0.0.1:4109/healthz >/dev/null && break; sleep 0.25; done
echo "arriba: base $DB pid $(cat /tmp/audit2/srv-4109.pid) $*"
