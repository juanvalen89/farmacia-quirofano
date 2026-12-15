# Auditoría de rendimiento y disponibilidad — segunda auditoría (Agente 11)

Fecha: 2026-12-14. Versión auditada: rama `claude/auditoria-2` (igual a `main` con los PR 41 a 53).

**Aclaración permanente.** Todo se midió en un contenedor local, no en Render. El plan real es `starter` (0,5 CPU y 512 MB de memoria) con Postgres `0.1c-256mb` y 1 GB de disco (`render.yaml`). Los números sirven para comparar volúmenes entre sí y para ver tendencias. Las proyecciones llevan supuestos, que se indican. Nunca se tocó producción.

## Resumen para directores

1. **Lo más grave de la auditoría anterior quedó resuelto.** La copia de datos del celular ya no se "vacía" al pasar de 5 MB: ahora se guarda en un almacén grande del navegador (IndexedDB). Lo probé con 36.000 y 90.000 registros: al reabrir, están todos.
2. **El servidor aguanta bien el uso normal.** Con 15 y con 50 usuarios a la vez (mucho más que la clínica), la mitad de los pedidos se responde en 3 milésimas de segundo y no hubo errores. La memoria usada quedó en la mitad del límite.
3. **El servidor ya no se cae si la base de datos se corta.** Lo probé cortando conexiones de varias formas: sigue vivo y se recupera solo.
4. **Lo que NO se arregló: la app se pone lenta a medida que se acumulan datos.** En un celular de gama media, las pantallas Inicio, Caja y Control de stock tardan 0,2 a 0,3 segundos con 6 meses de datos, 2 a 3 segundos con 2 años y 14 a 21 segundos con 5 años. Es casi igual a lo medido hace dos días. La causa está identificada y es barata de corregir.
5. **Cada cambio que carga otra persona congela el celular de quien tiene todo el historial.** Con 2 años, hasta 6 segundos. Con 5 años, 30 segundos. Las circulantes casi no lo sufren, porque reciben menos datos. Lo sufren Dirección y administración.
6. **Error nuevo encontrado: abrir la app en un celular nuevo baja los mismos datos muchas veces.** La app pide novedades cada 5 segundos sin fijarse si el pedido anterior terminó. Con 2 años de datos bajó 74 MB para traer 14 MB y tardó 2 minutos 44 segundos. Con 5 años y red de celular, no terminó en 15 minutos.
7. **Todo sigue viajando sin comprimir.** La página pesa 469 KB y se baja entera cada vez que se abre. Comprimida pesaría 119 KB. Los datos comprimidos pesarían la quinta parte.
8. **El disco de 1 GB se puede llenar en menos de un año** si se sacan unas 11 fotos por día. No hay limpieza ni alarma. Cuando se llena, la base deja de aceptar registros.
9. **No hay monitoreo ni alertas.** Si la app se cae un sábado, nadie se entera hasta que alguien la abre. Hay un solo servidor y una sola base.
10. **El respaldo depende de una Mac prendida.** Si pasa un desastre, se pierde hasta un día de trabajo (más, si la Mac estuvo apagada). Volver a tener la app andando requiere a una persona técnica: horas, no minutos.
11. **Una escritura lenta puede frenar a todos.** Las escrituras pasan de a una (candado global). Si una se demora y hay 5 esperando, también se frenan las lecturas, y la verificación de salud falla. Lo reproduje.
12. **Nota propuesta: 2,5 sobre 5.** Mejoró la robustez del servidor y se cerró el bloqueante. Sigue sin resolverse la lentitud con volumen, la falta de compresión, el disco y el monitoreo, y apareció un error nuevo en la primera apertura.

Hallazgos actuales: 12 (0 P0, 5 P1, 5 P2, 2 P3).

## Alcance, método y cobertura real

**Datos sintéticos.** Generé tres bases (`gen2.js`): 6 meses (8.960 registros), 2 años (36.147) y 5 años (90.250). Supuestos por día hábil: 12 cirugías de 10 a 30 renglones, 10 ingresos, 2 facturas, 12 egresos, 10 cargos y 6 cobros de médicos, 3 arqueos; cierres semanales y mensuales; 20 médicos y 25 proveedores. Nombres del tipo "Dr. Prueba A". El volumen real de la clínica no lo conozco: si opera menos, los plazos se estiran en proporción.

**Servidor.** Medí con el proceso Node encerrado en 0,5 CPU y 512 MB (cgroup, un mecanismo de Linux para limitar recursos) cuando el script lo indica. La base Postgres local no estuvo limitada: en Render tiene 0,1 CPU y 256 MB, así que las consultas pesadas serán más lentas allá.

**Celular.** Chromium con Playwright, pantalla de 390×844, CPU frenada 4× y red simulada de 4 Mbps de bajada, 1,5 Mbps de subida y 80 ms de demora ("4G regular"). Script: `cliente.js`.

**Qué probé:** carga completa y sondeo de `/api/docs`, `/api/write`, `/api/backup`, login, portal de médicos, índices (EXPLAIN), memoria, 15 y 50 usuarios durante 150 s, base caída (varios escenarios), reinicio, candado de escritura, y en el celular: apertura en frío, reapertura, apertura sin red, `compute()`, `render()` de 13 pantallas, funciones nuevas, costo de un cambio ajeno, copia en IndexedDB.

**Qué NO pude auditar (cobertura real):**
- Render real: tiempos de despliegue, reinicios, latencia desde Buenos Aires a Virginia, comportamiento del Postgres de 256 MB.
- El volumen y el uso de disco reales de producción.
- Celulares reales (Android de gama media, iPhone/Safari). Safari maneja IndexedDB distinto y puede borrar la copia tras días sin uso; no lo probé.
- Carga completa con 5 años y red lenta: no terminó en 15 minutos, así que no tengo el número final.
- Base "colgada" con conexiones ya abiertas que dejan de responder: mi simulador solo afectaba conexiones nuevas (el punto 5 de `caida.out` no prueba ese caso). Por código, cada consulta espera hasta 60 s.
- Subidas simultáneas de archivos de 8 MB (RND-11): no las repetí.
- Xubio, Treelan y lectura de facturas con IA: sin medir (no se tocan sistemas externos).
- Las corridas de carga fueron cortas (150 s). No hay prueba de resistencia de horas.
- Una corrida de 6 meses dio 86 s de apertura en frío y no la pude repetir (las dos siguientes dieron 10,8 s). La dejo anotada como no explicada.

**Advertencia sobre una evidencia.** `load2.out` y `explain_y2.txt` se midieron cuando la base de "2 años" tenía 78.802 registros, porque la prueba de escrituras (`wps.js`) le había agregado 41.602 cirugías. Es un caso más pesado que 2 años: los resultados de carga son conservadores. Antes de medir el celular la limpié (36.347 registros).

## Resultados medidos

### Servidor (evidencias `serv_*.json`, `load2.out`, `wps.out`, `mem.out`, `login.out`)

