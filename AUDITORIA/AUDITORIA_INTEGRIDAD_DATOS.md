# Auditoría de integridad de datos — Farmacia de Quirófano (segunda auditoría)

Agente 9 (integridad de datos) · 2026-12-14 · rama `claude/auditoria-2` (igual a `main`, commit 0b425e4, PR 41 a 53 integrados) · entorno aislado: Postgres 16 local en 127.0.0.1:5433, app en el puerto 4109, bases `a2_dat`, `a2_dat_rech`, `a2_dat_old`, `a2_dat_bk`, `a2_dat_rest`, `a2_dat_restjson`, `a2_dat_cel`. Solo datos sintéticos. No se tocó producción ni ningún sistema externo.

## Resumen para directores

- **La base mejoró de verdad.** De los 18 problemas de la auditoría anterior, 4 quedaron corregidos del todo y 8 en parte. Los dos más graves de mi área ya no se reproducen: la copia del celular ya no se "olvida" los datos al pasar de 5 MB (probé con 24.035 registros y 62 MB: abrió completa y sin conexión), y ya no se pierden registros cuando dos personas guardan a la vez (7.050 escrituras simultáneas, 0 perdidas).
- **El respaldo funciona, y lo probé completo.** Con el programa de copia del propio proyecto saqué una copia, la restauré en otra base y levanté la app encima: coinciden las 8 tablas, las sumas de plata, los archivos (comparados byte a byte), los usuarios y el acceso de un médico. La copia tardó 0,3 segundos y la restauración 0,15 segundos con 3.911 registros.
- **Pero no puedo decir "backup probado en producción".** Desde acá no puedo ver si el programa está instalado en la Mac de Juan, si corre todos los días ni qué copias guarda Render. Además es una sola copia, sin cifrar, y si falla solo avisa en la pantalla de esa Mac. **Esto sigue siendo condición para salir** (hallazgo DAT2-01): se cierra con una prueba de 1 a 2 horas sobre la copia real.
- **Restaurar tiene dos trampas** que el instructivo no menciona: si se restaura con la app encendida, se pierden registros que el celular ya dio por guardados (10 de 60 en la prueba); y un celular que estuvo apagado durante la restauración puede quedar sin ver 100 registros nuevos y mostrando 100 que ya no existen (DAT2-02).
- **El servidor todavía acepta casi cualquier dato.** La validación nueva viene en modo "solo anotar": de 62 registros inválidos que mandé, guardó los 62. Un ingreso sin cantidad sigue dejando el stock de ese producto en "NaN" (no es un número). Los avisos quedan en una tabla que nadie ve. Aun encendiendo el modo "rechazar", pasan 44 de los 62 (DAT2-03 y DAT2-06).
- **Encontré dos formas nuevas de perder o duplicar una carga en el celular:** con dos pestañas abiertas sin conexión, una pisa la cola de la otra y una cirugía se pierde sin aviso (DAT2-04); y si se pierde una respuesta del servidor, el celular dice "No se guardó" de una cirugía que sí se guardó, lo que invita a cargarla dos veces (DAT2-05).
- **Los cierres de semana no están blindados:** dos personas pueden cerrar la misma semana y quedan dos cierres vivos con totales distintos; y un cierre guardado se puede modificar después (DAT2-09).
- **"Enviar a Xubio" puede mandar dos veces la misma factura** si se toca dos veces seguidas, y cualquier usuario puede usarlo firmando con el nombre de otro (DAT2-11).
- No encontré ningún P0 reproducido en mi área. Hay 4 hallazgos altos (P1), 13 medios (P2) y 2 bajos (P3).
- **Nota propuesta: 8 sobre 15.**

## Alcance, método y cobertura real

Leí completos `server.js` (822 líneas), `validar.js`, `permisos.js`, `public/shim.js`, `public/sw.js`, `xubio.js`, `render.yaml`, `scripts/backup-mac/*` y `README.md`. De `public/app.html` (469 KB) leí las partes de datos: alta y cambio de registros, identificadores, cierres, cálculo de stock y cierre de cirugías. Leí el informe anterior de mi área y el plan de corrección.

Scripts ejecutados (todos en `AUDITORIA/scripts/datos/`; salidas en `AUDITORIA/evidencias/datos/`):

| Script | Qué prueba | Evidencia |
|---|---|---|
| (psql `\d`) | Esquema real de las 10 tablas, restricciones, índices, secuencias | `01_esquema.txt` |
| `t02_validacion.js` | 62 registros inválidos, uno por tipo, en los dos modos de validación | `02_validacion_registrar.txt`, `02_validacion_rechazar.txt` |
| `t03_relaciones.js` | Huérfanos, duplicados, anulaciones, `set`/`update`/`create`, reenvío de la cola. Con usuarios personales (adm, circ, jefa) | `03_relaciones.txt` |
| `t04_concurrencia.js` | Escrituras simultáneas con y sin `prev`, candado, sondeo `since` bajo carga, numeración de OC, cierres dobles | `04_concurrencia.txt` |
| `t05_interrumpido.js` | `kill -9` en medio de un lote de 3.000 registros y de una subida de 7 MB; archivos huérfanos | `05_interrumpido.txt` |
| `t06_celular.js` | El `shim.js` real en Chromium (Playwright): lotes, respuesta perdida, dos pestañas, almacenamiento lleno, copia en IndexedDB, stock NaN, reloj mal puesto | `06_celular.txt` |
| `t07_historial_lotes.js` | Lotes todo o nada (`/api/write` y `/m/api/write`), contenido del historial, reconstrucción a una fecha, tamaño | `07_historial_lotes.txt` |
| `t08_xubio_doble.js` | Doble envío a Xubio contra un Xubio **falso local** (127.0.0.1:41091) | `08_xubio_doble.txt` |
| `t09_migraciones.sh` | Arranque de la versión actual sobre una base creada con la versión del 12/12 (commit 297cc43, extraída con `git archive` a `/tmp`), tres arranques seguidos, marcha atrás | `09_migraciones.txt` |
| `t10_sembrar.js`, `huella.sh`, `t11_backup_restauracion.sh`, `restaurar_json.js` | Prueba completa de respaldo y restauración por las dos vías | `11_backup_restauracion.txt` |
| `t12_restaurar_encima.sh` | Restaurar con `--clean` sobre una base en uso, con la app encendida y un celular escribiendo | `12_restaurar_encima.txt` |
| (inline) | Códigos de error de la cola: NUL, JSON roto, 2,2 MB, `update` sobre id inexistente | `13_errores_cola.txt` |

**Lo que NO pude auditar:**

