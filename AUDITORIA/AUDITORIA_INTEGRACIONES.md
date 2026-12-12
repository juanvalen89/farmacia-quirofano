# Auditoría de integraciones y facturación (Agente 10)

Fecha: 2026-12-12 · Repo: /home/user/farmacia-quirofano (main, commit 297cc43) · Entorno aislado: puerto 4010, base `audit_integraciones`, datos sintéticos.

## Resumen para directores

- La app hoy **no está integrada con ningún sistema externo de facturación**: no emite facturas electrónicas (AFIP/ARCA) ni manda nada a Xubio. Lo que existe es: mail de liquidaciones, lectura de facturas de proveedores (QR gratis o IA de pago) e importación de Caja desde Excel.
- Probé en un servidor de prueba y encontré **cuatro problemas que hacen perder o duplicar registros sin que nadie se entere**: (1) un celular puede no recibir nunca un registro que sí está guardado en el servidor; (2) si dos personas importan el mismo Excel con poca señal, los movimientos quedan **duplicados** (incluido un pago de médico, que se le descuenta dos veces); (3) si el Excel tiene dos gastos iguales legítimos (dos cafés el mismo día), **el segundo se descarta en silencio**; (4) si el servidor rechaza un registro de la cola sin conexión, **se descartan también registros buenos** que iban en el mismo envío.
- Proveedores, médicos y CUIT se guardan como texto libre: la lista de proveedores está fija en el código (10 nombres + "Otro") y el CUIT no es obligatorio. **Sin un padrón con CUIT no se puede conectar Xubio ni AFIP** sin rehacer datos.
- Se puede cargar dos veces la misma factura de proveedor (mismo número) y la app no avisa.
- La lectura con IA manda la foto completa de la factura a un tercero (Anthropic). Hay revisión humana antes de guardar (bien), pero falta un registro de qué se mandó, cuánto costó y una decisión explícita sobre datos personales.
- Recomendación central: **antes de construir la facturación**, crear padrones (proveedores y médicos con CUIT), una clave de "no duplicar" en cada alta y un registro de salidas hacia sistemas externos ("bandeja de salida"). Estimo 40–60 h para esa base; la facturación electrónica encima, 80–120 h más.

## Alcance y método

Qué ejecuté (todo local, sin contactar servicios externos):
- Lectura de `server.js` (488 líneas), `public/shim.js`, `public/sw.js`, `README.md` y búsquedas con `grep`/`awk`/`sed` en `public/app.html` (l. 187, 280-345, 410-430, 769, 817-870, 1509-1513, 1557, 1780-1900, 1900-1935, 2104-2265, 2343-2363, 2698-2706).
- Servidor propio: `/home/user/audit/env/start.sh integraciones 4010` (sin SMTP ni ANTHROPIC_API_KEY).
- Pruebas por API con `curl` contra `/api/write` y `/api/docs` (validación, reintentos, duplicados, desanulación, lotes inválidos, hueco de secuencia).
- Pruebas de UI con Playwright (scripts en `/home/user/audit/work/integraciones/`): `imp.js` (importar dos veces el mismo CSV), `conc.js` (dos celulares importando el mismo archivo, uno sin señal), `lote.js` (cola sin conexión con un registro inválido en el medio).
- Prueba del parser del QR AFIP (`qr.js`): extraje `qrAfip` de app.html l. 825-830 y lo corrí en Node con 9 QR sintéticos.
- Consultas SQL a la base de prueba para confirmar el resultado final.
- Costo de IA: estimado con los precios públicos de Anthropic vigentes (Opus 5.5: US$ 4 / 20 por millón de tokens de entrada/salida; Haiku 5.5: US$ 0,10 / 0,50). No medí tokens reales (no hay clave).

## Cobertura

Auditado: arquitectura de la API (`/api/write`, `/api/docs`), cola sin conexión y sincronización, importación de Caja (CSV; el XLSX usa el mismo `impParse`), importación de planilla de sueldos e importación JSON de Dirección (lectura de código), lectura de facturas (QR e IA), mail de liquidaciones, registro de eventos (`doc_history`), identificadores (proveedores, médicos, CUIT), consistencia factura ↔ pago ↔ caja ↔ OC ↔ ingreso, y diseño propuesto para AFIP/ARCA y Xubio.

NO auditado / no se pudo:
- Envío real de mails (sin SMTP; solo verifiqué el 503 y el código).
- Llamada real a la IA (sin clave; solo el 503, el código y estimación de costo).
- Lectura de QR desde imágenes reales (no tengo facturas sintéticas con QR en imagen; probé el decodificador del texto del QR).
- Xubio y Treelan: no hay código de integración que probar (solo datos de Treelan escritos a mano en el código).
- Volumen real de datos de producción (no se accede a producción).

## Hallazgos (ordenados por gravedad)

Resumen: P0: 0 · P1: 8 · P2: 6 · P3: 1 · Total: 15.

