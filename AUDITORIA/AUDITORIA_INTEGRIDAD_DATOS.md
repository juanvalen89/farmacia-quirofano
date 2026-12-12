# Auditoría de integridad de datos — Farmacia de Quirófano

Agente 9 (datos) · 2026-12-12 · repo `/home/user/farmacia-quirofano` en el commit 297cc43 (main, PR #37 mergeado) · entorno aislado (base `audit_datos` en 127.0.0.1:5433, server en el puerto 4009, datos sintéticos)

## Resumen para directores

- **Los datos se guardan bien en el servidor, pero los celulares pueden dejar de ver una parte sin avisar.** Encontré tres caminos comprobados: (1) cuando la copia del celular pasa de ~5 MB, que va a pasar con el uso normal, después de recargar la app muestra solo los registros nuevos y "olvida" el resto (en la prueba mostró 18 movimientos de 4.038); (2) si dos personas guardan casi al mismo tiempo, un celular puede no recibir nunca uno de esos registros; (3) después de restaurar una copia de seguridad, los celulares no ven lo que se carga de ahí en adelante. Esa vista parcial se usa para calcular el stock, la caja y las cuentas de los médicos.
- **Hoy no hay una copia de seguridad automática probada.** La copia en JSON de `/api/backup` no incluye las fotos de facturas, el historial de cambios ni los accesos de médicos, no tiene botón en la app y no hay con qué restaurarla. El backup diario a la Mac (PR #38) es completo y lo restauré bien en una base de prueba, pero todavía no está mergeado, deja una sola copia en una sola máquina y sin cifrar.
- **El servidor acepta cualquier cosa.** Aceptó un ingreso sin cantidad, otro con cantidad "muchas" y fechas imposibles. Un solo ingreso sin cantidad deja el stock de ese producto en "NaN" (no es un número) y el producto sale de las alertas de faltante.
- **"Nada se borra" no está garantizado por el servidor.** Cualquier escritura puede reemplazar un registro entero, vaciarlo o sacarle la anulación. El historial guarda solo el valor nuevo, no quién hizo el cambio.
- Si un registro tiene un error, la cola del celular puede descartar otro registro que estaba bien, o quedarse trabada diciendo "Sin conexión".
- Lo urgente es barato: activar y probar el backup (estrategia 3-2-1 por menos de US$ 5 por mes), corregir cómo el celular guarda su copia y ordenar la lectura por secuencia. Son unas 25 a 35 horas de trabajo en total.

## Alcance y método

Leí `server.js` completo (488 líneas), `public/shim.js` completo (130 líneas), las partes de datos de `public/app.html` (alta y modificación de registros, numeración de OC, faltantes automáticos, cálculo de stock, anulaciones, alias de médicos y fotos), `render.yaml`, `README.md` y los 4 archivos del PR #38 (`git show e16d1de:scripts/backup-mac/*`, solo lectura). También revisé la auditoría previa (`/mnt/project-files/auditoria-ux/findings/*.md`).

Ejecuté estos scripts. Todos están en `/home/user/audit/work/datos/`:

| Script | Qué prueba |
|---|---|
| `t1_validacion.js` | Registros inválidos mandados por `/api/write`, update sobre un id que no existe, texto con NUL, body que no es JSON |
| `t2_ui.js` | Efecto de esos registros en la app (Playwright): stock calculado |
| `t3_seq.js`, `t4_seq_api.js`, `t4b_seq_api_simple.js` | Lectura por `seq` con transacciones que confirman fuera de orden |
| `t5_lote.js` | Rollback de un lote con una operación inválida en el medio, lote de más de 2 MB |
| `t6_shim_lote.js` | Cómo maneja `shim.js` ese rechazo (Playwright) |
| `t7_interrumpido.js` | Corte de red a mitad de "armar OC", caída y reinicio del server, respuesta perdida con reenvío, `set` de un faltante automático desde un celular atrasado |
| `t8_update.js` | `update` que saca la anulación, `set {}`, contenido de `doc_history`, dos ediciones simultáneas |
| `t9_seq_restore.js` | Uso de la app sobre las bases restauradas y retroceso de la secuencia |
| `t10_quota.js`, `t10b.js`, `t11_size.js` | Límite de `localStorage`: copia local que no se guarda y `seq` que sí avanza |
| `t12_nombres.js` | Relación cargo→médico por nombre en el portal, alias y `anul:null` |
| `t13_veneno.js` | Un registro que da error 500 traba la cola (Playwright) |
| `restaurar_json.js` | Restaurador del JSON de `/api/backup`, escrito por mí porque el proyecto no tiene uno |

Además hice backup y restauración reales:

- `pg_dump --format=custom --no-owner --no-privileges` (los mismos parámetros que `backup.sh` del PR #38) → `pg_restore` en una base nueva `audit_datos_restore`. Comparé conteos y md5 de las 5 tablas y levanté la app sobre la base restaurada.
- `GET /api/backup` con y sin la cookie de Dirección → `restaurar_json.js` en `audit_datos_restore_json`. Comparé conteos y md5 del contenido de `docs`.

## Cobertura

**Lo que audité:** el modelo de almacenamiento (docs jsonb, doc_history, dir_log, medicos, blobs), la validación de `/api/write` y `/m/api/write`, la semántica de set y update, las transacciones, la paginación por `seq`, la concurrencia, la cola sin conexión, las operaciones interrumpidas, las relaciones implícitas, los duplicados, las migraciones, `/api/backup`, el PR #38, y la restauración con las dos vías.

**Lo que NO pude auditar:**
- Datos ni volumen reales de producción. Prohibido por el brief, así que no sé cuántos registros hay hoy ni cuánto falta para el límite de DAT-01.
- La configuración real de Render: si el plan de Postgres tiene backups o recuperación a un momento dado (PITR) activos, qué versión de Postgres usa y cuánto disco ocupa.
- Safari en iPhone. Probé solo Chromium; el límite de `localStorage` y el borrado automático de iOS los infiero de la documentación.
- La UI completa de cada formulario, para saber si el formulario mismo deja guardar una cantidad vacía. Usé la API y el objeto `db` del shim, que es exactamente lo que usa la app.
- El service worker sin conexión (le toca a otro agente).
- Varios hallazgos son de lectura de código y están marcados como "Riesgo potencial" o "(inferido)".

## Hallazgos (ordenados por gravedad)

Resumen: **P0: 2 · P1: 6 · P2: 6 · P3: 4** (18 hallazgos).

---

### DAT-01 — Cuando la copia local pasa de ~5 MB, la app "olvida" en silencio todo lo anterior al recargar
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Sincronización (`shim.js`), todos los módulos |
| Tipo | Error comprobado |
| Gravedad | P0 Crítico |
| Probabilidad | Alta. Es cuestión de tiempo y de volumen: el límite medido es de ~5,2 millones de caracteres, unos 5.000 a 7.000 registros de ~0,7 a 1 KB. |
| Descripción | `shim.js` guarda toda la base en `localStorage` (`fqs_cache`) y aparte el número de secuencia (`fqs_seq`). `put()` se traga los errores. Cuando la copia supera el cupo del navegador, `fqs_cache` no se guarda pero `fqs_seq` sí. Al recargar, la app arranca con una copia vacía o vieja y le pide al servidor solo lo posterior a `seq`. Todo lo anterior desaparece de ese celular sin ningún aviso. Lo mismo pasa con la cola `fqs_pend` si el cupo está lleno: los registros cargados sin conexión no quedan guardados. |
| Evidencia | `t10b.js` con 4.038 docs (38 MB): después de la primera carga, `localStorage` tiene solo `['fqs_seq']` y no tiene `fqs_cache`. `t10_quota.js`, después de recargar: `{ cache_chars: 3570, seq: '"4170"', mov: 18 }`. Es decir, la app muestra **18 movimientos de 4.038**. `t11_size.js`: el límite medido en Chromium es de `5234375` caracteres; una cirugía de plástica con 15 insumos ocupa unos 692 bytes. |
| Archivo y ubicación | `public/shim.js:11` (`put` con `catch(e){}`), `:45-48` (guarda la copia y después `seq`), `:73-74` (cola) |
| Pasos para reproducir | 1) Tener más de ~5 MB de datos (con un lote de prueba alcanza). 2) Abrir la app y esperar que sincronice. 3) Recargar. 4) Comparar `S.mov.length` con `count(*)` de `docs`. |
| Resultado esperado | Si la copia no entra, no avanzar `seq` (o releer todo) y avisar. |
| Resultado observado | `seq` avanza y la app muestra solo los registros posteriores. El stock, la caja y las cuentas de médicos se calculan con datos parciales. |
| Impacto operativo | Stock, alertas de faltante, numeración de OC, caja y liquidaciones equivocados en el celular afectado. Encima, ese celular puede generar escrituras basadas en esa vista: faltantes automáticos y números de OC repetidos. |
| Impacto económico | Liquidaciones y saldos de médicos o proveedores mal calculados, compras dobles o faltantes. No se puede cuantificar sin el volumen real. |
| Solución propuesta | 1) Pasar la copia local a IndexedDB (cupo de cientos de MB). 2) Mientras tanto: si `put(LS_CACHE)` falla, no guardar `seq` (o guardar `seq="0"`) y mostrar un aviso. 3) Guardar copia y `seq` juntos, en una sola clave o en una sola transacción de IndexedDB. 4) Al arrancar, si hay `seq` pero no hay copia, leer desde 0. |
| Complejidad | Media: 6 a 10 h (IndexedDB). El parche mínimo, 1 h. |
| Verificación de la corrección | Repetir `t10_quota.js` con más de 6 MB de datos: después de recargar, `S.mov.length` tiene que ser igual a `count(*)`. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-02 — No hay ninguna copia de seguridad automática probada en main; `/api/backup` es incompleto y no tiene cómo restaurarse
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Backups |
| Tipo | Riesgo potencial (las carencias del JSON están comprobadas) |
| Gravedad | P0 Crítico |
| Probabilidad | Baja para un desastre total; Media para necesitar volver atrás un cambio masivo o un error. |
| Descripción | En main, el único respaldo es `GET /api/backup`. Exporta `docs` (y `dir_log` solo con la cookie de Dirección). **No incluye** `blobs` (fotos y PDF de facturas y documentos de médicos), `doc_history`, `medicos` ni la secuencia. No tiene botón en la app: solo figura en el README (l. 8). Nadie lo descarga en forma automática y el proyecto no tiene una herramienta de restauración. No pude verificar desde acá qué backups da el plan de Render (`render.yaml`: `plan: 0.1c-256mb`, `diskSizeGB: 1`). |
| Evidencia | `backup_con_dir.json`, claves `['exportado','docs','dir']`, 4.038 docs. Restaurado con `restaurar_json.js` (resultado en DAT-05): `docs 4038 · doc_history 0 · dir_log 1 · medicos 0 · blobs 0 · doc_seq 4038`, contra el origen `docs 4038 · doc_history 4085 · dir_log 1 · medicos 1 · blobs 1 · doc_seq 4134`. Contenido de `docs`: md5 igual. |
| Archivo y ubicación | `server.js:404-410`. `README.md:8`. `app.html`: 0 apariciones de `api/backup` ni de "backup". |
| Pasos para reproducir | `curl -H "cookie: fq=..." :4009/api/backup` → `restaurar_json.js` → comparar conteos. |
| Resultado esperado | Copia diaria automática, completa, fuera de Render, cifrada y con restauración probada. |
| Resultado observado | Copia manual, parcial, sin restaurador y sin prueba. |
| Impacto operativo | Si se pierde o se corrompe la base, se pierden las fotos de comprobantes, el historial de auditoría y los códigos de médicos (hay que regenerar y repartir todos). Volver atrás un error masivo depende de lo que tenga Render. |
| Impacto económico | Pérdida de la contabilidad de caja, de las cuentas corrientes de médicos y de los comprobantes que respaldan pagos. Muy alto. |
| Solución propuesta | Mergear el PR #38 con los ajustes de DAT-08 y sumar una copia fuera de la Mac (sección Recomendaciones, estrategia 3-2-1). Confirmar en el panel de Render si hay PITR o backups y por cuántos días. Dejar `/api/backup` como exportación de lectura (o restringirlo a Dirección, ver DAT-16), no como backup. |
| Complejidad | Baja: 3 a 5 h (mergear el PR #38, el job a la nube y una prueba mensual). |
| Verificación de la corrección | Restaurar el último backup en una base de prueba una vez por mes y comparar conteos de las 5 tablas y `last_value` de `doc_seq` (procedimiento de esta auditoría). |
| Estado vs auditoría previa / PR abierto | Nuevo. Lo mitiga el PR #38 (sin mergear). |

### DAT-03 — Lectura incremental por `seq`: un celular puede no recibir nunca un registro si dos escrituras confirman fuera de orden
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Sincronización (`/api/docs`, `/m/api/docs`) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja a Media: hace falta que dos escrituras coincidan en milisegundos con una lectura en el medio. Hay polling cada 5 s en cada celular. |
| Descripción | El número `seq` se asigna con `nextval` al insertar, pero se vuelve visible recién en el COMMIT. Si la transacción A toma seq 28 y la B toma seq 29 y confirma antes, un celular que lee en ese momento recibe 29 y guarda `seq=29`. Cuando A confirma, ese celular ya no la pide nunca (`seq > 29`). Como `seq` se guarda en `localStorage`, el faltante es permanente hasta que alguien modifique ese registro o se borren los datos del navegador. |
| Evidencia | `t3_seq.js`: `poll 1 (since=27) -> ['dat-seq-RAPIDA'] nuevo seq 29` / `poll 2 tras confirmar la lenta (since=29) -> []`; en la base, `dat-seq-LENTA|28`. Solo con tráfico de la app (`t4_seq_api.js`, 3 celulares, uno con lotes de 50): `escritos 2800 en base 2800 ... NUNCA vistos 974`. Con escrituras de 1 registro (`t4b`): `escritos 1200 ... NUNCA vistos 2`. |
| Archivo y ubicación | `server.js:261-264` y `:279-283` (`seq = nextval` dentro de la transacción). `server.js:440-445` (portal). `shim.js:43-48`. |
| Pasos para reproducir | `node t3_seq.js` (determinístico) o `node t4b_seq_api_simple.js`. |
| Resultado esperado | Todo registro confirmado llega a todos los celulares. |
| Resultado observado | Un celular se queda sin el registro para siempre, sin aviso. |
| Impacto operativo | Una cirugía, un ingreso o un pago que se ve en un celular y no en otro. Stock y caja distintos según quién mire. |
| Impacto económico | Diferencias de caja o de cuentas de médicos difíciles de rastrear. |
| Solución propuesta | Serializar la asignación de `seq` con `SELECT pg_advisory_xact_lock(42)` al inicio de cada transacción de escritura (`/api/write`, `/m/api/write`, alta de médico), para que el orden de `seq` sea el orden de COMMIT. Con este tráfico, el costo es despreciable. Como red de seguridad, una relectura completa (`since=0`) una vez por día o al abrir la app. Alternativa: leer con un margen (`since = seq - N`) y deduplicar. |
| Complejidad | Baja: 2 a 3 h. |
| Verificación de la corrección | `t4_seq_api.js` y `t3_seq.js` tienen que dar "NUNCA vistos 0". |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-04 — Un rechazo (400) dentro de un lote descarta un registro válido; cerrar el aviso borra los rechazados para siempre
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Cola sin conexión (`shim.js`) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja hoy, porque el servidor casi no valida. **Alta en cuanto se agregue validación** (DAT-05). |
| Descripción | `flush()` manda hasta 50 registros juntos. El servidor procesa el lote en una transacción: si uno es inválido, hace ROLLBACK de todos y responde 400 (eso está bien). Pero el shim supone que el culpable es siempre `pend[0]`: lo mueve a "rechazados" y reintenta. Así va descartando, uno por uno, todos los registros válidos que estaban antes del inválido. Además, el segundo toque en la franja roja hace `rech = []` y los rechazados se pierden sin que quede copia en ningún lado. |
| Evidencia | `t5_lote.js`: lote A(ok)·B(op inválida)·C(ok) → `400`, `en base: 0` (el rollback funciona). `t6_shim_lote.js`: pendientes `['dat-shim-1','dat shim 2 invalido','dat-shim-3']` → rechazados `['dat-shim-1','dat shim 2 invalido']`, en el servidor solo `dat-shim-3`. El válido `dat-shim-1` quedó como "No se guardó". Después del segundo toque: `rech tras 2º toque: []`. |
| Archivo y ubicación | `shim.js:58` (lote de 50), `:67` (`rech.push(pend[0]); pend.shift()`), `:113` (`rech = []`). `server.js:276-277`, `:289`. |
| Pasos para reproducir | `node t6_shim_lote.js`. |
| Resultado esperado | Rechazar solo el registro inválido; guardar los demás; conservar los rechazados hasta que se recarguen. |
| Resultado observado | Se rechaza un registro válido y el aviso se puede cerrar perdiendo el dato. |
| Impacto operativo | Una cirugía o un pago "no guardado" que la circulante tiene que volver a cargar de memoria, o que se pierde si cierra el aviso. |
| Impacto económico | Consumos o pagos que no se registran. |
| Solución propuesta | Servidor: devolver `{error, k}` con el registro culpable (o validar todo antes del BEGIN y devolver la lista de inválidos). Shim: sacar a rechazados solo ese `k`; si no viene `k`, reintentar de a uno. No borrar rechazados al tocar: moverlos a una lista "vistos" que se pueda exportar o mandar a Juan. **Hacer esto antes de agregar validación en el servidor.** |
| Complejidad | Baja: 2 a 4 h. |
| Verificación de la corrección | `t6_shim_lote.js`: en el servidor tienen que quedar `dat-shim-1` y `dat-shim-3`, y en rechazados solo el inválido. |
| Estado vs auditoría previa / PR abierto | Ya reportado (P05/B9: "descarta en silencio"). Se corrigió en parte: ahora avisa. **Sigue** el descarte del registro equivocado y el borrado al cerrar el aviso. |

### DAT-05 — El servidor no valida el contenido: acepta registros sin cantidad, con cantidad de texto o fechas imposibles, y eso rompe el stock
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | `/api/write`; stock, caja y liquidaciones |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media: por la API con la clave común, por un error de la app, por importaciones o por versiones viejas en caché. |
| Descripción | Solo se valida `col`, el formato del `id` y que `data` sea un objeto. No se controlan tipo `t`, campos obligatorios, números, fechas, producto existente, usuario (`por`) ni hora (`ts`, que la pone el celular). Un ingreso sin `cant` hace `st[prod] += undefined` y deja el stock en NaN. Como `NaN < mínimo` da falso, el producto **desaparece de las alertas de faltante**. |
| Evidencia | `t1_validacion.js`: respuesta 200 para `ing sin cantidad`, `ing cantidad texto` ("muchas"), `cantidad negativa -500`, `cx fecha 2026-13-45` con items `[[1,"x"]]`, `pago sin monto ni factura`, `producto 999999`, `t:"zzz"`, `por:"Hacker", ts:1999`. `t2_ui.js`: `{"n1":"Abbocath Jelco Nº 14","st1":"NaN","t1":"number","st2":19}` sin errores de JS (falla en silencio). |
| Archivo y ubicación | `server.js:276`. `app.html:381` y `:915` (`st[m.prod]+=m.cant`). `app.html:341` (`por`/`ts` del cliente). |
| Pasos para reproducir | `node t1_validacion.js && node t2_ui.js`. |
| Resultado esperado | 400 para el registro inválido, con el motivo. |
| Resultado observado | 200 y un stock NaN. |
| Impacto operativo | Stock ilegible de un producto, faltantes que no se piden, fechas que caen en meses equivocados. |
| Impacto económico | Quiebres de stock de insumos de quirófano. Totales de caja o liquidación con NaN o $ 0. |
| Solución propuesta | Validación mínima en el servidor, por tipo (`t`): una tabla de reglas en unas 80 líneas, sin librerías (cant numérica finita > 0, `fecha` AAAA-MM-DD válida, `prod` dentro del catálogo, monto ≥ 0, `t` dentro de la lista). Guardar la hora del servidor (`srv_ts`) y no confiar en `ts`. En el cliente, `+m.cant||0` en los cálculos para que un dato malo no contamine todo. **Antes, corregir DAT-04.** |
| Complejidad | Media: 6 a 8 h. |
| Verificación de la corrección | `t1_validacion.js`: todos los casos inválidos tienen que responder 400; `t2_ui.js`: `st1` numérico. |
| Estado vs auditoría previa / PR abierto | Nuevo (la auditoría previa vio solo la validación del lado del cliente). |

### DAT-06 — "Nada se borra" no está protegido: `set` reemplaza registros enteros, `update` puede sacar la anulación y el historial no guarda el valor anterior ni quién hizo el cambio
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Modelo de datos, `/api/write`, `doc_history` |
| Tipo | Error comprobado (la semántica); el escenario del faltante automático es inferido |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | `set` sobre un id existente reemplaza todo el documento. `set {}` lo deja vacío. `update {anul:null}` "desanula" (para la app `!null` es vigente). Dos ediciones simultáneas: gana la última, y las listas como `camb` (historia de cambios) se pisan. `doc_history` guarda solo el cuerpo de la operación (el valor nuevo), sin el valor anterior, sin usuario del servidor, sin IP y sin `seq`, y no está en el backup JSON. Caso real en el código: los faltantes automáticos usan `set` con id fijo (`auto-<prod>-i<n>`). Un celular atrasado o sin conexión que lo vuelva a crear pisa el `estado:"pedido", oc:...` que ya le había puesto otro, y el faltante vuelve a "pendiente" sin OC. |
| Evidencia | `t8_update.js`: después de `update {anul:null, monto:1}` → `"anul": null, "monto": 1`. `set {}` → `{}`. `doc_history`: `set|{...}`, `update|{"anul":…}`, `update|{"anul":null,"monto":1}`, `set|{}`. Dos ediciones de `camb` simultáneas → queda solo `[{"por":"Johana"…}]`. `t7_interrumpido.js` [auto]: antes `pedido|dat-int-oc` → después del `set` atrasado `pendiente|(sin oc)`. |
| Archivo y ubicación | `server.js:278-285`. `app.html:433-434` (`set` del faltante automático). `app.html` (actualización de `camb` con `[...(m.camb\|\|[]),…]`). |
| Pasos para reproducir | `node t8_update.js`, `node t7_interrumpido.js`. |
| Resultado esperado | Registros de solo agregar: `set` solo crea (`ON CONFLICT DO NOTHING` o 409); `update` con lista blanca de campos y sin poder sacar `anul`; historial con el valor anterior. |
| Resultado observado | Cualquier escritura con la clave común puede reescribir o vaciar cualquier registro. |
| Impacto operativo | Una OC que pierde sus faltantes, una anulación que se revierte o un registro vaciado, sin forma fácil de verlo. |
| Impacto económico | Pagos o egresos anulados que vuelven a contar; pedidos duplicados. |
| Solución propuesta | 1) `set` → `INSERT … ON CONFLICT DO NOTHING` (el faltante automático ya maneja el caso "ya existe"). 2) `update`: rechazar `anul` null o falso, y sacar `t` y `por` de los campos editables. 3) `doc_history`: agregar las columnas `before jsonb`, `ip`, `ua` y `usuario declarado`, con un índice por `(col,id)`. 4) Listas como `camb`: guardar cada cambio como un registro nuevo, o hacer el append en el servidor (`jsonb_insert`). |
| Complejidad | Media: 5 a 8 h. |
| Verificación de la corrección | Repetir `t8_update.js`: `set` sobre un id existente → 409; `anul:null` → 400; `doc_history.before` con el valor previo. |
| Estado vs auditoría previa / PR abierto | Nuevo. El id fijo del faltante automático vino de la corrección de P07. |

