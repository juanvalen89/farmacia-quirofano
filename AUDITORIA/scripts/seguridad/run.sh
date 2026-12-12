#!/bin/bash
# Reinicia SOLO mi server (puerto 4002, base audit_seguridad) con variables extra: run.sh VAR=valor ...
for p in $(pgrep -f "node server.js"); do
  if tr '\0' '\n' < /proc/$p/environ 2>/dev/null | grep -q '^PORT=4002$'; then kill $p; fi
done
sleep 1
cd /home/user/farmacia-quirofano
env DATABASE_URL=postgres://postgres@127.0.0.1:5433/audit_seguridad DIR_PASSWORD=dir PORT=4002 "$@" nohup node server.js > /tmp/server_seguridad.log 2>&1 &
echo $! > /tmp/server_seguridad.pid
sleep 2
curl -s localhost:4002/healthz; echo " pid $(cat /tmp/server_seguridad.pid)"