| Medida | 6 meses | 2 años | 5 años |
|---|---|---|---|
| Registros | 8.960 | 36.147 | 90.250 |
| Carga completa, Dirección o administración (sin comprimir) | 3,5 MB | 14,0 MB | 35,0 MB |
| La misma, si se comprimiera con gzip | 0,7 MB | 2,8 MB | 7,1 MB |
| Carga completa de una circulante (filtrada por perfil) | 2,1 MB | 8,5 MB | 21,2 MB |
| Tiempo del servidor por ventana de 5.000 (p50) | 40 ms | 35 ms | 41 ms |
| Sondeo `since` cada 5 s (p95) | 3,1 ms | 2,0 ms | 3,0 ms |
| Escritura simple (p95) | 3,5 ms | 3,8 ms | 3,7 ms |
| Sondeo del portal de médicos (p50) | 7,8 ms | 26,6 ms | 64,2 ms |
| `/api/backup`: tamaño / tiempo / memoria máxima | 4,2 MB / 0,08 s / 152 MB | 16,9 MB / 0,39 s / 207 MB | 42,3 MB / 0,83 s / 317 MB |
| Base de datos (registros + historial, sin fotos) | 20 MB | 49 MB | 130 MB |

Carga con usuarios personales de distintos perfiles, 150 s, Node en 0,5 CPU y 512 MB (base con 78.802 registros):

| Usuarios | Sondeo p50 / p95 / p99 | Escritura p50 / p95 / p99 | Errores | CPU media | Memoria máxima |
|---|---|---|---|---|---|
| 15 | 3,2 / 13,5 / 174 ms | 3,0 / 15,4 / 224 ms | 0 | 3 % | 222 MB |
| 50 | 3,1 / 30,1 / 253 ms | 3,0 / 14,0 / 360 ms | 0 | 5 % | 275 MB |

Los p99 altos coinciden con las aperturas en frío simultáneas que incluye la prueba (3 a la vez, dos veces). Escrituras por segundo con el candado global: 573 a 1.094 registros por segundo con 0,5 CPU (`wps.out`). La clínica necesita menos de 1 por segundo: el candado no es un cuello de botella en uso normal.

### Celular (evidencias `cliente_*.json`, `cliente_y5_4g.txt`, `perfil_y5.txt`)

CPU frenada 4×. Sesión con clave común y Dirección (ve todo), salvo la columna de la circulante.

| Medida | 6 meses | 2 años | 2 años, circulante | 5 años |
|---|---|---|---|---|
| Registros en el celular | 9.247 | 36.297 | 16.517 | 90.400 |
| Apertura en frío hasta poder usar (red 4 Mbps) | 10,8 s | **164 s** | 73 s | **no terminó en 900 s** |
| MB bajados en esa apertura / MB necesarios | 5,1 / 4,0 | **74,0 / 14,5** | 33,6 / 9,0 | — |
| Apertura en frío sin límite de red (solo CPU) | — | — | — | 44,9 s |
| Reapertura con red (desde la copia local) | 2,1 s | 24,0 s | 3,1 s | 205,9 s |
| Reapertura sin red | 1,2 s | 8,7 s | 1,2 s | 90,7 s |
| Copia en IndexedDB (en disco) | 1,0 MB | 3,9 MB | 2,3 MB | 9,6 MB |
| Reescritura de la copia en cada cambio (bloqueo) | 0,08 s | 0,33–0,43 s | 0,23 s | 1,2–1,4 s |
| Memoria JS (heap) | 9 MB | 41 MB | 23 MB | 71 MB |
| `compute()` | 53 ms | 240 ms | 155 ms | 619 ms |
| Render Inicio | 0,24 s | **2,3 s** | 0,17 s | **14,1 s** |
| Render Caja | 0,21 s | **2,6 s** | sin permiso | **15,2 s** |
| Render Control de stock | 0,30 s | **3,3 s** | sin permiso | **21,0 s** |
| Render Pedidos | 0,40 s | 1,1 s | 0,38 s | 8,8 s |
| Render Liquidación (primera vez / siguientes) | 0,33 / 0,17 s | 2,7 / 0,69 s | — | 17,0 / 1,8 s |
| Render Cuenta del médico (lista / un médico) | 0,10 / 0,16 s | 0,45 / 0,72 s | — | 1,5 / 1,8 s |
| Render Stock / Movimientos / Dirección | 0,07 / 0,08 / 0,05 s | 0,21 / 0,27 / 0,18 s | 0,17 / 0,18 / — | 0,56 / 0,83 / 0,52 s |
| Un cambio de otra persona, estando en Inicio (tarea más larga) | 0,67 s | **6,4 s** | 0,65 s | **30,6 s** |
| Un cambio de otra persona, estando en Stock | 0,25 s | 1,5 s | 0,65 s | 4,0 s |

La columna de 5 años se midió sin límite de red (con red lenta la apertura no terminó). Los tiempos de pantalla no dependen de la red.

Funciones nuevas (una llamada, CPU 4×):

| Función | 6 meses | 2 años | 5 años | Comentario |
|---|---|---|---|---|
| `ncAplicadas()` | 2 ms | 8 ms | 25 ms | Bien |
| `provsL()` (primera / con memoria) | 1 / 0 ms | 1 / 0 ms | 6 / 0 ms | Bien |
| `ctaMovs()` / `ctaSaldo("ARS")` | 5 / 10 ms | 26 / 27 ms | 81 / 102 ms | Aceptable |
| `costoAl()` × 1.000 | 2 ms | 7 ms | 21 ms | Bien |
| `parecidos()` | 0,6 ms | 0,4 ms | 1,1 ms | Bien |
| `ajustesPend("mes")` | 10 ms | 148 ms | 563 ms | Crece |
| `ajustesPend("sem")` | 128 ms | **2.264 ms** | **14.770 ms** | Lenta: se recalcula tras cada cambio |
| `anomalos()` | 151 ms | **3.101 ms** | **20.198 ms** | Lenta: explica Control de stock |

