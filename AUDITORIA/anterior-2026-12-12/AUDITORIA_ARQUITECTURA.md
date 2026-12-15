# Auditoría de arquitectura de software · Farmacia de Quirófano

Agente 3 · Arquitecto de software · 2026-12-12 · Repo `/home/user/farmacia-quirofano` (`main`, commit `297cc43`). Entorno aislado: base `audit_arquitectura` en `127.0.0.1:5433`, servidor propio en el puerto 4003, **datos 100 % sintéticos**. Complemento: `MAPA_DE_LA_APLICACION.md` (mismo directorio).

## Resumen para directores

1. La aplicación funciona y cubre mucho (farmacia, compras, caja, cuentas de médicos, Dirección), pero está construida como un **prototipo**: **todas las reglas y cuentas corren en cada celular**, y el servidor solo guarda lo que le mandan, sin revisar quién lo manda ni si tiene sentido.
2. **Encontré un error grave que crece con el uso**: cuando la base llegue a unos **23.000 registros** (cantidad estimada con datos de prueba), el celular deja de poder guardar su copia. Al volver a abrir la app aparece **casi vacía** (en la prueba: 18 de 29.711 registros, cajas en $ 0, próxima orden "OC-0001"), aunque diga "En línea · todo guardado". Además, desde ese celular **se pisaron datos compartidos**: un faltante que ya estaba pedido volvió a "pendiente".
3. **Un solo registro mal cargado** (por un error de versión o a propósito) **deja la app trabada en "Cargando…" para todos**, incluido el portal de médicos. Lo comprobé.
4. Los **permisos son solo visuales**: el servidor no sabe quién está usando la app. Con la clave común se puede leer toda la caja y escribir cualquier cosa en nombre de cualquiera.
5. El código es **muy difícil de mantener**: un archivo de 430 KB, 330 funciones mezcladas, 8 de cada 10 variables con nombres de 1 a 3 letras, sin pruebas automáticas. Encontré una función duplicada que hace que **la sugerencia de proveedor nunca funcione**.
6. **No hace falta reescribir todo**. Propongo un camino en 5 etapas, sin cambiar de servidor ni de base y sin costo de infraestructura extra: primero arreglar la copia del celular y validar en el servidor; después claves por persona y permisos en el servidor; después numeración y cuentas de plata en el servidor; y recién al final, ordenar el código y sumar Xubio/Treelan.
7. Puntaje propuesto para arquitectura: **34/100**.

## Alcance y método

Qué ejecuté (todo en mi base y puerto; scripts en `/home/user/audit/work/arquitectura/`):

| Paso | Comando / script | Resultado clave |
|---|---|---|
| Lectura completa de `server.js`, `shim.js`, `sw.js`, `render.yaml`, `README.md` | `cat -n` | 23 rutas, 5 tablas |
| Medición de `app.html` | `wc`, `awk` por largo de línea, `grep -oE` | ver tabla de métricas |
| Matriz de permisos | `node perm.js` (evalúa `USERS/PERM` reales) | 7 usuarios × 22 permisos |
| Tipos de registro | `grep -oE 't:"[a-z0-9]+"'` y `'\.t==="…"'` | 31 tipos en `mov` + `kits` |
| Función duplicada | `t1.js` (Playwright) | `provDe(12)` devuelve `""` |
| Escala | `seed.js 1` (9.900 registros sintéticos = ~1 año) y `seed.js 2 b` (29.700 ≈ 3 años); `t2.js`, `t4.js` con CPU normal y CPU ×4 | tiempos y tamaños abajo |
| Límite de almacenamiento del celular | `t5.js` | 5.234.375 caracteres por valor en Chromium |
| Recarga con base grande | `t6.js` | la app abre con 18 de 29.711 registros |
| Registro mal formado | `t3.js` | app trabada en "Cargando…" |
| Antecedente | `/mnt/project-files/auditoria-ux/findings/5-frontend-ds.md`, `1-ux.md`, `6-tester.md` | verifiqué qué sigue |

No hice ningún pedido a producción ni a hosts externos. No modifiqué el repo.

## Cobertura

- **Auditado**: arquitectura general, servidor completo, capa de datos (`shim.js`), service worker, modelo de datos, permisos, motor de cálculo (`compute`, `calcMod`, `liqCx`, `ctaLineas`, `ctaSaldo`), escalabilidad medida, mantenibilidad medida, manejo de errores, historial de git.
- **No auditado / fuera de alcance**: corrección numérica de cada regla de cobro (le corresponde al especialista funcional/económico), seguridad en profundidad (solo lo arquitectónico; ver pedidos cruzados), UX visual, datos reales de producción (no se puede saber cuántos registros tiene hoy la base real; mis volúmenes son sintéticos y explícitos), Safari/iOS (medí en Chromium; el límite de almacenamiento de Safari es del mismo orden pero no lo medí).

## Métricas medidas del código

| Métrica | Valor | Cómo |
|---|---|---|
| Tamaño `app.html` | 430.919 bytes, 2.731 líneas (133.460 bytes con gzip) | `wc -c -l`, `gzip -c \| wc -c` |
| Partes | CSS 16 KB · HTML 2,5 KB · JS 411 KB (≈29 KB son datos maestros) | `awk` por rangos |
| Líneas JS | 2.549; 563 con más de 200 caracteres; promedio 153 | `awk` |
| Línea más larga | 20.017 caracteres (l. 185, catálogo de productos); siguientes 5.851 (l. 197), 2.196, 2.141 | `awk length` |
| Funciones | 330 globales (17 con nombre de ≤3 letras: `dn`, `dv`, `mh`, `pf`, `pm`, `ls`, `bad`, `can`, `dCx`…) | `awk match` |
| Declaraciones `const/let x=` | 1.026, de las cuales **844 (82 %) tienen nombre de 1 a 3 caracteres** | `grep -oE` |
| Acciones de botones | objeto `A` con ≥141 acciones; 136 `data-a` distintos; 230 usos de `data-a=` | `node`, `grep` |
| Recorridos de toda la base | `S.mov.filter(` 41 · `S.mov.find/some(` 40 · `for (… of S.mov)` 15 · `[...S.mov]` 9 · `.sort(` 91 | `grep -oE` |
| `render()` llamados explícitamente | 153 | `grep` |
| Estilos inline | 119 `style="` (el antecedente medía 93) | `grep` |
| `try{` / `catch` vacíos | 25 / 8 `catch(e){}` + 3 `catch(()=>{})` + 5 `catch(()=>null)` | `grep` |
| Funciones con nombre duplicado | 2: `provDe` (l. 750 y 847), `mesTxt` (l. 1022 y 1925) | `awk` + `uniq` |
| Pruebas automáticas / linter / build | 0 / 0 / 0 | `ls`, `package.json` |
| Historial | 99 commits en 10 días (3 al 12/12); 66 tocan `app.html` (+3.459 / −727 líneas) | `git log` |
| Comentarios "pedido de Juan/…, fecha" | 24 "Juan, 2026"; 13 "auditoría 2026-12-11" | `grep` |

