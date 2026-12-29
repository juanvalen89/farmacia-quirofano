#!/bin/bash
# Corre toda la batería contra un server LOCAL con base limpia. Nunca apunta a producción.
# Uso: ./run.sh            (todo)
#      ./run.sh unit       (solo un grupo: unit | api | e2e | permisos | concurrencia)
# Variables opcionales: PORT (4008), DB_NAME (audit_testing), PGURL_BASE (postgres://postgres@127.0.0.1:5433),
#                       REPO (/home/user/farmacia-quirofano), NO_SERVER=1 (usar un server ya levantado en BASE_URL).
set -u
cd "$(dirname "$0")"
PORT=${PORT:-4008}; DB_NAME=${DB_NAME:-audit_testing}; PGURL_BASE=${PGURL_BASE:-postgres://postgres@127.0.0.1:5433}
export REPO=${REPO:-$(cd .. && pwd)}
export BASE_URL=${BASE_URL:-http://127.0.0.1:$PORT} DATABASE_URL=$PGURL_BASE/$DB_NAME APP_PASSWORD=prueba DIR_PASSWORD=dir TRUST_PROXY=1
case "$BASE_URL" in http://127.0.0.1:*|http://localhost:*) ;; *) echo "BASE_URL tiene que ser local"; exit 2;; esac
mkdir -p salida
if [ "${NO_SERVER:-0}" != 1 ]; then
  [ -f /tmp/fq_pruebas.pid ] && kill "$(cat /tmp/fq_pruebas.pid)" 2>/dev/null; sleep 0.5
  psql "$PGURL_BASE/postgres" -qc "DROP DATABASE IF EXISTS $DB_NAME" && psql "$PGURL_BASE/postgres" -qc "CREATE DATABASE $DB_NAME" || exit 2
  LOG="$PWD/salida/server.log"
  (cd "$REPO" && SESSION_SECRET=secreto-de-prueba PORT=$PORT exec node server.js > "$LOG" 2>&1) &
  echo $! > /tmp/fq_pruebas.pid
  for i in $(seq 1 40); do curl -sf "$BASE_URL/healthz" >/dev/null && grep -q "Base lista" salida/server.log && break; sleep 0.25; done
fi
G=${1:-all}
FILES=()
[[ $G == all || $G == unit ]] && FILES+=(unit/calculos.test.js unit/factura-foto.test.js)
[[ $G == all || $G == api ]] && FILES+=(api/servidor.test.js api/usuarios.test.js api/auth.test.js api/write.test.js api/dir.test.js api/blob.test.js api/mail.test.js api/uso.test.js)
[[ $G == all || $G == e2e ]] && FILES+=(e2e/flujos.test.js)
[[ $G == all || $G == api ]] && FILES+=(api/medico.test.js)
[[ $G == all || $G == permisos ]] && FILES+=(permisos/servidor.test.js permisos/ui.test.js)
[[ $G == all || $G == concurrencia ]] && FILES+=(concurrencia/servidor.test.js concurrencia/navegador.test.js)
[[ $G == all || $G == e2e ]] && FILES+=(e2e/blob-svg.test.js e2e/robustez.test.js e2e/plata.test.js e2e/repartir.test.js e2e/factura-foto.test.js e2e/recepcion.test.js e2e/uso-diario.test.js e2e/carros.test.js e2e/plastica-canastos.test.js e2e/plastica-modulo-auto.test.js e2e/cancelar-modificar.test.js e2e/varios-pacientes.test.js e2e/borrador-compartido.test.js)
OUT=salida/resultado-$(date +%Y%m%d-%H%M%S).txt
node --test --test-concurrency=1 --test-reporter=spec "${FILES[@]}" 2>&1 | tee "$OUT"
RC=${PIPESTATUS[0]}
if [ "${NO_SERVER:-0}" != 1 ]; then kill "$(cat /tmp/fq_pruebas.pid)" 2>/dev/null; rm -f /tmp/fq_pruebas.pid; fi
echo "Salida guardada en $OUT (código $RC: 0 = ninguna prueba falló; los TODO son hallazgos conocidos y no cortan)"
exit $RC