**Dónde se va el tiempo** (perfil de CPU con 5 años, `perfil_y5.txt`): en Inicio y Caja, el 74 % y el 69 % del tiempo se gasta en `provPend()` → `facPagado()` → `vivos("pago")` (`app.html:601`, `765`, `809`). Por cada factura se recorren otra vez todos los registros: 2.610 facturas × 90.000 registros. En Control de stock, el 85 % es `anomalos()` (`app.html:1441`), que reordena el historial en cada renglón.

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| RND-01 copia local >5 MB abre vacía (P0) | **CORREGIDO** | `cliente_y2.json`: `mov_reapertura 36299`; `cliente_y5_sin_red_lenta.json`: `mov_reapertura 90402`; `localStorage_chars 13`. |
| RND-02 faltantes automáticos reescritos con el cache roto | **CORREGIDO** (por causa) | La causa (abrir vacío) ya no ocurre; en mis corridas `mov` = `mov_tras_auto` (la app no reescribió nada al abrir). |
| RND-03 pantallas cada vez más lentas | **SIGUE** | Inicio 14,1 s, Caja 15,2 s, Control 21,0 s con 5 años (antes 17,4 / 15,3 / 38,6 s con algo más de datos). → PERF2-02 |
| RND-04 el servidor se cae si la base corta | **CORREGIDO** | `caida.out` 4) y 7): `servidor vivo \| docs 200 \| write 200`; log: `base: conexión inactiva perdida`. |
| RND-05 base que no responde deja el pool colgado y `/healthz` dice ok | **PARCIAL** | `/healthz` ahora consulta la base: 503 con puerto cerrado y con el pool agotado (`candado.out`). No pude probar conexiones abiertas que dejan de contestar. |
| RND-06 cada apertura baja todo sin comprimir | **SIGUE** | `serv_y5.json`: `"content_encoding": "ninguna"`, 35,02 MB. → PERF2-03 |
| RND-07 disco de 1 GB con fotos adentro | **PARCIAL** | Hay cuota diaria por persona (`server.js:252`), pero de 300 MB. Sin limpieza ni alerta. → PERF2-04 |
| RND-08 `/api/backup` en memoria | **PARCIAL** | Ahora pide Dirección. Sigue en memoria: 2 a la vez = 504 MB; 4 a la vez = el sistema mata el proceso (`mem.out`). → PERF2-07 |
| RND-09 portal de médicos recorre toda la tabla | **SIGUE** | `explain_y5.txt` Q5: `Seq Scan on docs ... 63.957 ms`; sondeo p50 64 ms. → PERF2-09 |
| RND-10 cola sin conexión en `localStorage` casi lleno | **NO VERIFICADO** por mí | El agente de datos lo informa vigente (DAT2-18). `localStorage` ya no guarda la copia, así que es menos probable. |
| RND-11 picos de memoria con aperturas en frío y archivos de 8 MB | **PARCIAL** | 10 aperturas en frío con 5 años: 221 MB (antes 345). No repetí las subidas de 8 MB. |
| RND-12 instancia única, sin réplica, respaldo pendiente | **PARCIAL** | Existe `scripts/backup-mac` (otros agentes lo restauraron). Sigue instancia única y sin alertas. → PERF2-05 |
| RND-13 `app.html` sin comprimir en cada apertura | **SIGUE** | 469.018 bytes (antes 431 KB), `Cache-Control: no-store`, sin `Content-Encoding`. → PERF2-03 |

Resumen: 3 corregidos, 5 parciales, 4 siguen, 1 no verificado.

## Lo que salió bien (comprobado)

- **Sondeo normal:** p95 de 2 a 3 ms con cualquier volumen. Usa el índice `docs_seq` (`explain_y5.txt` Q4: 0,014 ms).
- **Filtro por perfil:** no encarece. La ventana filtrada de una circulante tarda 24 a 30 ms contra 31 a 41 ms sin filtro.
- **Candado global en uso normal:** 573 a 1.094 escrituras por segundo con 0,5 CPU.
- **Base caída:** con el puerto cerrado responde 503/500 en milisegundos y vuelve sola al reconectar. Con conexiones cortadas o terminadas por el administrador, el servidor sigue vivo.
- **Reinicio:** local vuelve a atender en 0,15 s. La sesión sigue válida después del reinicio.
- **Memoria:** 50 usuarios con aperturas en frío: 275 MB de 512.
- **Apertura sin red:** el *service worker* (programa del navegador que guarda la pantalla) funciona: sin red, la app abre con sus datos.
- **Funciones nuevas de plata:** `ncAplicadas`, `costoAl`, `provsL`, `ctaMovs`, `ctaSaldo` y `parecidos` son rápidas.
- **Perfil de circulante:** con 2 años, todas sus pantallas responden en menos de 0,4 s.

## Hallazgos actuales

### PERF2-01 — Al abrir en un celular nuevo, la app baja los mismos datos varias veces a la vez

| Campo | Detalle |
|---|---|
| Identificador | PERF2-01 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Sincronización del celular (`public/shim.js`) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta. Ocurre siempre que la carga completa tarda más de 5 segundos: celular nuevo, copia borrada, cambio de perfil o restauración de la base. |
| Descripción | La app pide novedades cada 5 segundos. La función que las pide (`pull`) no se fija si el pedido anterior sigue en curso. Durante una carga larga se acumulan pedidos iguales que compiten por la red. Además, una respuesta vieja que llega tarde vuelve atrás el número de secuencia y hace bajar de nuevo lo que ya estaba. |
| Evidencia concreta (salida real) | `cliente_y2.json`: `"frio_usable_ms":164152,"frio_bytes_MB":74.04` para 14 MB de datos. Traza: `["/api/docs?since=15000",30047,33346], ["/api/docs?since=15000",33335,34921], ["/api/docs?since=15000",34890,42397], ["/api/docs?since=15000",35047,48074], ["/api/docs?since=15000",40046,48421] ...` y, después de terminar: `["synced",164148,36297],["/api/docs?since=20000",75046,164289]`. Circulante: `"frio_bytes_MB":33.59` para 8,5 MB. Con 5 años: `page.waitForFunction: Timeout 900000ms exceeded` (`cliente_y5_4g.txt`). |
| Archivo y ubicación | `public/shim.js:82` (`pull`, sin guarda), `:208` (`setInterval` cada 5 s), `:203-204` (también al evento `online` y al volver a la pestaña). |
| Pasos para reproducir | 1) Levantar la app con la base de 2 años. 2) `PORT=4111 TAG=y2 node AUDITORIA/scripts/rendimiento/cliente.js`. 3) Mirar `frio_traza` y `frio_bytes_MB`. |
| Resultado esperado | Una sola descarga en curso por vez. Con 4 Mbps, 14 MB deberían bajar en unos 28 s. |
| Resultado observado | 74 MB bajados y 164 s con 2 años. Con 5 años no terminó en 15 minutos. |
| Impacto operativo | Un celular nuevo (o uno que cambió de usuario o de perfil) puede quedar minutos en "Cargando los datos…". Gasta el plan de datos. Carga de más al servidor: cada pedido repetido arma 2 MB en memoria. Empeora con cada mes de datos. |
| Impacto económico | Indirecto: tiempo del personal y consumo de datos móviles. No hay error en montos. |
| Solución propuesta | Una bandera `pulling` en `pull()` (si hay uno en curso, el nuevo no arranca). Aceptar una respuesta solo si su `seq` es mayor que el actual. |
| Complejidad (horas) | 1 a 2 |
| Verificación de la corrección | Repetir `cliente.js` con 2 años: `frio_bytes_MB` cerca de 14,5 y ningún `since` repetido en `frio_traza`. |
| Estado vs auditoría anterior | Nuevo (el código ya existía; no se había detectado porque la medición anterior no limitaba la red). |