## Hallazgos

### ARQ-01 — Con la base grande, el celular abre la app casi vacía y pisa datos compartidos
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Capa de datos (`shim.js`) · toda la app |
| Tipo | Error comprobado |
| Gravedad | P0 Crítico |
| Probabilidad | Alta (es seguro que pasa al superar el umbral; cuándo, depende del volumen real, que no pude medir) |
| Descripción | `shim.js` guarda **toda la base** en un solo valor de `localStorage` (`fqs_cache`) y, aparte, el número de secuencia `fqs_seq`. Si la base no entra (el navegador limita a ~5,2 millones de caracteres), el `setItem` del cache falla **en silencio** (`catch(e){}`), pero el `seq` sí se guarda. Al reabrir, el celular arranca con cache vacío (o viejo) y pide solo "lo nuevo desde seq": **ve casi nada y cree que está al día**. Con esa vista, `autoFalt()` reescribe registros compartidos con ids fijos (`auto-<prod>-i0`) usando `set`, que reemplaza el registro entero. |
| Evidencia | `t5.js`: máximo por valor en Chromium = **5.234.375** caracteres. `t2.js` con 9.907 registros: cache guardado (2.242.186 caracteres, ≈226 por registro). Con 29.707 registros: `cacheKey:false`. `t6.js`: 1ª apertura `{"mov":29711,"seqGuardado":"\"49514\"","cacheGuardado":0,"ocSig":"OC-0610","stock5":440}` → tras recargar `{"mov":18,"synced":true,"ocSig":"OC-0001","stock5":133,"modo":"● En línea · todo guardado"}`. Captura `work/arquitectura/recarga_vacia.png`: Caja en pesos $ 0, Banco $ 0, "Nadie tiene saldo vencido". Prueba de pisado: puse `auto-337-i0` en `estado:"pedido", oc:"arq-oc1"`; tras una recarga quedó `pendiente`, `oc` vacío, `vio:"Juan"`, con nuevo renglón en `doc_history` (hid 68, 10:58:13). |
| Archivo y ubicación | `public/shim.js:11` (`put` con `catch(e){}`), `shim.js:56` (`put(LS_CACHE…); put(LS_SEQ…)`); `public/app.html:428-435` (`autoFalt` con `db.collection("mov").doc(id).set`) |
| Pasos para reproducir | 1) `node seed.js 1 && node seed.js 2 b` (≈29.700 registros sintéticos). 2) `node t6.js`. 3) Comparar `mov` antes/después de recargar. |
| Resultado esperado | Si la copia local no entra, la app debe bajar todo de nuevo o avisar, y nunca escribir con datos incompletos. |
| Resultado observado | App con 18 registros, saldos en 0, próxima OC "OC-0001", indicador "todo guardado"; un faltante ya pedido vuelve a pendiente en la base compartida. |
| Impacto operativo | Decisiones de compra, caja y cobro con datos falsos sin ningún aviso; OC con número repetido; faltantes que reaparecen. También ocurre "a mitad de camino": si el cache viejo quedó guardado y el nuevo no entra, el celular **pierde en silencio los registros intermedios** [I]. |
| Impacto económico | Compras duplicadas, pagos o cobros mal informados, saldos de caja falsos. |
| Solución propuesta | Inmediato (horas): guardar `seq` **solo** si el cache se guardó; si falla, borrar ambos y avisar "modo sin copia local"; no correr `autoFalt`/`fixRepetidos` si la cantidad de registros cae bruscamente; `autoFalt` con `op:"create-if-absent"` (como `/m/api/write`, `ON CONFLICT DO NOTHING`). Corto plazo: mover el cache a IndexedDB (cientos de MB) y, en la etapa 3 de la ruta, dejar de bajar toda la base (ver Arquitectura objetivo). |
| Complejidad | Baja para el parche (4-6 h); Media para IndexedDB (16-24 h) |
| Verificación de la corrección | Repetir `t6.js` con 30.000 y 60.000 registros: después de recargar `S.mov.length` debe ser igual al total y `doc_history` no debe tener escrituras nuevas de `auto-*`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### ARQ-02 — El servidor es un almacén genérico: no conoce al usuario, no valida ni aplica permisos
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Servidor · permisos · todos |
| Tipo | Vulnerabilidad confirmada (arquitectónica) |
| Gravedad | P0 Crítico |
| Probabilidad | Media |
| Descripción | Toda la lógica de negocio, la identidad ("¿Quién registra?", sin clave) y los permisos (`can()`) viven en el navegador. El servidor acepta cualquier `set`/`update` sobre `mov`/`kits` de quien tenga la clave común, con cualquier `t`, cualquier `por` y cualquier `ts`; y devuelve **toda** la base (caja, sueldos, cuentas de médicos, costos) a cualquier sesión, incluida "Otra circulante", que en pantalla solo ve Cirugía. |
| Evidencia | `server.js:268-292`: la única validación es `COLS.has(o.col)`, regex del id y que `data` sea objeto. `server.js:260-265`: `SELECT … FROM docs WHERE seq > $1` sin filtro. `app.html:462` `function can(p){ … return (PERM[rolDe(S.user)]||[]).includes(p)}`; `app.html:290` el usuario sale de `localStorage("fq_user")`. `t1.js`: `POST /api/write` con `{t:'oc', …, por:'Juan'}` → `write 200`; en la base quedó `oc | Juan`. |
| Archivo y ubicación | `server.js:260-292`; `public/app.html:450-463, 290` |
| Pasos para reproducir | Login con la clave común; en la consola: `fetch('/api/write',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ops:[{k:'1',op:'set',col:'mov',id:'x1',data:{t:'egr',monto:1,por:'Juan'}}]})})` |
| Resultado esperado | El servidor identifica a la persona, decide qué puede leer/escribir, completa `por`/`ts` él mismo y valida el registro. |
| Resultado observado | Acepta todo y lo atribuye a quien diga el cliente. |
| Impacto operativo | No hay trazabilidad confiable (el "por" se puede elegir), cualquier celular con la clave puede alterar o anular caja, cuentas o stock. |
| Impacto económico | Riesgo de fraude o error no atribuible en caja y cuentas de médicos; no sirve como respaldo ante un reclamo. |
| Solución propuesta | Etapas 1 y 2 de la ruta: PIN por persona → cookie con usuario y rol firmados; el servidor sobreescribe `por`/`ts`; tabla de permisos por `t`×operación espejo de `PERM`; `/api/docs` filtrado por rol (caja/sueldos solo a `caja`/`cajaver`); validación por tipo. |
| Complejidad | Media (identidad + permisos en servidor: 24-40 h) |
| Verificación de la corrección | Con usuario circ2: `POST /api/write` de un `egr` → 403; `GET /api/docs` no trae `egr`, `sueliq`, `mcobro`. Con Agustina: `por` guardado = "Agustina Piccoli" aunque el cliente mande otro. |
| Estado vs auditoría previa / PR abierto | Ya señalado en parte en la auditoría UX ("por ahora no pide clave"); sigue. Cruzar con Seguridad. |

