# Auditoría de rendimiento y disponibilidad (Agente 11)

Fecha: 2026-12-12 · Código auditado: /home/user/farmacia-quirofano (main, 297cc43) · Entorno: Postgres local 127.0.0.1:5433, app en el puerto 4011, solo datos sintéticos.

## Resumen para directores

- Hoy la app anda rápido porque tiene pocos datos. Con el volumen de un año normal se rompe: **a los 7 meses de uso, más o menos**, la copia de los datos ya no entra en la memoria del celular. Desde ese momento, cada vez que alguien reabre la app ve **casi todo vacío**: en la prueba quedaron 18 registros de 21.000. El stock, la caja y las cuentas de los médicos salen mal. Además la app vuelve a crear sola faltantes que alguien ya había anulado. Lo comprobé en Chromium.
- Las pantallas se vuelven lentas a medida que crecen los datos. En un celular común y con un año de datos, **Inicio tarda 1,3 s** en dibujarse y **Control de stock 1,7 s**. Con 3 años tardan 7,7 s y 14 s, y con 5 años 17 s y 39 s. Cada vez que otra persona carga algo, los celulares que tienen la app abierta se congelan ese tiempo.
- Cada apertura baja **todo el historial**: 9 MB con un año de datos y 45 MB con cinco. El servidor no comprime los datos.
- El servidor **se cae entero si la base corta las conexiones**, por ejemplo en un reinicio o mantenimiento de Render. Si la base deja de contestar, **queda colgado aunque la base vuelva**, y el chequeo de salud igual dice "todo bien", así que Render no lo reinicia.
- El disco de la base es de 1 GB. Las fotos de facturas y comprobantes se guardan adentro. Si se saca foto de la mayoría de los comprobantes, **se puede llenar en uno o dos años**.
- Lo que sí está bien: 50 celulares consultando cada 5 s no le pesan al servidor (2 ms por consulta), y si el servidor se reinicia, lo cargado sin conexión se envía solo en unos 10 s.
- El arreglo más barato y urgente, de 4 a 8 h: no guardar el historial completo en `localStorage`, o al menos no guardar el número de secuencia si la copia no se pudo guardar. Le siguen los timeouts y el manejo de errores de la base, y un índice simple (unas 3 h).

## Alcance y método

Todo lo medí en mi máquina: 4 CPU, 16 GB y Postgres 16 local compartido con otros agentes. **No es el hardware de Render.** Render usa un web *starter* de 0,5 CPU y 512 MB, y un Postgres de 0,1 CPU y 256 MB con 1 GB de disco. Para acercarme al servidor de Render, en algunas pruebas encerré el proceso Node en un cgroup de **0,5 CPU y 512 MB**, y lo aclaro en cada caso. El Postgres de 0,1 CPU no lo pude emular, porque es compartido. Con 0,1 CPU, las consultas a la base van a tardar bastante más que acá.

Scripts y salidas en `/home/user/audit/work/rendimiento/`:

| Script | Qué hace |
|---|---|
| `gen.js` | Genera datos sintéticos por inserción directa, con la forma de `public/app.html`: `cx` con equipo, horarios e ítems `[id,q,pr,nu,k]`, y además ing, aj, ped, oc, fac, pago, egr, ingr, mcargo, mcobro, arqueo de 3 cuentas por día, transf, mficha, malias y kits. Por cada `update` agrega una fila en `doc_history`. Por año: **6.264 cirugías y 21.200 registros `mov`**, 29.354 filas de historial y 40 médicos "Dr. Prueba X". Generé bases de 0,5, 0,7, 1, 3 y 5 años. |
| `docs.js` | Descarga completa de `/api/docs` desde seq 0, como hace `shim.js`: tiempos, MB, tamaño que tendría con gzip y caracteres que ocuparía en `localStorage`. |
| `render.js` | Playwright + Chromium a 390×844 con **CDP `Emulation.setCPUThrottlingRate` 4**: carga en frío, `compute()`, `render()` de 11 pantallas (promedio de 3) y recarga. |
| `prof.js` | Perfil de CPU con CDP Profiler, para encontrar las funciones culpables. |
| `reload.js`, `umbral.js`, `pisa.js` | Límite de `localStorage`, umbral de volumen, cola sin conexión y reescritura de faltantes automáticos. |
| `cambio.js` | Tareas largas (*longtask*) en el celular cuando otra usuaria carga un registro. |
| `load.js` | 20 a 50 clientes con *polling* cada 5 s, hasta 40 médicos en el portal y aperturas en frío simultáneas. Mide latencias y RSS. |
| `blobs.js` | Subidas y descargas simultáneas de 8 MB. |
| `proxy.js` + `caida.sh` | Proxy TCP propio entre la app y Postgres para simular la base caída: puerto cerrado, base que no responde y corte de conexiones. **No toqué el Postgres compartido.** |
| `reinicio.js` | Reinicio del servidor con un registro pendiente en el celular. |

Además corrí EXPLAIN ANALYZE de las consultas con `data->>'t'` y de `/api/backup`, en las bases de 1 y 5 años. Al terminar borré las bases `audit_rendimiento_y1/y3/y5/m05/m07`. Con `gen.js` se regeneran en segundos.

## Cobertura