### PERF2-02 — Inicio, Caja y Control de stock se vuelven inutilizables con el paso del tiempo; cada cambio ajeno congela la pantalla

| Campo | Detalle |
|---|---|
| Identificador | PERF2-02 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Pantallas (`public/app.html`): Inicio, Caja, Control de stock, Pedidos, Liquidación |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Segura con el tiempo. Hoy depende del volumen real: con 6 meses no se nota; con 2 años ya molesta. |
| Descripción | Varias cuentas recorren todos los registros una vez por cada factura o por cada renglón. El tiempo crece casi con el cuadrado del volumen. Además, cada novedad dispara dos redibujos completos (uno por la colección `mov` y otro por `kits`), y `changed()` y `render()` llaman a `compute()` cada uno. El resultado guardado de `ajustesPend` se descarta en cada cambio. |
| Evidencia concreta (salida real) | `cliente_y5_sin_red_lenta.json`: `"Inicio":{"primera_ms":14272,"ms":14062`, `"Caja":{..."ms":15248`, `"Control de stock":{..."ms":20995`, `"anomalos":20198.2`, `"ajustesPend_sem_frio":14770`; cambio ajeno en Inicio: `"tarea_mas_larga_ms":30606,"bloqueo_total_ms":39822`. `cliente_y2.json`: Inicio 2318, Caja 2606, Control 3268, cambio ajeno `"tarea_mas_larga_ms":6439`. `perfil_y5.txt`: `Inicio: (anónima) @602 48% \| (anónima) @766 26% \| (anónima) @810 9%`; `Control de stock: anomalos @1442 85%` (restar 1 a la línea por el `<script>` que agrega el servidor). |
| Archivo y ubicación | `public/app.html:601` (`provPend`), `:809` (`facPagado`), `:765` (`vivos`), `:1441` (`anomalos`), `:1102-1103` (`ajustesPend`/`ajustesCalc`), `:2097` (`cajaPagadoEn`), `:505` (`changed`), `:520` (`render` llama a `compute`), `:330-331` (dos suscripciones); `public/shim.js:70` (`notify` avisa a todas). |
| Pasos para reproducir | `PORT=4111 TAG=y2 node cliente.js` y `PORT=4111 node perfil.js` con las bases de 2 y 5 años. |
| Resultado esperado | Pantallas en menos de 1 s en un celular de gama media con varios años de datos. Un solo redibujo por novedad. |
| Resultado observado | 2 a 3 s con 2 años; 14 a 21 s con 5 años. Un cambio ajeno congela 6 s (2 años) y 30 s (5 años) a quien tiene todo el historial. |
| Impacto operativo | Agustina (administración) y Juan (Dirección) son quienes cargan todo el historial. En un día con 100 cambios de otras personas, la pantalla se les congela 100 veces. Mientras está congelada no se puede tocar nada. Una circulante casi no lo nota (0,65 s con 2 años). |
| Impacto económico | Horas de trabajo perdidas en administración y riesgo de doble carga por toques repetidos. No cuantificable con precisión. |
| Solución propuesta | 1) En `compute()`, armar una sola vez un mapa "pagos por factura" y "registros por tipo", y que `facPagado`, `vivos` y `cajaPagadoEn` lo usen. 2) En `anomalos`, mantener la mediana sin reordenar en cada renglón y calcularla solo al entrar a Control. 3) Un solo aviso por sondeo (no uno por colección) y un solo `compute()` por redibujo. 4) Que la memoria de `ajustesPend` dependa de los cierres y no de todo `S.mov`. De fondo: no mandar al celular el historial cerrado de años anteriores. |
| Complejidad (horas) | 8 a 12 (puntos 1 a 4). De fondo: 16 a 40. |
| Verificación de la corrección | `cliente.js` con 5 años: Inicio, Caja y Control por debajo de 1,5 s; `tarea_mas_larga_ms` del cambio ajeno por debajo de 2 s. Sumarlo a la batería como prueba de volumen. |
| Estado vs auditoría anterior | Sigue (RND-03). Solo se sacó `anomalos` de Inicio. |

### PERF2-03 — La página y los datos viajan sin comprimir, y la página no se guarda en el celular

| Campo | Detalle |
|---|---|
| Identificador | PERF2-03 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Servidor (`server.js`), respuestas HTTP |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Segura: pasa en cada apertura. |
| Descripción | El servidor no comprime ninguna respuesta (ni gzip ni brotli, dos formas estándar de achicar lo que viaja). La página principal se manda con `no-store`: el celular la baja entera cada vez. El *service worker* tampoco ahorra, porque siempre va primero a la red. |
| Evidencia concreta (salida real) | `cliente_*.json`: `"cabeceras":{"/":"sin comprimir / no-store","/shim.js":"sin comprimir / no-store","/api/docs":"sin comprimir / no-store"}`. Tamaños: `public/app.html 469018 gzip 146952 br 119110`; `shim.js 13319 gzip 5015`. `serv_y5.json`: `"MB": 35.02, "MB_si_gzip": 7.1, "content_encoding": "ninguna"`. |
| Archivo y ubicación | `server.js:231-234` (`send`, sin compresión, `no-store`), `:412` (página), `public/sw.js:19-27` (red primero). |
| Pasos para reproducir | `curl -s -H 'Accept-Encoding: gzip, br' -D - -o /dev/null -b cookie 127.0.0.1:4111/` y mirar que no hay `Content-Encoding`. |
| Resultado esperado | Página de unos 120 a 150 KB y datos a la quinta parte; página revalidada con ETag (el celular pregunta "¿cambió?" y recibe un "no" de pocos bytes). |
| Resultado observado | 469 KB en cada apertura; hasta 35 MB en una carga completa. |
| Impacto operativo | Con 4 Mbps, la página tarda cerca de 1 s solo en bajar. La carga completa de 2 años tarda 28 s en el mejor caso (5,7 s si estuviera comprimida). Con wifi flojo del quirófano, más. |
| Impacto económico | Bajo y directo: ancho de banda de Render y datos móviles del personal. |
| Solución propuesta | En `send`: si el pedido acepta `br` o `gzip` y la respuesta pasa de 1 KB, comprimir (`zlib`, ya viene con Node). Dejar la página y `shim.js` precomprimidas en memoria al arrancar. ETag con la versión para la página. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | `cabeceras` de `cliente.js` debe decir `br` o `gzip`; `frio_bytes_MB` con 2 años por debajo de 3,5. Medir CPU del servidor con 50 usuarios para confirmar que la compresión no lo satura. |
| Estado vs auditoría anterior | Sigue (RND-06 y RND-13). La página creció de 431 a 469 KB. |

### PERF2-04 — El disco de 1 GB se puede llenar en meses: fotos e historial dentro de la base, sin limpieza ni alarma

