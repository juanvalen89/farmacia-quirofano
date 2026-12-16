# Farmacia de Quirófano

Prototipo de gestión de farmacia quirúrgica. Una página web (`public/app.html`) servida por un servidor chico en Node (`server.js`) que guarda los datos en Postgres, para que todo el equipo vea lo mismo.

- Cada persona entra con **su usuario y su clave** (tabla `usuarios`, clave guardada como huella scrypt). Juan crea usuarios y genera claves en Más › Usuarios y permisos, con la clave de Dirección puesta. La clave se muestra una sola vez.
- Mientras se reparten las claves sigue funcionando la clave común del equipo (variable `APP_PASSWORD`), con la que se elige el usuario de la lista. Juan la apaga desde la misma pantalla cuando todos tengan la suya. Cambiar `APP_PASSWORD` cierra todas las sesiones abiertas con la clave común.
- Si se corta el wifi, lo que se carga queda guardado en el celular y se envía solo al volver la conexión (aviso amarillo arriba a la derecha).
- Los registros no se borran: se agregan o se marcan como anulados. Además, cada escritura queda en la tabla `doc_history`.
- Copia de seguridad completa en JSON: entrar a `/api/backup` con la sesión iniciada y la clave de Dirección puesta. La copia diaria completa la hace `scripts/backup-mac`.

## Variables

| Variable | Qué es |
|---|---|
| `DATABASE_URL` | Cadena de conexión de Postgres (Render la completa sola con `render.yaml`) |
| `APP_PASSWORD` | Clave del equipo para entrar |
| `DIR_PASSWORD` | Clave aparte de la sección Dirección (break-even). Sin ella, la sección queda apagada. Sus datos van a la tabla `dir_log` y no se mezclan con los de farmacia |
| `SMTP_USER`, `SMTP_PASS` | Casilla desde la que se mandan por mail las liquidaciones semanales (botón "PDF y mail" en la cuenta de cada médico). Con Gmail: la dirección y una contraseña de aplicación. Sin ellas el botón de envío queda apagado y el PDF se puede descargar igual |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_NAME` | Opcionales: servidor (por defecto `smtp.gmail.com`), puerto (465, TLS) y nombre que ve quien recibe |
| `TREELAN_USER`, `TREELAN_PASS` | Usuario y clave de Treelan con los que el servidor lee solo la agenda de quirófanos (una vez por día desde las 6, y con el botón "Leer Treelan ahora" en Dirección > Semáforo). Conviene un usuario que solo pueda consultar. `TREELAN_URL` es opcional (por defecto `http://cdelgolf.dyndns.org/treelan/`) |
| `SESSION_SECRET` | Texto largo al azar (Render lo genera solo con `render.yaml`) |

## Correr en una computadora

```
npm install
DATABASE_URL=postgres://... APP_PASSWORD=algo npm start
```

## Actualizar la app

La página es la misma del prototipo en Claude. Para actualizarla, reemplazar `public/app.html` y subir el cambio: Render vuelve a publicar solo.

## Portal del médico

Cada médico entra en `/medico` con un código personal y ve solo su cuenta (cirugías, medicación fuera del módulo, electrocardiogramas, cafetería, pagos y saldo) y su ficha (matrícula, títulos y seguro de mala praxis, opcionales). No usa la clave del equipo.

- El código lo genera Juan desde Más > Cuenta de cada médico, con la clave de Dirección puesta. Se muestra una sola vez; en la tabla `medicos` se guarda solo su huella. Generar uno nuevo anula el anterior.
- El servidor le manda al médico únicamente los registros con su nombre (`/m/api/docs`). Lo único que puede escribir son renglones nuevos de su ficha.
- El nombre del médico tiene que ser igual al que se carga como cirujano en las cirugías.

## Permisos en el servidor

Con usuario propio, el servidor aplica los permisos de cada perfil (`permisos.js`, la misma tabla que `PERM` en `public/app.html`; si se cambia una, cambiar la otra):