**Auditado ejecutando:** `/api/docs` y `/m/api/docs` (tiempos, tamaño y EXPLAIN), consulta de mail y de blobs del médico, `localStorage` en Chromium (límite, cache, seq y cola), render de Inicio, Stock, Movimientos, Cuenta del médico (lista y un médico), Liquidación, Dirección, Stock para el balance, Caja, Control de stock y Reportes, costo de un cambio remoto, *polling* con 20 y 50 clientes más 40 médicos, aperturas en frío simultáneas, blobs de 8 MB con el pool de 5, `/api/backup` con límite de 512 MB, base caída al arrancar, base caída en marcha (3 modos), reinicio del servidor, y crecimiento de `docs` y `doc_history`.

**No auditado o solo inferido:**
- Rendimiento real en Render (0,1 CPU de base, latencia entre Virginia y Buenos Aires, red celular).
- Tamaño real de las fotos: no tengo fotos reales y no debía usarlas. Hice la proyección con supuestos explícitos.
- Los planes, backups, PITR y alta disponibilidad de Render. No consulté la documentación externa por la regla 1, así que lo que digo sale de lo que se conoce de los planes y queda marcado como "a confirmar".
- Safari/iOS: su límite de `localStorage` también ronda los 5 MB, pero no lo probé.
- El volumen real de producción: lo estimé con los números que pidió el director.

## Resultados medidos (resumen numérico)

| Medida | 0,5 años | 1 año | 3 años | 5 años |
|---|---|---|---|---|
| Registros en `docs` | 10.693 | 21.250 | 63.636 | 105.938 |
| `/api/docs` desde 0: MB sin comprimir / con gzip (si hubiera) | — | 9,0 / 1,8 | 27,0 / 5,3 | 45,0 / 8,8 |
| `/api/docs` desde 0: tiempo en el servidor local (páginas de 5.000, ~85 ms c/u) | — | 0,35–0,47 s | 1,06–1,16 s | 1,8–1,9 s |
| Caracteres que ocuparía en `localStorage` (límite medido en Chromium: **5.242.880**) | 4,29 M (entra) | 8,54 M (**no entra**) | 25,6 M | 42,6 M |
| Apertura en frío en Chromium con CPU x4 (red local) | — | 9,3 s | 23,7 s | 50,2 s |
| Memoria JS del celular (heap) | — | 81 MB | 113 MB | 136 MB |
| `compute()` con CPU x4 | — | 159 ms | 606 ms | 953 ms |
| Render Inicio con CPU x4 | — | **1.279 ms** | **7.713 ms** | **17.350 ms** |
| Render Caja | — | 817 ms | 5.942 ms | 15.319 ms |
| Render Control de stock | — | **1.678 ms** | **14.016 ms** | **38.577 ms** |
| Render Cuenta del médico (lista / un médico) | — | 413 / 459 ms | 2.357 / 1.384 ms | 4.208 / 2.125 ms (21.748 nodos) |
| Render Stock para el balance | — | 399 ms | 1.111 ms | 1.854 ms |
| Render Stock / Movimientos / Dirección | — | 180 / 237 / 154 ms | 636 / 874 / 588 ms | 859 / 1.078 / 884 ms |
| Tamaño de la base (docs + historial + índices) | — | 38 MB | 99 MB | 159 MB |

El render incluye `compute()`, porque `render()` lo llama (app.html:492). Con 2.000 a 4.000 registros, la auditoría previa medía 24–103 ms por pantalla; ahora la pendiente es casi cuadrática.

Carga en el servidor:

| Escenario | Resultado |
|---|---|
| 20 clientes con *polling* cada 5 s, base de 5 años | p50 2 ms, p95 3 ms, RSS 66 MB |
| 50 clientes | p50 2 ms, p95 3 ms, máx 5 ms |
| 50 clientes + 40 médicos en el portal | equipo p95 3 ms; **médicos p50 29 ms, p95 125 ms, máx 261 ms**; RSS 105 MB |
| 10 aperturas en frío simultáneas, 5 años (sin límite) | 5,9 s cada una; *polling* p95 255 ms; **RSS máx 332 MB** |
| 25 aperturas en frío simultáneas, 5 años | 14,7 s cada una; *polling* p95 673 ms; RSS 337 MB |
| 10 aperturas en frío, 5 años, **cgroup 0,5 CPU / 512 MB** | **13,4 s** cada una; *polling* p95 555 ms, máx 710 ms; RSS 345 MB |
| 20 subidas simultáneas de 8 MB + 20 descargas (cgroup) | todas OK; **RSS 415 MB**; *polling* p95 1,9 s |
| `/api/backup` con 5 años (cgroup) | 53 MB en 3,1 s, RSS 309 MB; **2 simultáneos: el proceso muere por falta de memoria (OOM)** |
| Reinicio del servidor con un pendiente en el celular | el aviso dice "1 sin enviar"; **se envía solo, todo guardado a los 9,8 s** |

---

## Hallazgos (ordenados por gravedad)