### ARQ-03 — Un solo registro mal formado deja la app trabada para todos
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Motor de cálculo (`compute`) · capa de datos |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja-Media (basta un bug en una versión, una importación o un `fetch` manual) |
| Descripción | El servidor acepta cualquier forma de dato; el cliente recalcula todo en cada cambio sin aislar errores por registro. Una cirugía con `items:5` (número en vez de lista) hace fallar `cxMap` dentro de `compute()`; `shim.js` atrapa el error en `notify()` y lo manda a la consola, por lo que la pantalla queda en "Cargando los datos…" indefinidamente mientras el encabezado dice "En línea · todo guardado". Afecta a todos los celulares y al portal de médicos (misma app). |
| Evidencia | `t3.js`: `servidor respondió: 200 {"done":["z"]}`; tras 20 s `main: Cargando los datos…`; consola: `TypeError: (a || []) is not iterable at cxMap (…:353:46) at cxSale (…:364:11) at compute`. Captura `work/arquitectura/registro_malo.png`. Lo borré de mi base después. |
| Archivo y ubicación | `app.html:352` (`cxMap`), `370-389` (`compute`), `477` (`changed`); `shim.js:28` (try/catch que oculta); `server.js:276` (validación mínima) |
| Pasos para reproducir | `node t3.js` sobre una base de prueba. |
| Resultado esperado | El servidor rechaza el registro (400) o el cliente lo ignora y avisa "1 registro con error". |
| Resultado observado | Caída total de la app sin mensaje útil; solo se arregla editando la base a mano. |
| Impacto operativo | Quirófano sin poder cargar consumo; administración sin caja; médicos sin portal. |
| Impacto económico | Horas de operación sin registro → consumos no cobrados. |
| Solución propuesta | Validación por tipo en el servidor (etapa 2); en el cliente, `try/catch` por registro dentro de `compute()` que lo saltee y lo liste en un aviso; un "modo seguro" que muestre la app aunque falle un cálculo. |
| Complejidad | Baja (aislar en cliente: 4 h); Media (esquemas en servidor: 16-24 h) |
| Verificación de la corrección | Repetir `t3.js`: el servidor responde 400, o la app abre y muestra el aviso. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### ARQ-04 — Cada celular baja toda la base y recalcula todo: no escala
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Capa de datos · render |
| Tipo | Riesgo potencial (medido con datos sintéticos) |
| Gravedad | P1 Alto |
| Probabilidad | Alta (crece con cada cirugía) |
| Descripción | `/api/docs?since=0` manda todos los registros (de a 5.000), sin compresión. Cada cambio de cualquier celular dispara, en **todos** los celulares, 4 `compute()` y 2 `render()` completos (dos suscripciones `mov` y `kits`, y `render()` vuelve a llamar a `compute()`). Los cálculos recorren la base decenas de veces por pantalla (41 `S.mov.filter`, 40 `find/some`, 91 `sort`). |
| Evidencia | `curl /api/docs?since=0` con 9.902 registros: **1.515.755 bytes** (gzip posible: 200.002; el servidor no comprime). Tabla de `t2.js`/`t4.js` abajo (Chromium headless, PC de auditoría; "CPU ×4" emula un celular de gama media). |
| Archivo y ubicación | `server.js:260-265`, `159-162` (sin gzip); `shim.js:24-27, 49-60`; `app.html:477, 491-492` |
| Pasos para reproducir | `node seed.js 1`; `node t2.js`; `THR=4 node t2.js`; `node t4.js`; luego `node seed.js 2 b` y repetir. |
| Resultado esperado | Abrir y refrescar en < 300 ms en un celular, sin depender del tamaño histórico. |
| Resultado observado | Ver tabla. Con ~3 años de datos, cada registro nuevo de otro celular congela ~4 s la pantalla en un celular medio. |
| Impacto operativo | Lentitud creciente, toques perdidos, batería y datos móviles; se suma a ARQ-01. |
| Impacto económico | Bajo directo; alto indirecto (abandono de la carga en quirófano). |
| Solución propuesta | Corto: gzip en el servidor; una sola suscripción y `compute()` una vez por cambio. Medio: servidor calcula stock, saldos y cuentas (etapa 4) y el celular baja solo lo que necesita (últimos 90 días + resúmenes). |
| Complejidad | Baja (gzip + 1 compute: 4-6 h); Alta (cálculo en servidor: ver ruta) |
| Verificación de la corrección | Repetir `t4.js` con 30.000 registros: < 300 ms totales por cambio remoto con CPU ×4. |
| Estado vs auditoría previa / PR abierto | El antecedente (5-frontend-ds §2) midió "2 renders por cambio" con la base chica: **sigue** (hoy medí 4 compute + 2 render). |

| Registros (sintéticos) | Descarga inicial | Carga | `compute()` | Inicio | Caja | Compras | Control | Costo de 1 cambio remoto |
|---|---|---|---|---|---|---|---|---|
| 9.907 (~1 año), CPU normal | 1,5 MB | 0,7 s | 7 ms | 70 ms | 41 ms | 22 ms | 30 ms | 346 ms |
| 9.911, CPU ×4 | 1,5 MB | 2,0 s | 36 ms | 300 ms | 196 ms | 115 ms | 124 ms | 873 ms |
| 29.707 (~3 años), CPU normal | 7,9 MB [a] | 1,3 s | 36 ms | 418 ms | 322 ms | 162 ms | 161 ms | 971 ms |
| 29.709, CPU ×4 | 7,4 MB [a] | 4,7 s | 218 ms | 1.662 ms | 1.258 ms | 602 ms | 761 ms | **4.037 ms** |

Descarga de las filas de ~1 año medida con `curl` (1.515.755 bytes). [a] bytes contados por Playwright en las respuestas `/api/docs` (incluye las páginas de 5.000). La copia local no se pudo guardar en estos dos casos (ARQ-01).

