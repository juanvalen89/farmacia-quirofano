#!/bin/bash
# Backup completo de la base de la app (farmacia + administración) en Render.
# Lo corre la Mac sola una vez por día (ver instalar.command). Para forzarlo: backup.sh --ya
#
# Todo lo que se puede cambiar está en el archivo "config" de esta misma carpeta:
#   DESTINO    dónde se guardan las copias. Hoy: una carpeta de la Mac.
#              Más adelante puede ser un remoto de rclone ("nombre:carpeta"),
#              por ejemplo Google Drive, Dropbox o un bucket, sin tocar este script.
#   CONSERVAR  cuántas copias guardar (las más viejas se borran).
#   CADA_HORAS cada cuántas horas como mínimo se hace una copia nueva.
# La dirección de la base NO está en ningún archivo: va en el Llavero de la Mac
# (servicio "farmacia-backup"). Para cambiarla, volvé a correr instalar.command.
set -uo pipefail

AQUI="$(cd "$(dirname "$0")" && pwd)"
DESTINO="$AQUI"
CONSERVAR=30
CADA_HORAS=20
[ -f "$AQUI/config" ] && . "$AQUI/config"

LOG="$AQUI/backup.log"
MARCA="$AQUI/.ultimo_backup"
log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$LOG"; }
avisar() { # aviso en pantalla, solo en la Mac
  command -v osascript >/dev/null && osascript -e "display notification \"$1\" with title \"Backup farmacia\"" >/dev/null 2>&1
}
fallo() { log "ERROR: $1"; avisar "No se pudo hacer el backup: $1"; exit 1; }

# ¿Ya hay una copia reciente?
if [ "${1:-}" != "--ya" ] && [ -f "$MARCA" ]; then
  ultimo=$(cat "$MARCA" 2>/dev/null || echo 0)
  [ $(( $(date +%s) - ultimo )) -lt $(( CADA_HORAS * 3600 )) ] && exit 0
fi

# Una sola corrida a la vez (al instalar, el programa diario y la primera copia arrancan juntos).
CANDADO="$AQUI/.corriendo"
find "$CANDADO" -maxdepth 0 -mmin +60 -exec rmdir {} \; 2>/dev/null
mkdir "$CANDADO" 2>/dev/null || exit 0
trap 'rmdir "$CANDADO" 2>/dev/null' EXIT

# Dirección de la base: Llavero de la Mac, o variable DATABASE_URL (para pruebas).
URL="${DATABASE_URL:-}"
if [ -z "$URL" ] && command -v security >/dev/null; then
  URL=$(security find-generic-password -s farmacia-backup -a DATABASE_URL -w 2>/dev/null || true)
fi
[ -n "$URL" ] || fallo "falta la dirección de la base (correr instalar.command)"

# pg_dump: el de Postgres.app (el mismo que usa el backup de presupuestos), Homebrew o el del sistema.
PGDUMP=""
for c in /Applications/Postgres.app/Contents/Versions/latest/bin/pg_dump \
         /opt/homebrew/bin/pg_dump /usr/local/bin/pg_dump "$(command -v pg_dump 2>/dev/null)"; do
  [ -n "$c" ] && [ -x "$c" ] && { PGDUMP="$c"; break; }
done
[ -n "$PGDUMP" ] || fallo "no encuentro pg_dump (instalar Postgres.app)"
PGRESTORE="$(dirname "$PGDUMP")/pg_restore"

NOMBRE="farmacia_$(date +%Y-%m-%d_%H%M).dump"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"; rmdir "$CANDADO" 2>/dev/null' EXIT
"$PGDUMP" --format=custom --no-owner --no-privileges --dbname="$URL" --file="$TMP/$NOMBRE" 2>> "$LOG" \
  || fallo "pg_dump falló (¿sin internet?)"
# Control: el archivo tiene que poder leerse y traer la tabla principal.
"$PGRESTORE" --list "$TMP/$NOMBRE" 2>> "$LOG" | grep -q "TABLE DATA public docs" \
  || fallo "la copia salió incompleta"

# Guardar en el destino.
case "$DESTINO" in
  /*|~*|.*)
    mkdir -p "$DESTINO" && mv "$TMP/$NOMBRE" "$DESTINO/" || fallo "no pude escribir en $DESTINO"
    ls -t "$DESTINO"/farmacia_*.dump 2>/dev/null | tail -n +$((CONSERVAR + 1)) | while read -r v; do rm -f "$v"; done
    ;;
  *:*) # remoto de rclone, p. ej. "drive:Backups/Farmacia"
    command -v rclone >/dev/null || fallo "DESTINO es remoto pero rclone no está instalado"
    rclone copy "$TMP/$NOMBRE" "$DESTINO" 2>> "$LOG" || fallo "no pude subir a $DESTINO"
    rclone delete "$DESTINO" --min-age "${CONSERVAR}d" --include "farmacia_*.dump" 2>> "$LOG" || true
    ;;
  *) fallo "DESTINO no válido: $DESTINO" ;;
esac

date +%s > "$MARCA"
log "OK $NOMBRE ($(du -h "$DESTINO/$NOMBRE" 2>/dev/null | cut -f1 || echo remoto)) -> $DESTINO"
echo "Backup listo: $NOMBRE"