### INT-01 — Un celular puede no recibir nunca un registro guardado (hueco en la sincronización por `seq`)
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Sincronización (server.js `/api/docs`, shim.js `pull`) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja (necesita dos escrituras simultáneas y una lectura justo entre ambas; con 6-7 celulares leyendo cada 5 s pasa alguna vez) |
| Descripción | El número de secuencia `seq` se asigna al INSERTAR (`nextval`), no al confirmar. Si una escritura lenta toma el seq 45 y otra rápida toma el 46 y confirma antes, un celular que lee en ese momento recibe el 46 y guarda "ya tengo hasta 46". Cuando el 45 se confirma, ese celular pide `since=46` y **nunca lo recibe**. No hay re-sincronización completa periódica. |
| Evidencia | Prueba con psql + curl: transacción lenta inserta `gap_lenta` (seq 45, `pg_sleep(3)`); otra escritura por `/api/write` crea `gap_rapida` (seq 46). `poll 1: {"seq":"46","docs":[{"id":"gap_rapida"...}]}` → `poll 2 (since=46): {"seq":"46","docs":[]}`. En la base: `gap_lenta | 45`, `gap_rapida | 46`. |
| Archivo y ubicación | server.js:37 (`seq DEFAULT nextval`), server.js:260-265, server.js:279-283; shim.js:39-52 |
| Pasos para reproducir | 1) Abrir transacción que inserta un doc y espera 3 s. 2) Mientras, escribir otro por `/api/write`. 3) GET `/api/docs?since=<anterior>` → recibe solo el segundo. 4) Tras el commit, GET con el seq devuelto → vacío. |
| Resultado esperado | Todo registro confirmado llega a todos los dispositivos. |
| Resultado observado | El registro con seq menor queda invisible para ese dispositivo hasta que se borre su copia local. |
| Impacto operativo | Un celular puede mostrar stock, caja o cuenta de médico distintos al resto sin aviso; alguien puede volver a cargar algo "que falta" (duplicado). |
| Impacto económico | Indirecto: decisiones y cobros sobre datos incompletos; duplicados de pagos/cargos. |
| Solución propuesta | Opción simple: que el cliente pida con margen (`since = seq - 200`) y que el servidor devuelva solo filas con `xmin` visible; o serializar escrituras con `pg_advisory_xact_lock` y asignar `seq` dentro del lock (`UPDATE ... SET seq=nextval()` justo antes del COMMIT); o usar `pg_current_snapshot()`/`xid8` y devolver solo lo anterior al `xmin` del snapshot. Además, re-sincronización completa 1 vez por día. |
| Complejidad | Media (6-10 h con pruebas de concurrencia) |
| Verificación de la corrección | Repetir el script de la evidencia: el poll 2 debe devolver `gap_lenta`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-02 — Importar el mismo Excel desde dos celulares duplica movimientos (incluye cobros a médicos)
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Caja › Importar Excel |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (Agustina y otra persona, o el mismo usuario en celular y PC; o un celular con mala señal) |
| Descripción | El control de "ya está cargado" se hace solo en el navegador contra lo que ese navegador ya vio (`S.mov`). No hay clave de idempotencia en el servidor. Si dos dispositivos importan el mismo archivo antes de sincronizar entre sí (o uno está sin señal), ambos cargan todo. |
| Evidencia | `conc.js`: A y B ven "dup: false,false,false"; B queda sin señal, A carga, B carga (3 pendientes), B vuelve. SQL: `2026-12-05 egr Bar Prueba 5000 → 2`, `egr Frio Prueba SRL 85000 → 2`, `2026-12-06 mcobro Dr. Prueba Inexistente 20000 → 2`. |
| Archivo y ubicación | public/app.html:2190 (`impClave`), 2186-2187 (`dup` en `impParse`), 2226-2228 (`impok`); server.js:278-283 |
| Pasos para reproducir | `node /home/user/audit/work/integraciones/conc.js` con el server en 4010. |
| Resultado esperado | El segundo intento detecta que esas filas ya se importaron (en el servidor) y no las carga. |
| Resultado observado | Cada fila queda dos veces; el cobro al médico se le acredita dos veces en su cuenta. |
| Impacto operativo | Caja y saldos de médicos inflados; hay que encontrar y anular a mano. |
| Impacto económico | Directo: saldo de médico mal calculado (cobro duplicado = deuda que desaparece en la cuenta). |
| Solución propuesta | Generar un id determinístico por fila: `id = "imp_" + sha256(nombre/huella del archivo + nº de fila + contenido)` y escribir con op `create` que haga `ON CONFLICT DO NOTHING` (no `set`). Así un reintento o un segundo dispositivo no duplica. Guardar además un registro "importación" con huella del archivo, quién, cuándo y cantidad. |
| Complejidad | Baja-Media (4-6 h) |
| Verificación de la corrección | Repetir `conc.js`: cada fila debe quedar 1 vez. |
| Estado vs auditoría previa / PR abierto | Nuevo (la importación es posterior a la auditoría previa) |