- **Producción.** No vi datos reales ni su volumen. No sé si el backup de la Mac está instalado, si corrió, cuántas copias hay ni si alguna vez se restauró una.
- **Render.** No pude verificar qué backups da el plan de la base de `render.yaml` (`plan: 0.1c-256mb`, disco de 1 GB), si la recuperación a un momento dado está activa, cuántos días guarda, ni la versión de Postgres de producción (el `pg_dump` de la Mac tiene que ser igual o más nuevo). Eso se mira en el panel de Render.
- **Safari en iPhone.** Probé solo Chromium. El borrado automático de datos de iOS (sitios no instalados que pasan días sin usarse) no lo pude reproducir: lo dejo como riesgo.
- **Xubio real.** No sé si Xubio rechaza un comprobante repetido por `externalId` o por número. Mi prueba usa un servidor falso.
- **Dos cierres vivos en pantalla.** Probé por la API que se guardan los dos; el efecto en pantalla lo deduzco del código (`cierreDe` toma el más nuevo).
- **Volumen grande.** No medí el respaldo con una base de cientos de MB de fotos; los tiempos que informo son de una base de 2,4 MB.

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| DAT-01 copia local >5 MB abre vacía (C-03) | **CORREGIDO** | `06_celular.txt` §5: 24.035 registros, 62,4 MB en IndexedDB; recarga sin conexión muestra 24.035 de 24.035; nada en `localStorage`. |
| DAT-02 sin backup probado; JSON incompleto (C-04) | **PARCIAL** | `backup.sh` ya está en `main` y lo restauré idéntico (`11_…txt` §4). Falta la prueba en producción (DAT2-01). El JSON sigue sin archivos, historial, usuarios ni médicos (DAT2-14). |
| DAT-03 se pierde un cambio si confirman fuera de orden | **CORREGIDO** | `04_concurrencia.txt` §7 y §8: 40 lotes en 40 bloques contiguos; 7.050 escritos, 2.365 lecturas, "NUNCA vistos: 0". Solo queda el caso de escribir por fuera de la app (§9). |
| DAT-04 un rechazo descarta un registro válido | **PARCIAL** | Ahora aísla el malo y lo informa al servidor (`doc_history` col `rechazo`). Sigue: el segundo toque borra los apartados del celular y no hay pantalla para verlos. Nuevo: falso "No se guardó" (DAT2-05). |
| DAT-05 el servidor no valida | **PARCIAL** | Existe `validar.js`, pero por defecto solo anota: 62 de 62 aceptados, stock NaN (DAT2-03). En modo rechazar: 18 de 62 (DAT2-06). |
| DAT-06 `set` reemplaza, `update` desanula, historial pobre | **PARCIAL** | `set` sobre existente → 409; quitar anulación → 409; historial con usuario, IP y valor anterior. Sigue: `update` reescribe todo, incluso autor y registros anulados (DAT2-07). |
| DAT-07 restaurar deja ciegos a los celulares | **PARCIAL** | Un celular al día recibe `reset:true` y relee todo. Uno que vuelve tarde no: pierde 100 de 150 (DAT2-02). |
| DAT-08 backup a la Mac: una copia, sin cifrar, sin alerta | **SIGUE** | `backup.sh` igual al del PR 38: cabecera `PGDMP` legible, 0 avisos fuera de la Mac, 0 pruebas de restauración (`11_…txt` §2 y §8). |
| DAT-09 un 500/413 traba la cola | **CORREGIDO** | `13_errores_cola.txt`: NUL → 400, JSON roto → 400, 2,2 MB → 413; `shim.js:124-128` aparta 400/403/409/413 y los 500 repetidos. |
| DAT-10 flujos de varias escrituras no atómicos | **SIGUE** | `06_celular.txt` §1: 4 escrituras de un mismo toque viajan en 2 pedidos [1,3]; con corte queda la orden sin renglones (DAT2-12). |
| DAT-11 relaciones por nombre | **SIGUE** | Cargo a "dr. prueba  a" aceptado; hay padrón de proveedores pero las facturas siguen apuntando por nombre (DAT2-08). |
| DAT-12 número de OC en el celular | **CORREGIDO** | 30 altas simultáneas con el mismo número pedido → 30 números distintos (`04_…txt` §5). Queda un detalle menor: huecos (DAT2-19). |
| DAT-13 fotos en Postgres de 1 GB, sin control de huérfanos | **PARCIAL** | Hay cuota diaria por persona. Siguen los huérfanos y las referencias rotas (DAT2-16). |
| DAT-14 registros colgados | **SIGUE** | El servidor anula una factura con pagos y acepta "recibir" una orden anulada (`03_…txt` §1 y §5). La app lo frena solo en pantalla (DAT2-08). |
| DAT-15 `update` sobre id inexistente crea un registro a medias | **SIGUE** | `13_errores_cola.txt`: 200 → crea `{"monto": 5}`. En modo rechazar además saltea los campos obligatorios (DAT2-06). |
| DAT-16 hora y autor del celular; backup con clave común | **PARCIAL** | `/api/backup` → 403 sin clave de Dirección. La firma se corrige solo en `set`; fecha y hora siguen siendo las del celular (DAT2-15). |
| DAT-17 migraciones sin versionar | **SIGUE** | Son idempotentes (esquema idéntico tras 3 arranques) pero no hay número de versión (DAT2-19). |
| DAT-18 `DELETE` físico de accesos de médicos, sin autor | **PARCIAL** | Ahora deja una fila `quitar-acceso` en el historial, pero con usuario e IP vacíos (DAT2-13). |

Resumen: **4 corregidos, 8 parciales, 6 siguen** (de 18).

## Prueba completa de respaldo y restauración

Evidencia: `evidencias/datos/11_backup_restauracion.txt` y `12_restaurar_encima.txt`.

**Datos sembrados** (base `a2_dat_bk`): 3.911 registros de 11 tipos, 4.041 filas de historial (con 120 cambios y 40 anulaciones), 6 archivos (1 PDF y 5 fotos, 1,95 MB), 10 usuarios (3 con clave y sesión abierta), 1 acceso de médico, 3 renglones del tablero de Dirección, 8 órdenes de compra.

**Vía 1: `pg_dump` con el `backup.sh` del proyecto → `pg_restore` (FUNCIONA)**

| Paso | Comando | Tiempo | Resultado |
|---|---|---|---|
| 1. Copia, con la app encendida | `DATABASE_URL=… bash backup.sh --ya` | 302 ms | Archivo `.dump` de 2,4 MB con 10 tablas y 5 secuencias. Sin cifrar. |
| 2. Base nueva | `createdb a2_dat_rest` | — | — |
| 3. Restauración (como dice `LEEME.md`) | `pg_restore --no-owner --dbname=…/a2_dat_rest archivo.dump` | 150 ms | Salida 0, sin errores. |
| 4. Comparación | `huella.sh` en las dos bases | — | **Idénticas**: mismo conteo y mismo md5 en `docs`, `doc_history`, `blobs`, `usuarios`, `sesiones`, `medicos`, `dir_log`; mismas secuencias (`doc_seq` 4151, `oc_seq` 8); mismas sumas (egresos $ 9.322.840,00 · facturas $ 72.779.700,00 · ingresos $ 150.180.000,00 · cobros a médicos $ 58.979.850,00 · pagos $ 18.090.000,00). |
| 5. App sobre la base restaurada | `up.sh a2_dat_rest` | <1 s | "Base lista". Lee 3.911 registros. La sesión personal anterior sigue valiendo. PDF y foto con el mismo sha256 que el original. El código del médico entra. El tablero de Dirección trae sus 3 renglones. |

**Vía 2: JSON de `/api/backup` (INCOMPLETA y sin procedimiento)**

- Pide la clave de Dirección (403 sin ella): bien.
- Trae solo `docs` y `dir`. **No trae** archivos, historial, usuarios, sesiones, accesos de médicos ni ajustes.
- El proyecto **no tiene herramienta para restaurarlo**. Usé `restaurar_json.js`, escrito para esta auditoría (570 ms).
- Resultado: los 4.011 registros vuelven con el mismo contenido, pero las 600 facturas apuntan a fotos que ya no existen, el historial queda en 0, hay 0 usuarios con clave y 0 accesos de médicos, y la secuencia retrocede de 4.251 a 4.011.
- El `README.md` (línea 9) la llama "copia de seguridad completa". No lo es.

**Qué falta para poder decir "backup probado" en producción**

1. Que Juan muestre que `instalar.command` corrió: `~/Backups/Farmacia/backup.log` con renglones "OK" de los últimos días.
2. Tomar la copia más nueva de producción y restaurarla en una base de prueba (los pasos 2 a 5 de arriba). Comparar conteos contra producción. Guardar el resultado con fecha.
3. Confirmar en el panel de Render qué copias propias tiene la base, por cuántos días, y si la recuperación a un momento dado está activa. **No lo puedo verificar desde acá.**
4. Sumar una segunda copia fuera de la Mac, cifrada, y un aviso que no dependa de mirar esa pantalla.
5. Escribir el instructivo de restauración completo (ver DAT2-02): parar la app, restaurar, adelantar la secuencia, arrancar.
6. Repetir la prueba una vez por mes.

## Hallazgos actuales

Resumen: **P0: 0 · P1: 4 · P2: 13 · P3: 2** (19 hallazgos).

### DAT2-01 — El backup de producción sigue sin evidencia: una sola copia, sin cifrar, sin alerta y sin prueba de restauración
| Campo | Valor |
|---|---|
| Identificador | DAT2-01 |
| Agente | Integridad de datos (9) |
| Módulo | Backups (`scripts/backup-mac/`) |
| Tipo | Riesgo potencial (las carencias del script están comprobadas) |
| Gravedad | P1 alto. **Condición de salida a producción** (ver "Bloqueos"). |
| Probabilidad | Baja para un desastre total. Media para que la copia deje de hacerse sin que nadie lo note. |
| Descripción | El programa de copia ya está en `main` y funciona (lo probé). Pero: (a) no hay evidencia de que esté instalado y corriendo; (b) guarda una sola copia, en una sola Mac; (c) el archivo no está cifrado y tiene datos de pacientes, sueldos y claves en forma de huella; (d) usa la dirección de la base con permiso total de escritura; (e) si falla, solo muestra una notificación en esa Mac; (f) el control mira el índice del archivo, no restaura ni cuenta; (g) guarda 30 copias diarias y nada más viejo. |
| Evidencia concreta | `11_backup_restauracion.txt` §2: `¿cifrado?: PGDMP (cabecera PGDMP legible = sin cifrar)`. §8: `base inaccesible → salida 1 · ERROR: pg_dump falló` · `aviso fuera de la Mac …: 0` · `prueba automática de restauración en el script: 0`. |
| Archivo y ubicación | `scripts/backup-mac/backup.sh:26-28` (aviso), `:55-60` (copia y control), `:65` (retención); `config:6-8`; `LEEME.md:22-28`. |
| Pasos para reproducir | `cd AUDITORIA/scripts/datos && DB=a2_dat_bk node t10_sembrar.js && ./t11_backup_restauracion.sh` |
| Resultado esperado | Tres copias en dos lugares, una fuera de la clínica; cifradas; con usuario de solo lectura; restauración probada cada mes; aviso por mail si pasan 36 horas sin copia. |
| Resultado observado | Una copia, sin cifrar, con credencial total, sin aviso remoto y sin prueba. En producción: no verificable desde acá. |
| Impacto operativo | Si la Mac está apagada, de viaje o se rompe, no hay copia y nadie se entera. |
| Impacto económico | Perder la base es perder caja, cuentas de médicos, deudas con proveedores y comprobantes. Muy alto. |
| Solución propuesta | 1) Hacer la prueba real descripta arriba y guardarla. 2) Usuario de base `backup_ro` solo con lectura. 3) Cifrar con `age` o `gpg` antes de guardar. 4) Segunda copia en un depósito externo de bajo costo. 5) Retención 7 diarias + 4 semanales + 12 mensuales. 6) Aviso por mail si falta la copia del día. 7) Restauración mensual automática con conteos. |
| Complejidad (horas) | 1 a 2 h la prueba real; 4 a 6 h el resto. |
| Verificación de la corrección | Renglón mensual "restauración OK, conteos iguales" en el registro; el `.dump` no se abre sin clave. |
| Estado vs auditoría anterior | Sigue (DAT-02 y DAT-08; bloqueante C-04). |