| Campo | Detalle |
|---|---|
| Identificador | PERF2-04 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Base de datos (tablas `blobs` y `doc_history`), `render.yaml` |
| Tipo | Riesgo potencial |
| Gravedad | P1 alto |
| Probabilidad | Media a alta en 6 a 30 meses, según cuántas fotos y PDF se suban. No conozco el uso real del disco. |
| Descripción | Las fotos y los PDF se guardan dentro de Postgres. El historial de cambios guarda una copia entera del registro anterior en cada cambio y nunca se limpia. Las sesiones vencidas tampoco se borran. La cuota nueva limita a 150 archivos o 300 MB por persona y por día (el triple con la clave común): no protege un disco de 1 GB. No hay alerta de espacio. |
| Evidencia concreta (salida real) | `gen2.out` (5 años, sin fotos): `"docs_b":"50749440","hist_b":"71303168","db_b":"130064911"` → unos 26 MB por año. 200 fotos de 250 KB: `"blobs_b":"53338112"`. `server.js:252`: `CUOTA = { equipo: { n: ... \|\| 150, mb: ... \|\| 300 }`. `render.yaml`: `diskSizeGB: 1`. |
| Archivo y ubicación | `render.yaml:35` (`diskSizeGB: 1`), `server.js:252-257` (cuota), `:508` (historial con `antes`), `:595-599` (subida de archivos). No existe ninguna tarea de limpieza. |
| Pasos para reproducir | Proyección con supuestos (descontando unos 100 MB de sistema). A) 11 fotos por día hábil de 350 KB (JPEG de 1.800 px, como las achica la app): 84 MB por mes → el disco se llena en unos 10 a 11 meses. B) 5 fotos de 250 KB por día: 27 MB por mes → unos 30 meses. C) Si además se sube un PDF de 3 MB por día: 65 MB más por mes → unos 6 meses en el caso A. Los registros y el historial solos suman unos 2 MB por mes. |
| Resultado esperado | Fotos fuera de la base o disco holgado; alerta al 70 %; limpieza de sesiones vencidas y política de retención del historial. |
| Resultado observado | Todo crece sin tope dentro de 1 GB. |
| Impacto operativo | Con el disco lleno, Postgres rechaza toda escritura: no se pueden cargar cirugías ni caja hasta que alguien agrande el disco. Lo cargado queda en los celulares, en cola. |
| Impacto económico | Agrandar el disco cuesta poco. El costo real es la parada: medio día sin registrar. |
| Solución propuesta | Hoy: mirar el uso real en el panel de Render y subir el disco a 5 o 10 GB. Activar la alerta de disco de Render. Después: guardar fotos en un almacenamiento de archivos (S3/R2) y limpiar sesiones vencidas. Para el historial, decidir una retención con el agente de datos (es evidencia de auditoría: no borrar sin acordarlo). |
| Complejidad (horas) | 0,5 (disco y alerta); 8 a 12 (fotos afuera) |
| Verificación de la corrección | Consulta mensual `pg_database_size`; alerta de prueba; proyección actualizada con datos reales. |
| Estado vs auditoría anterior | Sigue (RND-07), parcial: se agregó la cuota diaria. |

### PERF2-05 — Disponibilidad: un solo servidor, una sola base, sin monitoreo ni alertas, y recuperación manual

| Campo | Detalle |
|---|---|
| Identificador | PERF2-05 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Infraestructura (`render.yaml`, `scripts/backup-mac/`) |
| Tipo | Riesgo potencial |
| Gravedad | P1 alto |
| Probabilidad | Baja por mes, pero segura en algún momento (mantenimiento de Render, error en un despliegue, disco lleno). |
| Descripción | Hay una instancia de la app y una base sin réplica. No hay monitoreo externo ni aviso por caída, por disco o por respaldo fallido (el aviso del respaldo aparece solo en la pantalla de la Mac). El respaldo corre una vez por día si la Mac está prendida. Restaurar es un procedimiento de consola. |
| Evidencia concreta (salida real) | `render.yaml`: un servicio `plan: starter` y una base `plan: 0.1c-256mb`; ninguna sección de alertas. `scripts/backup-mac/backup.sh`: `CADA_HORAS=20`, `CONSERVAR=30`, aviso con `osascript` (solo en la Mac). `LEEME.md`: restauración con `pg_restore` a mano. |
| Archivo y ubicación | `render.yaml:1-36`; `scripts/backup-mac/backup.sh`; `scripts/backup-mac/LEEME.md`. |
| Pasos para reproducir | Lectura de la configuración. Las caídas simuladas están en `caida.out`. |
| Resultado esperado | Aviso en minutos si la app o la base no responden; respaldo en un lugar que no dependa de una computadora personal; procedimiento de recuperación ensayado y con tiempo conocido. |
| Resultado observado | **RPO** (cuánto trabajo se puede perder): hasta unas 24 h; si la Mac estuvo apagada una semana, una semana. Lo que quedó en los celulares se puede volver a enviar, pero no es un respaldo. **RTO** (cuánto se tarda en volver): no medido en producción; estimo de 2 a 8 horas con una persona técnica disponible, y más si no la hay. No verifiqué si el plan de Render incluye recuperación a un punto en el tiempo: hay que mirarlo en el panel. |
| Impacto operativo | Una caída un día de quirófano deja a todos trabajando en modo sin conexión (la app lo soporta) pero sin verse entre sí: el stock y la caja de cada celular divergen hasta que vuelve. |
| Impacto económico | Un día de registros perdido implica rehacer a mano cirugías, caja y cuentas de médicos; riesgo de consumos sin facturar. |
| Solución propuesta | 1) Monitor externo gratuito que consulte `/healthz` cada minuto y avise por mail o WhatsApp a Juan. 2) Alertas de Render (servicio caído, disco). 3) Respaldo diario también desde un servicio en la nube (tarea programada hacia un depósito cifrado), además de la Mac. 4) Ensayo de restauración trimestral con tiempo anotado. 5) Evaluar el plan de base con recuperación a un punto en el tiempo. |
| Complejidad (horas) | 1 (monitor y alertas); 4 a 6 (respaldo en la nube y ensayo) |
| Verificación de la corrección | Apagar el servicio de prueba y comprobar que llega el aviso; restaurar una copia en una base nueva y levantar la app encima. |
| Estado vs auditoría anterior | Sigue (RND-12), parcial: ahora existe el respaldo de la Mac. |

### PERF2-06 — Una escritura lenta frena a todos: el candado global más un pool de 5 conexiones bloquea también las lecturas y hace fallar `/healthz`

