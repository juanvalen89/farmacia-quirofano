#!/bin/bash
# Corre las pruebas nuevas propuestas (carpeta nuevas/) contra un servidor LOCAL propio (:4108, base a2_tst_new, vacía).
# Uso: ./correr-nuevas.sh [archivo ...]     Variables: VALIDACION=rechazar para probar ese modo.
cd "$(dirname "$0")"
PORT=4108; DB=a2_tst_new
EXTRA_ENV="${VALIDACION:+VALIDACION=$VALIDACION}" /tmp/audit2/srv.sh $PORT $DB > /dev/null 2>&1 || { echo "no se pudo levantar el servidor"; exit 2; }
for i in $(seq 1 40); do grep -q "Base lista" /tmp/audit2/srv-$PORT.log && break; sleep 0.25; done
export BASE_URL=http://127.0.0.1:$PORT DATABASE_URL=postgres://postgres@127.0.0.1:5433/$DB
if [ $# -gt 0 ]; then FILES=("$@"); else FILES=(nuevas/n*.test.js); fi
node --test --test-concurrency=1 --test-reporter=spec "${FILES[@]}" 2>&1
RC=$?
kill "$(cat /tmp/audit2/srv-$PORT.pid)" 2>/dev/null
exit $RC