### ARQ-05 — Modelo de datos sin esquema ni claves: 31 tipos en una tabla y relaciones por nombre
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Modelo de datos |
| Tipo | Riesgo potencial |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | Todo va a `docs(col,id,data jsonb)`; 31 tipos en `col='mov'`. No hay columnas, claves foráneas, restricciones ni índices por concepto. Relaciones: por `id` interno sin garantía (`pago.fac`, `ing.oc`, `cx.cc`), por **texto libre** (médico = `cx.cirujano`, `mcargo.med`; empleado = `norm(egr.aquien)`), por **posición en un array** (`cx.items = [prodId, cant, costo, nuevo, sobrante]`, `oc.lines=[prodId,cant,costo]`) y por **número de fila del catálogo escrito en el código** (`prodId` = índice de `PROD_RAW`). Los lotes no se vinculan al consumo (no hay trazabilidad lote → paciente). |
| Evidencia | `server.js:35-39`; `app.html:1655` (`items:d.items.map(it=>[it.id,it.q,C.pr[it.id],it.nu?1:0,…])`); `app.html:273`; `app.html:526-533` (alias y "parecidos" por distancia de Levenshtein para corregir nombres de médicos); README: "El nombre del médico tiene que ser igual al que se carga como cirujano". Conteos de tipos: ver MAPA §7. |
| Archivo y ubicación | `server.js:32-52`; `app.html:185, 273, 380, 1655, 2005` |
| Pasos para reproducir | `psql … -c "select data->>'t', count(*) from docs group by 1"`; revisar que un `pago` puede apuntar a una `fac` inexistente sin error. |
| Resultado esperado | Entidades con identificador propio (producto, proveedor, médico, persona, cuenta) y vínculos verificables. |
| Resultado observado | Integridad librada a la disciplina de carga; consultas SQL de negocio imposibles sin reimplementar la lógica de la app. |
| Impacto operativo | Médicos duplicados por tildes, cuentas partidas, reportes que no cierran; imposible responder "¿qué paciente recibió el lote X?" (exigible para medicación controlada/retiros de lote [I]). |
| Impacto económico | Cobros a médicos repartidos en dos cuentas o perdidos; base inútil para contabilidad o Xubio sin trabajo manual. |
| Solución propuesta | Etapa 3: modelo relacional mínimo (ver "Arquitectura objetivo"), empezando por **vistas SQL sobre el jsonb** (sin migrar nada) y tablas maestras `productos`, `proveedores`, `personas` con id. |
| Complejidad | Media-Alta (40-80 h en total, por partes) |
| Verificación de la corrección | Consultas SQL que reproduzcan stock, saldo de caja y cuenta de un médico iguales a la app. |
| Estado vs auditoría previa / PR abierto | Nuevo (el antecedente vio "médicos repetidos con y sin tilde", que es un síntoma) |

### ARQ-06 — Las cuentas de plata no quedan "cerradas": se recalculan en cada celular con el código del día
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Liquidación a médicos · Caja · Dirección |
| Tipo | Riesgo potencial |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | La cirugía guarda algunos importes del momento (`modP`, `inc`, `exc`, `fac`, `salto`), pero el tiempo excedido (`T_EXC=350000` en el código), el salto de módulo, el saldo acumulado de cada médico (`ctaLineas`), los saldos de caja (`ctaSaldo`) y todos los indicadores de Dirección se **recalculan en cada apertura** con las reglas de la versión de `app.html` vigente. Cambiar una constante o una función cambia retroactivamente semanas ya liquidadas y mandadas por mail. Dos celulares con versiones distintas pueden mostrar saldos distintos. |
| Evidencia | `app.html:997-1012` (`tExc`, `liqCx` usa `T_EXC` y `m.salto`), `1059-1071` (`ctaLineas` suma todo desde el inicio), `2084` (`ctaSaldo`). El registro `mmail` guarda solo `saldo` final, no el detalle enviado. 66 commits a `app.html` en 10 días. |
| Archivo y ubicación | `public/app.html:997-1071, 2075-2085, 2353-2365` |
| Pasos para reproducir | [I] Cambiar `T_EXC` en una copia local y comparar la cuenta de un médico de una semana pasada. |
| Resultado esperado | Una liquidación semanal enviada queda congelada (importe, detalle, versión de reglas); los cambios de reglas valen hacia adelante. |
| Resultado observado | Todo se rehace al vuelo. |
| Impacto operativo | Discusiones con médicos sobre montos ya enviados; imposible auditar "con qué regla se cobró". |
| Impacto económico | Diferencias de cobro difíciles de detectar. |
| Solución propuesta | Etapa 4: endpoint `POST /api/liq/cerrar` que calcule en el servidor y guarde una liquidación inmutable (renglones + total + versión de reglas); el PDF y el mail salen de ahí. Igual para cierres de caja (arqueo cerrado). Extraer `calcMod`/`liqCx` a un archivo JS compartido por servidor y cliente, con pruebas. |
| Complejidad | Media (24-40 h) |
| Verificación de la corrección | Cambiar una regla después de cerrar una semana: la semana cerrada no cambia; pruebas automáticas de `liqCx` con casos de oftalmología y plástica. |
| Estado vs auditoría previa / PR abierto | Nuevo. Cruzar con especialista económico/funcional. |

### ARQ-07 — Monolito de 430 KB sin módulos, sin pruebas y con nombres crípticos
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Todo `app.html` |
| Tipo | Riesgo potencial |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | CSS, HTML, 411 KB de JS y datos maestros en un archivo. 330 funciones globales en el mismo espacio de nombres (por eso una puede pisar a otra sin aviso, ver ARQ-08). 82 % de las variables con nombres de 1-3 letras (`C`, `S`, `A`, `P`, `dv`, `dn`, `mh`, `pf`, `pm`). Líneas de hasta 20.017 caracteres; 563 líneas de más de 200. Pantallas armadas con plantillas de texto e `innerHTML`. Cero pruebas, cero linter, cero tipado. 99 commits en 10 días sobre un solo archivo. |
| Evidencia | Tabla "Métricas medidas del código". |
| Archivo y ubicación | `public/app.html` completo |
| Pasos para reproducir | `awk '{print length($0)}' public/app.html \| sort -n \| tail`; `grep -oE '(const\|let) [A-Za-z_$][A-Za-z0-9_$]*=' …` |
| Resultado esperado | Código separado por áreas, funciones de cálculo puras y probadas, nombres legibles. |
| Resultado observado | Solo quien lo escribió (o una IA con el archivo entero) puede cambiarlo con cierta seguridad. |
| Impacto operativo | Cada cambio puede romper otra pantalla sin que nadie se entere hasta que pasa en quirófano. Alto riesgo de dependencia de una sola persona/herramienta. |
| Impacto económico | Costo creciente de cada cambio; errores de cálculo no detectados. |
| Solución propuesta | Etapa 5 (incremental, sin framework): 1) `node --test` con 20-30 casos de `calcMod`, `cxSale`, `liqCx`, `ctaSaldo` (extrayéndolas a `public/calc.js`); 2) separar `app.html` en `<script src>` por área (datos, cálculo, cirugía, compras, caja, dirección) sin cambiar comportamiento; 3) ESLint con `no-redeclare`/`no-shadow`; 4) nombres largos en lo nuevo. |
| Complejidad | Media (pruebas + lint: 16-24 h; separar archivos: 16-24 h) |
| Verificación de la corrección | `npm test` en verde en cada PR; ESLint sin `no-redeclare`. |
| Estado vs auditoría previa / PR abierto | El antecedente (5-frontend-ds) señaló inline styles y render por `innerHTML`; sigue y creció (93 → 119 estilos inline). |

