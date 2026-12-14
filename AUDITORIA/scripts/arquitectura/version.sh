#!/bin/bash
# ARQ2 · ¿Qué pasa con un celular que tiene la app abierta cuando se publica una versión nueva?
# Simula el despliegue: para el servidor (código del repo) y levanta en el MISMO puerto y la MISMA base de pruebas
# una COPIA del repo en /tmp con app.html cambiado (no toca el repo). Solo 127.0.0.1.
set -u
PG=postgres://postgres@127.0.0.1:5433/a2_arq; PORT=4103; REPO=/home/user/farmacia-quirofano; COPIA=/tmp/a2arq/repo2
rm -rf $COPIA; mkdir -p $COPIA/public; cp $REPO/*.js $REPO/package.json $COPIA/; cp $REPO/public/* $COPIA/public/; ln -s $REPO/node_modules $COPIA/node_modules
sed -i 's/const T_EXC=350000;/const T_EXC=420000;/' $COPIA/public/app.html
levantar() { (cd $1 && DATABASE_URL=$PG APP_PASSWORD=prueba DIR_PASSWORD=dir SESSION_SECRET=secreto-de-prueba TRUST_PROXY=1 PORT=$PORT nohup node server.js >> /tmp/audit2/srv-$PORT.log 2>&1 & echo $! > /tmp/audit2/srv-$PORT.pid); for i in $(seq 1 40); do curl -sf http://127.0.0.1:$PORT/healthz >/dev/null && break; sleep 0.25; done; }
node "$(dirname "$0")/version.js" &
NODEPID=$!
sleep 12
echo "[despliegue] se reemplaza el servidor por la versión nueva"; kill "$(cat /tmp/audit2/srv-$PORT.pid)"; sleep 0.7; levantar $COPIA
wait $NODEPID
echo "[fin] se vuelve al servidor con el código del repo"; kill "$(cat /tmp/audit2/srv-$PORT.pid)"; sleep 0.7; levantar $REPO; curl -s http://127.0.0.1:$PORT/healthz; echo