| Campo | Detalle |
|---|---|
| Identificador | PERF2-06 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Servidor: `/api/write`, pool de conexiones |
| Tipo | Error comprobado (el efecto); que ocurra en producción es un riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Baja en uso normal (una escritura tarda 3 ms). Sube si la base de 0,1 CPU se satura, por ejemplo durante un respaldo o una carga completa. |
| Descripción | Todas las escrituras toman el mismo candado (`pg_advisory_xact_lock`) y esperan en fila. Cada una ocupa una conexión mientras espera. El pool (grupo de conexiones a la base) tiene 5. Con 5 escrituras esperando, no quedan conexiones para leer ni para la verificación de salud. |
| Evidencia concreta (salida real) | `candado.out` (candado tomado 8 s desde afuera, 6 escrituras): `"escrituras":[{"status":200,"ms":7560},...]`, `"lecturas_durante":[{"a_los_ms":808,"status":200,"ms":7253}]`, `"healthz":[{"a_los_ms":809,"status":503,"ms":5006}`. Con 3 escrituras: `"lectura_max_ms":7`, healthz 200. |
| Archivo y ubicación | `server.js:35-45` (pool `max: 5`), `:449` y `:783` (candado), `:357-360` (`/healthz`). |
| Pasos para reproducir | `PORT=4111 DB=<base> HOLD=8 W=6 node AUDITORIA/scripts/rendimiento/candado.js`. |
| Resultado esperado | Las lecturas y `/healthz` no dependen de la fila de escrituras. |
| Resultado observado | Con 6 escrituras en espera, la lectura tardó 7,3 s y `/healthz` devolvió 503. |
| Impacto operativo | Render usa `/healthz` para decidir si reinicia el servicio. Una fila de escrituras lentas puede provocar un reinicio en el peor momento. Todos ven "Sin conexión" unos segundos. |
| Impacto económico | Bajo. No se pierden datos: los celulares reintentan. |
| Solución propuesta | Tomar el candado con tiempo máximo corto (`SET LOCAL lock_timeout = '5s'`) y contestar 503 para que el celular reintente. Reservar conexiones para lectura (pool aparte de 2 para escrituras) o subir el pool a 10. Que `/healthz` use una conexión propia. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | Repetir `candado.js` con `W=10`: lecturas por debajo de 50 ms y `/healthz` 200. |
| Estado vs auditoría anterior | Nuevo (el candado es de la etapa 1). |

### PERF2-07 — `/api/backup` arma toda la base en memoria: varias descargas juntas matan el servidor

| Campo | Detalle |
|---|---|
| Identificador | PERF2-07 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Servidor: `/api/backup` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja: ahora exige la clave de Dirección. Puede pasar con toques repetidos o varias pestañas, con varios años de datos. |
| Descripción | La copia en JSON lee todos los registros, los convierte a texto y los manda de una vez. Con 5 años ocupa unos 300 MB de memoria para un archivo de 42 MB. |
| Evidencia concreta (salida real) | `mem.out`: 1 copia `"rss_max_MB":285`; 2 a la vez `"rss_max_MB":504`; 4 a la vez `"backup":[{"error":"UND_ERR_SOCKET"} ×4]`, después `/healthz` sin respuesta y en el registro del sistema: `Memory cgroup out of memory: Killed process (node) anon-rss:514872kB`. |
| Archivo y ubicación | `server.js:720-727`. |
| Pasos para reproducir | Base de 5 años, Node limitado a 512 MB: `CG=1 ./srv2.sh 4111 a2_perf_y5; PORT=4111 BK=4 node mem.js; dmesg \| tail`. |
| Resultado esperado | La copia sale por partes (flujo), con memoria constante, y de a una por vez. |
| Resultado observado | Con 2 copias simultáneas queda a 8 MB del límite; con 4, el sistema mata el proceso. Además, esta copia no incluye fotos, historial ni usuarios. |
| Impacto operativo | Caída de la app para todos durante el reinicio. |
| Impacto económico | Bajo. |
| Solución propuesta | Enviar por partes con un cursor (de a 2.000 registros) y permitir una sola copia a la vez (la segunda recibe 429). O retirar esta ruta y dejar solo `pg_dump`. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | `BK=4 node mem.js` con 5 años: memoria máxima por debajo de 200 MB y servidor vivo. |
| Estado vs auditoría anterior | Sigue (RND-08), parcial: ahora pide Dirección. |

### PERF2-08 — La copia local se reescribe entera en cada cambio

| Campo | Detalle |
|---|---|
| Identificador | PERF2-08 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Copia local del celular (`public/shim.js`, IndexedDB `fq_datos`) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Segura: ocurre en cada novedad recibida. |
| Descripción | Todos los registros se guardan como un único objeto bajo una sola clave. Cada vez que llega un cambio, aunque sea de un registro, se vuelve a guardar todo. El navegador copia el objeto entero en el hilo principal: mientras tanto la pantalla no responde. Confirmo lo que vio el agente de datos. El tamaño en disco que medí es menor que el suyo (el navegador comprime y mis registros son más chicos), pero el costo en tiempo es real. |
| Evidencia concreta (salida real) | `cliente_y2.json`: cambio ajeno → `"idb":[{"keys":"cache,seq,pv","sync_ms":367,"total_ms":418}`; `cliente_y5_sin_red_lenta.json`: `"sync_ms":1244,"total_ms":1330` y `"sync_ms":1355`; `"almacenamiento":{"idb_MB":9.6}`. Reapertura sin red (lectura de la copia más el primer dibujo): 8,7 s con 2 años y 90,7 s con 5 años. |
| Archivo y ubicación | `public/shim.js:47-58` (`guardarCopia`), `:50` (`putMany` con `cache` entero), `:64-69` (`view` recorre todo en cada aviso). |
| Pasos para reproducir | `cliente.js` con cualquier base; mirar `cambio_ajeno.*.idb`. |
| Resultado esperado | Guardar solo los registros que cambiaron (una fila por registro). |
| Resultado observado | 0,08 s de bloqueo con 6 meses, 0,4 s con 2 años y 1,3 s con 5 años, por cada cambio. Con 500 cambios por día y 2 años de datos, cada celular reescribe unos 2 GB diarios en su memoria interna. |
| Impacto operativo | Suma al congelamiento de PERF2-02. Gasta batería y desgasta el almacenamiento. Si el celular se queda sin lugar, la copia falla y la app avisa que necesita wifi al reabrir. |
| Impacto económico | Bajo. |
| Solución propuesta | Un almacén de IndexedDB con una fila por registro (clave `col/id`) y `put` solo de lo que trajo el sondeo, en la misma transacción que `seq`. De paso, mover ahí la cola pendiente (lo pide DAT2-18). |
| Complejidad (horas) | 4 a 6 |
| Verificación de la corrección | `cliente.js`: `sync_ms` del cambio ajeno por debajo de 20 ms con 5 años. |
| Estado vs auditoría anterior | Nuevo (viene del arreglo de RND-01; lo señaló el agente de datos). |

### PERF2-09 — El portal de médicos recorre toda la tabla en cada consulta de 5 segundos