### DAT2-02 — Restaurar una copia: el instructivo no dice que hay que parar la app, y los celulares que vuelven tarde quedan con datos mezclados
| Campo | Valor |
|---|---|
| Identificador | DAT2-02 |
| Agente | Integridad de datos (9) |
| Módulo | Restauración, sincronización (`seqAtras`) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Baja (solo si alguna vez se restaura). Ese día, alta. |
| Descripción | Dos problemas. **(a)** `LEEME.md` indica restaurar sobre la base de Render con `--clean` y no dice que hay que parar la app. Con la app encendida, lo que se guarda mientras corre la restauración se borra, aunque el celular ya recibió "guardado" y lo sacó de su cola. **(b)** El servidor detecta la restauración solo si el celular pide un número de secuencia mayor al actual. Si después de restaurar se cargan más registros que los que se perdieron, un celular que estuvo apagado ya no recibe el aviso: no ve los registros nuevos que cayeron en los números "repetidos" y sigue mostrando los que ya no existen. |
| Evidencia concreta | `12_restaurar_encima.txt`: `respuestas que recibió el celular …: 59 200, 1 401` · `de los 60 escritos durante la restauración quedaron 50`. `11_…txt` §6: `celular al día (since=4251, la base restaurada va por 4151): {"reset":true…} ← BIEN` y luego `reset: false · recibe 50 de los 150 nuevos → NO VE 100 y conserva en pantalla los 100 registros posteriores a la copia`. |
| Archivo y ubicación | `server.js:347-351` (`seqAtras`), `:412`; `scripts/backup-mac/LEEME.md:22-28`; `README.md:70-72`. |
| Pasos para reproducir | `./t11_backup_restauracion.sh` (sección 6) y `./t12_restaurar_encima.sh`. |
| Resultado esperado | Después de restaurar, todos los celulares releen todo, vuelvan cuando vuelvan. Ninguna escritura confirmada se pierde en silencio. |
| Resultado observado | 10 escrituras confirmadas perdidas; un celular con 100 registros de menos y 100 fantasmas, sin aviso. |
| Impacto operativo | Después de un desastre, cada celular puede mostrar stock, caja y cuentas distintos. Ese celular puede además escribir sobre registros que no existen. |
| Impacto económico | Saldos de médicos y de proveedores distintos según quién mire, justo después de una recuperación. |
| Solución propuesta | 1) Guardar un identificador de "época" de la base (una fila en `ajustes`, que cambia en cada restauración) y devolverlo en `/api/docs`; si no coincide con el del celular, releer todo. 2) En el instructivo: suspender el servicio en Render, restaurar, ejecutar `SELECT setval('doc_seq', (SELECT max(seq) FROM docs) + 1000000)`, cambiar la época, reanudar. 3) Usar `--clean --if-exists`. |
| Complejidad (horas) | 3 a 4 h |
| Verificación de la corrección | `t11` §6 debe dar `reset: true` en el segundo caso; `t12` con el servicio parado debe dar 0 respuestas 200 perdidas. |
| Estado vs auditoría anterior | Sigue (DAT-07, parcial). La parte (a) es nueva. |

### DAT2-03 — La validación del servidor viene apagada: guardó los 62 registros inválidos y el stock sigue quedando en "NaN"
| Campo | Valor |
|---|---|
| Identificador | DAT2-03 |
| Agente | Integridad de datos (9) |
| Módulo | `validar.js`, `/api/write`, stock |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media: una versión vieja de la app abierta en un celular, un error de programación futuro, o cualquier persona con sesión usando la API. |
| Descripción | `validar.js` trabaja por defecto en modo "registrar": guarda igual y anota el problema en `doc_history` (col `validacion`). `render.yaml` no define la variable `VALIDACION`, así que producción está en ese modo salvo que se haya cargado a mano. Los avisos no se ven en ninguna pantalla ni reporte. Un ingreso sin cantidad sigue rompiendo el stock del producto. |
| Evidencia concreta | `02_validacion_registrar.txt`: `ACEPTADOS: 62 RECHAZADOS: 0 de 62` · `avisos de validación anotados en doc_history: 18`. `06_celular.txt` §6: `stock del producto 1 en la app: NaN (Abbocath Jelco Nº 14)`. `grep -c "doc_history" public/app.html` → 0. |
| Archivo y ubicación | `validar.js:44`; `server.js:485-491`; `render.yaml:10-28` (sin `VALIDACION`); `public/app.html:386` y `:981` (`st[m.prod]+=m.cant`). |
| Pasos para reproducir | `./up.sh a2_dat && node t02_validacion.js registrar`; `node t06_celular.js` con `SOLO=6`. |
| Resultado esperado | El registro inválido se rechaza con el motivo, o como mínimo alguien revisa los avisos cada día. |
| Resultado observado | Se guarda todo. Stock "NaN": ese producto deja de aparecer en las alertas de faltante. |
| Impacto operativo | Faltantes que no se piden; fechas imposibles que caen fuera de todos los listados; totales que no cierran. |
| Impacto económico | Quiebre de stock de insumos de quirófano; cajas y liquidaciones con montos de texto o negativos. |
| Solución propuesta | 1) Revisar hoy la tabla: `SELECT at, id, body FROM doc_history WHERE col='validacion' ORDER BY hid DESC`. 2) Si los avisos son pocos, poner `VALIDACION=rechazar` en `render.yaml`. 3) Mientras tanto, mostrar los avisos en Más › Usuarios y permisos. 4) En la app, usar `(+m.cant||0)` en el cálculo de stock para que un dato malo no contamine el resto. |
| Complejidad (horas) | 1 h encender; 3 h la pantalla de avisos. |
| Verificación de la corrección | `t02_validacion.js` debe rechazar al menos los 18 casos con regla; `t06` §6 debe dar un número. |
| Estado vs auditoría anterior | Sigue (DAT-05, parcial). |

### DAT2-04 — Con dos pestañas abiertas sin conexión, una pisa la cola de la otra y un registro se pierde sin aviso
| Campo | Valor |
|---|---|
| Identificador | DAT2-04 |
| Agente | Integridad de datos (9) |
| Módulo | Cola sin conexión (`public/shim.js`) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Baja a media: hace falta estar sin wifi y tener la app abierta dos veces en el mismo equipo (dos pestañas en la computadora de administración, o la app instalada y además el navegador en un celular). |
| Descripción | Cada pestaña lee la cola pendiente una sola vez, al abrir, y después la guarda entera cada vez que agrega algo. La segunda pestaña no sabe lo que agregó la primera y lo pisa. Si las dos se cierran antes de que vuelva la conexión, lo de la primera desaparece. La app había dicho "guardado en este celular". |
| Evidencia concreta | `06_celular.txt` §3: `pestaña 1 cargó t1, pestaña 2 cargó t2 → cola guardada en el celular: ["set:t2"]` · `se cierran las dos y se vuelve a abrir con wifi → en el servidor: t2 → la cirugía t1 SE PERDIÓ sin aviso`. |
| Archivo y ubicación | `public/shim.js:59` (lee una vez), `:150-151` (`pend.push(o); put(LS_PEND, pend)`), `:107`, `:133`. |
| Pasos para reproducir | `./up.sh --nueva a2_dat_cel && SOLO=3 DB=a2_dat_cel node t06_celular.js` |
| Resultado esperado | Las dos pestañas comparten la misma cola; no se pierde nada. |
| Resultado observado | Se pierde la carga de una pestaña. |
| Impacto operativo | Una cirugía, un ingreso o un pago cargados sin conexión que nunca llegan. |
| Impacto económico | Consumos no facturados al médico o pagos no registrados. |
| Solución propuesta | Antes de cada guardado, volver a leer la cola del almacenamiento y unir por la clave `k`; o mejor, mover la cola a IndexedDB con una fila por registro; y escuchar el evento `storage` para refrescar la cola en memoria. Alternativa simple: usar `navigator.locks` para que solo una pestaña escriba. |
| Complejidad (horas) | 3 a 5 h |
| Verificación de la corrección | `t06` §3 debe terminar con `t1,t2` en el servidor. |
| Estado vs auditoría anterior | Nuevo (el defecto existía; no se había probado). |