### DAT-07 — Restaurar una copia deja a los celulares "ciegos": la secuencia retrocede y no ven lo nuevo
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Restauración, sincronización |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta si alguna vez se restaura (es justo cuando más importa). |
| Descripción | Cada celular recuerda el último `seq` leído. Al restaurar un `pg_dump` anterior, `doc_seq` vuelve a su valor viejo. Con el JSON vuelve a empezar desde 1. Los registros nuevos reciben números que los celulares "ya vieron", así que nunca se los piden. Además, los celulares siguen mostrando registros que en la base restaurada no existen. Ni el LEEME del PR #38 ni el README lo mencionan. |
| Evidencia | `t9_seq_restore.js` sobre `audit_datos_restore_json`: `seq máx 4038` → nueva escritura 200 → `celular que ya iba por seq 4134 pide since=4134 -> recibe 0 docs`. Con `pg_restore`, `doc_seq` se restaura igual al momento del dump (4134 = origen). |
| Archivo y ubicación | `shim.js:14`, `:43`. `server.js:261-262`. PR #38 `scripts/backup-mac/LEEME.md:22-28`. |
| Pasos para reproducir | Restaurar una copia → escribir → leer con un `since` mayor al `seq` restaurado. |
| Resultado esperado | Después de una restauración, todos los celulares releen desde cero. |
| Resultado observado | Los celulares no ven ningún registro nuevo hasta que la secuencia supera su `seq` viejo, y conservan datos fantasma. |
| Impacto operativo | Después de un desastre, el equipo sigue trabajando con vistas distintas y nadie lo nota. |
| Impacto económico | El mismo que DAT-01 y DAT-03, pero en todos los celulares a la vez. |
| Solución propuesta | 1) Procedimiento de restauración: `SELECT setval('doc_seq', (SELECT max(seq) FROM docs) + 10000000)`. 2) Agregar una "época" de la base (una fila en una tabla `meta`, devuelta por `/api/docs`): si cambia, el shim borra su copia y relee desde 0. Las colas pendientes se conservan y se reenvían, y así recuperan lo cargado después del backup. 3) Documentarlo en el LEEME del PR #38. |
| Complejidad | Baja: 2 a 3 h. |
| Verificación de la corrección | Repetir `t9_seq_restore.js` después del cambio: el celular tiene que recibir el registro nuevo. |
| Estado vs auditoría previa / PR abierto | Nuevo. Afecta al PR #38. |