### RND-01 — A los ~7 meses de datos, la copia local no entra en `localStorage`: al reabrir, la app muestra casi todo vacío
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Sincronización (shim.js) / toda la app |
| Tipo | Error comprobado |
| Gravedad | P0 Crítico |
| Probabilidad | Alta (pasa sola cuando crece el volumen; con ~21.000 registros por año, a los ~7 meses) |
| Descripción | `shim.js` guarda **todo el historial** en `localStorage` (`fqs_cache`) y aparte el número de secuencia (`fqs_seq`). Cuando el cache supera ~5,24 M de caracteres, `setItem` falla, pero `put()` se traga el error (shim.js:11). En cambio `fqs_seq`, que es chico, **sí se guarda** (shim.js:48). En la apertura siguiente el celular arranca con el cache vacío y pide solo lo posterior a esa secuencia. El servidor no le manda nada viejo, así que la app queda trabajando con unos pocos registros. |
| Evidencia | `reload.js` (base de 1 año): la 1.ª apertura tiene `S.mov 21221` y `LS {"cache":0,"seq":"\"21271\""}`. **Al recargar: `S.mov 18`**, y la pantalla Inicio muestra "0 cirugías registradas hoy", "8 productos sin stock" (calculado sobre el stock inicial). Captura: `work/rendimiento/recarga_vacia.png`. Límite medido en Chromium: `5242308` caracteres en un valor. Umbral, con `umbral.js`: 0,5 años da `cache 4288070`, entra y la reapertura conserva los 10.651 registros. 0,7 años da `cache 0` y `mov_tras_reabrir 18`. A 403 caracteres por registro, el límite se cruza cerca de los **13.000 registros**. |
| Archivo y ubicación | public/shim.js:11 (`put` con `catch(e){}`), :13-14, :48 (`put(LS_CACHE…); put(LS_SEQ…)`) |
| Pasos para reproducir | 1) `node gen.js <base> 1`. 2) Levantar la app contra esa base. 3) Abrir en Chromium y esperar a que sincronice. 4) Recargar. 5) Mirar `S.mov.length` y la pantalla Inicio. |
| Resultado esperado | Al reabrir se ven todos los datos, o la app avisa y vuelve a bajar todo. |
| Resultado observado | Se ven 18 de 21.202 movimientos. Stock, caja, cuentas de médicos, liquidaciones y Dirección se calculan sobre datos incompletos y no hay ningún aviso. Sin conexión, la app abre vacía. |
| Impacto operativo | Toda decisión tomada en la app (qué reponer, saldos de caja, cuánto le debe cada médico) sale mal en cualquier celular que se reabra. Se pierde además el modo sin conexión, que justamente sirve en el quirófano. |
| Impacto económico | Alto: cobros a médicos, caja y compras sobre datos equivocados. Además dispara RND-02. |
| Solución propuesta | Corto plazo (2–3 h): si `put(LS_CACHE)` falla, **no guardar** `LS_SEQ` (o guardarlo en "0") y avisar. Así el costo es volver a bajar todo, pero nunca mostrar datos incompletos. Mediano plazo (1–2 días): pasar el cache a **IndexedDB**, que admite cientos de MB, y/o que el cliente reciba solo lo vigente (por ejemplo los últimos 12 meses más saldos o stock calculados en el servidor). |
| Complejidad | Baja para el parche (2–3 h); Media para IndexedDB (8–16 h) |
| Verificación de la corrección | Correr `reload.js` y `umbral.js` con la base de 1 año: tras recargar, `S.mov.length` tiene que ser igual al de la 1.ª apertura. |
| Estado vs auditoría previa / PR abierto | Nuevo. La auditoría previa midió con ~180 KB de datos y no pudo verlo. |

