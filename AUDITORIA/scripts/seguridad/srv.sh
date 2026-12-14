#!/bin/bash
# Levanta la copia LOCAL de la app para la auditoría de seguridad (puerto 4102). Nunca producción.
# Uso: ./srv.sh <base> [VAR=valor ...]   (por defecto TRUST_PROXY=1; para probar sin proxy: TRUST_PROXY=)
# Igual que /tmp/audit2/srv.sh pero permite variables extra (aquel no las aplica: bash no toma asignaciones expandidas).
PORT=4102; DB=${1:-a2_sec}; shift; PG=postgres://postgres@127.0.0.1:5433
case "$DB" in a2_sec|a2_sec_*) ;; *) echo "base no permitida"; exit 2;; esac
bash /tmp/pgup.sh >/dev/null 2>&1
[ -f /tmp/audit2/srv-$PORT.pid ] && kill "$(cat /tmp/audit2/srv-$PORT.pid)" 2>/dev/null; sleep 0.6
if [ "${KEEP:-}" != "1" ]; then psql "$PG/postgres" -qc "DROP DATABASE IF EXISTS $DB" && psql "$PG/postgres" -qc "CREATE DATABASE $DB" || exit 2; fi
cd /home/user/farmacia-quirofano
env DATABASE_URL=$PG/$DB APP_PASSWORD=prueba DIR_PASSWORD=dir SESSION_SECRET=secreto-de-prueba TRUST_PROXY=1 PORT=$PORT "$@" nohup node server.js > /tmp/audit2/srv-$PORT.log 2>&1 &
echo $! > /tmp/audit2/srv-$PORT.pid
for i in $(seq 1 40); do curl -sf http://127.0.0.1:$PORT/healthz >/dev/null && break; sleep 0.25; done
echo "http://127.0.0.1:$PORT base $DB $*"