### INT-03 — La importación descarta en silencio movimientos legítimos iguales (dos cafés el mismo día)
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Caja › Importar Excel |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media-Alta (gastos chicos repetidos el mismo día al mismo proveedor son comunes) |
| Descripción | La clave anti-duplicado es `tipo|fecha|monto|a quién` (no incluye concepto, categoría, medio ni nº de fila). Dentro del mismo archivo, la segunda fila igual se saltea al cargar, aunque la vista previa la mostró como "para cargar". También se saltea si coincide con un movimiento cargado a mano con distinto concepto. |
| Evidencia | `imp.js`: vista previa con filas 2 y 3 idénticas (`Bar Prueba 5000`), ambas `dup:false` → KPI "4 para cargar" → toast "Se cargaron 3 movimiento(s)". SQL: un solo `egr Bar Prueba 5000`. |
| Archivo y ubicación | public/app.html:2190 (`impClave`), 2227 (`if(S.mov.some(...impClave...))continue`) |
| Pasos para reproducir | Importar `/home/user/audit/work/integraciones/caja.csv` (tiene dos filas iguales). |
| Resultado esperado | Se cargan las 4 filas, o la vista previa marca la fila 3 como "posible duplicado" y pide confirmar. |
| Resultado observado | Se cargan 3, sin decir cuál faltó. |
| Impacto operativo | Caja no cierra con el Excel del estudio; búsqueda manual de la diferencia. |
| Impacto económico | Salidas de caja sin registrar (subestima gastos). |
| Solución propuesta | Usar la clave determinística por archivo+fila de INT-02 para idempotencia, y la coincidencia por contenido solo como *advertencia* en la vista previa (con casilla "cargar igual"). Informar al final qué filas se saltearon. |
| Complejidad | Baja (2-3 h, junto con INT-02) |
| Verificación de la corrección | Importar `caja.csv`: 4 filas cargadas, o aviso explícito en la fila 3. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-04 — Un registro rechazado en la cola sin conexión arrastra registros buenos del mismo envío
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Cola sin conexión (shim.js `flush`) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja (requiere un registro inválido; hoy la app genera ids válidos, pero cualquier cambio futuro de formato lo dispara) |
| Descripción | El servidor procesa el lote de hasta 50 ops en una transacción: si una es inválida, rechaza todo con 400. El cliente asume que la culpable es `pend[0]` y la pasa a "rechazados"; repite hasta llegar a la inválida. Todos los registros buenos anteriores quedan como "no se pudieron guardar". Al tocar el aviso dos veces, la lista se borra (`rech = []`) y se pierden. Además, errores 413/500 no se distinguen: reintento infinito cada 5 s sin backoff, bloqueando la cola. |
| Evidencia | `lote.js`: sin señal se encolan `lote_ok_1, lote_ok_2, "lote invalido", lote_ok_3`. Al volver: `rech lote_ok_1,lote_ok_2,lote invalido`; en la base solo `lote_ok_3`. Aviso: "3 registro(s) no se pudieron guardar". |
| Archivo y ubicación | public/shim.js:54-69 (l. 67 `rech.push(... pend[0])`), shim.js:113 (borra `rech`); server.js:268-292 |
| Pasos para reproducir | `node /home/user/audit/work/integraciones/lote.js` |
| Resultado esperado | Solo el registro inválido queda rechazado; los válidos se guardan. |
| Resultado observado | Dos registros válidos no se guardan y quedan marcados como fallidos. |
| Impacto operativo | Pérdida de cargas hechas sin señal (cirugías, pagos, salidas de caja). |
| Impacto económico | Medio: consumo o pagos no registrados. |
| Solución propuesta | Servidor: validar todas las ops antes del BEGIN y responder `{done:[...], rejected:[{k, motivo}]}` (procesar las válidas). Cliente: mover a `rech` solo las `k` rechazadas; no borrar `rech` al tocar, sino exportarlo/reintentarlo; backoff exponencial para 5xx/413. |
| Complejidad | Media (4-6 h) |
| Verificación de la corrección | `lote.js`: en la base deben quedar `lote_ok_1..3`; `rech` solo con `lote invalido`. |
| Estado vs auditoría previa / PR abierto | Ya reportado (a11y #9: "se descarta sin avisar"); corregido parcialmente (ahora avisa), sigue el defecto del lote |

### INT-05 — API genérica sin contrato: el servidor acepta cualquier dato (montos en texto, tipos inventados, pagos a facturas inexistentes)
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | API `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (cualquier error del cliente, versión vieja de la app en caché o script externo) |
| Descripción | `/api/write` solo valida `col ∈ {mov,kits}`, formato de `id` y que `data` sea objeto. No hay esquema por tipo (`t`), ni tipos numéricos, ni referencias (pago → factura existente), ni montos positivos, ni usuario/hora del servidor. Toda la lógica de negocio vive en el navegador. Para integrar Xubio/AFIP esto es la base: un dato mal formado llegaría al sistema contable. |
| Evidencia | `curl /api/write` aceptó (200): `{"t":"fac","prov":"","nro":"","total":"mil pesos","fecha":"no-fecha"}`, `{"t":"cualquiera","monto":-99999999}`, `{"t":"pago","fac":"no-existe","monto":5000000}`. SQL: `tfac1 | fac | mil pesos`. |
| Archivo y ubicación | server.js:268-292 (validación l. 276) |
| Pasos para reproducir | `/home/user/audit/work/integraciones/api.sh` (bloques 1-3). |
| Resultado esperado | 400 con motivo por campo. |
| Resultado observado | 200 y dato guardado. |
| Impacto operativo | Pantallas que suman `total` texto → NaN/concatenaciones; reportes y futuras exportaciones contables con basura. |
| Impacto económico | Medio-alto cuando se exporte a contabilidad. |
| Solución propuesta | Tabla de esquemas por `t` en el servidor (JSON Schema o validador a mano) para los tipos con plata: `fac`, `pago`, `egr`, `ingr`, `mcargo`, `mcobro`, `oc`, `ing`. Montos `number > 0` con 2 decimales, fechas ISO válidas, referencias existentes, `por`/`ts` sellados por el servidor. Empezar en modo "registrar y avisar" una semana, después "rechazar". |
| Complejidad | Media (12-16 h) |
| Verificación de la corrección | Los 3 curl de la evidencia devuelven 400; la app normal sigue guardando sin errores (correr suite de UI). |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-06 — Facturas de proveedor duplicadas y pagos sin control contra el saldo
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Compras › Facturas, Pagos, Caja |
| Tipo | Error comprobado (duplicado vía API) + Riesgo potencial (pagos, por código) |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | (a) No hay control de unicidad proveedor + CUIT + tipo + punto de venta + número: `facsave` no busca existentes y el servidor acepta dos. (b) `pagosave` acepta un monto mayor al saldo (solo exige > 0). (c) `anular` permite anular una factura con pagos vivos: los pagos siguen en Caja, pero desaparecen del saldo con el proveedor (`vFacturas` usa `vivos("fac")`). (d) Factura ↔ OC ↔ ingreso: la hoja de la OC lista facturas enlazadas, pero no encontré un control automático de facturado vs recibido vs pedido. |
| Evidencia | curl: `tfacA` y `tfacB` con `prov "Proveedor Prueba SA"`, `nro "00003-00001234"`, `total 121000` → `{"done":["d1","d2"]}`. Código: app.html:1870-1879 (`facsave` sin búsqueda), 1881-1884 (`pagosave` sin tope), 1886-1893 (`anular` sin chequear pagos), 868 (saldo por proveedor solo con facturas vivas), 1511 (OC lista facturas). |
| Archivo y ubicación | public/app.html:1870-1893, 868, 1511, 2257-2262 |
| Pasos para reproducir | Cargar dos veces la misma factura desde Compras › Facturas; o los curl de la evidencia. |
| Resultado esperado | Aviso "ya existe la factura 00003-00001234 de este proveedor"; pago tope = saldo; no anular factura con pagos sin anular/reasignar pagos. |
| Resultado observado | Se guardan ambas; no hay tope ni bloqueo. |
| Impacto operativo | Saldos con proveedores incorrectos; doble pago posible. |
| Impacto económico | Directo: pago duplicado a proveedor. |
| Solución propuesta | Clave natural `cuit|tipo|pv|numero` validada en cliente y servidor (índice único parcial en Postgres sobre `data` o tabla dedicada); tope de pago = saldo (permitir excedente solo como "anticipo" explícito); anular factura exige resolver sus pagos; alerta de conciliación OC (pedido) vs ingresos (recibido) vs factura (facturado) con tolerancia. |
| Complejidad | Media (8-12 h) |
| Verificación de la corrección | Segunda carga igual → rechazo; pago > saldo → rechazo; anular factura con pagos → bloqueo. |
| Estado vs auditoría previa / PR abierto | Nuevo (la auditoría UX ya pedía enganchar factura a la orden; sigue sin conciliación) |

### INT-07 — Proveedores y médicos identificados por texto; sin padrón ni CUIT obligatorio
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Datos maestros (transversal) |
| Tipo | Riesgo potencial (con partes comprobadas) |
| Gravedad | P1 Alto |
| Probabilidad | Alta (ya pasa: ver K7 de la auditoría previa) |
| Descripción | Proveedores: lista fija de 10 nombres en el código + "Otro" (agregar uno exige cambiar el código; todos los demás se mezclan en "Otro"). El CUIT de un proveedor se deduce de la última factura cargada (`cuitDe`). Médicos: nombre libre en cada cirugía/cargo/cobro; la tabla `medicos` tiene como clave el nombre; las uniones se hacen con registros `malias`. La importación de Caja acepta cualquier nombre de médico y crea una "cuenta" nueva. Ids de registros aleatorios del cliente (`newId`) sin relación con identificadores externos. Xubio y AFIP identifican por CUIT/CUIL/DNI y por id de cliente/proveedor: sin padrón no hay forma estable de mapear. |
| Evidencia | app.html:187 `const PROVS = ["GF Sur",...,"Otro"]`; app.html:817 `cuitDe` toma `imp.cuit` de la última factura; server.js:46-47 `medicos (nombre text PRIMARY KEY ...)`; README: "El nombre del médico tiene que ser igual al que se carga como cirujano". Importación: fila `Dr. Prueba Inexistente` aceptada como `mcobro` (errs `[]`) y guardada. |
| Archivo y ubicación | public/app.html:187, 287, 817, 847-848, 2184; server.js:46-47 |
| Pasos para reproducir | Importar `caja.csv` (fila 5): se crea la cuenta "Dr. Prueba Inexistente". |
| Resultado esperado | Fila marcada "médico no encontrado: elegir de la lista". |
| Resultado observado | Se crea un médico nuevo por texto. |
| Impacto operativo | Cuentas partidas, liquidaciones incompletas, imposible exportar a contabilidad sin limpieza manual. |
| Impacto económico | Alto a mediano plazo (conciliación manual con el contador). |
| Solución propuesta | Padrones `proveedor` y `medico` (col `kits` o nueva col `maestros`) con id estable, razón social, CUIT/CUIL (validado con dígito verificador), condición IVA, mail, alias, id externo Xubio. Los movimientos guardan `provId`/`medId` además del nombre. Migración: script que agrupa nombres existentes (usando `malias`) y propone el mapeo para que Juan confirme. |
| Complejidad | Alta (16-24 h incluida migración) |
| Verificación de la corrección | Todos los `fac/pago/mcargo/mcobro/cx` nuevos tienen `provId`/`medId`; reporte de nombres sin mapear = 0. |
| Estado vs auditoría previa / PR abierto | Ya reportado parcialmente (K7 "Médicos duplicados"); sigue. Mitigado con `malias` |

### INT-08 — Facturación electrónica (AFIP/ARCA) y exportación a Xubio: inexistentes y sin modelo de datos que las soporte
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Facturación / contabilidad |
| Tipo | Funcionalidad pendiente |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | No hay entidad "comprobante emitido": el cobro a médicos (`mcobro`) solo guarda `fact: "A"|"B"` que significa "Facturado (A)" / "No facturado (B)", no letra de factura. No hay punto de venta, número, CAE, vencimiento de CAE, receptor con CUIT, ítems ni alícuotas. No hay código de Xubio. Las facturas de proveedor sí guardan CUIT/letra/neto/IVA/percepciones (opcionales) en `imp`. |
| Evidencia | app.html:1907 `const FACT_AB={A:"Facturado (A)",B:"No facturado (B)"}`; grep sin coincidencias de `xubio`, `wsfe`, `CAE` en server.js y app.html (solo menciones a "ARCA, RG 4892" del QR en l. 824). |
| Archivo y ubicación | public/app.html:1907, 2183-2185; server.js (sin endpoints de facturación) |
| Pasos para reproducir | — |
| Resultado esperado | Ver propuesta "Diseño propuesto de facturación" más abajo. |
| Resultado observado | No existe. |
| Impacto operativo | Facturas a médicos (plástica) se hacen fuera de la app y no se concilian con los cobros. |
| Impacto económico | Riesgo fiscal (cobros sin factura asociada trazable), trabajo doble del contador. |
| Solución propuesta | Ver sección "Diseño propuesto" (entidades, estados, outbox, idempotencia, conciliación). |
| Complejidad | Alta (80-120 h sobre la base de INT-05/07/09) |
| Verificación de la corrección | Emisión en homologación AFIP con CAE; reintento no duplica; conciliación cobro ↔ comprobante = 100 %. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-09 — Escrituras de reemplazo completo sin control de versión: un `set` tardío deshace una anulación
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | API `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja desde la app actual (usa ids nuevos al crear); Alta para cualquier integración futura o cliente desactualizado |
| Descripción | `op:"set"` reemplaza el documento entero (`ON CONFLICT DO UPDATE SET data = EXCLUDED.data`). No hay versión/ETag ni "solo crear". Un reintento tardío o un cliente viejo pisa cambios posteriores, por ejemplo una anulación. Para integraciones (respuestas de AFIP/Xubio que actualizan estado) esto es peligroso: el último que escribe gana. |
| Evidencia | curl: `update tfacA {anul:{...}}` → luego `set tfacA {...sin anul}` → SQL: `tfacA | fac | 121000 | (anul vacío)`; `doc_history`: `tfacA set 2, update 1`. |
| Archivo y ubicación | server.js:278-283 |
| Pasos para reproducir | `/home/user/audit/work/integraciones/api.sh` (bloque 4). |
| Resultado esperado | El `set` sobre un id existente falla (409) salvo que traiga la versión vigente. |
| Resultado observado | La factura vuelve a estar viva. |
| Impacto operativo | Anulaciones que "reviven"; estados de integración que retroceden. |
| Impacto económico | Factura anulada vuelve a contar como deuda. |
| Solución propuesta | Ops `create` (DO NOTHING si existe → idempotente) y `update` con `if_seq`/`version` (compare-and-set). Prohibir `set` sobre ids existentes para `col=mov` (salvo kits). `anul` como campo de una sola escritura (no se puede quitar). |
| Complejidad | Media (4-8 h) |
| Verificación de la corrección | Repetir bloque 4: el segundo `set` devuelve 409 y `anul` persiste. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-10 — Mail de liquidaciones: sin registro del lado del servidor, sin idempotencia y con PDF armado por el cliente
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Mail SMTP (`/api/mail/liq`) |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | (a) El registro "mail enviado" (`t:"mmail"`) lo crea el navegador después del 200; si se corta la conexión entre el envío y la respuesta, el mail salió y no queda registro, y el usuario lo vuelve a mandar (duplicado). (b) Un 502 por timeout de 25 s puede ocurrir con el mail ya aceptado. (c) El servidor no guarda intentos ni errores (solo `console.error`). (d) El PDF y el texto los arma el cliente: cualquier sesión del equipo puede mandar un PDF arbitrario al mail de cualquier médico con el remitente de la clínica (límite 60 cada 15 min por IP). (e) Sin cola ni reintento automático. |
| Evidencia | server.js:297-312 (envío y 502 sin registro), 186-191 (timeout 25 s); app.html:1792-1795 (`addDoc mmail` solo tras `r.ok`). Verificado: `GET /api/mail/estado` → `{"listo":false}`, `POST /api/mail/liq` → 503 `sin-configurar`. No se probó un envío real. |
| Archivo y ubicación | server.js:172-203, 296-312; public/app.html:1787-1795 |
| Pasos para reproducir | (Inferido) Enviar liquidación y cortar la red del celular durante el envío; volver a enviar. |
| Resultado esperado | Un mail por liquidación y período, con registro en servidor (enviado / fallido / reintentado). |
| Resultado observado | (Por código) posible duplicado y sin registro. |
| Impacto operativo | Médicos reciben liquidaciones duplicadas o no consta que se envió. |
| Impacto económico | Bajo directo; reputacional y de disputas con médicos. |
| Solución propuesta | Tabla `outbox` (ver diseño) con clave `mail:liq:<medId>:<periodo>:<hash PDF>`; el servidor registra el `mmail` en la misma transacción que encola; un proceso envía y reintenta con backoff; para reenviar, acción explícita "reenviar". A mediano plazo, generar el PDF en el servidor desde los datos (no aceptar PDF del cliente). |
| Complejidad | Media (8-10 h) |
| Verificación de la corrección | Doble clic / reintento con la misma clave → un solo envío; tabla con estado por intento. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-11 — Lectura de facturas con IA: datos a un tercero, costo y errores sin registro
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Compras › Facturas (`/api/factura/leer`) |
| Tipo | Recomendación de mejora (con riesgos potenciales) |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | Lo bueno: no guarda nada solo; llena el formulario y pide revisar; esquema JSON estricto; respaldo por QR; límite 40 lecturas/15 min. Riesgos: (a) se envía la imagen o PDF completo a Anthropic (CUIT, montos, y si la factura trae nombre de paciente —p. ej. lentes o implantes por paciente— dato de salud); no hay aviso ni decisión documentada. (b) Modelo por defecto Opus 5.5 con esfuerzo medio: estimo US$ 0,03-0,08 por factura (≈3-6 mil tokens de entrada, 1-3 mil de salida, no medido); Haiku 5.5 costaría ~40 veces menos y probablemente alcanza para extracción con revisión humana (hay que medirlo). (c) Reintentos del SDK: 2 con timeout de 120 s → hasta ~6 min de espera; el navegador no tiene tiempo límite y el aviso dice "medio minuto". (d) Todos los errores se convierten en 502 `ia` y se cae en silencio al QR; no hay registro persistente de uso, modelo ni tokens (solo `console.log`). (e) El límite por IP lo comparten todos los de la clínica (misma IP pública). (f) El archivo se sube a `blobs` antes de leer y se vuelve a subir al guardar si sigue elegido en el input (blobs huérfanos). |
| Evidencia | server.js:104-156 (`maxRetries: 2, timeout: 120e3`, `FAC_MODELO` default `claude-opus-5-5`, `max_tokens: 8000`, `console.log("factura leída"...)`), 320-329 (catch → 502); app.html:1859-1866 (sube blob, `fetch` sin timeout, catch vacío), 1875-1876 (segunda subida en `facsave`). Verificado: `GET /api/factura/estado` → `{"ia":false}`, `POST /api/factura/leer` → 503. |
| Archivo y ubicación | server.js:102-156, 317-329; public/app.html:822-865, 1859-1876 |
| Pasos para reproducir | (Por código) con clave configurada, leer una factura con la red lenta. |
| Resultado esperado | Aviso de envío a tercero, registro por lectura (quién, modelo, tokens, costo, resultado), timeout total ≤ 60 s con mensaje claro, un solo blob. |
| Resultado observado | Ninguno de esos controles. |
| Impacto operativo | Esperas largas sin explicación; imposible saber cuánto se gasta. |
| Impacto económico | Bajo por factura, pero sin techo ni medición. |
| Solución propuesta | Tabla `ia_log` (fecha, usuario declarado, blob, modelo, tokens in/out, costo estimado, ok/error, tipo de error). Timeout 45 s y `maxRetries: 1`; `AbortController` en el cliente. Medir Haiku 5.5 vs Opus 5.5 en 20 facturas sintéticas/reales autorizadas antes de cambiar `FACTURA_MODELO`. Texto de aviso "La foto se envía a un servicio externo (Anthropic) para leerla" y política de no subir facturas con datos de pacientes, o taparlos. Verificar con Anthropic las condiciones de retención de la cuenta. |
| Complejidad | Baja-Media (6-8 h) |
| Verificación de la corrección | Registro en `ia_log` por cada lectura; timeout probado con red simulada lenta. |
| Estado vs auditoría previa / PR abierto | Nuevo (PR 37) |

### INT-12 — El QR AFIP se acepta sin validar CUIT, receptor, CAE ni tipo de comprobante
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Compras › Facturas (lectura QR) |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `qrAfip` decodifica el JSON del QR (RG 4892) y llena el formulario. No valida el dígito verificador del CUIT, ni que el receptor (`nroDocRec`) sea la clínica, ni el dominio (acepta cualquier URL con `/fe/qr/?p=`), ni descarta tipos no mapeados (Recibo A tipo 4, tipo 999 → "Factura" con letra vacía). No guarda el CAE (`codAut`), que es lo que permitiría constatar el comprobante en ARCA. El QR no prueba autenticidad por sí solo. La lectura de QR en PDF busca el texto del enlace dentro del PDF crudo: no funciona si el QR es solo imagen. |
| Evidencia | `node qr.js`: `cuit_digito_malo → cuit "30712345670"` aceptado; `cuit_corto → "123"` aceptado; `recibo_A_tipo4 → tipo "Factura", letra ""`; `tipo_inexistente_999 → "Factura"`; `receptor_otro_cuit` aceptado sin aviso; `dominio_falso` (evil.example) aceptado; `fecha_invalida "2026-13-45"` devuelta. Ningún resultado incluye `codAut`. |
| Archivo y ubicación | public/app.html:825-829 (`QR_LETRA`, `qrAfip`), 846 (`qrDePdf`), 849-865 (`facLlenar`) |
| Pasos para reproducir | `node /home/user/audit/work/integraciones/qr.js` |
| Resultado esperado | Avisos: "CUIT inválido", "esta factura no está a nombre de la clínica", "tipo de comprobante no reconocido"; guardar CAE y vencimiento. |
| Resultado observado | Llena el formulario sin avisos. |
| Impacto operativo | Facturas a nombre de otro CUIT o recibos cargados como facturas (crédito fiscal mal tomado). |
| Impacto económico | Riesgo fiscal: IVA crédito no computable. |
| Solución propuesta | Validar dígito verificador (módulo 11), comparar `nroDocRec` con CUIT de la clínica (configurable), host `afip.gob.ar`/`arca.gob.ar`, mapa completo de `tipoCmp` (tabla de AFIP), guardar `cae`, `tipoCodAut`, `tipoCmp` numérico en `imp`. Más adelante: constatación con el servicio de AFIP (`WSCDC`) desde el servidor. |
| Complejidad | Baja (3-4 h; constatación AFIP aparte, 8-12 h) |
| Verificación de la corrección | `qr.js` devuelve avisos en los 6 casos inválidos y `cae` en el válido. |
| Estado vs auditoría previa / PR abierto | Nuevo (PR 37) |

### INT-13 — Registro de eventos insuficiente para auditoría e integraciones
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | `doc_history`, logs |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | `doc_history` guarda col, id, op, body y hora, pero no quién (el `por` lo escribe el navegador y es elegido sin clave), ni IP, ni dispositivo, ni origen (app / importación / integración), ni clave de lote/import. Los eventos de mail e IA solo van a la consola de Render (se pierden). No hay id de correlación entre un movimiento y lo que se mandó afuera. |
| Evidencia | server.js:41-43 (esquema de `doc_history`), 285; 154, 310, 328 (`console.*`). |
| Archivo y ubicación | server.js:41-43, 285, 154, 310, 328 |
| Pasos para reproducir | `SELECT * FROM doc_history` tras cualquier carga. |
| Resultado esperado | Quién/desde dónde/origen en cada evento y registro persistente de llamadas externas. |
| Resultado observado | Solo el contenido. |
| Impacto operativo | Ante una diferencia no se puede reconstruir quién y desde qué dispositivo cargó. |
| Impacto económico | Indirecto (auditoría contable/fiscal). |
| Solución propuesta | Agregar a `doc_history`: `ip`, `ua`, `device_id` (generado y guardado en el navegador), `origen`, `lote`. Tabla `integracion_log` (o usar `outbox`) para mail, IA, AFIP, Xubio. Ver también hallazgos de seguridad sobre usuarios sin clave. |
| Complejidad | Baja (3-4 h) |
| Verificación de la corrección | Nueva escritura muestra IP/dispositivo/origen en `doc_history`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-14 — La copia local crece sin límite y puede impedir guardar la cola sin conexión
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | shim.js (localStorage) |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media a mediano plazo (depende del volumen; no medido con datos reales) |
| Descripción | Toda la base (`cache`) se guarda en `localStorage` (~5 MB por sitio en la mayoría de los navegadores). Los errores de escritura se tragan en silencio (`put` con `catch(e){}`). Cuando se llena, la cola `pend` puede no guardarse: si se cierra la pestaña sin señal, lo cargado se pierde sin aviso. |
| Evidencia | shim.js:10-11 (`put` silencioso), 13 (`cache` completo), 48, 74. |
| Archivo y ubicación | public/shim.js:10-16, 48, 74 |
| Pasos para reproducir | (Inferido) llenar localStorage con ~5 MB y cargar sin conexión. |
| Resultado esperado | La cola se guarda siempre o se avisa que no se pudo. |
| Resultado observado | Falla silenciosa posible. |
| Impacto operativo | Pérdida de cargas sin señal en el quirófano. |
| Impacto económico | Medio. |
| Solución propuesta | Mover `cache` a IndexedDB; mantener `pend` aparte y avisar con franja roja si `put(LS_PEND)` falla; medir el tamaño actual en producción (`JSON.stringify(cache).length`). |
| Complejidad | Media (6-8 h) |
| Verificación de la corrección | Prueba con cuota llena: la cola se guarda o hay aviso. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### INT-15 — Treelan: datos cargados a mano en el código e importación JSON sin esquema ni trazabilidad
| Campo | Valor |
|---|---|
| Agente | integraciones |
| Módulo | Dirección (break-even) |
| Tipo | Funcionalidad pendiente |
| Gravedad | P3 Bajo |
| Probabilidad | Alta |
| Descripción | Las cirugías por mes de Treelan están escritas en el código (`D_TREELAN`, índice estacional, `agen:2027-01:pl` = 6). La importación de Dirección acepta un JSON "preparado por Claude" con cualquier `v`, sin esquema, sin origen ni fecha de corte, en bloques de 150 que pueden quedar a medias. No hay lectura de agenda (Treelan no tiene API). |
| Evidencia | app.html:2343-2363, 2537, 2700-2705. |
| Archivo y ubicación | public/app.html:2343-2363, 2700-2705 |
| Pasos para reproducir | — |
| Resultado esperado | Fuente, fecha de corte y validación de cada dato importado. |
| Resultado observado | Números fijos y sin trazabilidad. |
| Impacto operativo | Proyecciones con datos viejos sin saberlo. |
| Impacto económico | Bajo directo. |
| Solución propuesta | Formato de importación con `fuente`, `corte`, `version` y validación por clave; mostrar "datos de Treelan al dd/mm". Para la agenda: exportación CSV de Treelan o lectura asistida (manual) antes que scraping. |
| Complejidad | Baja (3-4 h) |
| Verificación de la corrección | Importación con clave desconocida → rechazo; pantalla muestra fecha de corte. |
| Estado vs auditoría previa / PR abierto | Nuevo |

## Diseño propuesto de facturación (AFIP/ARCA y Xubio)

### Entidades mínimas (nueva colección o tablas propias en el servidor; no en el blob `mov`)
- **Emisor / configuración**: CUIT clínica, condición IVA, puntos de venta habilitados (por tipo: electrónico WSFE), certificado AFIP (variable de entorno, nunca en la base).
- **Punto de venta**: `pv` (número), tipo (WSFE), activo, último número autorizado por tipo de comprobante (cache; la verdad es `FECompUltimoAutorizado`).
- **Cliente / receptor**: id estable, tipo y nº de documento (CUIT 80 / CUIL 86 / DNI 96, validado), razón social, condición IVA receptor (obligatoria según RG 5616), domicilio, mail, `xubio_id`. Para médicos: el mismo id del padrón de INT-07.
- **Comprobante**: id interno (UUID generado en el servidor), `idempotency_key`, tipo AFIP numérico (1 FA, 6 FB, 11 FC, 3/8/13 NC…), pv, número (asignado solo al autorizar), fecha, concepto (1 productos / 2 servicios / 3 ambos; con fechas de servicio si 2/3), receptor, moneda y cotización, importes (neto gravado por alícuota, no gravado, exento, IVA, tributos, total), comprobantes asociados (para NC/ND), CAE, vencimiento CAE, resultado AFIP (A/R/P), observaciones/errores, `origen` (cobro `mcobro` id / liquidación / manual), estado, `xubio_estado`, `xubio_id`.
- **Ítem**: descripción, cantidad, precio unitario, alícuota (Id AFIP: 3=0 %, 4=10,5 %, 5=21 %, 6=27 %, 8=5 %, 9=2,5 %), importe neto, IVA.
- **Alícuota (resumen por comprobante)**: Id, base imponible, importe (lo que pide WSFE en `Iva`).
- **Vínculo cobro ↔ comprobante**: un cobro puede facturarse en parte (plástica factura parte de cada cobro): tabla `cobro_comprobante(cobro_id, comprobante_id, importe)`.

### Estados del comprobante
`borrador` → `pendiente_envio` (en outbox) → `enviando` → `autorizado` (con CAE) | `rechazado` (errores AFIP, editable y reenviable con nueva clave) | `incierto` (timeout: se resuelve consultando `FECompConsultar` / último autorizado antes de reintentar). Luego `anulado_por_nc` (solo vía nota de crédito, nunca borrar). Para Xubio, estado paralelo: `no_enviado` → `enviado` → `confirmado` | `error`.

### Cola de salida idempotente (outbox)
- Tabla `outbox(id, destino 'afip'|'xubio'|'mail', idempotency_key UNIQUE, payload jsonb, estado, intentos, proximo_intento, ultimo_error, creado, actualizado, ref_tipo, ref_id)`.
- El alta del comprobante y su fila de outbox se escriben **en la misma transacción** (patrón outbox). Un proceso (setInterval en el server o cron de Render) toma filas con `SELECT … FOR UPDATE SKIP LOCKED`, envía, guarda resultado y reintenta con backoff exponencial (1, 5, 15, 60 min; máximo N; luego "requiere atención" visible en la app).
- Clave de idempotencia: AFIP = `afip:<cuit>:<pv>:<tipo>:<origen_id>`; Xubio = `xubio:<comprobante_id>` o `xubio:<tipo>:<ref_id>` para pagos/cobranzas; mail = `mail:liq:<medId>:<periodo>:<hash>`.
- AFIP no tiene idempotencia nativa: **antes de reintentar un envío incierto**, consultar `FECompUltimoAutorizado` y `FECompConsultar` para ver si el número ya tiene CAE con el mismo importe/receptor; solo si no, pedir de nuevo. Numerar siempre con último autorizado + 1 dentro de un lock por (pv, tipo).
- Xubio (API REST, OAuth2 client credentials): token cacheado con expiración; guardar `xubio_id` devuelto; antes de reenviar tras timeout, buscar por número de comprobante/fecha/cliente para no duplicar. Mientras la API esté pausada, la misma outbox puede generar el **XLS de importación** de Xubio (exportación por lote con marca "exportado en lote X"), así el cambio a API es solo un nuevo "destino".

### Conciliación
- Diaria: comprobantes `autorizado` sin `xubio_id`; cobros de plástica sin comprobante o con importe facturado ≠ parte facturable; `incierto` > 1 h.
- Mensual: total de comprobantes emitidos por pv y tipo vs "Mis Comprobantes" de ARCA (CSV que se descarga y se importa) y vs Xubio.
- Proveedores: facturas cargadas (con CAE del QR) vs "Mis Comprobantes recibidos"; pagos vs facturas; OC vs ingresos vs factura (INT-06).

### Qué conviene cambiar AHORA para no reconstruir después (por prioridad)
1. **Padrones con id estable y CUIT** (INT-07): proveedores y médicos fuera del código, con CUIT validado y campo `xubio_id`. Todos los movimientos nuevos guardan el id. (16-24 h)
2. **Escrituras idempotentes y sin pisado** (INT-09, INT-02/03): op `create` con `ON CONFLICT DO NOTHING`, ids determinísticos en importaciones, `update` con versión. (8-12 h)
3. **Validación en el servidor de los tipos con plata** (INT-05) y sello de `ts` del servidor. (12-16 h)
4. **Arreglar la sincronización y la cola** (INT-01, INT-04): sin esto, cualquier integración hereda datos incompletos. (10-16 h)
5. **Tabla `outbox` + `integracion_log`** usada primero por mail e IA (INT-10, INT-11, INT-13): se prueba el patrón con algo de bajo riesgo antes de AFIP. (10-14 h)
6. **Unicidad de facturas de proveedor y guardar CAE del QR** (INT-06, INT-12). (6-8 h)
7. Recién después: entidades de comprobante, WSAA/WSFE en homologación, exportación XLS a Xubio y luego API. (80-120 h)

Nota de arquitectura: hoy toda la lógica de negocio está en el navegador. La emisión fiscal **no puede** quedar ahí (certificado, numeración, CAE): tiene que ser servidor + Postgres con tablas propias, aunque el resto de la app siga con el modelo de documentos.

## Recomendaciones (resumen)

- Corto plazo (1-2 semanas): INT-02/03 (clave por fila), INT-04 (lote), INT-01 (margen en `since` + resync diario), INT-12 (validaciones de QR), aviso de datos a tercero en IA.
- Mediano plazo (1 mes): padrones (INT-07), validación en servidor (INT-05), `create`/versión (INT-09), outbox con mail (INT-10), registro (INT-13).
- Luego: facturación electrónica y Xubio sobre esa base.

## Puntaje propuesto para tu dimensión

**Integraciones y facturación: 38/100.**
Justificación: suma puntos que la lectura de facturas no guarda nada sin revisión humana, que hay respaldo por QR, que la importación tiene vista previa y control de re-importación desde el mismo dispositivo, que el mail tiene límite y destinatario tomado de la ficha, y que la cola sin conexión ahora avisa los rechazos. Resta: cuatro errores comprobados de pérdida o duplicación (INT-01 a INT-04), API sin contrato ni control de concurrencia (INT-05, INT-09), identificadores por texto que bloquean integrar con sistemas contables (INT-07), facturación electrónica inexistente (INT-08) y registro de eventos insuficiente (INT-13).

## Pedidos de revisión cruzada

- **Seguridad**: INT-10 (cualquier sesión puede mandar un PDF arbitrario al mail de un médico con remitente de la clínica); INT-11 (datos de terceros enviados a la IA); INT-13 (usuario elegido sin clave, `por` sin valor probatorio); INT-05/INT-09 (API acepta y pisa cualquier dato).
- **Datos / base de datos y backup**: INT-01 (hueco de `seq`), INT-09 (desanulación por `set`), INT-14 (copia local). Si se agregan tablas `outbox`/comprobantes, incluirlas en el backup (PR #38 hace `pg_dump` completo, lo cubriría; `/api/backup` JSON no).
- **Finanzas / negocio**: INT-03 y INT-06 (diferencias de caja y pagos a proveedores), INT-02 (cobros a médicos duplicados), INT-08 (qué parte del cobro de plástica se factura y con qué alícuota).
- **Rendimiento**: INT-14 (tamaño de la copia local y polling cada 5 s de toda la base).
- **QA/Tester**: reutilizar los scripts `imp.js`, `conc.js`, `lote.js`, `qr.js` de `/home/user/audit/work/integraciones/` como pruebas de regresión.