### DAT2-05 — Si se pierde una respuesta del servidor, el celular dice "No se guardó" de una cirugía que sí se guardó
| Campo | Valor |
|---|---|
| Identificador | DAT2-05 |
| Agente | Integridad de datos (9) |
| Módulo | Cola sin conexión (`shim.js`) y `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media con wifi inestable: basta crear un registro y cambiarlo antes de que salga (por ejemplo cargar la cirugía y enseguida lo usado, sin conexión) y que se corte la respuesta. |
| Descripción | El servidor ahora rechaza un `set` sobre un registro existente si no es idéntico (409). Cuando el celular manda [alta, cambio] y no recibe la respuesta, reenvía. El alta ya no es idéntica a lo guardado (porque el cambio se aplicó) y da 409. El celular aparta el alta como "No se guardó: una cirugía… otra persona lo cambió antes… Cargalo de nuevo si hace falta". El registro está guardado y completo. Quien siga la indicación lo carga dos veces. |
| Evidencia concreta | `06_celular.txt` §2: `en el servidor: {"t": "cx", … "items": [[1, 2]], "estado": "consumo…` · `apartados como 'no se guardó': ["409 set:r1"]` · `al tocar: No se guardó: una cirugía del 10/12/2026 (otra persona lo cambió antes: revisalo). Cargalo de nuevo si hace falta…`. `03_relaciones.txt` §12: `1er envío: 200 2º envío idéntico: 409`. |
| Archivo y ubicación | `server.js:460-464`; `public/shim.js:124`, `:104-109`. |
| Pasos para reproducir | `SOLO=2 DB=a2_dat_cel node t06_celular.js` |
| Resultado esperado | El reenvío de algo ya guardado se reconoce y no genera aviso. |
| Resultado observado | Aviso falso de pérdida. |
| Impacto operativo | Cirugías o ingresos duplicados; desconfianza en los avisos. |
| Impacto económico | Consumo y cobro al médico duplicados si nadie lo nota. |
| Solución propuesta | Guardar en el servidor la clave `k` de cada operación aplicada (una tabla chica o una columna en `doc_history`) y responder "hecho" si llega de nuevo. Alternativa: en un `set` con 409, comparar contra la primera versión del historial (`op` set/create) y, si es igual, darlo por hecho. |
| Complejidad (horas) | 3 a 4 h |
| Verificación de la corrección | `t06` §2 debe terminar con `apartados: []`. |
| Estado vs auditoría anterior | Regresión (aparece con la regla "set sobre existente = 409" del PR 47). |

### DAT2-06 — Aun con la validación en "rechazar", pasan 44 de 62 registros inválidos
| Campo | Valor |
|---|---|
| Identificador | DAT2-06 |
| Agente | Integridad de datos (9) |
| Módulo | `validar.js` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Las reglas cubren 13 tipos y solo formato básico. No tienen reglas: `cierre`, `prov`, `oc`, `cxc`, `sueliq`, `modpr`, `libro` (psicotrópicos), `min`, `vencd`, `mficha`, `malias`, la colección `kits`, ni los registros sin tipo o con tipo desconocido. No se controla que exista el producto, la factura o el médico. No hay topes: acepta cantidad 1e300 y monto 1e18. Acepta la fecha 2026-02-31 y los años 1900 y 2999. Un `update` sobre un id que no existe crea un registro y saltea los campos obligatorios. |
| Evidencia concreta | `02_validacion_rechazar.txt`: `ACEPTADOS: 44 RECHAZADOS: 18 de 62`. Guardados, entre otros: `cx fecha 2026-02-31 (no existe)`, `ing cantidad 1e300`, `ing producto inexistente 999999`, `pago de factura inexistente`, `pago monto 1e18`, `cierre con totales basura`, `prov CUIT inválido`, `libro (psicotrópicos) vacío`, `modpr precio negativo`, `tipo desconocido 'zzz'`, `update sobre id inexistente (crea a medias)` · `registros t=ing sin cantidad numérica guardados: 1`. |
| Archivo y ubicación | `validar.js:12` (`fecha`), `:15-29` (tabla `R`), `:34` (`if (!reglas) return []`), `:37` (`!completo`); `server.js:486`, `:504-506`. |
| Pasos para reproducir | `./up.sh --nueva a2_dat_rech VALIDACION=rechazar && DB=a2_dat_rech node t02_validacion.js rechazar` |
| Resultado esperado | Lista cerrada de tipos; reglas para todos los que mueven plata, stock o medicamentos controlados; referencias que existan; topes razonables; `update` solo sobre registros existentes. |
| Resultado observado | 44 inválidos guardados. |
| Impacto operativo | Cierres, padrón, precios de módulos y libro de psicotrópicos pueden recibir cualquier contenido. |
| Impacto económico | Un precio de módulo negativo o un cierre con totales de texto alteran liquidaciones. |
| Solución propuesta | 1) `update` sobre id inexistente → 404. 2) Rechazar tipo ausente o fuera de lista. 3) Agregar reglas a los tipos faltantes (CUIT con dígito verificador, período del cierre, precios > 0). 4) Fecha real (comparar ida y vuelta) y dentro de un rango (2024 a hoy + 1 año). 5) Topes de cantidad y monto. 6) Validar referencias dentro de la misma transacción. |
| Complejidad (horas) | 8 a 12 h |
| Verificación de la corrección | `t02_validacion.js rechazar` debe rechazar los 62. |
| Estado vs auditoría anterior | Sigue (DAT-05 y DAT-15). |

