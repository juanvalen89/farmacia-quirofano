# Backup de la app en la Mac

Copia completa de la base de Render (farmacia, administración, caja, médicos, fotos de facturas,
historial de cambios), igual que el backup de presupuestos: un archivo `.dump` de `pg_dump`.

## Instalar (una sola vez)

1. Tener Postgres.app instalado (ya está: es el que usa el backup de presupuestos).
2. En Render: base `farmacia-db` > Connect > copiar la **External Database URL**.
3. Doble clic en `instalar.command` (si macOS lo frena: clic derecho > Abrir) y pegar la dirección.
   Queda guardada en el Llavero de la Mac, no en un archivo.

A partir de ahí la Mac hace una copia por día sola (a las 13 h, o apenas se prende si estaba apagada),
guarda las últimas 30 en `~/Backups/Farmacia` y avisa en pantalla si algo falla. Registro: `backup.log`.

## Cambiar el destino

Solo se edita el archivo `config`: `DESTINO` puede ser otra carpeta (por ejemplo una de Dropbox o
Google Drive sincronizada) o un remoto de `rclone` (`"drive:Backups/Farmacia"`, un bucket, etc.).
El script no se toca.

## Restaurar

    createdb farmacia_prueba
    pg_restore --no-owner --dbname=farmacia_prueba ~/Backups/Farmacia/farmacia_AAAA-MM-DD_HHMM.dump

Para volcarla sobre la base de Render, usar su External Database URL en `--dbname` agregando `--clean`
(reemplaza los datos actuales: hacerlo solo para recuperar un desastre).