### RND-02 — Con el cache roto, la app reescribe faltantes automáticos ya anulados o pedidos
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Compras / faltantes automáticos (`autoFalt`) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta una vez que pasa RND-01 (lo dispara cualquier usuaria al abrir la app) |
| Descripción | `autoFalt` arma el id `auto-<prod>-i<nI>` y, si no lo ve en `S.mov`, hace `set`, que **reemplaza el documento entero** en el servidor (server.js:279-280). En el estado de RND-01, `S.mov` no tiene los registros viejos: `nI` da 0 y el faltante anterior no se ve. Entonces la app pisa el registro existente y le borra `anul` y el estado. |
| Evidencia | `pisa.js`: 1) se anula `auto-4-i0` por API (`update estado:"pedido", anul:{…}`). 2) Brenda abre la app y después la recarga. `doc_history`: `29376 update pedido anul=t` seguido de **`29377 set pendiente anul=f vio=Brenda`**. Estado final en `docs`: `pendiente` y sin `anul`. |
| Archivo y ubicación | public/app.html:428-432 (`autoFalt`, `db.collection("mov").doc(id).set(...)`); server.js:279-280 |
| Pasos para reproducir | Ver `work/rendimiento/pisa.js <id>` con la base de 1 año. |
| Resultado esperado | Una anulación o un "pedido" no se revierten solos. |
| Resultado observado | El faltante vuelve a "pendiente" y aparece de nuevo en la lista de compras. |
| Impacto operativo | Pedidos duplicados y faltantes "fantasma" que reaparecen. |
| Impacto económico | Compras repetidas; menor que RND-01. |
| Solución propuesta | Arreglar RND-01. Además, para registros automáticos, usar una operación de "crear si no existe" en el servidor (`ON CONFLICT DO NOTHING`, como ya hace `/m/api/write`, server.js:456) en lugar de `set`. |
| Complejidad | Baja (2–3 h) |
| Verificación de la corrección | Repetir `pisa.js`: el historial no debe mostrar un `set` posterior a la anulación. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### RND-03 — Las pantallas tardan cada vez más (curva casi cuadrática) y cada cambio de otra usuaria congela el celular
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Front-end: Inicio, Caja, Control de stock, Cuenta del médico |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta (crece con el uso) |
| Descripción | `render()` recalcula todo (`compute()` ordena todos los movimientos) y varias funciones recorren todo `S.mov` **dentro de un bucle**. `facPagado(f)` filtra todos los pagos por cada factura (O(facturas × movimientos)), `ocById` hace un `find` lineal por llamada y `anomalos()` ordena el historial de cada producto en cada ítem de cada cirugía. Además, cada registro nuevo de otra usuaria dispara `changed()` → `compute()` + `render()` completos, y la auditoría previa ya vio que son dos renders porque hay dos suscripciones. |
| Evidencia | `render.out` (CPU x4): Inicio 1.279 / 7.713 / 17.350 ms; Caja 817 / 5.942 / 15.319 ms; Control de stock 1.678 / 14.016 / 38.577 ms (1 / 3 / 5 años). Perfil (`prof.js`, 3 años, CPU x1): Inicio 1.521 ms, de los cuales **`facPagado` 615 ms**, `ocById` 313 ms, `vVencidos` 236 ms y `ctaLineas` 121 ms. Control: **`anomalos` 2.874 de 3.316 ms**. Cambio remoto (`cambio.js`, CPU x4): tareas largas de `[1232,146,138]` ms con 1 año y `[3792,1313,1294]` ms con 3 años en Inicio. Mis datos no enlazan facturas con OC (`oc:""`). Con datos reales `facControl` llama además a `ocById` por factura, así que el costo real puede ser mayor. |
| Archivo y ubicación | public/app.html:734 (`vivos`), :735 (`ocById`), :769 (`facPagado`), :1336-1342 (`anomalos`), :1924 (`cajaPagadoEn`), :370 (`compute`), :477 (`changed`), :492 (`render` llama a `compute`) |
| Pasos para reproducir | `node gen.js <base> 3`, levantar la app y correr `node render.js` y `node prof.js`. |
| Resultado esperado | Menos de 200 ms por interacción (INP "bueno") en un celular medio. |
| Resultado observado | Más de 1 s ya con 1 año de datos, y decenas de segundos con 5 años. Mientras tanto el celular no responde a toques. |
| Impacto operativo | En el quirófano, cada carga de una compañera traba los celulares de las demás. Con 3 años la app se vuelve inusable en Inicio y Control. |
| Impacto económico | Tiempo del personal; riesgo de cargas duplicadas por impaciencia. |
| Solución propuesta | (a) Índices en memoria una sola vez por `compute()`: `pagosPorFac`, `movPorId` (Map) y `egrPorMes`. Así `facPagado`, `ocById` y `cajaPagadoEn` pasan a O(1). Son 3–4 h. (b) En `anomalos`, mantener el historial ordenado o usar una mediana incremental, y calcularla solo al abrir Control (2 h). (c) No llamar `compute()` dos veces (`changed` + `render`) y hacer un solo `notify` por lote (2 h). (d) Más adelante: limitar el historial que se procesa (ver RND-01). |
| Complejidad | Media (8–12 h en total) |
| Verificación de la corrección | `render.js` con 3 años: Inicio y Caja por debajo de 300 ms y Control por debajo de 1 s con CPU x4. |
| Estado vs auditoría previa / PR abierto | La auditoría previa (5-frontend-ds §3) concluyó "no hay un problema grave de fluidez" con pocos datos y señaló el doble render. Ese doble render sigue. Lo de la escala es nuevo. |