| Campo | Detalle |
|---|---|
| Identificador | PERF2-09 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Servidor: `/m/api/docs` (portal `/medico`) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Segura; el efecto crece con los datos y con la cantidad de médicos conectados. |
| Descripción | Las consultas del portal filtran por campos internos del registro (`data->>'t'`, `cirujano`) que no tienen índice. Postgres lee toda la tabla cada vez. Lo mismo pasa con el mail de liquidación, el control de "ya enviado a Xubio" y el cálculo del mayor número de orden al arrancar. |
| Evidencia concreta (salida real) | `explain_y5.txt`: `== Q5 ... Seq Scan on docs (actual time=63.949..63.949 rows=0 loops=1) ... Execution Time: 63.957 ms`; Q6 `Parallel Seq Scan on docs ... 51.436 ms`; Q10 `Seq Scan ... 44.061 ms`. `serv_y5.json`: `"medico_sondeo": {"p50": 64.2}` contra `"sondeo_comun": {"p50": 1.2}`. |
| Archivo y ubicación | `server.js:755-761` (consultas del portal), `:537`, `:581`; índices en `:61` (solo `docs_seq`). |
| Pasos para reproducir | `psql <base de 5 años> -f AUDITORIA/scripts/rendimiento/explain.sql`. |
| Resultado esperado | Búsqueda por índice en menos de 1 ms. |
| Resultado observado | 64 ms por sondeo con 5 años, medido en una base sin límite. Con 16 médicos conectados son 16 × 64 ms cada 5 s: el 20 % de un núcleo completo, y el plan de Render da una décima de núcleo. |
| Impacto operativo | Con varios médicos mirando su cuenta, toda la app se pone lenta, porque comparten la misma base chica. |
| Impacto económico | Bajo. |
| Solución propuesta | Índice `CREATE INDEX ON docs ((data->>'t'), seq) WHERE col='mov'` y uno parcial para los alias; guardar los alias en memoria unos segundos. |
| Complejidad (horas) | 2 |
| Verificación de la corrección | `explain.sql`: Q5, Q6, Q8, Q9 y Q10 deben mostrar `Index Scan`. `medico_sondeo` p50 por debajo de 5 ms. |
| Estado vs auditoría anterior | Sigue (RND-09). |

### PERF2-10 — Si la base de datos está caída, la app ni siquiera abre, aunque el celular tenga todo guardado

| Campo | Detalle |
|---|---|
| Identificador | PERF2-10 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Servidor (sesión en cada pedido) y `public/sw.js` |
| Tipo | Error comprobado (el 500 del servidor). Lo que hace el *service worker* con ese 500 lo deduzco del código; no lo probé en el navegador. |
| Gravedad | P2 medio |
| Probabilidad | Baja: solo cuando la base no responde y el servidor sí (mantenimiento de la base, disco lleno, reinicio de Postgres). |
| Descripción | Para servir la página, el servidor consulta la base (verifica la sesión). Si la base no responde, contesta error 500 en vez de la página. El *service worker* solo usa la copia guardada de la pantalla cuando no hay red; un 500 lo deja pasar tal cual. Quien ya tenía la app abierta sigue trabajando sin conexión; quien la abre en ese momento ve un error. |
| Evidencia concreta (salida real) | `caida.out`: `2) puerto cerrado: healthz 503 ... \| docs 500 \| write 500 \| página 500 en 0.000979s \| servidor vivo`. Log: `Error: connect ECONNREFUSED ... at async quien (server.js:168:24) at async handle (server.js:406:14)`. `sw.js:21-23`: `const res = await fetch(req); ... return res;` (devuelve el 500). |
| Archivo y ubicación | `server.js:168` (`quien`), `:406`; `public/sw.js:19-29`. |
| Pasos para reproducir | `AUDITORIA/scripts/rendimiento/caida.sh` (usa un intermediario para cerrar el puerto de la base sin tocar el Postgres compartido). |
| Resultado esperado | Con la base caída, la página abre desde la copia y la app trabaja en modo sin conexión. |
| Resultado observado | Error 500 al pedir la página. |
| Impacto operativo | Durante una caída de la base, quien cierre la app o reinicie el celular no puede volver a entrar ni ver lo último, aunque lo tenga guardado. |
| Impacto económico | Bajo. |
| Solución propuesta | En `sw.js`: si la respuesta es 5xx y hay copia guardada, devolver la copia. En el servidor: ante error de base al servir `/`, contestar 503. |
| Complejidad (horas) | 1 a 2 |
| Verificación de la corrección | Prueba con Playwright: cerrar la base, recargar, y comprobar que `S.mov.length > 0` y el cartel "Sin conexión". |
| Estado vs auditoría anterior | Nuevo. |

### PERF2-11 — El login con clave personal frena a todo el servidor mientras calcula

| Campo | Detalle |
|---|---|
| Identificador | PERF2-11 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Servidor: `/login` con usuario personal |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Baja con 15 usuarios. Sube cuando vencen muchas sesiones a la vez, o ante intentos automáticos. |
| Descripción | La clave se verifica con scrypt (un cálculo lento a propósito, correcto para proteger claves). El servidor usa la versión que no cede el control (`scryptSync`). Node atiende todo con un solo hilo: mientras calcula, nadie más recibe respuesta. |
| Evidencia concreta (salida real) | `login.out` (0,5 CPU): `"N":20, ... "rafaga_ms":1177, ... "sondeo_antes_ms":{"p50":1.7}, "sondeo_durante_ms":{"n":1,"p50":1149.9}`; los fallidos también: `"rafaga_fallidos_ms":1199`. Costo de un cálculo: 27 a 28 ms sin límite (unos 60 ms con 0,5 CPU). |
| Archivo y ubicación | `server.js:148-151` (`scryptSync`). El freno de intentos (`:371`, `:378`) corta a los 10 por IP y 20 por usuario. |
| Pasos para reproducir | `CG=1 ./srv2.sh 4111 <base>; PORT=4111 N=20 node login.js`. |
| Resultado esperado | El login no demora a los demás. |
| Resultado observado | 20 logins juntos: 1,2 s sin atender a nadie. |
| Impacto operativo | Un tirón de 1 segundo, ocasional. Molesto, no grave. |
| Impacto económico | Ninguno. |
| Solución propuesta | Usar `crypto.scrypt` (asíncrono) con `util.promisify`. |
| Complejidad (horas) | 0,5 |
| Verificación de la corrección | `login.js`: `sondeo_durante_ms` p95 por debajo de 100 ms. |
| Estado vs auditoría anterior | Nuevo (los usuarios personales son de la etapa 0). También lo anotó Seguridad. |

### PERF2-12 — Sin apagado ordenado y sin limpieza de sesiones