### ARQ-08 — Función `provDe` duplicada: la sugerencia de último proveedor nunca funciona
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Compras · lista de faltantes |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Hay dos `function provDe` globales. La de la l. 750 (`provDe(id)`: último proveedor de un producto) fue tapada por la de la l. 847 (`provDe(cuit,nombre)`: proveedor por CUIT de una factura), agregada en el commit `f268a47` (PR #37). En JavaScript gana la última, así que los 3 lugares que sugieren proveedor al anotar un faltante reciben siempre `""`. |
| Evidencia | `t1.js`: con una OC sintética de "Dnfarma" que incluye el producto 12 → `{"len":2,"src":"function provDe(cuit,nombre){…","p12":"","p13":""}`. Llamadas afectadas: `app.html:793`, `1705`, `1897`. `git log -S'function provDe(cuit'` → `f268a47`. |
| Archivo y ubicación | `public/app.html:750` y `847` |
| Pasos para reproducir | `node t1.js` |
| Resultado esperado | `provDe(12)` = "Dnfarma". |
| Resultado observado | `""`: el proveedor sugerido queda vacío. |
| Impacto operativo | Más trabajo al armar órdenes; faltantes sin proveedor que no entran en ninguna OC hasta que alguien lo elige. |
| Impacto económico | Bajo. |
| Solución propuesta | Renombrar la segunda a `provPorCuit(cuit,nombre)` y actualizar su llamada; agregar ESLint `no-redeclare` (ARQ-07). |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | `t1.js`: `p12:"Dnfarma"`, `p13:"GF Sur"`. |
| Estado vs auditoría previa / PR abierto | Nuevo (introducido en PR #37) |

### ARQ-09 — Numeración e identificadores se generan en el celular
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Compras (OC) · faltantes automáticos |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | El número de OC es "mayor visto en este celular + 1" (`ocSigNro`) y, si aparece repetido, lo renumera después **el autor** cuando abre la app (`fixRepetidos`). Dos celulares sin conexión, o uno con la vista incompleta (ARQ-01), repiten número; la orden pudo haberse dictado al proveedor con el número viejo. Los faltantes automáticos usan ids deterministas que se escriben con `set` (reemplazo total). |
| Evidencia | `app.html:417-426`, `428-435`. `t6.js`: con vista incompleta `ocSigNro()` = "OC-0001" teniendo 610 órdenes. |
| Archivo y ubicación | `public/app.html:415-436` |
| Pasos para reproducir | Ver ARQ-01; o dos navegadores sin red creando una OC cada uno [I]. |
| Resultado esperado | Número único asignado por el servidor (secuencia Postgres) al crear. |
| Resultado observado | Único "eventualmente", con renumeración posterior. |
| Impacto operativo | Confusión con proveedores y en el control de facturas. |
| Impacto económico | Bajo-medio (facturas mal imputadas). |
| Solución propuesta | Etapa 2: `POST /api/oc` que inserte y devuelva `nro` desde una `SEQUENCE`; mismo patrón para recibos o comprobantes futuros (Xubio). |
| Complejidad | Baja (6-8 h) |
| Verificación de la corrección | Dos clientes simultáneos crean OC → números distintos sin renumeración. |
| Estado vs auditoría previa / PR abierto | Ya reportado (1-ux, 6-tester: "dos OC-0001"); **corregido parcialmente** (ya no es "cantidad + 1"), sigue dependiendo del celular. |

### ARQ-10 — Datos maestros escritos en el código
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Catálogo · tarifario · cuentas |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Los 361 productos (con costo y stock inicial al 26/11/2026), los 10 proveedores, los módulos y sus precios, la lista de precios de plástica, el costo del tiempo excedido, las cuentas de caja y los datos de Treelan de Dirección están en constantes de `app.html`. Los precios de módulos aparecen dos veces (`MODS` l. 216-226 y `D_PM` l. 2350: p. ej. 598000 ×5, 1438000 ×4). Dar de alta un producto o proveedor exige editar el código y publicar. |
| Evidencia | `grep -o '\],\[' ` en l. 185 → 361 productos; `grep -oE '598000\|978000\|…' \| uniq -c`. |
| Archivo y ubicación | `public/app.html:185-188, 197, 216-251, 2344-2352` |
| Pasos para reproducir | Buscar cómo agregar un producto nuevo desde la app: no hay opción. |
| Resultado esperado | Tablas de productos, proveedores, tarifas y cuentas editables por Paula/Juan, con historial. |
| Resultado observado | Requiere desarrollador. |
| Impacto operativo | Productos nuevos se cargan como "otro" o no se cargan [I]; precios de módulos desincronizados entre Farmacia y Dirección. |
| Impacto económico | Medio (costos y cobros con tarifas viejas). |
| Solución propuesta | Etapa 3: tablas `productos`, `proveedores`, `tarifas` en Postgres; el cliente las baja al iniciar. Mientras tanto, un solo lugar para precios de módulos. |
| Complejidad | Media (16-24 h) |
| Verificación de la corrección | Alta de producto desde la app; aparece en stock y en cirugía sin publicar código. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### ARQ-11 — Errores tragados en silencio y sin registro centralizado
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Transversal |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | 16 `catch` vacíos o que devuelven `null`; los procesos automáticos (`autoFalt`, `fixRepetidos`) ocultan sus fallas; el almacenamiento local falla sin aviso (ARQ-01); los errores de cálculo quedan en la consola del celular (ARQ-03). El servidor responde 500 "error del servidor" ante un JSON roto y solo escribe en la salida estándar de Render; no hay alertas. |
| Evidencia | Conteos en "Métricas"; `shim.js:11-12`, `28`; `app.html:426, 435`; `server.js:478-483`. |
| Archivo y ubicación | ídem |
| Pasos para reproducir | `grep -nE 'catch\(e\)\{\s*\}' public/app.html public/shim.js` |
| Resultado esperado | Todo error se registra (cliente → `POST /api/log`) y los críticos se ven en pantalla. |
| Resultado observado | Nadie se entera. |
| Impacto operativo | Fallas silenciosas que se descubren tarde (ARQ-01 y ARQ-03 son ejemplos). |
| Impacto económico | Indirecto. |
| Solución propuesta | `window.onerror` + `unhandledrejection` → `/api/log` (tabla `client_errors`); contador visible para Juan; alertas por mail si hay más de N errores por hora. |
| Complejidad | Baja (6-8 h) |
| Verificación de la corrección | Repetir `t3.js`: el error aparece en `client_errors`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### ARQ-12 — Escrituras concurrentes: "el último que escribe gana"
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Capa de datos |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Baja-Media |
| Descripción | `update` hace `data || nuevo` (mezcla de primer nivel) sin versión ni control de conflicto; `set` reemplaza todo. Si dos personas cierran la misma cirugía o editan la misma OC (uno sin conexión), gana la última en llegar y los objetos anidados (`dev`, `corr`, `camb`) se reemplazan enteros. |
| Evidencia | `server.js:278-284`; `shim.js:21` (la vista local aplica igual). |
| Archivo y ubicación | `server.js:278-284` |
| Pasos para reproducir | [I] Dos navegadores, uno sin red, cierran la misma `cx` con devoluciones distintas; al reconectar queda solo una. |
| Resultado esperado | Rechazo o aviso de conflicto (número de versión). |
| Resultado observado | Pisado silencioso (queda en `doc_history`, pero nadie lo mira). |
| Impacto operativo | Devoluciones o correcciones perdidas. |
| Impacto económico | Bajo-medio. |
| Solución propuesta | Campo `ver` por documento; `update` con `WHERE ver = $esperada`, si no coincide → 409 y el cliente avisa. |
| Complejidad | Baja-Media (8-12 h) |
| Verificación de la corrección | Prueba con dos clientes: el segundo recibe 409. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### ARQ-13 — Funcionalidades clave pendientes sin lugar en la arquitectura
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Facturación · Treelan · acceso |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Facturación electrónica / Xubio: 0 menciones en el repo. Treelan: sin integración; solo constantes copiadas a mano (`D_TREELAN`, `D_EST`, `agen:2027-01:pl`). Claves por persona: "por ahora no pide clave". Las tres necesitan lógica **en el servidor** (credenciales de terceros, numeración fiscal, identidad), que hoy no existe. |
| Evidencia | `grep -ic xubio` = 0; `app.html:2347-2359`, `465`, `469`. |
| Archivo y ubicación | ídem |
| Pasos para reproducir | — |
| Resultado esperado | Plan de integración con capa de servidor. |
| Resultado observado | Pendiente. |
| Impacto operativo | Facturación a médicos/pacientes por fuera del sistema; doble carga con Treelan. |
| Impacto económico | Medio (tiempo administrativo, errores de transcripción). |
| Solución propuesta | Etapa 6, después de identidad y numeración en servidor: módulo `server/xubio.js` que emita desde liquidaciones cerradas (ARQ-06); importación de agenda de Treelan por archivo o API, guardada en tabla propia. |
| Complejidad | Alta (Xubio 40-60 h; Treelan depende de su API [I]) |
| Verificación de la corrección | Emisión de comprobante de prueba en el entorno de homologación de Xubio. |
| Estado vs auditoría previa / PR abierto | Pendiente conocido (brief). |

### ARQ-14 — Recálculo completo múltiple por cada cambio
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Render |
| Tipo | Error comprobado (rendimiento) |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Un cambio remoto produce 4 `compute()` y 2 `render()`: `shim.notify()` llama a las dos suscripciones (`mov`, `kits`), cada una llama a `changed()` (que hace `compute()` + `render()`) y `render()` vuelve a hacer `compute()`. |
| Evidencia | `t4.js` (contadores envolviendo `compute`/`render`): `{"computes":4,"renders":2,"msTotal":346,"mov":9910}`; con 29.709 y CPU ×4: `msTotal: 4037`. |
| Archivo y ubicación | `app.html:328-329, 477, 492`; `shim.js:25-27` |
| Pasos para reproducir | `node t4.js` |
| Resultado esperado | 1 compute + 1 render por lote de cambios. |
| Resultado observado | 4 + 2. |
| Impacto operativo | Ver ARQ-04. |
| Impacto económico | Bajo. |
| Solución propuesta | Quitar `compute()` de `render()` (llamarlo solo en `changed()`); agrupar notificaciones con `requestAnimationFrame`/microtarea. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | `t4.js` → `computes:1, renders:1`. |
| Estado vs auditoría previa / PR abierto | Ya reportado (5-frontend-ds §2, "2 renders por cambio") y **sigue**. |

### ARQ-15 — Sin compresión HTTP y sin caché del HTML
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Servidor |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Alta |
| Descripción | El servidor manda `app.html` (430 KB) con `Cache-Control: no-store` y sin gzip en cada apertura con red; `/api/docs` tampoco comprime (1,5 MB por año de datos sintéticos, 200 KB con gzip). |
| Evidencia | `curl -D - -H 'Accept-Encoding: gzip' localhost:4003/` → sin `Content-Encoding`, `Cache-Control: no-store`; `gzip -c app.html \| wc -c` = 133.460. |
| Archivo y ubicación | `server.js:159-162, 255` |
| Pasos para reproducir | ídem |
| Resultado esperado | gzip/brotli y `ETag` para el HTML. |
| Resultado observado | 3,2× más bytes en el HTML y 7,6× en los datos. |
| Impacto operativo | Lentitud con datos móviles. |
| Impacto económico | Bajo. |
| Solución propuesta | `zlib.gzipSync` cacheado para HTML/JS; gzip al vuelo en `/api/docs` si el cliente lo acepta; `ETag` = `SW_VER`. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | `curl --compressed -w '%{size_download}'` ≈ 133 KB. |
| Estado vs auditoría previa / PR abierto | Ya reportado (5-frontend-ds "325 KB sin compresión"); sigue y el HTML creció a 430 KB. |

### ARQ-16 — El portal del médico recibe la app entera
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Portal `/medico` |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Alta |
| Descripción | `appMed()` sirve el mismo `app.html` (catálogo con costos de 361 productos, lógica de caja, Dirección, permisos) para mostrar una sola pantalla. Los datos están bien filtrados por el servidor, pero el código y los costos internos viajan igual. |
| Evidencia | `server.js:210`; `app.html:185` (costos en `PROD_RAW`). |
| Archivo y ubicación | `server.js:210, 428` |
| Pasos para reproducir | Entrar a `/medico` con un código de prueba y ver el código fuente. |
| Resultado esperado | Página propia y liviana del portal. |
| Resultado observado | 430 KB con información interna. |
| Impacto operativo | Bajo. |
| Impacto económico | Exposición de costos de insumos a terceros. |
| Solución propuesta | Etapa 5: `medico.html` que reuse `calc.js` y la pantalla de cuenta. |
| Complejidad | Media (8-12 h) |
| Verificación de la corrección | `/medico` no contiene `PROD_RAW`. |
| Estado vs auditoría previa / PR abierto | Ya reportado (5-frontend-ds); sigue. Cruzar con Seguridad. |

### ARQ-17 — Fechas locales y horas UTC mezcladas
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Transversal |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | `fecha` es la fecha local del celular (`today()`), `ts` es ISO UTC (`toISOString()`), y varios cálculos usan `m.fecha \|\| m.ts.slice(0,10)` u ordenan por `ts`. Un registro sin `fecha` cargado después de las 21 h de Argentina cae en el día (o mes) siguiente. La hora la pone el reloj del celular. |
| Evidencia | `app.html:284`, `336`, `1914`; `movFecha` (l. 908). |
| Archivo y ubicación | ídem |
| Pasos para reproducir | [I] Cargar un registro sin `fecha` el último día del mes a las 22 h y verlo en Caja del mes siguiente. |
| Resultado esperado | `ts` puesto por el servidor; fechas de negocio explícitas en zona Argentina. |
| Resultado observado | Mezcla. |
| Impacto operativo | Cierres de mes con diferencias menores. |
| Impacto económico | Bajo. |
| Solución propuesta | Servidor fija `ts` (etapa 1); helper único `fechaAR()`. |
| Complejidad | Baja (3-4 h) |
| Verificación de la corrección | Prueba con reloj simulado a las 23:30 del 31. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### ARQ-18 — Importes en coma flotante con redondeos dispersos
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Cálculos económicos |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | Los montos son `Number` de JavaScript; hay 111 `Math.round` repartidos, con criterios distintos (a peso, a centavo `*100/100`). Sin una regla única de redondeo, sumas y saldos pueden diferir por centavos entre pantallas y en un futuro contra Xubio. |
| Evidencia | `grep -o 'Math.round' app.html \| wc -l` = 111; ej. `app.html:1655` (`Math.round(c.inc)`) vs `2084` (`*100)/100`). |
| Archivo y ubicación | transversal |
| Pasos para reproducir | — |
| Resultado esperado | Montos en centavos enteros (o `numeric` en SQL) y redondeo en un solo lugar. |
| Resultado observado | Disperso. |
| Impacto operativo | Bajo. |
| Impacto económico | Bajo (centavos), pero molesto en conciliaciones. |
| Solución propuesta | En el modelo relacional: `numeric(14,2)`; en `calc.js`: helpers `redondeoPeso`/`redondeoCentavo`. |
| Complejidad | Baja (4 h al extraer `calc.js`) |
| Verificación de la corrección | Pruebas de suma de cuenta de médico = suma de renglones. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### ARQ-19 — Dirección: configuración clave-valor y supuestos financieros escritos en el código
| Campo | Valor |
|---|---|
| Agente | Arquitectura (3) |
| Módulo | Dirección |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | `dir_log` guarda pares `k`/`v` con claves armadas como texto (`g:of:precio`, `pm:p1:mat`, `mes:2026-03:of`) y el valor vigente es "el último renglón". Si no hay renglón, valen valores por defecto escritos en `dDef()` (precio oftalmología 718000, material 134491, etc.). No hay forma de saber desde la base qué valor está usando la pantalla. |
| Evidencia | `server.js:357-378`; `app.html:2353-2368`. |
| Archivo y ubicación | ídem |
| Pasos para reproducir | `select k, count(*) from dir_log group by k` en una base con uso. |
| Resultado esperado | Parámetros con nombre, tipo y vigencia en una tabla; defaults visibles. |
| Resultado observado | Mezcla de base y código. |
| Impacto operativo | Bajo. |
| Impacto económico | Decisiones de dirección con supuestos que nadie ve que siguen siendo los de fábrica. |
| Solución propuesta | Tabla `parametros(clave, valor, vigente_desde, por)`; mostrar "valor por defecto" en pantalla. |
| Complejidad | Baja (6 h) |
| Verificación de la corrección | Cada indicador muestra de dónde sale cada número. |
| Estado vs auditoría previa / PR abierto | Nuevo |

## Arquitectura actual (diagnóstico)

```mermaid
flowchart LR
  subgraph Celular["Cada celular / PC"]
    H[app.html 430 KB<br/>UI + reglas + permisos + catálogo] --> SH[shim.js<br/>cache en localStorage<br/>poll cada 5 s]
  end
  SH -->|GET /api/docs TODO| SV[server.js<br/>clave común, sin usuario]
  SH -->|POST /api/write cualquier cosa| SV
  SV --> DB[(Postgres<br/>docs jsonb · doc_history<br/>dir_log · medicos · blobs)]
  SV --> SMTP[SMTP mail]
  SV --> IA[Claude: leer facturas]
```

- **Organización**: un archivo por capa (servidor / página / capa de datos), pero la página concentra UI, reglas, permisos y datos maestros.
- **Separación frontend/backend**: invertida respecto de lo habitual: el backend es "tonto" y el frontend es el sistema.
- **Reutilización**: buena dentro del archivo (helpers `money`, `esc`, `calcMod` reusados); **nula entre servidor y cliente** (el servidor repite a mano lógica del portal, p. ej. resolución de `malias`, `server.js:437-439`).
- **Duplicación**: 2 funciones duplicadas, precios de módulos duplicados, `mesTxt` repetida; 6 formas de fila (antecedente).
- **Acoplamiento**: todo depende del estado global `S` y del objeto calculado `C`; cualquier pantalla puede leer o modificar cualquier cosa.
- **Convenciones**: comentarios en español claros y con fecha/pedido (bueno para el negocio); nombres de código crípticos; sin guía de estilo.
- **Lo bueno, que hay que conservar**: "nada se borra, se anula con motivo"; `doc_history` de cada escritura; cola sin conexión con aviso de rechazados; portal médico filtrado en el servidor; infraestructura barata y simple (Render + Postgres).

## Arquitectura objetivo (realista para una clínica en crisis)

Principios: **mismo servidor, misma base, mismo hosting, sin framework nuevo, sin reescritura**. Cada etapa se puede publicar sola y deja la app funcionando. Costo de infraestructura: igual al actual (Render starter + Postgres chico); si la base pasa 1 GB, subir el plan de disco.

```mermaid
flowchart LR
  subgraph Celular
    UI[app.html dividida por áreas<br/>solo pantallas] --> CA[calc.js compartido]
    UI --> SH2[shim: IndexedDB,<br/>baja solo lo reciente + resúmenes]
  end
  SH2 -->|cookie con persona y rol| API[server.js + módulos<br/>auth · permisos · validación · numeración · cálculos]
  API --> CA2[calc.js mismo archivo]
  API --> PG[(Postgres<br/>docs como bitácora + vistas<br/>+ tablas maestras + liquidaciones cerradas)]
  API -.etapa 6.-> XU[Xubio]
  API -.etapa 6.-> TR[Treelan]
```

### Qué mover al servidor primero (en este orden)

1. **Integridad de la copia local y validación mínima** (etapa 0): arregla ARQ-01 y ARQ-03, que pueden mostrar datos falsos o tirar la app.
2. **Identidad y permisos** (etapa 1): PIN de 4-6 dígitos por persona; cookie con persona y rol; el servidor fija `por` y `ts`; tabla de permisos por tipo y operación (copia de `PERM`); `/api/docs` filtrado por rol.
3. **Validación por tipo y numeración** (etapa 2): un esquema por `t` (campos obligatorios, tipos, montos ≥ 0, referencias existentes: `pago.fac` debe existir); `nro` de OC por `SEQUENCE`; anulación por endpoint (`POST /api/anular` con permiso `anultodo` verificado).
4. **Cálculos económicos** (etapa 4): `calc.js` compartido; liquidaciones semanales y cierres de caja **cerrados e inmutables** en el servidor; el PDF y el mail salen de la liquidación cerrada.

### Modelo relacional mínimo (etapa 3)

Arrancar **sin migrar datos**: crear vistas SQL sobre `docs` (p. ej. `CREATE VIEW cirugias AS SELECT id, data->>'fecha' AS fecha, data->>'cirujano' AS cirujano, … FROM docs WHERE col='mov' AND data->>'t'='cx' AND data->'anul' IS NULL`). Eso ya permite reportes y controles en SQL. Después, de a una, pasar a tablas reales con escritura doble:

| Tabla | Claves | Reemplaza |
|---|---|---|
| `productos` (id, nombre, rubro, iva, controlado, activo) | PK id (mismo número actual) | `PROD_RAW`, `t:iva`, `t:ctrl`, `t:cod` |
| `proveedores` (id, nombre, cuit) | PK, cuit único | `PROVS`, CUIT de facturas |
| `personas` (id, nombre, tipo: médico/empleado/usuario, matrícula, mail, rol, pin_hash) | PK; nombre normalizado único | `USERS`, nombres libres, `malias`, `mficha`, `medicos` |
| `cirugias` (id, fecha, esp, modulo, cirujano_id, cobra_id, paciente_ref, estado, hIni, hFin, …) + `cirugia_items` (cirugia_id, producto_id, cant, costo, lote) | FK | `t:cx`, `t:cxc` |
| `stock_movs` (id, producto_id, fecha, delta, tipo, ref_tipo, ref_id, lote, venc) | FK | `ing`, `aj`, salidas de `cx` |
| `ordenes` + `orden_items`, `faltantes` | FK; `nro` por secuencia | `oc`, `ped` |
| `facturas_prov`, `pagos_prov` | FK | `fac`, `pago` |
| `caja_movs` (id, fecha, cuenta, monto numeric, moneda, tc, categoría, persona_id, comprobante_blob) + `arqueos` | FK | `egr`, `ingr`, `transf`, `arqueo` |
| `cargos_medico`, `cobros_medico`, `liquidaciones` (cerradas) + `liquidacion_renglones` | FK | `mcargo`, `mcobro`, `mhist`, `mmail` |
| `parametros` (clave, valor, vigente_desde, por) | | `modpr`, `ivapl`, `vencd`, `saltomg`, `fuspr`, `dir_log`, `T_EXC` |

`docs` y `doc_history` se mantienen como **bitácora** (auditoría), no como fuente de cálculo.

### Ruta de migración por etapas

| Etapa | Qué | Arregla | Esfuerzo estimado | Riesgo |
|---|---|---|---|---|
| 0 · Urgente (1 semana) | `seq` solo si se guardó el cache + aviso; `autoFalt` sin pisar (`create-if-absent`); `try/catch` por registro en `compute`; validación mínima de forma por `t` en `/api/write`; renombrar `provDe`; gzip; un solo `compute` por cambio; `/api/log` de errores | ARQ-01, 03, 08, 11, 14, 15 | 20-30 h | Bajo |
| 1 · Identidad (2-3 semanas) | PIN por persona, cookie con rol, `por`/`ts` del servidor, permisos por tipo, `/api/docs` filtrado | ARQ-02, 17 | 24-40 h | Medio (cambia el ingreso) |
| 2 · Reglas en servidor (2-3 semanas) | Esquemas por tipo, referencias existentes, numeración OC, anulación por endpoint, versión por documento | ARQ-09, 12, parte de 05 | 30-40 h | Bajo-medio |
| 3 · Modelo (1-2 meses, de a partes) | Vistas SQL → tablas maestras (productos, proveedores, personas, parámetros) → cirugías/stock; IndexedDB y descarga parcial | ARQ-04, 05, 10, 19 | 60-100 h | Medio |
| 4 · Plata en servidor | `calc.js` compartido + pruebas; liquidaciones y cierres de caja inmutables | ARQ-06, 18 | 30-50 h | Medio |
| 5 · Código | Separar `app.html` por áreas, ESLint, `node --test`, `medico.html` | ARQ-07, 16 | 30-50 h | Bajo |
| 6 · Integraciones | Xubio desde liquidaciones cerradas; Treelan | ARQ-13 | 40-80 h | Medio |

Horas estimadas por mí leyendo el código; no son cotización. Las etapas 0 a 2 (≈ 75-110 h) resuelven los riesgos P0/P1 sin tocar la experiencia de uso, salvo el PIN.

## Recomendaciones (orden de prioridad)

1. **Esta semana**: etapa 0, empezando por ARQ-01 (parche de 4-6 h) y ARQ-03.
2. Revisar en producción cuántos registros tiene `docs` (`select count(*), sum(length(data::text)) from docs`): si supera ~3 millones de caracteres, ARQ-01 está cerca.
3. No sumar funciones nuevas grandes (Xubio, más módulos de caja) hasta terminar etapas 1-2: hoy cada función nueva hereda la falta de permisos y validación.
4. Exigir en cada PR al menos una prueba automática del cálculo que toca (etapa 5 puede empezar en paralelo con 3-4 funciones puras).
5. Mergear o resolver PR #38 (backup diario) antes de la etapa 3, porque esa etapa toca la base.

## Puntaje propuesto para la dimensión Arquitectura: 34/100

| Subdimensión | Puntaje | Justificación |
|---|---|---|
| Separación de responsabilidades frontend/backend | 15/100 | Lógica, permisos y validación solo en el cliente (ARQ-02, 03, 06) |
| Modelo de datos e integridad | 25/100 | Un jsonb genérico, relaciones por nombre y posición; a favor: historial y "nada se borra" (ARQ-05) |
| Escalabilidad | 30/100 | Correcto hasta ~10.000 registros; falla grave cerca de 23.000 (ARQ-01, 04) |
| Mantenibilidad y deuda técnica | 25/100 | Monolito, nombres crípticos, 0 pruebas, duplicados que ya rompen funciones (ARQ-07, 08) |
| Manejo de errores | 30/100 | Buena cola sin conexión con rechazados; muchos errores silenciosos (ARQ-11) |
| Simplicidad y costo operativo | 80/100 | Muy barato y simple de desplegar; fácil de evolucionar de a poco |
| **Promedio simple de las 6 subdimensiones** | **34** | (15+25+30+25+30+80)/6 = 34,2. Si se pondera más la separación y el modelo, baja a ≈26: el número es una propuesta a discutir |

## Pedidos de revisión cruzada

| Hallazgo | Especialista | Qué mirar |
|---|---|---|
| ARQ-02 | Seguridad | Explotación concreta: lectura de caja/sueldos por circ2, suplantación de `por`, anulaciones ajenas; también `/api/blob` sin control por rol y `/api/backup` con toda la base para cualquier sesión |
| ARQ-01, ARQ-09 | Datos / QA funcional | Reproducir en Safari iOS (límite propio) y con volumen real de producción si el director lo autoriza por un canal seguro |
| ARQ-06, ARQ-18 | Económico / funcional (cobro a médicos) | Si un cambio de regla ya modificó liquidaciones enviadas; criterios de redondeo |
| ARQ-05 | Funcional farmacia / regulatorio | Trazabilidad lote → paciente para controlados y retiros de lote |
| ARQ-03, ARQ-11 | QA / Operaciones | Plan de recuperación si un registro rompe la app en producción (hoy requiere SQL manual) |
| ARQ-16 | Seguridad / Privacidad | Costos internos visibles en el portal médico |
| Backup (PR #38) | Operaciones | Validar restauración antes de la etapa 3 |