### RND-04 — El servidor se cae entero si la base corta las conexiones (falta `pool.on('error')`)
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | server.js / pool de Postgres |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (reinicios y mantenimiento de la base de Render, cortes de red) |
| Descripción | Cuando una conexión ociosa del pool se corta, `pg-pool` emite `error`. Como no hay ningún listener, Node termina el proceso. |
| Evidencia | `caida.sh`, con el corte de conexiones del proxy. Log: `Error: Connection terminated unexpectedly … Emitted 'error' event on BoundPool instance at: Client.idleListener (pg-pool/index.js:62)`. Después, `healthz 000` (servidor caído). |
| Archivo y ubicación | server.js:25-30 (pool sin `on('error')`) |
| Pasos para reproducir | `node proxy.js &`, levantar la app con `DATABASE_URL` hacia el puerto 5544, hacer unas consultas, `echo cut > /tmp/rnd_proxy_mode` y revisar el log. |
| Resultado esperado | Registrar el error y descartar la conexión, sin caerse. |
| Resultado observado | El proceso termina. Render lo reinicia, pero se cortan las requests en curso y hay un rato sin servicio. |
| Impacto operativo | Caídas breves cada vez que la base se reinicia. Las subidas en curso (fotos) fallan. |
| Impacto económico | Bajo por evento, porque la cola del celular reintenta. |
| Solución propuesta | `pool.on('error', e => console.error('pg', e.message))`, además de `process.on('unhandledRejection')` con registro. |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | Repetir el `cut`: el servidor sigue vivo y la siguiente consulta funciona. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### RND-05 — Si la base no responde, el pool queda colgado para siempre y `/healthz` sigue diciendo "ok"
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | server.js / pool, healthz |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja-Media (cortes de red parciales, base saturada o sin disco) |
| Descripción | El pool no tiene `connectionTimeoutMillis`, `statement_timeout`, `query_timeout` ni `keepAlive`. Si la base acepta la conexión pero no contesta, las 5 conexiones del pool quedan esperando sin límite. Las requests siguientes hacen cola para siempre, **también después de que la base vuelve**. `/healthz` devuelve 200 sin consultar la base (server.js:225), así que Render no detecta el problema ni reinicia. |
| Evidencia | Proxy en modo `blackhole`: 7 pedidos a `/api/docs` quedan 90 s sin respuesta mientras `healthz 200 0,001 s`. Con el proxy otra vez en `ok`: `tras volver la base: 000 10,0 s`, y **60 s después sigue `000 20,0 s` con `healthz 200`**. |
| Archivo y ubicación | server.js:25-30, :225 |
| Pasos para reproducir | Ver `caida.sh`, `echo blackhole > /tmp/rnd_proxy_mode`. |
| Resultado esperado | Error 503 en pocos segundos, healthz en rojo y recuperación automática cuando vuelve la base. |
| Resultado observado | La app queda colgada indefinidamente y en Render parece sana. |
| Impacto operativo | La app queda "sin conexión" para todos hasta que alguien reinicie el servicio a mano. Los celulares guardan pendientes (bien), pero nadie ve datos nuevos. |
| Impacto económico | Medio (horas sin sistema). |
| Solución propuesta | `new Pool({ max: 5, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000, query_timeout: 30000, statement_timeout: 30000, keepAlive: true })`. Además, `/healthz` con `SELECT 1` y timeout de 2 s, que devuelva 503 si falla, más un `/livez` simple si se quiere separar. |
| Complejidad | Baja (1–2 h) |
| Verificación de la corrección | `blackhole` → 503 en menos de 6 s y healthz 503; `ok` → recuperado sin reiniciar. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### RND-06 — Cada apertura baja todo el historial, sin comprimir (9 MB con 1 año, 45 MB con 5)
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | /api/docs + shim.js |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta (por RND-01, después de los ~7 meses pasa en *cada* apertura) |
| Descripción | El primer `pull` pide desde `since=0` todos los registros de la historia, anulados incluidos, en páginas de 5.000. El servidor no comprime nada (sin `Content-Encoding`), y `app.html` (431 KB, 133 KB con gzip) va con `no-store`. |
| Evidencia | `docs.js`: 9,02 / 27,03 / 45,02 MB (con gzip serían 1,77 / 5,30 / 8,84 MB). En Chromium con CPU x4 en red local: **9,3 / 23,7 / 50,2 s** hasta tener datos. Con 0,5 CPU (cgroup) y 10 aperturas simultáneas de 5 años: **13,4 s cada una**. `curl -H 'Accept-Encoding: gzip'` responde sin `Content-Encoding`. |
| Archivo y ubicación | server.js:159-161 (`send` sin compresión), :260-265; public/shim.js:39-52 |
| Pasos para reproducir | `node docs.js` contra cada base. |
| Resultado esperado | Apertura de pocos segundos en 4G. |
| Resultado observado | Decenas de MB por apertura. En 4G a 10 Mbit/s, 9 MB son ~7 s más de red y 45 MB unos 36 s (estimado). |
| Impacto operativo | Aperturas lentas y consumo de datos móviles. Sin wifi puede no terminar nunca. |
| Impacto económico | Bajo directo; indirecto por tiempo perdido. |
| Solución propuesta | (1) gzip/brotli con `zlib` en `send` para JSON y HTML de más de 1 KB (1 h, baja 5 veces el tamaño). (2) `ETag` y `Cache-Control: no-cache` en `app.html` (1 h). (3) De fondo, junto con RND-01: que el cliente baje solo los últimos N meses más un resumen. |
| Complejidad | Baja (gzip/ETag 2 h); Alta (resumen en el servidor, más de 16 h) |
| Verificación de la corrección | `docs.js` con `Accept-Encoding`: bytes transferidos más o menos 5 veces menores. |
| Estado vs auditoría previa / PR abierto | La auditoría previa (5-frontend-ds) señaló "HTML sin compresión, no-store"; **sigue**. Lo del volumen es nuevo. |

### RND-07 — Disco de 1 GB: las fotos y PDF van dentro de Postgres, sin límite ni limpieza
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Base de datos / blobs / doc_history |
| Tipo | Riesgo potencial |
| Gravedad | P1 Alto |
| Probabilidad | Media (depende de cuántas fotos se suban) |
| Descripción | Los datos ocupan unos 30 MB por año: 38 / 99 / 159 MB medidos con 1 / 3 / 5 años, y `doc_history` pesa lo mismo que `docs`. Eso no es problema. Lo que llena el disco son los **blobs**: cada foto se achica a 1.800 px en JPEG 0,82 (app.html:2216-2218), pero los PDF suben tal cual hasta 8 MB. Nada se borra, ni siquiera los blobs huérfanos de una subida cuyo registro no se guardó. Con el disco lleno, Postgres deja de aceptar escrituras. |
| Evidencia | Tamaños medidos en `gen.out`. Proyección **con supuestos** (no medí fotos reales): ~300 KB por foto. Escenario A, solo facturas con foto (~520 por año): ~160 MB por año, el disco se llena en ~4–5 años. Escenario B, facturas + la mitad de las salidas y cobros con comprobante (~2.900 por año, que es la proporción de mis datos sintéticos): **~870 MB por año, se llena en ~1 año**. A eso hay que sumarle WAL, índices y los 30 MB por año de datos. |
| Archivo y ubicación | server.js:48-50, :331-337, :462-468; render.yaml (`diskSizeGB: 1`) |
| Pasos para reproducir | Contar blobs y tamaño en producción: `SELECT count(*), pg_size_pretty(sum(length(data))) FROM blobs;` y `pg_database_size`. No lo corrí en producción por la regla 1. |
| Resultado esperado | Alerta antes del 80 % y blobs fuera de la base o con un tope. |
| Resultado observado | Sin monitoreo, sin tope y sin limpieza. |
| Impacto operativo | Con el disco lleno no se puede cargar nada: los celulares acumulan pendientes. |
| Impacto económico | Medio: un plan de disco mayor cuesta poco, pero la caída sin aviso cuesta más. |
| Solución propuesta | (1) Que Juan revise hoy el uso de disco en el panel de Render y configure una alerta (0 h de código). (2) Subir `diskSizeGB` a 5–10 GB (costo mensual bajo; a confirmar en el tarifario de Render). (3) Mediano plazo: mover los blobs a almacenamiento de objetos (S3/R2) o al menos limitar los PDF a 3 MB y comprimir los JPEG a 1.600 px / 0,75. |
| Complejidad | Baja (configuración); Media (mover blobs, 8–12 h) |
| Verificación de la corrección | Consulta de tamaño mensual; alerta probada. |
| Estado vs auditoría previa / PR abierto | Nuevo. PR #38 (pg_dump diario a la Mac) incluye los blobs en cada copia: con ~1 GB, son 30 copias de 1 GB en la Mac y 1 GB de salida diaria desde Render. |

