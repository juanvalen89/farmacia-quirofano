#!/bin/bash
# srv.sh <base> [puerto] : (re)levanta la app en el puerto 4011 contra la base indicada
DB=$1; P=${2:-4011}
[ -f /tmp/server_rendimiento.pid ] && kill $(cat /tmp/server_rendimiento.pid) 2>/dev/null; sleep 0.5
cd /home/user/farmacia-quirofano
DATABASE_URL=${DBURL:-postgres://postgres@127.0.0.1:5433/$DB} APP_PASSWORD=prueba DIR_PASSWORD=dir SESSION_SECRET=secreto-local-auditoria PORT=$P nohup node $NODEOPTS server.js > /tmp/server_rendimiento.log 2>&1 &
echo $! > /tmp/server_rendimiento.pid; sleep 1.5; curl -s localhost:$P/healthz; echo " pid $(cat /tmp/server_rendimiento.pid)"
if [ -n "$CG" ]; then P2=$(cat /tmp/server_rendimiento.pid); echo $P2 > /sys/fs/cgroup/cpu/rnd/cgroup.procs; echo $P2 > /sys/fs/cgroup/memory/rnd/cgroup.procs; echo "en cgroup 0.5 CPU / 512 MB"; fi