| Campo | Detalle |
|---|---|
| Identificador | PERF2-12 |
| Agente | 11 – Rendimiento y disponibilidad |
| Módulo | Servidor: arranque y apagado |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | En cada despliegue (cada vez que se sube una versión). |
| Descripción | El servidor no escucha la señal de apagado (SIGTERM): se detiene de golpe y los pedidos en curso se cortan. Empieza a atender antes de terminar de preparar la base. La tabla `sesiones` nunca borra las vencidas. |
| Evidencia concreta (salida real) | `grep -n "process.on\|SIGTERM\|server.close" server.js` no devuelve nada. `reinicio.out`: `tras SIGTERM: healthz 000 (curl 7)`; `.153975359 s: healthz 200 docs 200`. `server.js:814-822`: `listen` antes de `migrate()`. |
| Archivo y ubicación | `server.js:814-822`; `:157` (alta de sesión; no hay borrado por vencimiento). |
| Pasos para reproducir | `AUDITORIA/scripts/rendimiento/reinicio.sh a2_perf_y5`. |
| Resultado esperado | Al recibir SIGTERM: dejar de aceptar pedidos, terminar los que están en curso (hasta 10 s), cerrar el pool y salir. |
| Resultado observado | Corte inmediato. No pude demostrar una escritura cortada a medias (la transacción se deshace y el celular reintenta), por eso queda como mejora. |
| Impacto operativo | En cada despliegue, algún celular puede ver "Sin conexión" unos segundos y reenviar. El agente de datos analizó los reenvíos (DAT2-05). |
| Impacto económico | Ninguno directo. |
| Solución propuesta | `process.on("SIGTERM", ...)` con `server.close()` y `pool.end()`; `listen` después de `migrate()`; borrar sesiones vencidas una vez por día; desplegar fuera del horario de quirófano. |
| Complejidad (horas) | 1 a 2 |
| Verificación de la corrección | `reinicio.sh` con un pedido lento en curso: debe terminar con 200 antes de que el proceso salga. |
| Estado vs auditoría anterior | Nuevo. |

## Nota propuesta para la dimensión (sobre 5)

**2,5 / 5** (la anterior fue 38/100, equivalente a 1,9/5).

A favor:
- El bloqueante RND-01 (copia local que abría vacía) está corregido y verificado con 90.000 registros.
- El servidor ya no se cae cuando la base corta y `/healthz` detecta la base caída.
- Carga de 15 y 50 usuarios sin errores, con p95 de 14 a 30 ms y memoria en la mitad del límite.
- El perfil de circulante (el que usa el celular en quirófano) anda fluido con 2 años de datos.
- Existe un respaldo diario, y otros agentes lo restauraron con éxito.

En contra:
- La lentitud con volumen (RND-03) está igual: 14 a 21 s por pantalla con 5 años, y congelamientos de 6 a 30 s por cada cambio ajeno.
- Error nuevo en la primera apertura (PERF2-01), que con datos de años y red de celular la vuelve inviable.
- Sin compresión, con disco de 1 GB sin alarma, sin monitoreo, con RPO de un día o más.
- Tres formas reproducidas de dejar el servicio sin responder: fila de escrituras, copias simultáneas, base caída al abrir.

Con PERF2-01, 02 (puntos 1 a 3), 03, 04 (disco y alerta) y 05 (monitor), unas 15 a 20 horas, la nota subiría a 4/5.

## Recomendaciones, por costo y beneficio

| Orden | Acción | Horas | Resuelve |
|---|---|---|---|
| 1 | Mirar hoy el uso de disco en Render, subirlo a 5–10 GB y activar alertas | 0,5 | PERF2-04 |
| 2 | Monitor externo de `/healthz` con aviso a Juan | 1 | PERF2-05 |
| 3 | Bandera para que no haya dos sondeos a la vez | 1–2 | PERF2-01 |
| 4 | Compresión gzip/brotli y ETag de la página | 2–3 | PERF2-03 |
| 5 | Mapas en `compute()` para pagos por factura y registros por tipo; `anomalos` solo al entrar a Control; un solo redibujo por novedad | 8–12 | PERF2-02 |
| 6 | Índice por tipo de registro | 2 | PERF2-09 |
| 7 | Tiempo máximo del candado, pool mayor y `/healthz` con conexión propia | 2–3 | PERF2-06 |
| 8 | Copia `/api/backup` por partes y de a una | 2–3 | PERF2-07 |
| 9 | `scrypt` asíncrono; apagado ordenado; el *service worker* usa la copia ante un 5xx | 3–4 | PERF2-10, 11, 12 |
| 10 | Copia local con una fila por registro (y la cola pendiente ahí) | 4–6 | PERF2-08, DAT2-18 |
| 11 | Respaldo en la nube además de la Mac y ensayo de restauración con tiempo medido | 4–6 | PERF2-05 |
| 12 | De fondo: no enviar al celular el historial cerrado; fotos fuera de la base | 24–50 | PERF2-02, 04 |

Sugiero sumar `cliente.js` con la base de 2 años a la batería `pruebas/` como prueba de volumen, con topes: apertura en frío menor a 40 s, Inicio menor a 1 s.

## Scripts y evidencias

Scripts en `AUDITORIA/scripts/rendimiento/`: `gen2.js` (datos), `srv2.sh` (servidor sobre una base existente, con límite opcional), `lib.js`, `serv.js`, `load2.js`, `wps.js`, `login.js`, `mem.js`, `explain.sql`, `caida.sh` + `proxy.js`, `candado.js`, `reinicio.sh`, `cliente.js`, `perfil.js`.

Evidencias en `AUDITORIA/evidencias/rendimiento/`: `gen2.out`, `serv_m6/y2/y5.json`, `load2.out`, `wps.out`, `login.out`, `mem.out`, `explain_y2/y5.txt`, `caida.out`, `candado.out`, `reinicio.out`, `cliente_m6.json`, `cliente_y2.json`, `cliente_y2_circ.json`, `cliente_y5_4g.txt`, `cliente_y5_sin_red_lenta.json`, `perfil_y5.txt`.

Al terminar borré mis tres bases (`a2_perf_m6`, `a2_perf_y2`, `a2_perf_y5`) y apagué mi servidor y el intermediario. Para repetir las pruebas hay que regenerarlas: `./srv2.sh 4111 a2_perf_y2 nueva && node gen2.js a2_perf_y2 2`.

## Visto al pasar (para la revisión cruzada)

- **Integridad de datos:** en PERF2-01, una respuesta vieja puede pisar en la copia local una versión más nueva de un registro y volver atrás el número de secuencia. Se corrige solo al seguir el sondeo, pero conviene que lo miren junto con DAT2-05.
- **Integridad de datos / Seguridad:** `/api/backup` (JSON) solo trae `docs` y el registro de Dirección; no trae fotos, historial ni usuarios. La copia completa es la de `pg_dump`.
- **Seguridad:** la cuota de archivos con la clave común es de 450 archivos o 900 MB por día: alcanza para llenar el disco en un día.
- **Funcional / UX:** mientras la pantalla está congelada (PERF2-02) los toques se acumulan; conviene revisar el bloqueo de doble toque en ese estado.
- **Testing:** `wps.js` y `load2.js` dejan miles de cirugías en la base donde corren; hay que usarlos sobre una base descartable. Mi script `caida.sh` tenía un `wait` que lo colgaba (corregido).
- **Arquitectura:** el servidor abre el puerto antes de terminar las migraciones (`server.js:814-822`).