### RND-08 — `/api/backup` arma todo en memoria: con 5 años, dos descargas a la vez matan el proceso
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | /api/backup |
| Tipo | Error comprobado (con 5 años de datos y límite de 512 MB) |
| Gravedad | P2 Medio |
| Probabilidad | Baja (hoy hay pocos datos; con años de uso y dos personas descargando a la vez) |
| Descripción | Hace `SELECT` de todos los docs, `JSON.stringify` de todo y `res.end`, sin streaming. Lo puede pedir cualquiera con la clave común. |
| Evidencia | cgroup de 512 MB: 1 año, 10,7 MB en 0,52 s con RSS 192 MB. 3 años, 32 MB con RSS 235 MB y 2 simultáneos OK. 5 años, 53,5 MB en 3,1 s con **RSS 309 MB**; con **2 simultáneos el kernel mata el proceso**: `Memory cgroup out of memory: Killed process … (node) anon-rss:535028kB`, y después `healthz` no responde. |
| Archivo y ubicación | server.js:405-410 |
| Pasos para reproducir | Ver la sección "backup" de los comandos (curl a `/api/backup` en paralelo con el proceso en el cgroup). |
| Resultado esperado | Backup por streaming con memoria acotada. |
| Resultado observado | Pico de memoria proporcional a la base; OOM con concurrencia. |
| Impacto operativo | Caída del servicio para todos mientras Render reinicia. |
| Impacto económico | Bajo |
| Solución propuesta | Streaming con cursor (`pg-cursor` o páginas por `seq`), escribiendo el JSON por partes; permitir un solo backup a la vez. Que el respaldo serio sea `pg_dump` (PR #38) o el de Render. |
| Complejidad | Baja-Media (3–4 h) |
| Verificación de la corrección | Con 5 años y 3 backups simultáneos, RSS por debajo de 200 MB y servidor vivo. |
| Estado vs auditoría previa / PR abierto | Nuevo. Relacionado con PR #38, que no usa este endpoint. Cruce con Seguridad: cualquier usuaria con la clave común descarga todo. |

### RND-09 — Portal de médicos: cada consulta de 5 s recorre toda la tabla (sin índices sobre `data->>'t'`)
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | /m/api/docs, /api/mail/liq, /m/_blob |
| Tipo | Riesgo potencial (medido localmente) |
| Gravedad | P2 Medio |
| Probabilidad | Media (cuantos más médicos con el portal abierto, peor) |
| Descripción | En **cada** poll del portal se ejecuta la consulta de alias, sin `seq` y por lo tanto con *Seq Scan* completo, y la primera carga filtra por `data->>'t'` y `data->>'cirujano'`, también con *Seq Scan*. La base de Render tiene 0,1 CPU, así que cada recorrido completo cuesta, según estimo, unas 10 veces más que acá. |
| Evidencia | EXPLAIN ANALYZE con 1 año: alias `Seq Scan … Rows Removed by Filter: 21264`, 18,2 ms; filtro del médico 26,0 ms; mail 12,9 ms; blob del médico 11,8 ms. Con 5 años: alias `Parallel Seq Scan` 33 ms × 3 workers; filtro 47 ms × 3; mail 32 ms; blob 29 ms. Con carga (`load.js` M=40): médicos **p50 29 ms, p95 125 ms**, contra 2 ms del equipo. 40 portales abiertos son 8 consultas por segundo, cada una con un recorrido completo. |
| Archivo y ubicación | server.js:436, :440-443, :303, :472-473 |
| Pasos para reproducir | Correr los EXPLAIN del informe sobre la base de 5 años. |
| Resultado esperado | Consultas con índice, de menos de 1 ms. |
| Resultado observado | Recorrido completo de `docs` en cada poll de cada médico. |
| Impacto operativo | Con la base de 0,1 CPU, decenas de médicos conectados pueden saturarla y frenar a todo el equipo. |
| Impacto económico | Bajo |
| Solución propuesta | `CREATE INDEX docs_t ON docs ((data->>'t'));`, más índices parciales `ON docs ((data->>'a')) WHERE data->>'t'='malias'` y `ON docs ((data->>'med')) WHERE data->>'t' IN ('mcargo','mcobro','mficha','mhist')`. Cachear los alias en memoria e invalidarlos al escribir un `malias`. |
| Complejidad | Baja (2–3 h) |
| Verificación de la corrección | Los EXPLAIN pasan a `Index Scan`; con `load.js` M=40, médicos p95 por debajo de 10 ms. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### RND-10 — Con cola sin conexión y `localStorage` casi lleno, lo pendiente no queda guardado aunque el aviso diga que sí
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | shim.js (cola offline) |
| Tipo | Error comprobado (en condición forzada) |
| Gravedad | P2 Medio |
| Probabilidad | Baja (ventana angosta antes de RND-01, o con otras claves grandes en `localStorage`) |
| Descripción | `put(LS_PEND)` también se traga el error de cuota. La franja dice "guardados en este celular", pero si se cierra la app el registro se pierde. |
| Evidencia | `PEND=1 node umbral.js` con `localStorage` lleno hasta el límite: `pendiente en memoria: Sin conexión · 1 sin enviar | fqs_pend en localStorage: null`. |
| Archivo y ubicación | public/shim.js:11, :74, :118 |
| Pasos para reproducir | Ver `umbral.js` (rellena `localStorage`, se pone sin conexión y hace `db.collection("mov").doc(...).set`). |
| Resultado esperado | Si no se pudo guardar, avisar "no se guardó en este celular, no cierres la app". |
| Resultado observado | Aviso tranquilizador y registro solo en memoria. |
| Impacto operativo | Pérdida silenciosa de una carga hecha sin señal. |
| Impacto económico | Puntual (un consumo o un cobro no registrado). |
| Solución propuesta | Que `put` devuelva éxito o error; si falla `LS_PEND`, mostrar un aviso crítico. Con RND-01 resuelto (cache en IndexedDB), la ventana desaparece. |
| Complejidad | Baja (1–2 h) |
| Verificación de la corrección | Repetir `umbral.js`: aparece el aviso crítico. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### RND-11 — Aperturas en frío simultáneas y blobs de 8 MB: picos de memoria cerca de los 512 MB
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | server.js (readBody, /api/docs, /_blob) |
| Tipo | Riesgo potencial (medido) |
| Gravedad | P2 Medio |
| Probabilidad | Media (a la mañana, cuando todas abren la app) |
| Descripción | Cada página de 5.000 docs se arma entera en memoria: las filas, más el `map` y el `JSON.stringify`, que da ~2 MB. Los blobs se leen y se escriben completos en memoria; `pg` usa formato texto, así que el bytea viaja en hex, el doble de bytes. `readBody` admite 8 MB por request sin límite de requests simultáneas. |
| Evidencia | 10 aperturas en frío con 5 años: RSS 332 MB sin límite y 345 MB con cgroup de 0,5 CPU; *polling* p95 555 ms y máx 710 ms. 20 subidas + 20 descargas de 8 MB: **RSS 415 MB**, *polling* p95 1,9 s, ninguna falla. |
| Archivo y ubicación | server.js:163-170, :260-265, :331-345 |
| Pasos para reproducir | `N=20 K=10 node load.js` y `U=20 node blobs.js` con `CG=1 ./srv.sh`. |
| Resultado esperado | Memoria acotada y latencia del poll estable. |
| Resultado observado | Margen chico contra 512 MB si además coincide un backup (RND-08). |
| Impacto operativo | Posible reinicio por OOM en momentos pico. |
| Impacto económico | Bajo |
| Solución propuesta | Bajar la página a 1.000–2.000 docs; servir blobs con `Cache-Control` (ya está) y por streaming; limitar las subidas simultáneas; gzip (RND-06), que también achica el buffer de salida. |
| Complejidad | Baja-Media (3–5 h) |
| Verificación de la corrección | Repetir `load.js` y `blobs.js`: RSS por debajo de 250 MB. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### RND-12 — Disponibilidad: una sola instancia, base sin réplica y respaldo externo todavía pendiente
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Infraestructura (render.yaml) |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Baja-Media |
| Descripción | `render.yaml` define un web `starter` (una sola instancia) y un Postgres `0.1c-256mb` de 1 GB, sin alta disponibilidad. Si la base de Render se pierde o se corrompe, la recuperación depende de los backups propios de Render; la PITR de los planes pagos (días de retención a confirmar en el panel) **no la verifiqué**. Del JSON manual (`/api/backup`) y del PR #38, que no está mergeado. El backup JSON **no incluye blobs, `doc_history` ni `medicos`**. Al arrancar sin base, el servidor termina (`process.exit(1)`, server.js:488) y Render lo reinicia en bucle hasta que la base vuelve. Eso es aceptable. |
| Evidencia | render.yaml; server.js:405-410 (solo `docs` y `dir_log`); prueba de arranque con base inexistente: `No se pudo preparar la base: connect ECONNREFUSED` y el proceso termina. Reinicio con un pendiente: se recupera solo en 9,8 s (`reinicio.js`). |
| Archivo y ubicación | render.yaml; server.js:405-410, :488 |
| Pasos para reproducir | — |
| Resultado esperado | RPO de 24 h o menos con copia fuera de Render y restauración probada; RTO definido. |
| Resultado observado | El respaldo fuera de Render depende de que alguien descargue el JSON a mano, y ese JSON está incompleto. |
| Impacto operativo | Ante una pérdida de la base, se pierden las fotos, el historial y los accesos de médicos. |
| Impacto económico | Potencialmente alto (registros contables), con baja probabilidad. |
| Solución propuesta | 1) Mergear PR #38 y **probar una restauración** completa una vez por trimestre. 2) Confirmar en el panel de Render la retención de backups y PITR del plan. 3) Ajustar la retención del PR #38 cuando los blobs crezcan (por ejemplo 7 diarias + 4 semanales). 4) Que healthz chequee la base (RND-05). Una réplica o HA no se justifica por costo para esta escala. |
| Complejidad | Baja (2–4 h, más una prueba de restauración) |
| Verificación de la corrección | Acta de una restauración de prueba en una base local. |
| Estado vs auditoría previa / PR abierto | PR #38 abierto: cubre la copia diaria con pg_dump; falta mergearlo y probar la restauración. |

