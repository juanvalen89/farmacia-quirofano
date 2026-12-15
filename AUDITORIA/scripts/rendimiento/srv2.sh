#!/bin/bash
# Uso: srv2.sh <puerto> <base> [nueva]  -> levanta la app LOCAL contra una base a2_perf* SIN borrarla (salvo "nueva").
# Variables: DBPORT (5433 por defecto; 5544 = proxy de caídas), CG=1 (encierra Node en 0,5 CPU / 512 MB con systemd-run si se puede), EXTRA_ENV.
PORT=$1; DB=$2; PG=postgres://postgres@127.0.0.1
case "$DB" in a2_perf*) ;; *) echo "solo bases a2_perf*"; exit 2;; esac
[ -f /tmp/a2perf/srv-$PORT.pid ] && kill "$(cat /tmp/a2perf/srv-$PORT.pid)" 2>/dev/null; sleep 0.5
if [ "$3" = nueva ]; then psql "$PG:5433/postgres" -qc "DROP DATABASE IF EXISTS $DB" && psql "$PG:5433/postgres" -qc "CREATE DATABASE $DB" || exit 2; fi
cd /home/user/farmacia-quirofano
env DATABASE_URL=$PG:${DBPORT:-5433}/$DB APP_PASSWORD=prueba DIR_PASSWORD=dir SESSION_SECRET=secreto-de-prueba TRUST_PROXY=1 PORT=$PORT ${EXTRA_ENV:-} nohup ${NODE_PRE:-} node ${NODE_OPTS:-} server.js > /tmp/a2perf/srv-$PORT.log 2>&1 &
echo $! > /tmp/a2perf/srv-$PORT.pid
if [ "$CG" = 1 ]; then mkdir -p /sys/fs/cgroup/cpu/a2perf /sys/fs/cgroup/memory/a2perf; echo 100000 > /sys/fs/cgroup/cpu/a2perf/cpu.cfs_period_us; echo 50000 > /sys/fs/cgroup/cpu/a2perf/cpu.cfs_quota_us; echo $((512*1024*1024)) > /sys/fs/cgroup/memory/a2perf/memory.limit_in_bytes; echo $! > /sys/fs/cgroup/cpu/a2perf/cgroup.procs; echo $! > /sys/fs/cgroup/memory/a2perf/cgroup.procs; fi
for i in $(seq 1 60); do curl -sf http://127.0.0.1:$PORT/healthz >/dev/null && break; sleep 0.25; done
echo "pid $(cat /tmp/a2perf/srv-$PORT.pid) http://127.0.0.1:$PORT base $DB"
