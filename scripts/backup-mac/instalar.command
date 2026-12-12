#!/bin/bash
# Doble clic para instalar (o reinstalar) el backup diario de la app de farmacia en esta Mac.
AQUI="$(cd "$(dirname "$0")" && pwd)"
CARPETA="$HOME/Backups/Farmacia"
PLIST="$HOME/Library/LaunchAgents/ar.clinicadelgolf.farmacia-backup.plist"
echo "== Backup diario de la app de farmacia =="
mkdir -p "$CARPETA" "$HOME/Library/LaunchAgents"
[ "$AQUI" != "$CARPETA" ] && cp "$AQUI/backup.sh" "$CARPETA/" && { [ -f "$CARPETA/config" ] || cp "$AQUI/config" "$CARPETA/"; }
chmod +x "$CARPETA/backup.sh"

echo
echo "Pegá la \"External Database URL\" de la base farmacia-db"
echo "(Render > farmacia-db > Connect > External). No se va a ver al pegar."
echo "Si ya la cargaste antes y no cambió, apretá Enter."
read -r -s URL; echo
if [ -n "$URL" ]; then
  security add-generic-password -U -s farmacia-backup -a DATABASE_URL -w "$URL" \
    && echo "Guardada en el Llavero de la Mac."
fi

cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>ar.clinicadelgolf.farmacia-backup</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$CARPETA/backup.sh</string></array>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>13</integer><key>Minute</key><integer>0</integer></dict>
  <key>StartInterval</key><integer>7200</integer>
  <key>RunAtLoad</key><true/>
</dict></plist>
PL
launchctl bootout "gui/$(id -u)" "$PLIST" 2>/dev/null
launchctl bootstrap "gui/$(id -u)" "$PLIST" && echo "Programado: una copia por día, sola."

echo; echo "Haciendo la primera copia ahora..."
if /bin/bash "$CARPETA/backup.sh" --ya; then
  echo; echo "Listo. Las copias quedan en $CARPETA"
else
  echo; echo "Algo falló. Detalle en $CARPETA/backup.log"; tail -5 "$CARPETA/backup.log"
fi
echo; read -r -p "Apretá Enter para cerrar."