### RND-13 — `app.html` (431 KB) se baja entera, sin comprimir, en cada apertura
| Campo | Valor |
|---|---|
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | server.js (/, /shim.js) |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Alta |
| Descripción | `Cache-Control: no-store` y sin gzip: 430.919 bytes contra 133.242 con gzip -9. El service worker es "red primero", así que con conexión siempre la baja completa. |
| Evidencia | `curl -D - -H 'Accept-Encoding: gzip, br' /` responde sin `Content-Encoding` y con `no-store`. `gzip -9c public/app.html | wc -c` da 133242. |
| Archivo y ubicación | server.js:255, :159-161; public/sw.js:19-25 |
| Pasos para reproducir | El curl de arriba. |
| Resultado esperado | 304 con ETag cuando no cambió; gzip cuando cambió. |
| Resultado observado | 431 KB en cada apertura. |
| Impacto operativo | Pequeño en wifi; notable con mala señal. |
| Impacto económico | Nulo |
| Solución propuesta | ETag con `SW_VER` (que ya existe) + `no-cache` + gzip precalculado al arrancar. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | La segunda apertura recibe 304. |
| Estado vs auditoría previa / PR abierto | Ya reportado (5-frontend-ds: "325 KB sin compresión y no-store") y **sigue**. Ahora pesa 431 KB. |