### DAT2-07 — Con `update` se puede reescribir cualquier campo de cualquier registro, incluso el autor, la hora y los registros anulados
| Campo | Valor |
|---|---|
| Identificador | DAT2-07 |
| Agente | Integridad de datos (9) |
| Módulo | `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | El servidor ya no deja reemplazar un registro con `set`, pero `update` permite cambiar todos sus campos uno por uno: monto, fecha, destinatario, `por` (autor) y `ts` (hora). También permite cambiar el monto de un registro ya anulado y modificar una cirugía cargada por otra persona. La firma `por` solo se corrige en `set`: con `create` o `update` una circulante puede firmar como "Juan". Atenuante: el historial guarda el usuario real, la IP y el valor anterior. |
| Evidencia concreta | `03_relaciones.txt` §10: `update de TODOS los campos …: 200 → {"t": "egr", "ts": "2020-01-01T00:00:00Z", "por": "Fantasma", "fecha": "2020-01-01", "medio": "Otro", "monto": 9, "aquien": "Yo"}` · `circulante cambia una cirugía cargada por OTRA persona (jefa): 200 → 200`. §9: `cambiar el MONTO de un registro ya anulado: 200`. `07_historial_lotes.txt` §B: `alta con op 'create' firmada como 'Juan' por una circulante → 'por' guardado: Juan`. |
| Archivo y ubicación | `server.js:440` (firma solo en `set`), `:465-471` (solo mira `anul`), `:504-506`. |
| Pasos para reproducir | `node t03_relaciones.js` (secciones 9 y 10); `node t07_historial_lotes.js` (sección B). |
| Resultado esperado | Campos de identidad (`t`, `por`, `ts`) inmutables; registros anulados congelados; cambios de plata solo por quien tiene permiso y con motivo. |
| Resultado observado | Todo es editable por `update`. |
| Impacto operativo | En pantalla un registro puede mostrar un autor y una fecha que no son los reales. Hay que ir al historial (que no tiene pantalla) para saberlo. |
| Impacto económico | Un egreso o un cobro pueden cambiar de monto y de fecha sin dejar marca visible. |
| Solución propuesta | En el servidor: forzar `por` en `create` y quitarlo de los `update`; rechazar `update` sobre registros anulados (salvo campos técnicos); lista de campos editables por tipo; guardar `srv_ts` (hora del servidor) en cada registro. |
| Complejidad (horas) | 5 a 8 h |
| Verificación de la corrección | `t03` §9 y §10 deben dar 403 o 409. |
| Estado vs auditoría anterior | Sigue (DAT-06, parcial). |

### DAT2-08 — El servidor acepta registros huérfanos y duplicados de negocio; las relaciones siguen siendo por nombre
| Campo | Valor |
|---|---|
| Identificador | DAT2-08 |
| Agente | Integridad de datos (9) |
| Módulo | Proveedores, compras, médicos |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (una versión vieja de la app, dos celulares a la vez, o la API). |
| Descripción | Los controles agregados ("no se anula una factura con pagos", "factura repetida pide confirmar", "pago mayor pide confirmar") están solo en la pantalla. El servidor acepta: anular una factura que tiene un pago; un pago de una factura que no existe; tres pagos de $ 5.000,00 sobre una factura de $ 5.000,00; la misma factura dos veces; un ingreso contra una orden anulada y marcar "recibida" esa orden; anular un proveedor del padrón con facturas vivas; tres proveedores con el mismo CUIT; alias de médicos circulares (A→B, B→A, A→A); un cargo a "dr. prueba  a" (nombre mal escrito); la misma cirugía dos veces. |
| Evidencia concreta | `03_relaciones.txt`: §1 `ANULAR la factura que ya tiene un pago: 200` · `pagos vivos que apuntan a facturas anuladas o inexistentes: 1`; §3 `200 / 200`; §4 `pago 1 200, pago 2 200, pago 3 200`; §5 `marcar recibida la OC anulada: 200`; §6 `dos proveedores con el mismo CUIT: 200 / 200`; §7 `A→B: 200 B→A: 200 A→A: 200`; §13 `200 / 200`; §14 `200`. |
| Archivo y ubicación | `server.js:451-510` (ninguna consulta de referencias); `validar.js` (sin reglas de relación); `server.js:755-757` (alias: 6 vueltas fijas, no detecta ciclos). |
| Pasos para reproducir | `node t03_relaciones.js` |
| Resultado esperado | El servidor rechaza lo que rompe una relación, o lo deja pasar solo con una confirmación explícita registrada. |
| Resultado observado | Todo aceptado. |
| Impacto operativo | Deudas con proveedores y saldos de médicos que dependen de registros colgados. Un alias circular hace que dos médicos vean la cuenta del otro en el portal. |
| Impacto económico | Pagos duplicados a proveedores; facturas contadas dos veces; cargos que no llegan al médico. |
| Solución propuesta | En la misma transacción de escritura: verificar que la factura del pago exista y esté viva; impedir anular una factura con pagos vivos; unicidad de (proveedor, número) y de CUIT en el padrón (índices únicos parciales sobre `data`); rechazar alias que formen ciclo; referenciar médico y proveedor por id. Reporte nocturno de huérfanos (las consultas están en `t03` y `t05`). |
| Complejidad (horas) | 10 a 14 h |
| Verificación de la corrección | `t03` §1 a §7 deben dar 409. |
| Estado vs auditoría anterior | Sigue (DAT-11 y DAT-14). |

### DAT2-09 — Cierres de semana: pueden quedar dos cierres vivos del mismo período y un cierre guardado se puede modificar
| Campo | Valor |
|---|---|
| Identificador | DAT2-09 |
| Agente | Integridad de datos (9) |
| Módulo | Liquidación a médicos (`t:"cierre"`) |
| Tipo | Error comprobado (por API); el efecto en pantalla es deducido del código |
| Gravedad | P2 medio |
| Probabilidad | Baja hoy (Administración es una sola persona). Media si cierran dos personas o si la misma persona toca desde dos equipos. |
| Descripción | Cada cierre se guarda con un identificador al azar. Nada impide dos cierres del mismo período. La app muestra el más nuevo según la hora del celular (`cierreDe`). Si se "reabre", se anula ese y el otro queda vivo: la semana sigue cerrada, con otros totales. Además, un cierre ya guardado admite `update` de sus totales, y `cierre` no tiene reglas de validación. Una cirugía de una semana cerrada se puede cambiar en el servidor (la app lo presenta después como "ajuste": eso es por diseño). |
| Evidencia concreta | `04_concurrencia.txt` §6: `respuestas: { '200': 2 } | cierres vivos de la semana 2026-11-30: 2`. `03_relaciones.txt` §8: `SEGUNDO cierre de la misma semana …: 200` · `modificar el cierre ya guardado (update de totales): 200 → {… "tot": {"Dr. Prueba A": 1} …}`. |
| Archivo y ubicación | `public/app.html:1974` (`addDoc("mov",{t:"cierre",…})`), `:1097-1098` (`cierres`, `cierreDe`), `:337-338` (`newId`); `validar.js` (sin regla `cierre`). |
| Pasos para reproducir | `node t04_concurrencia.js` (sección 6); `node t03_relaciones.js` (sección 8). |
| Resultado esperado | Un solo cierre vivo por período; un cierre guardado no cambia (solo se anula con motivo). |
| Resultado observado | Dos cierres vivos; totales editables. |
| Impacto operativo | Liquidaciones que cambian según qué cierre tome la pantalla; "reabrir" que no reabre. |
| Impacto económico | Se le puede informar a un médico un total y después otro para la misma semana. |
| Solución propuesta | Identificador fijo `cierre-<tipo>-<período>-<n>` con op `create`, o un índice único parcial en la base: `CREATE UNIQUE INDEX ON docs ((data->>'tipo'),(data->>'per')) WHERE data->>'t'='cierre' AND data->'anul' IS NULL`. Rechazar `update` sobre un cierre salvo la anulación. |
| Complejidad (horas) | 2 a 3 h |
| Verificación de la corrección | `t04` §6 debe dar un 200 y un 409, y "cierres vivos: 1". |
| Estado vs auditoría anterior | Nuevo (función del PR 52). |

### DAT2-10 — El control de escrituras simultáneas depende de lo que declare el celular; y dos cargas distintas de una lista vacía se suman
| Campo | Valor |
|---|---|
| Identificador | DAT2-10 |
| Agente | Integridad de datos (9) |
| Módulo | `/api/write` (campo `prev`) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja a media |
| Descripción | El servidor compara lo que el celular dice que veía (`prev`) con lo guardado. Si el pedido no trae `prev` (una versión vieja de la app que quedó abierta, o la API), el último pisa al anterior sin aviso. No hay número de versión por registro. Aparte, cuando una lista empieza vacía (`[]`) y dos celulares la cargan con contenido distinto, el servidor lo interpreta como dos "agregados" y los une: el insumo queda dos veces. Lo que funciona bien: dos celulares que cierran la misma cirugía con devoluciones distintas (uno recibe 409) y dos agregados al historial `camb` (quedan los dos). |
| Evidencia concreta | `04_concurrencia.txt` §1: `respuestas: { '200': 2 } → queda [[2,9]] (uno de los dos se perdió sin aviso)`. §2b: `respuestas: { '200': 2 } → queda [[1,5],[1,4],[2,1]] (el insumo 1 queda consumido 9 veces: 5 + 4)`. §2: `{ '200': 1, '409': 1 } | Otra persona cambió este registro antes (dev)`. §3: `queda [{"n":0},{"n":"A"},{"n":"B"}]`. |
| Archivo y ubicación | `server.js:472-483` (solo si viene `o.prev`; regla del prefijo en `:479-480`). |
| Pasos para reproducir | `node t04_concurrencia.js` (secciones 1 a 4). |
| Resultado esperado | Todo `update` se controla contra una versión del registro que pone el servidor. |
| Resultado observado | Sin `prev` no hay control; con lista vacía, suma. |
| Impacto operativo | Lo usado en una cirugía puede quedar duplicado o perder la carga de una circulante. |
| Impacto económico | Stock descontado de más y cargos al médico de más, o de menos. |
| Solución propuesta | Devolver `seq` de cada registro en `/api/docs` y exigir en cada `update` el `seq` que vio el celular (409 si cambió). Limitar la unión automática de listas a los campos de historial (`camb`, `comp`), no a `items`, `ent` ni `dev`. Rechazar `update` sin control cuando la clave común esté apagada. |
| Complejidad (horas) | 4 a 6 h |
| Verificación de la corrección | `t04` §1 y §2b deben dar un 200 y un 409. |
| Estado vs auditoría anterior | Nuevo (mecanismo del PR 48). El pisado sin aviso viene de DAT-06. |

### DAT2-11 — "Enviar a Xubio" puede mandar dos veces la misma factura, lo puede usar cualquier perfil y no deja registro de quién fue
| Campo | Valor |
|---|---|
| Identificador | DAT2-11 |
| Agente | Integridad de datos (9) |
| Módulo | `/api/xubio/factura` |
| Tipo | Error comprobado (contra un Xubio falso local) |
| Gravedad | P2 medio |
| Probabilidad | Media: doble toque con red lenta (la llamada a Xubio tarda), o dos personas a la vez. |
| Descripción | El servidor mira si la factura ya se mandó, llama a Xubio y recién después guarda la marca. Entre el control y la marca no hay candado: dos pedidos casi simultáneos pasan los dos. Si el servidor se cae después de que Xubio aceptó y antes de guardar la marca, tampoco queda registro y un reintento duplica. Además: no hay control de perfil (un usuario "circ2", que solo carga cirugías, pudo enviar), el nombre de quien envía (`por`) lo manda el navegador, y la fila del historial queda sin usuario ni IP. Anular la factura después no avisa nada a Xubio. No pude verificar si el Xubio real rechaza el repetido. |
| Evidencia concreta | `08_xubio_doble.txt`: `respuestas: 200 y 200 | comprobantes que recibió Xubio (falso): 2 [ 'fq-x…', 'fq-x…' ] | registros t:xubio vivos: 2` · `envío hecho por un usuario de perfil circ2 … declarando por=Juan: 200 … → registro: por=Juan | historial: usuario=(vacío) ip=(vacío)`. |
| Archivo y ubicación | `server.js:574-593` (control en `:581`, envío en `:584`, guardado en `:587-590`, historial sin usuario en `:591`, `por` del cuerpo en `:576`). |
| Pasos para reproducir | `node t08_xubio_doble.js` (levanta solo el Xubio falso y la app). |
| Resultado esperado | Una factura se manda una sola vez; queda quién la mandó según la sesión. |
| Resultado observado | Dos comprobantes; autor declarado por el navegador. |
| Impacto operativo | Comprobantes duplicados en la contabilidad, que alguien tiene que detectar y anular a mano. |
| Impacto económico | Compras e IVA crédito fiscal duplicados en Xubio hasta que se corrija. |
| Solución propuesta | Antes de llamar a Xubio, reservar el envío en la base dentro de una transacción con el candado (`t:"xubio"`, `estado:"enviando"`, id fijo `xubio-<factura>` con `INSERT … ON CONFLICT DO NOTHING`); si no se pudo reservar, 409. Al volver, completar con el número. Exigir permiso `admin` o `caja`. Tomar `por` de la sesión. Guardar usuario e IP en el historial. |
| Complejidad (horas) | 3 a 4 h |
| Verificación de la corrección | `t08` debe dar "200 y 409" y un solo comprobante. |
| Estado vs auditoría anterior | Nuevo (función del PR 46). |

### DAT2-12 — Los flujos de varias escrituras no viajan juntos: un corte deja la operación a medias
| Campo | Valor |
|---|---|
| Identificador | DAT2-12 |
| Agente | Integridad de datos (9) |
| Módulo | Cola (`shim.js`), compras |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja a media (wifi inestable del quirófano). |
| Descripción | Cada lote que llega al servidor es todo o nada, y eso funciona: lo comprobé incluso matando el servidor en medio de un lote. Pero la app encola cada escritura por separado y el primer registro sale solo, de inmediato. Una operación de varios registros (armar una orden con sus faltantes, recibir mercadería) llega en dos o más pedidos. Si la conexión se corta entre ellos, el servidor queda con una parte. El resto espera en ese celular: si ese celular no vuelve, queda a medias para siempre. |
| Evidencia concreta | `06_celular.txt` §1: `4 escrituras del mismo toque → pedidos al servidor: 2 con [1,3] registros` · `se corta el wifi después del primer pedido → en el servidor: g1 | en la cola del celular: set:g2, set:g3`. En cambio `05_interrumpido.txt`: 4 `kill -9` a los 30, 120, 300 y 700 ms de un lote de 3.000 → `en docs: 0 | en historial: 0 | todo o nada: OK`. |
| Archivo y ubicación | `public/shim.js:150-153` (`pend.push(o); … flush()` por cada escritura), `:118`. |
| Pasos para reproducir | `SOLO=1 DB=a2_dat_cel node t06_celular.js` |
| Resultado esperado | Las escrituras de una misma acción viajan en un solo lote. |
| Resultado observado | Viajan separadas. |
| Impacto operativo | Órdenes sin renglones o faltantes que siguen "pendientes" aunque ya se pidieron. |
| Impacto económico | Pedidos duplicados a proveedores. |
| Solución propuesta | Demorar el envío al próximo ciclo (`setTimeout(flush, 0)` o `queueMicrotask`) para que todo lo encolado en un mismo toque salga junto; o agregar `db.batch()` y marcar el grupo para que el servidor lo trate como unidad. |
| Complejidad (horas) | 2 a 4 h |
| Verificación de la corrección | `t06` §1 debe mostrar `1 pedido con [4]`. |
| Estado vs auditoría anterior | Sigue (DAT-10). |

### DAT2-13 — Historial de cambios: mejoró mucho, pero tiene huecos, no tiene pantalla, crece sin límite y cualquiera puede llenarlo
| Campo | Valor |
|---|---|
| Identificador | DAT2-13 |
| Agente | Integridad de datos (9) |
| Módulo | `doc_history` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | **Lo que funciona:** cada escritura de `/api/write` deja usuario real, IP, hora del servidor, lo enviado y el valor anterior, en la misma transacción. Pude reconstruir un registro a una fecha solo con el historial. **Lo que falta:** (a) el envío a Xubio, el alta y la baja de accesos de médicos quedan sin usuario ni IP, y los cambios de usuarios sin IP; (b) el tablero de Dirección (`dir_log`) no guarda quién; (c) los intentos rechazados por el servidor (409, 403) no se anotan, salvo que el celular los informe después; (d) no hay pantalla ni exportación: solo se consulta con SQL; (e) no hay índice por registro ni por fecha; (f) crece sin límite y sin política de archivo: cada cambio guarda el registro entero dos veces; (g) `/api/rechazo` acepta de cualquier sesión hasta 90 KB por pedido, sin tope de cantidad; (h) el historial y las sesiones abiertas sobreviven a una restauración, pero el historial no está en la copia JSON. |
| Evidencia concreta | `07_historial_lotes.txt`: §B filas `create | usuario | ip | antes: NO`, `update | … | antes: sí`; §C `estado al momento T (esperado monto 2000, Efectivo): {"t": "egr", … "monto": 2000}`; §D `nuevo-codigo usuario=(vacío) ip=(vacío)` · `columnas de dir_log: id,k,v,at`; §B `intentos rechazados … anotados: 0`; §E `60 avisos de 88 KB: aceptados 60 en 314 ms | historial creció 5.5 MB`; §F `cirugía de 15 insumos con 20 cambios chicos → bytes en docs: 1396 | bytes en historial: 29786` · `índices de doc_history: doc_history_pkey`. |
| Archivo y ubicación | `server.js:508` (bien), `:591`, `:657`, `:662`, `:687` (sin usuario o IP), `:518-525` (`/api/rechazo`), `:631-643` (`dir_log`), `:65-67`. |
| Pasos para reproducir | `node t07_historial_lotes.js` |
| Resultado esperado | Toda modificación con autor, origen, antes y después; consultable por Dirección; con tamaño controlado. |
| Resultado observado | Lo descripto. |
| Impacto operativo | Ante una duda ("¿quién cambió este pago?") hay que pedirle a un técnico una consulta SQL. La base de 1 GB se puede llenar. |
| Impacto económico | Si el disco se llena, la app deja de guardar. Costo de un plan de base mayor. |
| Solución propuesta | Completar usuario e IP en las 4 inserciones que faltan; agregar quién en `dir_log`; anotar los rechazos en el servidor; índice `(col, id, hid)`; pantalla "Historial de este registro" para Dirección; tope de 20 avisos por hora en `/api/rechazo`; medir el tamaño cada mes y definir archivo a los 24 meses (respetando los plazos legales de conservación). |
| Complejidad (horas) | 8 a 12 h |
| Verificación de la corrección | `t07` §D sin "(vacío)"; §E con 429 después del tope. |
| Estado vs auditoría anterior | Sigue (DAT-06 y DAT-18, parciales). `/api/rechazo` es nuevo. |

### DAT2-14 — La "copia de seguridad completa en JSON" no es completa y no tiene cómo restaurarse
| Campo | Valor |
|---|---|
| Identificador | DAT2-14 |
| Agente | Integridad de datos (9) |
| Módulo | `/api/backup` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (si alguien confía en ella como único respaldo). |
| Descripción | El `README.md` la presenta como "copia de seguridad completa". Trae solo los registros y el tablero de Dirección. Faltan archivos, historial, usuarios y claves, sesiones, accesos de médicos, ajustes y secuencias. No hay botón en la app ni herramienta de restauración en el proyecto. Carga todo en memoria en una sola consulta. |
| Evidencia concreta | `11_backup_restauracion.txt` §7: `claves del JSON: exportado, docs, dir` · `herramienta de restauración del JSON en el proyecto: 0 archivos` · restaurada: `doc_history: (vacío)`, `blobs: (vacío)`, `usuarios: 7 · con clave 0`, `medicos: 0`, `doc_seq 4011` (origen 4251) · `facturas que apuntan a un archivo que ya no existe: 600 de 600` · `contenido de docs igual: SI`. |
| Archivo y ubicación | `server.js:720-727`; `README.md:9`. |
| Pasos para reproducir | `./t11_backup_restauracion.sh` (sección 7). |
| Resultado esperado | O es completa y restaurable, o se llama "exportación de registros". |
| Resultado observado | Parcial, sin restaurador, con nombre engañoso. |
| Impacto operativo | Quien restaure desde el JSON pierde comprobantes, historial y todos los accesos. |
| Impacto económico | El de perder los comprobantes que respaldan pagos. |
| Solución propuesta | Renombrarla "exportación de registros" en el README y en el nombre del archivo. Dejar `pg_dump` como único respaldo. Si se quiere mantener, incluir historial y un script de restauración probado. |
| Complejidad (horas) | 1 h (renombrar); 6 h (completarla). |
| Verificación de la corrección | El README ya no dice "completa"; o `t11` §7 da huellas iguales. |
| Estado vs auditoría anterior | Sigue (DAT-02, la parte del JSON). El acceso quedó corregido (pide Dirección). |

### DAT2-15 — La fecha y la hora de cada registro las pone el celular; el servidor no las controla ni muestra la suya
| Campo | Valor |
|---|---|
| Identificador | DAT2-15 |
| Agente | Integridad de datos (9) |
| Módulo | Todos (`ts`, `fecha`) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja a media (un celular con la fecha mal, o después de quedarse sin batería). |
| Descripción | La app arma `fecha` (día de la operación) y `ts` (hora) con el reloj del celular. El servidor los guarda tal cual. Su propia hora (`created_at`) existe en la base pero no viaja a la app. El orden de los cierres, de los alias y de varias pantallas depende de `ts`. Un registro con fecha de 2031 queda fuera de la caja del día y de la semana a liquidar. |
| Evidencia concreta | `06_celular.txt` §7: `fecha que puso la app: 2031-05-05 → guardado en el servidor: 2031-05-05 ts=2031-05-05 | hora real del servidor (created_at)=2026-12-14` · `avisos de validación por esa fecha: 0`. `02_validacion_rechazar.txt`: `200 GUARDADO hora 1999 y autor inventado`. |
| Archivo y ubicación | `public/app.html:338` (`ts:new Date().toISOString()`); `server.js:412-424` (no envía `created_at`); `validar.js:12`. |
| Pasos para reproducir | `SOLO=7 DB=a2_dat_cel node t06_celular.js` |
| Resultado esperado | El servidor agrega su hora a cada registro y avisa o rechaza si la del celular difiere en más de un día (salvo cargas atrasadas declaradas). |
| Resultado observado | Se guarda lo que diga el celular. |
| Impacto operativo | Movimientos de caja que "desaparecen" del día; cirugías que caen en otra semana de liquidación. |
| Impacto económico | Arqueos que no cierran; cobros a médicos que se demoran. |
| Solución propuesta | Agregar `srv` (hora del servidor) dentro de `data` al crear. Aviso de validación si `|ts − ahora| > 24 h` y el registro no es una carga atrasada. La app muestra un cartel si su reloj difiere del servidor (encabezado `Date` de cualquier respuesta). |
| Complejidad (horas) | 3 a 4 h |
| Verificación de la corrección | `t06` §7 debe mostrar un aviso de validación o un rechazo. |
| Estado vs auditoría anterior | Sigue (DAT-16, parcial). |

### DAT2-16 — Archivos (fotos y PDF): quedan huérfanos, los registros pueden apuntar a archivos que no existen y todo vive en un disco de 1 GB
| Campo | Valor |
|---|---|
| Identificador | DAT2-16 |
| Agente | Integridad de datos (9) |
| Módulo | `blobs`, `/api/blob` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (cada foto que se saca y cuyo formulario no se guarda deja un huérfano). |
| Descripción | La subida de un archivo es una sola operación y no queda a medias (lo comprobé con `kill -9`). Pero el archivo se sube antes de guardar el registro: si el registro nunca llega, el archivo queda sin dueño para siempre. No hay proceso que los detecte. A la inversa, el servidor acepta un registro que nombra un archivo inexistente. No hay clave foránea posible porque la referencia está dentro del JSON. La cuota nueva es por día y por persona (150 archivos o 300 MB), mientras el disco total es de 1 GB: tres días de cuota de una persona lo llenan. |
| Evidencia concreta | `05_interrumpido.txt`: §2 `archivos antes: 0 después: 0 (no queda medio archivo)`; §3 `registro que apunta a un archivo que NO existe: 200` · `archivos sin ningún registro que los nombre (huérfanos): 1 de 1` · `grep 'DELETE FROM blobs' → 0`. |
| Archivo y ubicación | `server.js:595-603`; `:240` (cuota); `render.yaml:35` (`diskSizeGB: 1`). |
| Pasos para reproducir | `node t05_interrumpido.js` |
| Resultado esperado | Reporte de huérfanos y de referencias rotas; alerta de espacio. |
| Resultado observado | Sin control. |
| Impacto operativo | Disco que se llena sin aviso; facturas cuya foto "no existe". |
| Impacto económico | Si el disco se llena, la base deja de aceptar escrituras: quirófano y caja sin sistema. |
| Solución propuesta | Reporte semanal con la consulta de `t05` (huérfanos de más de 7 días) y con `pg_database_size`; aviso al 70 % del disco; validar en `/api/write` que el archivo nombrado exista; a mediano plazo, mover los archivos a un almacenamiento de objetos. |
| Complejidad (horas) | 3 a 5 h (reporte y validación). |
| Verificación de la corrección | `t05` §3: el registro con archivo inexistente da 400. |
| Estado vs auditoría anterior | Sigue (DAT-13, parcial: se agregó la cuota). |

### DAT2-17 — Todos los saldos se calculan en cada navegador y no hay control de versión de la app
| Campo | Valor |
|---|---|
| Identificador | DAT2-17 |
| Agente | Integridad de datos (9) |
| Módulo | Cálculos derivados (stock, caja, cuentas, liquidaciones) |
| Tipo | Riesgo potencial (lectura de código; no reproducido con dos versiones reales) |
| Gravedad | P2 medio |
| Probabilidad | Media: cada despliegue cambia fórmulas, y una pestaña abierta no se actualiza sola. |
| Descripción | El servidor guarda hechos, no saldos. Stock, caja, deuda con proveedores, cuenta de cada médico y liquidaciones se recalculan en cada navegador con el código que ese navegador tenga cargado. El servicio en segundo plano trae la versión nueva solo al recargar. No hay número de versión en los pedidos ni aviso de "hay una versión nueva". Dos equipos con versiones distintas pueden mostrar saldos distintos con los mismos datos, y el más viejo puede escribir registros con el formato anterior (sin `prev`, por ejemplo: ver DAT2-10). Lo único "congelado" es el cierre de semana, y ese se puede editar (DAT2-09). |
| Evidencia concreta | Búsqueda en `public/app.html` de `SW_VER`, `controllerchange`, `updatefound`, "nueva versión": 0 resultados. `public/sw.js:17-31`: primero red, sin aviso de cambio. `server.js:341`: la versión solo se usa para el nombre de la caché. |
| Archivo y ubicación | `public/sw.js:9-31`; `server.js:341-342`; `public/app.html:2954`. |
| Pasos para reproducir | Abrir la app, desplegar una versión nueva, no recargar: la pestaña sigue con el código viejo sin aviso. |
| Resultado esperado | El servidor informa su versión en cada respuesta; la app avisa y se recarga cuando no tiene nada pendiente; el servidor puede rechazar escrituras de versiones demasiado viejas. |
| Resultado observado | Sin control de versión. |
| Impacto operativo | "A mí me da otro número" entre Administración y Dirección después de un despliegue. |
| Impacto económico | Liquidaciones emitidas con una fórmula vieja. |
| Solución propuesta | Encabezado `X-App-Version` en `/api/docs`; la app compara con la suya y muestra "Hay una versión nueva: tocá para actualizar" (o recarga sola si la cola está vacía). Enviar la versión en `/api/write` y anotarla en el historial. A mediano plazo, calcular en el servidor los saldos que se informan a terceros (liquidación, deuda). |
| Complejidad (horas) | 3 a 4 h (versión y aviso). |
| Verificación de la corrección | Prueba con Playwright: cambiar la versión del servidor y comprobar que la pestaña abierta avisa. |
| Estado vs auditoría anterior | Nuevo en este informe. |

### DAT2-18 — Si el almacenamiento chico del celular está lleno, la cola sin conexión no se guarda y la app dice que sí
| Campo | Valor |
|---|---|
| Identificador | DAT2-18 |
| Agente | Integridad de datos (9) |
| Módulo | Cola (`shim.js`) |
| Tipo | Error comprobado (en una condición forzada) |
| Gravedad | P3 bajo |
| Probabilidad | Baja: la copia grande ya no vive ahí; haría falta una cola de varios MB o que otro dato llene esos 5 MB. |
| Descripción | La copia de datos pasó a IndexedDB, pero la cola pendiente y los apartados siguen en `localStorage`. Si la escritura falla, nadie mira el resultado. La app muestra "guardados en este celular" y el registro vive solo en memoria: al cerrar se pierde. Detalle aparte: al abrir sin conexión con datos en la copia, el encabezado queda en "Conectando…" en vez de "Sin conexión · mostrando lo último". Riesgo no reproducido: iOS puede borrar los datos de un sitio no instalado que pasa días sin uso, y con ellos la cola. |
| Evidencia concreta | `06_celular.txt` §4: `franja: Sin conexión · 1 registro(s) guardados en este celular. Se envían solos al volver el wifi. | cola guardada en el celular: []` · `se cierra y se reabre con wifi → en el servidor: 0`. §5: `"Conectando…"`. |
| Archivo y ubicación | `public/shim.js:11` (`put` devuelve falso), `:151` (no se mira), `:186` (texto del encabezado). |
| Pasos para reproducir | `SOLO=4 DB=a2_dat_cel node t06_celular.js` |
| Resultado esperado | Si no se pudo guardar la cola, aviso rojo: "No cierres la app hasta tener wifi". |
| Resultado observado | Mensaje tranquilizador y pérdida al cerrar. |
| Impacto operativo | Una carga sin conexión que se pierde. |
| Impacto económico | Bajo. |
| Solución propuesta | Mover cola y apartados a IndexedDB (ya está el código para la copia). Revisar el resultado de cada guardado y avisar. Pedir almacenamiento persistente con `navigator.storage.persist()`. |
| Complejidad (horas) | 2 a 3 h |
| Verificación de la corrección | `t06` §4 debe terminar con 1 en el servidor o con un aviso visible. |
| Estado vs auditoría anterior | Sigue (resto de DAT-01). |

### DAT2-19 — La base no tiene ninguna restricción propia, las migraciones no llevan versión y volver a una versión vieja del servidor desarma las protecciones
| Campo | Valor |
|---|---|
| Identificador | DAT2-19 |
| Agente | Integridad de datos (9) |
| Módulo | Esquema de Postgres, migraciones |
| Tipo | Recomendación de mejora (la marcha atrás está comprobada) |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | Las 10 tablas tienen solo clave primaria: 0 claves foráneas, 0 restricciones de valor, 0 índices únicos de negocio, 0 disparadores. `sesiones.nombre` no referencia a `usuarios`. `docs` no tiene índice por tipo (`data->>'t'`), que usan el portal, Xubio y el mail. Toda la integridad depende del código de `server.js`. Las migraciones al arrancar son idempotentes y no dañan datos (bien), pero no hay número de versión del esquema ni revisión de los datos viejos: los registros inválidos anteriores siguen vivos. Si por un problema se vuelve a desplegar una versión anterior del servidor, esa versión arranca sin quejarse y no aplica ninguna protección. Detalles menores: un lote rechazado quema un número de orden de compra (quedan huecos); el borrado de accesos de médicos y de sesiones es físico. |
| Evidencia concreta | `01_esquema.txt`: solo `*_pkey`; consulta de restricciones `c`, `f`, `u` en el esquema `public` → 0. `09_migraciones.txt`: `datos previos intactos (md5 de docs igual): SI` · `contador de OC tras migrar (esperado 57…): 57|t` · `esquema idéntico tras 2 arranques más: SI` · `registros viejos inválidos que siguen vivos …: 2` · `¿Hay tabla o número de versión del esquema?: 0` · `escritura con el servidor viejo sobre el esquema nuevo: 200 → viejo-oc1 queda: {}`. `04_concurrencia.txt` §5: `contador de OC antes 66 después 67 (el número se quemó…)`. |
| Archivo y ubicación | `server.js:54-93` (`migrate`), `:23` (`sigOc`), `:656`. |
| Pasos para reproducir | `./t09_migraciones.sh` |
| Resultado esperado | Las reglas más importantes viven también en la base; el esquema tiene versión; un servidor viejo se niega a arrancar sobre un esquema más nuevo. |
| Resultado observado | Sin restricciones ni versión. |
| Impacto operativo | Un arreglo manual por SQL o una marcha atrás pueden romper datos sin que nada lo frene. |
| Impacto económico | Indirecto. |
| Solución propuesta | Tabla `ajustes` con `esquema = N`; el servidor se niega a arrancar si N es mayor que el que conoce. Índices únicos parciales (cierre vivo por período, CUIT del padrón, proveedor + número de factura). `CHECK (jsonb_typeof(data) = 'object')`. Índice `((data->>'t'))`. Clave foránea `sesiones.nombre → usuarios.nombre`. Reporte único de datos viejos inválidos antes de encender `VALIDACION=rechazar`. |
| Complejidad (horas) | 4 a 6 h |
| Verificación de la corrección | `t09` §6: el servidor viejo debe negarse a arrancar. |
| Estado vs auditoría anterior | Sigue (DAT-17 y DAT-18). |

## Otras verificaciones (sin hallazgo)

- **Lote todo o nada.** Un registro malo en un lote de `/api/write` o de `/m/api/write` anula todo el lote y no deja historial (`07_…txt` §A). Detalle: la respuesta de error no dice cuál registro falló; el celular lo averigua reenviando de a uno.
- **Operación interrumpida.** Cuatro `kill -9` dentro de un lote de 3.000 registros: siempre 0 guardados, 0 en historial y 0 candados colgados (`05_…txt`).
- **Candado de escritura.** Serializa todas las escrituras de la app (`/api/write`, portal del médico y Xubio). Con 40 lotes simultáneos, la secuencia quedó en 40 bloques contiguos. Costo: 318 ms para 1.000 registros.
- **Numeración de órdenes.** Siempre única, aunque 30 celulares pidan el mismo número.
- **Anulación irreversible.** Quitar una anulación da 409; `set` sobre un registro existente da 409; `create` sobre un id existente no pisa.
- **Portal del médico.** El servidor pone autor y hora, y rechaza el lote si un renglón es de otro médico.
- **Migraciones.** De la versión del 12/12 a la actual sin pérdida; el archivo SVG viejo sigue en la base pero ya se sirve como descarga.
- **Identificadores del celular.** `newId()` combina milisegundos y 5 caracteres al azar (60 millones de combinaciones por milisegundo). Si hubiera choque, el servidor contesta 409 y no pisa.

## Nota propuesta para la dimensión "Integridad de datos": **8 / 15**

| Aspecto | Peso | Nota | Motivo |
|---|---|---|---|
| Durabilidad y transacciones en el servidor | 3 | 3 | Lotes todo o nada, candado, secuencia sin huecos, resistencia a `kill -9`: todo comprobado. |
| Sincronización y copia local del celular | 3 | 2 | Los dos P0 anteriores están corregidos. Quedan la cola en `localStorage`, las dos pestañas y el aviso falso. |
| Validación y relaciones | 3 | 1 | La validación existe pero no rechaza; sin referencias; huérfanos y duplicados aceptados. |
| Historial y trazabilidad | 2 | 1,5 | Usuario, IP y valor anterior en la vía principal. Faltan vías secundarias, pantalla y control de tamaño. |
| Backups y restauración | 3 | 1 | El mecanismo funciona (probado acá). Sin evidencia en producción, una copia, sin cifrar, sin alerta, instructivo incompleto. |
| Esquema y migraciones | 1 | 0,5 | Migraciones idempotentes; sin restricciones ni versión. |
| **Total** | **15** | **9 → 8** | Bajo un punto porque el respaldo de producción, que era bloqueante, sigue sin poder demostrarse. |

La auditoría anterior dio 38/100 a esta dimensión (equivale a 5,7 sobre 15). La mejora es real y medible.

## Bloqueos para salir a producción

- **No hay ningún P0 reproducido en mi área.** Los dos anteriores (DAT-01 y DAT-02) ya no se reproducen como pérdida de datos.
- **DAT2-01 BLOQUEA como condición de proceso**, no de código: hasta que alguien restaure una copia real de producción y lo deje escrito, el bloqueante C-04 ("sin backup probado") no se puede dar por cerrado. Es 1 a 2 horas de trabajo.
- **Recomiendo no salir sin DAT2-02 documentado** (parar la app al restaurar): es media hora de escribir el instructivo y evita perder datos el peor día.
- **DAT2-03** no bloquea, pero mientras la validación esté en "registrar" y la clave común encendida, el servidor acepta cualquier dato. Encenderla es una variable de entorno, después de revisar los avisos acumulados.

## Recomendaciones (en orden)

1. **Esta semana (unas 8 h):** prueba real de restauración (DAT2-01); instructivo de restauración con parada de la app y salto de secuencia (DAT2-02); revisar los avisos de validación y encender `VALIDACION=rechazar` (DAT2-03); renombrar la copia JSON (DAT2-14).
2. **Antes de apagar la clave común (unas 20 h):** cola compartida entre pestañas y en IndexedDB (DAT2-04, DAT2-18); reconocimiento de reenvíos por clave `k` (DAT2-05); envío en un solo lote (DAT2-12); reserva previa en Xubio (DAT2-11); cierre único por período (DAT2-09).
3. **Etapa siguiente (unas 40 h):** reglas para todos los tipos y referencias (DAT2-06, DAT2-08); campos inmutables y versión por registro (DAT2-07, DAT2-10); hora del servidor (DAT2-15); historial completo con pantalla (DAT2-13); control de archivos y de espacio (DAT2-16); versión de la app (DAT2-17); restricciones en la base (DAT2-19).
4. **Control nocturno automático** (un reporte por mail a Dirección si algo da distinto de cero): pagos sin factura viva, facturas repetidas, cierres dobles, ingresos sin cantidad numérica, archivos huérfanos, tamaño de la base, avisos de validación del día, edad de la última copia. Las consultas ya están escritas en `t03_relaciones.js`, `t05_interrumpido.js` y `huella.sh`.

## Para la revisión cruzada (visto al pasar, de otras especialidades)

- **Seguridad:** `/api/xubio/factura` no controla el perfil (un "circ2" envió una factura) y toma el autor del navegador (`08_xubio_doble.txt`). `/api/rechazo` no tiene tope. La firma `por` no se fuerza en `create` ni en `update`.
- **Seguridad / datos personales:** `server.js:50` tiene nombres y apellidos reales del personal dentro del código. Las copias `.dump` sin cifrar contienen datos de pacientes (Ley 25.326).
- **Integraciones / finanzas:** `xubio.js:107` manda `cotizacion: 1` siempre, también para facturas en dólares.
- **UX:** al abrir sin conexión el encabezado dice "Conectando…" indefinidamente. No existe pantalla para ver los registros apartados ni los avisos de validación.
- **Rendimiento:** la copia local se reescribe entera en IndexedDB en cada cambio (62 MB en la prueba). El candado serializa todas las escrituras: un lote lento frena a todos.
- **Testing:** la batería `pruebas/` no cubre backup ni restauración, dos pestañas, ni respuesta perdida.