- **Qué recibe cada perfil:** las circulantes no reciben caja, sueldos, facturas de proveedores ni cuentas de médicos. La jefa no recibe caja ni sueldos. Administración, Dirección y "solo ver" reciben todo.
- **Qué puede cargar:** lo de caja solo quien tiene "caja"; pagos y cargos de médicos y facturas, quien tiene "admin" o "caja"; precios de los módulos, solo Dirección.
- **Anular:** lo de otra persona necesita "anular registros de otros" (la jefa y Dirección); una anulación no se quita ni se cambia.
- **Reemplazar:** un registro guardado no se reemplaza entero (se corrige con un cambio). El historial (`doc_history`) guarda quién, la IP y cómo estaba antes.

Además, para todos:

- **Validación** (`validar.js`): fechas, montos y cantidades de cada tipo de registro. La variable `VALIDACION` elige el modo: `registrar` (por defecto: guarda y anota el problema en `doc_history` con col `validacion`) o `rechazar` (no guarda). Para ver qué se rechazaría: `SELECT at, id, body FROM doc_history WHERE col='validacion' ORDER BY hid DESC;`
- **Escrituras que no se pisan:** el celular manda cómo veía cada campo; si otra persona lo cambió, el servidor responde 409 y el celular avisa. Si los dos agregaron a la misma lista, se suman los dos.
- **Número de orden de compra:** lo pone el servidor (secuencia `oc_seq`), nunca se repite.

- **Mails de liquidación:** los manda quien ve la facturación a médicos. Si el mail lo cargó el médico desde su portal, no se usa hasta que Administración lo guarde de nuevo en la ficha. Cada envío queda en `doc_history` (col `mail`).
- **Cuota de archivos:** 150 archivos o 300 MB por persona por día (`CUOTA_ARCHIVOS`, `CUOTA_MB`); el portal del médico, 20 archivos o 40 MB.

Con la clave común el servidor no sabe quién es y deja todo como antes: estas protecciones valen de verdad cuando la clave común está apagada.

## Backup en la Mac

`scripts/backup-mac/`: copia diaria completa de la base (`pg_dump`) en la computadora de Juan, con destino configurable. Ver `scripts/backup-mac/LEEME.md`.

## Pruebas automáticas

`npm test` (o `pruebas/run.sh`) levanta la app con una base Postgres local descartable y corre la batería de `pruebas/` (API, permisos, concurrencia y flujos en el navegador). GitHub las corre solas en cada PR. Las marcadas `todo` son errores conocidos de la auditoría del 2026-12-12 que todavía no se corrigieron. Ver `pruebas/README.md`.

## Restaurar una copia

Después de restaurar la base desde un backup, los celulares se dan cuenta solos (ya habían leído números de secuencia más altos que los de la copia) y vuelven a leer todo. Lo que tenían pendiente de enviar se conserva.

## Auditoría de uso

Más › Equipo › **Uso de la app** (la ven Administración y Dirección, incluido "Directores (solo ver)"): por persona, tiempo con la app abierta, días y horario habitual, registros cargados, cirugías (entregó, cargó lo usado, cerró, o figura como "Circuló"), tiempo para cerrar una cirugía y errores (cirugías cerradas con diferencias, devoluciones corregidas, registros propios anulados, conteos distintos del sistema, datos marcados o rechazados por el servidor). Se baja a Excel.

- El tiempo de uso sale de la tabla `uso`: un renglón por persona y minuto en que el celular leyó datos con la app en pantalla. Se mide desde que se publicó esta versión. Con la clave común el nombre es el que se eligió de la lista (se marca como no verificado).
- El horario y las escrituras salen de `doc_history`, así que también hay datos de antes. Servidor: `GET /api/uso?desde=AAAA-MM-DD&hasta=AAAA-MM-DD`.