---

## Lo que salió bien (comprobado)
- **Polling normal:** 50 clientes cada 5 s sobre 5 años de datos dan p50 2 ms y p95 3 ms, porque `/api/docs?since=` usa el índice `docs_seq` (EXPLAIN: `Index Scan using docs_seq`, 0,08 ms). No es un cuello de botella.
- **Reinicio del servidor:** el registro hecho durante la caída queda "1 sin enviar" y se guarda solo, con un único registro en la base (sin duplicados), a los 9,8 s.
- **Consultas puntuales de la app** (mail de liquidación, blob del médico): lentas en términos relativos (12–32 ms), pero raras.

## Recomendaciones (por costo/beneficio)

| Orden | Acción | Horas | Resuelve |
|---|---|---|---|
| 1 | No guardar `fqs_seq` si el cache no se guardó, y avisar | 2–3 | RND-01 (lo crítico), RND-02 |
| 2 | `pool.on('error')` + timeouts del pool + healthz con `SELECT 1` | 2 | RND-04, RND-05 |
| 3 | Revisar hoy el uso de disco en Render y poner alerta; subir el disco | 0–1 | RND-07 |
| 4 | gzip + ETag en `send` | 2 | RND-06, RND-13, parte de RND-11 |
| 5 | Índices `data->>'t'` y parciales + cache de alias | 2–3 | RND-09 |
| 6 | Maps en `compute()` (pagos por factura, movimientos por id), `anomalos` solo en Control y un solo `compute`/`notify` | 8–12 | RND-03 |
| 7 | Cache en IndexedDB y/o historial recortado + saldos en el servidor | 16–40 | RND-01/03/06 de fondo |
| 8 | Backup por streaming; mergear PR #38 y probar una restauración | 4–6 | RND-08, RND-12 |
| 9 | Blobs fuera de Postgres (S3/R2) o tope a los PDF | 8–12 | RND-07, RND-11 |

Con 1 + 2 + 3 + 4 + 5 (unas 10 h) desaparecen los riesgos de datos incompletos y de caída sin recuperación. Con 6, la app sigue fluida unos 2 a 3 años más. Con 7, escala sin límite práctico.

## Puntaje propuesto para la dimensión Rendimiento y disponibilidad

**38 / 100.**
- A favor: el servidor es liviano, el *polling* es eficiente gracias al índice `seq`, la cola sin conexión resiste reinicios y la carga actual es baja.
- En contra:
  - Un defecto de diseño (todo el historial en `localStorage`) que, con el volumen esperado de un año, **muestra datos incompletos y corrompe faltantes** antes de los 8 meses.
  - Renders que con datos reales pasan de 1 s y llegan a decenas de segundos.
  - Sin timeouts, sin manejo de errores del pool y con un healthz que no detecta la caída de la base.
  - Disco chico con las fotos adentro.
- Si se aplican las recomendaciones 1 a 5, el puntaje subiría a unos 65.

## Pedidos de revisión cruzada
- **Integridad de datos / Arquitectura:** RND-01 y RND-02 (datos incompletos en el cliente, `set` que pisa documentos). Conviene revisar los otros escritores automáticos (`fixRepetidos`, que renumera OC) en el mismo estado degradado.
- **Seguridad:** `/api/backup` accesible con la clave común (RND-08); los blobs no se pueden borrar ni tienen límite por usuario (RND-07, RND-11).
- **Financiero / Stock:** con RND-01 activo, los saldos de caja, las cuentas de médicos y el stock se calculan sobre 18 registros sin ningún aviso; conviene que lo verifiquen en sus pantallas.
- **Testing:** sumar `umbral.js`/`reload.js` y `render.js` con la base de 1 año como prueba de regresión de volumen.
- **Integraciones / Backup:** PR #38 (pg_dump con blobs; retención de 30 copias vs crecimiento del disco).