### DAT-08 — Backup a la Mac (PR #38): completo y restaurable, pero una sola copia, sin cifrar, con credencial de escritura y sin prueba de restauración
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Backups (PR #38) |
| Tipo | Recomendación de mejora |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | **Lo bueno, comprobado:** `pg_dump -Fc` trae las 5 tablas y la secuencia; el control `pg_restore --list \| grep "TABLE DATA public docs"` pasa; `pg_restore` en una base nueva da conteos y md5 idénticos, y la app levanta y lee los 4.038 docs. **Lo que falta (lectura del PR):** (a) una sola copia, en el disco de la Mac de Juan (mismo lugar físico que los equipos de la clínica, si está ahí); (b) dumps sin cifrar con datos de pacientes y de cuentas, y si `DESTINO` es Dropbox o Drive, quedan en texto plano en la nube; (c) usa la External Database URL del dueño (permiso de escritura total): si alguien obtiene el Llavero de esa Mac, puede borrar producción; (d) el control solo mira el índice del archivo, no restaura ni cuenta filas; (e) avisa solo con una notificación en pantalla: si la Mac está apagada o en viaje varios días, nadie se entera; (f) guarda 30 copias diarias y nada más viejo: un error detectado al mes ya no tiene copia anterior; (g) `pg_dump` de Postgres.app tiene que ser de una versión mayor o igual a la de Render; (h) el LEEME no cubre DAT-07; (i) `config` se ejecuta con `.` (es código, no configuración). |
| Evidencia | Mi prueba: `pg_restore --list dump_datos.dump \| grep -c "TABLE DATA"` → 5, "control del PR #38: OK". Conteos origen y restaurada: `docs 4038 · doc_history 4085 · dir_log 1 · medicos 1 · blobs 1 · doc_seq 4134`, md5 IGUAL en las 5 tablas. La app sobre la base restaurada: "docs leídos 4038 … seq 4134". Dump de 185 KB en 0,37 s; restauración en 0,5 s. |
| Archivo y ubicación | PR #38: `scripts/backup-mac/backup.sh:53-57`, `:60-71`, `config:6-8`, `instalar.command:17`, `LEEME.md:22-28` |
| Pasos para reproducir | Ver "Alcance y método" (comandos `pg_dump` y `pg_restore` idénticos a `backup.sh`). |
| Resultado esperado | 3-2-1: 3 copias, 2 medios, 1 fuera del sitio; cifrado; credencial de solo lectura; restauración probada y alerta si falta la copia del día. |
| Resultado observado | 1 copia, 1 medio, sin cifrar, con credencial de dueño, sin prueba automática. |
| Impacto operativo | El backup puede dejar de funcionar sin que nadie lo sepa. |
| Impacto económico | Medio a alto (el mismo que DAT-02 si falla justo cuando se necesita). |
| Solución propuesta | Mergear el PR #38 con estos ajustes: rol `backup_ro` solo con SELECT; cifrar con `age` o `gpg` (o `rclone crypt`) antes de mover; segunda copia fuera de la Mac (ver 3-2-1); retención 7 diarias + 4 semanales + 12 mensuales; restauración mensual automática en una base temporal con conteos; aviso por mail o ping si pasan más de 36 h sin copia; sumar DAT-07 al LEEME. |
| Complejidad | Baja: 3 a 4 h. |
| Verificación de la corrección | Que la restauración mensual deje un renglón "OK conteos" en `backup.log`; que el `.dump` no se pueda abrir sin la clave. |
| Estado vs auditoría previa / PR abierto | PR #38 abierto. |

### DAT-09 — Si una cola tiene un registro que da error 500 o 413, se traba entera y la app dice "Sin conexión"
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Cola sin conexión (`shim.js`), `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Baja (texto pegado con el carácter NUL, un lote de más de 2 MB, JSON dañado) |
| Descripción | El shim solo saca de la cola los 400. Un registro que siempre da 500 (Postgres rechaza `\u0000` en jsonb) o que corta la conexión (más de 2 MB → `req.destroy()` → ECONNRESET) queda primero en la cola para siempre y bloquea todos los que vienen detrás. La franja dice "Sin conexión · se envían solos al volver el wifi" aunque haya conexión. Un body que no es JSON también da 500, no 400. |
| Evidencia | `t1_validacion.js`: `texto con NUL 500`, `body no JSON 500`. `t5_lote.js`: `lote > 2 MB: conexión cortada: ECONNRESET`. `t13_veneno.js`: después de 12 s, `pendientes ['dat-ven-1','dat-ven-2']`, `en el servidor: 0`, encabezado "Sin conexión · 2 sin enviar"; 4 errores "unsupported Unicode escape" en el log. |
| Archivo y ubicación | `shim.js:65-67`. `server.js:166`, `:269`, `:484`. |
| Pasos para reproducir | `node t13_veneno.js`. |
| Resultado esperado | El registro problemático va a rechazados y los demás se envían. |
| Resultado observado | La cola queda trabada y el mensaje es engañoso. |
| Impacto operativo | Un celular que no sube nada en todo el día "por falta de wifi". |
| Impacto económico | Bajo a medio. |
| Solución propuesta | Servidor: limpiar `\u0000` (o responder 400), responder 400 si el JSON está mal y 413 con un cuerpo. Shim: tratar 413 y 4xx como rechazo; después de N fallas 5xx seguidas con el mismo primer registro, probarlo solo y, si falla, apartarlo; distinguir "sin conexión" de "error del servidor". |
| Complejidad | Baja: 2 h. |
| Verificación de la corrección | `t13_veneno.js`: `dat-ven-2` en el servidor y `dat-ven-1` en rechazados. |
| Estado vs auditoría previa / PR abierto | Relacionado con B9 (que hablaba solo del 400). Nuevo. |

### DAT-10 — Los flujos de varias escrituras no son atómicos (armar OC, recibir mercadería, anular OC)
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Compras (OC y faltantes), recepción |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media (wifi del quirófano, celulares que se bloquean) |
| Descripción | "Armar OC" hace un `set` de la OC y después un `update` por cada faltante, como operaciones separadas en la cola. Si se corta la red en el medio, el servidor queda con la OC creada y los faltantes todavía "pendiente", y los demás celulares lo ven así (pueden meterlos en otra OC). Se completa solo si el **mismo** celular vuelve a abrir la app con su `localStorage` intacto. Si se borran los datos del navegador, se cambia de equipo o iOS borra el almacenamiento de una web que no se usa (inferido), queda inconsistente para siempre. Anular una OC devuelve los faltantes con N updates sueltos. Lo bueno, comprobado: con el servidor caído no se perdió nada, y al reiniciar la cola completó el flujo; con la respuesta perdida, el reenvío no duplicó el registro (mismo id). |
| Evidencia | `t7_interrumpido.js`: `[corte de red] servidor: ped1..3=pendiente, dat-int-oc=OC-9001`, `pendientes en el celular: 3`. `[servidor caído] pendientes: 3`. `[reinicio] pendientes: 0`, ped1..3 = pedido. `[respuesta perdida] intentos: 2 docs con ese id: 1 filas en doc_history: 2`. |
| Archivo y ubicación | `app.html:1838-1840` (armar OC). `app.html:1886-1893` (anular OC → updates). `shim.js:54-64`. |
| Pasos para reproducir | `node t7_interrumpido.js`. |
| Resultado esperado | La OC y sus faltantes se guardan juntos o no se guarda nada. |
| Resultado observado | Estado intermedio visible y dependiente de un solo celular. |
| Impacto operativo | Faltantes pedidos dos veces o que quedan colgados. |
| Impacto económico | Compras duplicadas (bajo a medio). |
| Solución propuesta | Encolar el flujo como **una** entrada con varias operaciones (el server ya hace una transacción por lote): `queueMany([...])` en el shim. O guardar la relación solo en la OC (`lines` con los ids de los faltantes) y calcular el estado del faltante a partir de ahí. |
| Complejidad | Baja a media: 3 a 4 h. |
| Verificación de la corrección | `t7_interrumpido.js` con el corte: o la OC y los 3 updates, o nada. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-11 — Relaciones por nombre de texto: un cargo con el nombre del médico mal escrito no le aparece en el portal; alias con reglas distintas en servidor y app
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Cuentas de médicos, portal `/medico`, liquidaciones |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Alta (texto libre) |
| Descripción | Las cirugías (`cirujano`, `cobra`), los cargos y cobros (`med`), las fichas y `medicos.nombre` se unen por el nombre exacto. No hay claves foráneas ni catálogo en el servidor. Con "Dr Prueba A" en vez de "Dr. Prueba A", el cargo no aparece en el portal ni en la cuenta. `malias` lo resuelve, pero (a) depende de que Juan lo note; (b) si alguien pone `anul:null`, el servidor lo trata como anulado (`data->'anul' IS NULL` es falso) y la app como vigente: Juan y el médico ven saldos distintos; (c) dos alias con el mismo `de` o un ciclo A→B→A dan resultados que dependen del orden (inferido de `canon()`, que corta a los 6 saltos). |
| Evidencia | `t12_nombres.js`: el portal de "Dr. Prueba A" ve `['dat-nom-cx:cx']` (sin el cargo); con alias, `[cx, mcargo, malias]`; con `anul:null`, vuelve a `[cx, malias]` (el portal deja de ver el cargo, la app lo sigue sumando). |
| Archivo y ubicación | `server.js:436-443`, `:303`. `app.html:526-528` (`aliasMap`, `canon`). |
| Pasos para reproducir | `node t12_nombres.js` (usa el código de médico generado en la prueba). |
| Resultado esperado | Médico identificado con un id estable, elegido de una lista. |
| Resultado observado | Unión por texto, con alias como parche. |
| Impacto operativo | Saldos partidos; el médico ve una cuenta distinta a la de administración. |
| Impacto económico | Liquidaciones incompletas (la auditoría previa encontró $ 89 M contra $ 9 M en dos grafías del mismo médico). |
| Solución propuesta | Corto plazo: en el servidor, rechazar `mcargo`/`mcobro` con un `med` que no exista como médico conocido (lista de `medicos` + alias), y usar `COALESCE(data->'anul','null') = 'null'` en los dos lados. Mediano plazo: `medId` estable en los registros nuevos y el nombre solo para mostrar. |
| Complejidad | Media: 4 a 6 h. |
| Verificación de la corrección | `t12_nombres.js`: el cargo con un nombre desconocido → 400; el portal y la app con el mismo saldo. |
| Estado vs auditoría previa / PR abierto | Ya reportado (P06/K7). Mitigado con `malias` (PR #30). Sigue la causa de fondo. |

### DAT-12 — Número de OC calculado en el celular; la renumeración depende de que vuelva a entrar quien la creó, aunque la OC ya se haya mandado
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Compras › Órdenes |
| Tipo | Riesgo potencial (leído en el código, no lo reproduje con dos celulares) |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `ocSigNro()` = mayor número visto + 1 en la copia local. Dos celulares, o uno sin conexión o con datos parciales (DAT-01/03), generan el mismo número. `fixRepetidos()` renumera la OC más nueva (por `ts` del reloj del celular) solo en el celular de quien la creó (`o.por === S.user`) y sin mirar si ya se mandó al proveedor (`pedida`): el número cambia después de enviada, o no cambia nunca si esa usuaria no vuelve a entrar. |
| Evidencia | `app.html:418-424`: `if(o.por!==S.user)continue; const n=ocSigNro(); await updDoc("mov",o.id,{nro:n,renum:{…}})`. No hay control de `pedida`. |
| Archivo y ubicación | `app.html:418-424` |
| Pasos para reproducir | Dos sesiones sin conexión arman una OC cada una → reconectar → ambas con el mismo `OC-000N`. |
| Resultado esperado | Número único asignado por el servidor e inmutable una vez emitida. |
| Resultado observado | Número del cliente, corregido después. |
| Impacto operativo | Proveedor con dos OC del mismo número, o factura que menciona un número que cambió. |
| Impacto económico | Bajo a medio (confusión en la conciliación). |
| Solución propuesta | Secuencia `oc_nro` en Postgres: en el alta (`t:"oc"`), el servidor completa `nro` si no viene o si choca, y lo devuelve. Para las OC hechas sin conexión, número provisorio "OC-?" hasta sincronizar. |
| Complejidad | Media: 3 a 4 h. |
| Verificación de la corrección | Dos escrituras concurrentes de OC → números distintos. |
| Estado vs auditoría previa / PR abierto | Ya reportado (P04/K6/B2, X6). Corregido en parte: queda la "Etapa 2" pendiente. |

### DAT-13 — Fotos y PDF dentro de Postgres en un disco de 1 GB, sin control de huérfanos ni de espacio
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | `blobs`, Facturas, ficha de médicos |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media (a mediano plazo) |
| Descripción | Cada foto o PDF (hasta 8 MB; las imágenes se reducen a 2000 px JPEG en el cliente) se guarda como `bytea` en la misma base de 1 GB. El archivo se sube **antes** de guardar la factura: si se cancela, queda un blob huérfano. No hay referencia entre `docs` y `blobs`, ni límite, ni monitoreo de espacio. Si el disco se llena, se frena **toda** la app, no solo las fotos. Los blobs no están en `/api/backup`. |
| Evidencia | `render.yaml:33` `diskSizeGB: 1`. `server.js:331-338` (8 MB, sin referencia). `app.html:834-837` (2000 px), `:1861` (`assetsApi.upload` antes de guardar). |
| Archivo y ubicación | idem |
| Pasos para reproducir | Leer una factura y cancelar → `SELECT count(*) FROM blobs b WHERE NOT EXISTS (SELECT 1 FROM docs d WHERE d.data::text LIKE '%'\|\|b.id\|\|'%')`. |
| Resultado esperado | Archivos fuera de la base (o con cupo y monitoreo) y limpieza de huérfanos. |
| Resultado observado | Crecimiento sin control. |
| Impacto operativo | Caída de escrituras cuando se llena el disco. |
| Impacto económico | Bajo (ampliar el disco cuesta poco), pero la caída no avisa. |
| Solución propuesta | Alerta de espacio (`pg_database_size` en `/healthz` o en un job); limpieza mensual de blobs huérfanos de más de 7 días; a mediano plazo, mover los archivos a almacenamiento de objetos (por ejemplo R2 o B2) y dejar en la base solo la clave. |
| Complejidad | Baja (alerta y limpieza: 2 h) / Media (mover a objetos: 6 h). |
| Verificación de la corrección | Consulta de huérfanos = 0 después de la limpieza; alerta a partir del 70 %. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-14 — Registros que quedan colgados: factura anulada con pagos, OC anulada con ingresos, productos y proveedores solo en el código
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Compras, Facturas, catálogo |
| Tipo | Riesgo potencial (leído en el código) |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `anular()` no revisa dependencias (salvo el canasto con cirugías): se puede anular una factura con pagos (`pago.fac`) o una OC con ingresos recibidos (`ing.oc`) sin aviso. El pago sigue apuntando a una factura anulada. El catálogo de productos (`PROD_RAW`, 362) y de proveedores (`PROVS`) está fijo en `app.html`: si un deploy quita o reordena un id, los movimientos de ese producto se ignoran en silencio (`if(st[m.prod]==null)continue`). No hay producto ni proveedor "anulable" desde la app. |
| Evidencia | `app.html:1886-1893` (solo controla `cxc` con hijas). `app.html:381` y `:915` (`continue` si el producto no existe). `app.html:187` (`PROVS`). `t1_validacion.js`: `producto inexistente` (prod 999999) aceptado. |
| Archivo y ubicación | idem |
| Pasos para reproducir | Factura + pago → anular la factura → el pago sigue en la caja con "factura" sin número. |
| Resultado esperado | Aviso o bloqueo: "esta factura tiene pagos por $ X: anulalos primero". |
| Resultado observado | Se anula sin control. |
| Impacto operativo | Pagos sin respaldo; stock que ignora movimientos. |
| Impacto económico | Medio (conciliación con proveedores). |
| Solución propuesta | Controlar dependencias en `anular()` y en el servidor; catálogo con ids estables, sin reutilizar ni borrar (marcar "discontinuado"); reporte nocturno de huérfanos (consultas en Recomendaciones). |
| Complejidad | Baja: 3 h. |
| Verificación de la corrección | Intentar anular una factura con pagos → bloqueo. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-15 — Un `update` sobre un id inexistente crea un registro a medias
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Baja (por ejemplo, la cola de un celular reenviando después de una restauración) |
| Descripción | `update` hace un upsert: si el id no existe, crea un documento solo con el parche (sin `t`). En la lista de movimientos aparece como "?". |
| Evidencia | `t1_validacion.js`: `dat-no-existe\|{"anul": {"por": "X"}}`. `app.html:649` (`return ["?","",""]`). |
| Archivo y ubicación | `server.js:281-283` |
| Pasos para reproducir | `node t1_validacion.js`. |
| Resultado esperado | 404 o 409 para un `update` de algo que no existe. |
| Resultado observado | Crea un registro huérfano. |
| Impacto operativo | Ruido en las listas. |
| Impacto económico | Nulo o bajo. |
| Solución propuesta | `UPDATE … WHERE col=$1 AND id=$2`; si `rowCount=0`, rechazar ese registro (con el `k`, ver DAT-04). |
| Complejidad | Baja: 1 h. |
| Verificación de la corrección | El mismo caso → 409. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-16 — Hora y autor los pone el celular; el servidor no expone su propia hora; `/api/backup` lo descarga cualquiera con la clave común
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Auditoría de cambios |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | `por` y `ts` los arma el cliente (usuario elegido sin clave, reloj del celular). Con eso se ordenan las OC, los faltantes y el "último ingreso". `created_at`/`updated_at` existen en `docs` pero no se mandan a la app, y `doc_history` no guarda quién. `/api/backup` (todos los docs, cuentas de médicos y caja) lo puede bajar cualquiera con la cookie común. |
| Evidencia | `app.html:341`. `server.js:264` (solo manda `col,id,data`), `:285`, `:405-409`. `t1_validacion.js`: `por:"Hacker", ts:"1999-01-01"` aceptado. |
| Archivo y ubicación | idem |
| Pasos para reproducir | Ver `t1_validacion.js`. |
| Resultado esperado | Hora del servidor en cada registro y en el historial. |
| Resultado observado | Solo la hora del cliente. |
| Impacto operativo | No se puede reconstruir con certeza quién hizo qué y cuándo. |
| Impacto económico | Bajo (trazabilidad ante una diferencia de caja). |
| Solución propuesta | Agregar `srv_ts` en el servidor al guardar (dentro de `data` o devolver `updated_at`); historial con IP y UA. Restringir `/api/backup` a Dirección (lo debería ver el agente de seguridad). |
| Complejidad | Baja: 2 h. |
| Verificación de la corrección | Cada doc nuevo con `srv_ts`; `/api/backup` sin cookie de Dirección → 403. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-17 — Migraciones sin versionar (`CREATE … IF NOT EXISTS`)
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Esquema |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media (en el próximo cambio de esquema) |
| Descripción | `migrate()` solo crea lo que falta. Cualquier cambio futuro (una columna en `doc_history`, un índice nuevo) no se aplica sobre una base existente, y no hay registro de qué versión de esquema tiene cada base (producción, restauraciones, pruebas). No hay índices sobre `data->>'t'` ni sobre `doc_history(col,id)`. |
| Evidencia | `server.js:32-52`. `pg_indexes`: solo `docs_pkey, docs_seq, doc_history_pkey, dir_log_pkey, medicos_pkey, blobs_pkey`. |
| Archivo y ubicación | `server.js:32-52` |
| Pasos para reproducir | Agregar una columna en el DDL y reiniciar sobre una base existente: no se crea. |
| Resultado esperado | Tabla `schema_version` y migraciones numeradas e idempotentes. |
| Resultado observado | Solo `IF NOT EXISTS`. |
| Impacto operativo | Bases con esquemas distintos sin que nadie lo note. |
| Impacto económico | Bajo. |
| Solución propuesta | Arreglo `MIGS=[sql1, sql2…]` + tabla `schema_version`; aplicar en orden dentro de una transacción con `pg_advisory_lock`. |
| Complejidad | Baja: 2 h. |
| Verificación de la corrección | Una base vieja queda en la última versión después de reiniciar. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

### DAT-18 — Accesos de médicos: `DELETE` físico y sin autor (excepción a "nada se borra")
| Campo | Valor |
|---|---|
| Agente | Datos (9) |
| Módulo | Dirección › Accesos de médicos |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | "Quitar acceso" hace `DELETE FROM medicos` y deja en `doc_history` solo `quitar-acceso` con `{}` (sin quién ni por qué). Borrar la huella del código está bien (es una credencial), pero se pierde cuándo se dio el acceso. `medicos` no está en el backup JSON. |
| Evidencia | `server.js:390-397` |
| Archivo y ubicación | `server.js:390-397` |
| Pasos para reproducir | `POST /api/dir/medico {"nombre":"…","quitar":true}`. |
| Resultado esperado | Baja lógica (`revocado_at`) o historial con fecha de alta, baja y autor. |
| Resultado observado | Borrado físico. |
| Impacto operativo | Bajo. |
| Impacto económico | Nulo. |
| Solución propuesta | Columna `revocado_at` y `code_hash` vacío; historial con `{at_alta, ip}`. |
| Complejidad | Baja: 1 h. |
| Verificación de la corrección | Después de quitar el acceso, el médico sigue en la tabla con `revocado_at`, y el login con el código viejo falla. |
| Estado vs auditoría previa / PR abierto | Nuevo. |

## Otras verificaciones (sin hallazgo)

- **Ids generados en el cliente** (`newId()`, `app.html:287`): `"m"` + milisegundos + 5 caracteres al azar en base 36 (~60 millones de combinaciones por milisegundo). El riesgo de choque es despreciable; si chocaran, `set` pisaría (ver DAT-06).
- **Reenvío de la cola después de un timeout o de una respuesta perdida**: idempotente para `set` y `update` con el mismo id; solo duplica renglones de `doc_history` (comprobado en DAT-10).
- **Rollback de lote**: correcto en el servidor (comprobado en DAT-04).
- **Paginación de 5.000**: con 5.539 docs, el bucle del shim leyó todo en 2 páginas (comprobado). El problema es el orden de confirmación (DAT-03), no el LIMIT.
- **Servidor caído durante el flujo**: la cola conserva todo y lo envía al reiniciar (comprobado en DAT-10).

## Recomendaciones

### Orden sugerido (unas 30 h en total)
1. **Esta semana (unas 6 h):** mergear el PR #38 con un rol de solo lectura y cifrado; confirmar en Render si hay PITR; primera restauración de prueba (DAT-02, DAT-08). Parche mínimo de DAT-01 (no guardar `seq` si la copia no entra). Advisory lock en `/api/write` (DAT-03).
2. **Después (unas 10 h):** corregir el manejo de rechazos del shim (DAT-04, DAT-09) → recién entonces agregar validación en el servidor (DAT-05) y `set` solo para crear (DAT-06). "Época" de la base y procedimiento de restauración (DAT-07).
3. **Luego (unas 14 h):** IndexedDB (DAT-01), lotes atómicos (DAT-10), número de OC del servidor (DAT-12), médico por id (DAT-11), blobs (DAT-13), migraciones (DAT-17).

### Controles automáticos (un reporte nocturno en SQL, que avise por mail a Juan si algo da distinto de 0)
```sql
-- cantidades no numéricas o faltantes (rompen el stock)
SELECT id FROM docs WHERE data->>'t' IN ('ing','aj') AND jsonb_typeof(data->'cant') IS DISTINCT FROM 'number';
-- registros sin tipo (update huérfano)
SELECT id FROM docs WHERE col='mov' AND NOT (data ? 't');
-- faltantes "pedido" cuya OC no existe o está anulada
SELECT p.id FROM docs p LEFT JOIN docs o ON o.col='mov' AND o.id=p.data->>'oc'
 WHERE p.data->>'t'='ped' AND p.data->>'estado'='pedido' AND (o.id IS NULL OR o.data ? 'anul');
-- pagos de facturas anuladas o inexistentes
SELECT p.id FROM docs p LEFT JOIN docs f ON f.col='mov' AND f.id=p.data->>'fac'
 WHERE p.data->>'t'='pago' AND p.data->'anul' IS NULL AND (f.id IS NULL OR f.data ? 'anul');
-- números de OC repetidos
SELECT data->>'nro', count(*) FROM docs WHERE data->>'t'='oc' AND data->'anul' IS NULL GROUP BY 1 HAVING count(*)>1;
-- fechas inválidas
SELECT id FROM docs WHERE data ? 'fecha' AND data->>'fecha' !~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$';
-- blobs huérfanos de más de 7 días
SELECT id FROM blobs b WHERE created_at < now()-interval '7 days' AND NOT EXISTS (SELECT 1 FROM docs d WHERE d.data::text LIKE '%'||b.id||'%');
```
Además: un contador en la app (Más › Estado) con "registros en este celular / registros en el servidor" (el servidor devuelve `count(*)`), para detectar DAT-01 y DAT-03 a simple vista.

### Estrategia de respaldo 3-2-1 barata
| Copia | Dónde | Cómo | Costo |
|---|---|---|---|
| 1 (producción) | Render Postgres | Confirmar y activar PITR o backups del plan (a verificar en el panel). | Incluido o pocos US$ |
| 2 (otro medio, local) | Mac de Juan (PR #38) + Time Machine en un disco externo | `pg_dump -Fc` diario con un rol `backup_ro`, cifrado con `age` (clave pública en la Mac, clave privada impresa en la caja fuerte y en el gestor de contraseñas de Juan). FileVault activo. | Disco de ~US$ 60 una sola vez |
| 3 (fuera del sitio, independiente de la Mac) | Backblaze B2 o Cloudflare R2 con **bloqueo de objeto o versionado** (no se puede borrar aunque roben la credencial) | Workflow programado de GitHub Actions (gratis) o un cron job de Render: `pg_dump` → `age` → `rclone` o `aws s3 cp`. Secretos en el repo: `DATABASE_URL_RO`, clave pública y token del bucket. | < US$ 1 por mes (la base pesa MB) |

- Retención: 7 diarias, 4 semanales y 12 mensuales (además de PITR).
- **Prueba de restauración automática mensual:** el mismo workflow restaura el último dump en un Postgres efímero (servicio `postgres:16` de GitHub Actions), compara los conteos de las 5 tablas con producción y `max(seq) ≤ last_value`, y falla con mail si algo no cierra.
- Alerta si pasan más de 36 h sin una copia nueva en el bucket.
- Procedimiento escrito de restauración, que incluya `setval('doc_seq', …+10000000)` y el cambio de "época" (DAT-07), y quién lo ejecuta.
- `/api/backup`: dejarlo como exportación legible para Dirección (con blobs como lista de ids), no como backup.

## Puntaje propuesto para la dimensión "Integridad de datos": **38 / 100**

Justificación:
- **Suma:** escrituras transaccionales por lote; registros que en la práctica son de solo agregar, con anulación con motivo; historial de cada operación; cola sin conexión idempotente que sobrevivió a la caída del server; `pg_dump` completo y restaurable (PR #38).
- **Resta:**
  - dos fallas comprobadas que hacen que un celular deje de ver datos en silencio (DAT-01, que es seguro que pase con el volumen; DAT-03, por concurrencia);
  - ningún backup automático en main y un backup JSON incompleto, sin restauración probada ni herramienta (DAT-02);
  - ninguna validación en el servidor, con un efecto comprobado en el stock (DAT-05);
  - "nada se borra" sin protección del servidor (DAT-06);
  - el shim descarta el registro equivocado (DAT-04);
  - restaurar deja a los celulares ciegos (DAT-07).
- Con los puntos 1 y 2 del orden sugerido (unas 16 h), el puntaje subiría a unos 65.

## Pedidos de revisión cruzada
- **Seguridad:** DAT-06 y DAT-16. Cualquiera con la clave común puede vaciar o desanular registros por `/api/write` y bajar `/api/backup` completo; `por` no está autenticado. DAT-08: credencial de dueño en el Llavero de la Mac y dumps sin cifrar con datos de salud.
- **Rendimiento / infraestructura:** DAT-01 (copia en `localStorage` completa en cada cambio, IndexedDB); DAT-13 (blobs en un disco de 1 GB, alertas de espacio); sin índices por `data->>'t'` (DAT-17); `/api/backup` arma el JSON entero en memoria (40 MB en mi prueba).
- **Sin conexión / PWA:** DAT-09 y DAT-10 (cola trabada, flujos no atómicos, borrado del almacenamiento en iOS); en mi prueba, la recarga sin conexión no mostró la app (`t10_quota.js`, "sin app"), conviene confirmarlo.
- **Negocio / finanzas:** DAT-11 (médicos por nombre, alias), DAT-12 (número de OC), DAT-14 (factura anulada con pagos).
- **QA:** usar los scripts de `/home/user/audit/work/datos/` como pruebas de regresión de cada corrección.
