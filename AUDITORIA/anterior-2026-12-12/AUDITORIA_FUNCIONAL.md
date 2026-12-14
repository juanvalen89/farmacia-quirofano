# Auditoría funcional y QA — Farmacia de Quirófano (main, commit 297cc43)

Agente 1 · "qa" · 12/12/2026 · Server local `http://localhost:4001`, base `audit_qa` (Postgres local 5433), datos sintéticos.
Scripts reproducibles: `/home/user/audit/work/qa/` (`lib.js` + `t01…t49*.js`). Capturas: `/home/user/audit/AUDITORIA/evidencias/qa/`.

## Resumen para directores

- Probamos la app como la usarían Paula, Johana, Brenda, la Otra circulante, Agustina, Juan, los Directores y un médico en su portal. Hicimos cada circuito de punta a punta y miramos qué quedó grabado en la base, no solo lo que mostraba la pantalla.
- **Lo central anda.** La cirugía en 3 pasos, el canasto compartido, el ingreso con lote y vencimiento, el circuito faltante → orden → pedida → recibida, las facturas y los pagos, la caja, la cuenta del médico, la liquidación, Dirección y el portal del médico funcionan.
- **Varios errores de la auditoría anterior están corregidos y los comprobamos:** el de los montos con punto de miles ("85.430" ya se guarda como $ 85.430), que la Otra circulante viera precios, la app sin wifi y los números de orden repetidos.
- **Quedan 5 problemas serios (P1) que pueden dar números falsos sin que nadie se entere:**
  1. Una cirugía guardada **sin fecha** traba la pantalla de inicio de Agustina y de Juan.
  2. Una cirugía **ya cerrada se puede reabrir y pisar** desde otro celular que tenía la carga abierta.
  3. Al **anular una factura ya pagada**, el pago sigue descontando del banco pero desaparece del saldo con el proveedor.
  4. En Caja, lo que se carga **el mismo día de un arqueo no se cuenta**: un pase de $ 1.000.000 sumó al banco y no restó de la caja.
  5. Se puede **cargar dos veces la misma factura** (mismo proveedor y número) sin ningún aviso.
- Además, hoy **cualquiera que tenga la clave común puede grabar cualquier cosa**, incluso el usuario "Directores (solo ver)": los permisos existen solo en la pantalla.
- Recomendación: corregir esos 6 puntos antes de usarla en serio con plata (son arreglos chicos: 1 a 6 horas cada uno). Después, revisar las cantidades escritas con punto ("1.000" se lee como 1).

## Alcance y método

**Qué ejecuté (comprobado):**
- Levanté la app con `/home/user/audit/env/start.sh qa 4001` (APP_PASSWORD=prueba, DIR_PASSWORD=dir) sobre una base vacía. El catálogo de 362 productos viene embebido en `public/app.html:185` (PROD_RAW).
- Usé Playwright/Chromium: celular 390×844 para circulantes y PC 1280×900 para administración, con `deviceScaleFactor` 1, zona horaria de Buenos Aires y locale es-AR. Entré por `/login`, elegí el usuario en la app y toqué los mismos botones (`data-a=…`) que tocaría una persona. Para llegar rápido a una pantalla usé a veces `S.view/S.sub` + `render()`, `openSheet(...)` o `S.cx = nuevoCx()` para limpiar el borrador. Así se navega; no se salta ninguna validación.
- Después de cada acción leí el aviso (toast) y consulté la base con `psql` (`docs`, `doc_history`). También miré el efecto en otras pantallas: stock, vencimientos, control, liquidación, cuenta del médico, portal, caja y saldos.
- Casos extremos: 0, negativos, decimales, texto en campos numéricos, "1.000", "85.430", "$ 250.000,50", "85,43", campos vacíos, fechas vacías, pasadas (2020) y futuras (2031/2099), doble clic, dos celulares a la vez, recarga sin conexión y cambio de usuario.
- Revisé uno por uno los bugs de `/mnt/project-files/auditoria-ux/findings/6-tester.md` y `7-revision-cruzada.md` (ver la tabla del final).

**Qué inferí leyendo código (marcado como "inferido"):** la causa de cada error (archivo:línea) y que el aviso de registros rechazados (400) ahora existe (`shim.js`). Esto último no lo forcé.

## Cobertura

### Tabla Módulo × funcionalidad × resultado

| Módulo | Funcionalidad | Resultado | Evidencia |
|---|---|---|---|
| Login / usuarios | Login con clave común, elección de usuario, pestañas por rol (7 usuarios) | OK | t01, capturas 01-* |
| Login / usuarios | Cambio de usuario limpia la cuenta del médico abierta (B19) | OK | t24 |
| Permisos | "Directores (solo ver)" no ve botones de carga | OK (pantalla) | t38, t40 |
| Permisos | Bloqueo real de escritura para "solo ver" | **Falla** (FUN-06) | t40 |
| Permisos | Otra circulante sin precios en el detalle (B3) | OK | t06, captura 04 |
| Permisos | Johana no puede anular el registro de otra persona | OK | t29 |
| Productos | Alta de producto nuevo | **No existe** (FUN-20) | grep de acciones |
| Cirugía | Entrega de canasto (kit + buscador + cantidades) | OK | t04, captura 02 |
| Cirugía | Validación "Falta el cirujano" | OK | t04 |
| Cirugía | Cantidad 0 / negativa / texto en el ítem | **Falla silenciosa** (FUN-10) | t04 |
| Cirugía | Fecha vacía | **Falla grave** (FUN-01) | t44–t47, capturas 28/29 |
| Cirugía | Fecha futura (2031) | Falla menor (FUN-17) | t44 |
| Cirugía | Carga de lo usado (Otra circulante) | OK | t05/t06, captura 03 |
| Cirugía | Dos personas cargando lo usado a la vez / borrador viejo | **Falla** (FUN-02) | t06, t09 |
| Cirugía | Cierre con devolución (valores precargados) | OK | t07, captura 05 |
| Cirugía | Cierre: devuelto negativo o texto | OK (lo rechaza) | t07 |
| Cirugía | Cierre: devuelto mayor que lo entregado | Falla menor (FUN-15) | t07 |
| Cirugía | Doble clic en "Cerrar cirugía" | OK (un solo registro) | t07 |
| Cirugía | Corrección de lo que volvió (motivo obligatorio, historial) | OK | t08, captura 06 |
| Cirugía | Medicación controlada exige paciente y pasa al libro | OK | t37 |
| Cirugía | Plástica: tiempo excedido, salto de módulo, IVA | OK (cálculo coherente; no se validaron las reglas de negocio) | t26, captura 18 |
| Cirugía | Hora de fin anterior a la de inicio | OK (lo rechaza) | t26 |
| Canasto compartido | Entrega → 2 cirugías → cierre, stock | OK | t39 |
| Kits | Crear kit (nombre obligatorio), aplicarlo | OK | t37 |
| Kits | "Vaciar" sin confirmación | Falla menor (FUN-18) | t37 |
| Ingreso | Ingreso con lote y vencimiento, aparece en Vencimientos y en la ficha | OK | t10, capturas 07/08 |
| Ingreso | Cantidad 0 / negativa / texto | OK (la rechaza) | t10 |
| Ingreso | Cantidad "1.000" o "10abc" | **Falla** (FUN-07) | t10 |
| Ingreso | Precio "abc" / precio 5× distinto (pide confirmar) | OK | t10 |
| Ingreso | Precio mal confirmado se vuelve la referencia | **Falla** (FUN-09) | t10, t12, t43 |
| Ingreso | Vencimiento ya pasado o lote vacío | Falla (FUN-13) | t10 |
| Ingreso | Doble clic | OK (un solo registro) | t10 |
| Stock / ajustes | Rotura, conteo, devolución, motivo obligatorio | OK | t16 |
| Stock / ajustes | Rotura mayor que el stock → negativo | **Falla** (FUN-11) | t16, captura 13 |
| Stock | Buscador por palabras sueltas y sinónimo lidocaína | OK (corregido) | t30 |
| Stock | "xilo 1%", "sutura", filtros por rubro cortados en 80 | Falla menor (FUN-19) | t30, t31 |
| Stock mínimo | Aprobar mínimo; "-3"/"abc" rechazados; "1.000" → 1 | Parcial (FUN-07) | t37 |
| Compras | Faltante manual (cantidad negativa rechazada) | OK | t12 |
| Compras | Faltantes automáticos sin duplicar (B5) | OK (18/18 distintos) | t11 |
| Compras | Hoja "Revisar la orden" antes de crear la OC | OK (corregido) | t13, captura 10 |
| Compras | Doble clic en "Armar la orden" | OK (una sola OC) | t13 |
| Compras | OC armada → pedida (Paula) | OK | t14, captura 11 |
| Compras | Recepción parcial con remito, lote y vencimiento → stock | OK | t15 |
| Compras | Recepción de más, renglón con texto, recepción antes de pedirla | **Falla** (FUN-12) | t14, t15, captura 12 |
| Compras | Dos celulares arman OC a la vez (B2) | OK con matiz (FUN-16) | t33 |
| Compras | Anular OC recibida en parte | **Falla** (FUN-14) | t29 |
| Facturas | Validaciones (proveedor, total vacío, texto, negativo, "$ 250.000,50") | OK | t18 |
| Facturas | Factura duplicada (mismo número) | **Falla** (FUN-05) | t18, captura 14 |
| Facturas | Fecha 2099 aceptada y mostrada "01/01/99" | Falla menor (FUN-17) | t18 |
| Facturas | Control contra lo recibido de la OC | OK | t18/t19 |
| Pagos a proveedor | Pago normal, punto de miles | OK | t19 |
| Pagos a proveedor | Pago mayor que el saldo | **Falla** (FUN-08) | t19, captura 15 |
| Pagos a proveedor | Anular factura con pago | **Falla** (FUN-03) | t29, t34, captura 21 |
| Pagos a proveedor | Anular un pago suelto | OK desde Movimientos; no desde la hoja de la factura | t43 |
| Caja | Salida: validaciones, "85.430", aviso de monto chico, doble clic | OK | t21 |
| Caja | Entrada de un médico (impacta en su cuenta) | OK | t23 |
| Caja | Arqueo inicial y arqueo con diferencia | OK | t35 |
| Caja | Saldos tras arqueo + pase o salida del mismo día | **Falla** (FUN-04) | t35, t36, captura 25 |
| Caja | Pase mayor que el saldo de la cuenta | Falla (dentro de FUN-04) | t35 |
| Cuenta del médico | Pago "500.000", doble clic, anular con motivo | OK | t23/t24 |
| Cuenta del médico | Pago mayor que lo que debe | Falla menor (FUN-08) | t23 |
| Cuenta del médico | Nombre parecido ("Dr Prueba A") crea otra cuenta | Falla (FUN-21) | t23/t24 |
| Liquidación | Semana: módulos, insumos +26 %, "para revisar" | OK | t25, captura 17 |
| Liquidación | Envío por mail / PDF / importación desde Excel | No probado (sin SMTP; el PDF no se abrió) | — |
| Dirección | Clave incorrecta / correcta, abre en el mes actual | OK | t27, captura 19 |
| Dirección | Generar código de médico (pide la clave de Dirección) | OK; sin confirmación (FUN-22) | t27 |
| Portal /medico | Código incorrecto, código en minúsculas y sin guion, ve solo lo suyo | OK | t28, captura 20 |
| Movimientos | Filtros por usuario, proveedor, tipo y fecha | OK (se ven); sin búsqueda por texto | t30, captura 22 |
| Montos para revisar | Marca montos chicos y precios 5× | OK; no marca los ingresos que heredaron el precio malo | t43, captura 26 |
| Sin conexión | Cola local, aviso y sincronización al volver | OK | t32, captura 23 |
| Sin conexión | Recargar sin señal (service worker) (B17) | OK (corregido) | t32, captura 24 |
| Barrido de pantallas | 31 pantallas × 6 usuarios sin "false/NaN/undefined" ni errores JS | OK (con datos válidos) | t38 |
| Sueldos y aguinaldos, Importar Excel de Caja, Stock para el balance, Reportes, lectura de factura con IA o QR, Dirección (pestañas internas y carga de datos) | — | **No probado** | — |

### Lo que NO pude auditar
- Envío de mails (sin SMTP), lectura de facturas con IA (sin clave) y por QR (sin imagen real), y la importación de Excel de Caja y de la liquidación.
- Sueldos, aguinaldos y adelantos en cuotas; Stock para el balance; Reportes; las pestañas internas de Dirección (break-even, simulador, etc.). Solo entré y miré el Semáforo.
- El comportamiento en celulares reales (iOS/Android) y con varios días de uso: los datos son de un solo día.
- Las reglas de negocio de cobro (módulos, IVA de plástica, +26 %): verifiqué que los números sean coherentes entre pantallas, no que la regla sea la correcta.

## Hallazgos (ordenados por gravedad)

### FUN-01 — Una cirugía guardada sin fecha traba el Inicio de Administración y Dirección
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Cirugía → Inicio (saldos vencidos) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (el campo de fecha se puede borrar, y en el celular hay botón "Borrar") |
| Descripción | Cirugía no valida la fecha. Un registro `t:"cx"` con `fecha:""` hace que `vencidos()` llame a `semFin("")`, que tira `RangeError: Invalid time value`. Se cae todo el `render()` del Inicio para cualquier usuario que vea saldos vencidos (Agustina y Juan). Al elegir el usuario, la pantalla se queda en "¿Quién sos?". |
| Evidencia | t44: Brenda guarda con la fecha vacía → "Cirugía guardada. El stock ya se descontó." En la base: `fecha=""`. t46: `render inicio -> ERROR: Invalid time value at semFin (…:1018) at vencidos (…:556)` para Agustina y Juan; Paula y Johana, OK. t47: Agustina ve "¿Quién sos?" con las pestañas activas; tocando "Caja" puede seguir. Después de que Paula anula la cirugía, el Inicio de Agustina vuelve a funcionar. Capturas `28-inicio-agustina-con-cirugia-sin-fecha.png` y `29-agustina-bloqueada-por-cirugia-sin-fecha.png`. Además, esa cirugía queda "Sin fecha" en la cuenta del médico (captura 27) y fuera de toda liquidación semanal. |
| Archivo y ubicación | public/app.html:1644 (`hdr={fecha:d.fecha…}` sin validar), :1017 (`semFin`), :552-556 (`vencidos`) |
| Pasos para reproducir | 1) Brenda › Cirugía › Cargar sin entrega previa. 2) Borrar la fecha, poner cirujano e insumo y guardar. 3) Entrar como Agustina. |
| Resultado esperado | "Falta la fecha" y no se guarda. Ningún dato debería poder romper el Inicio. |
| Resultado observado | Se guarda. A Agustina y Juan no les abre el Inicio, y la cirugía no entra en ninguna liquidación. |
| Impacto operativo | Administración y dirección se quedan sin pantalla de inicio hasta que alguien encuentre y anule el registro. El "por qué" no es visible. |
| Impacto económico | La cirugía sin fecha no aparece en la liquidación semanal: módulo de $ 598.000 sin cobrar. |
| Solución propuesta | Validar `fecha` en `cxsave` (todos los pasos) y en `pagosave`. En `semFin`/`semDe`, devolver "" si la fecha no es válida, y envolver los bloques del Inicio en try/catch para que un dato malo no tire la pantalla entera. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir t44/t46: debe aparecer "Falta la fecha" y `render()` del Inicio de Agustina, sin error. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FUN-02 — Un borrador viejo de "Cargar lo usado" pisa el consumo de otra persona y reabre una cirugía cerrada
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Cirugía (paso 2 y paso 3) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (varios celulares abiertos en el quirófano; el borrador queda guardado en `fq_cx`) |
| Descripción | Al guardar el paso "cons" se hace `updDoc` con `estado:"consumo"` sin verificar el estado actual ni quién cargó antes. Si alguien tenía la carga abierta desde antes, al guardar: a) reemplaza lo que cargó otra persona; b) si farmacia ya la cerró, la vuelve a "Falta cerrar" y deja la devolución vieja con lo usado nuevo. |
| Evidencia | t06: Otra circulante guarda guantes = 2. Johana, con la carga abierta antes, guarda 4: la base queda con `items [68,4]` y `cons.por=Johana`, sin aviso. El historial muestra los dos `update`. t09: Juan abre la carga, Otra la guarda, Brenda cierra (`estado=cerrada, dev=[[68,1]]`), Juan guarda su borrador → `estado=consumo`, `items [68,3]`, `dev [[68,1]]`, y la cirugía vuelve a "ABIERTAS". |
| Archivo y ubicación | public/app.html:1656-1658 (`if(paso==="cons"){ updDoc(… estado:"consumo" …)`), :1598 (`cxcons`) |
| Pasos para reproducir | 1) Brenda entrega un canasto. 2) Juan y Otra circulante tocan "Cargar lo usado". 3) Otra guarda. 4) Brenda cierra. 5) Juan cambia una cantidad y guarda. |
| Resultado esperado | Bloquear o avisar: "Esta cirugía ya la cargó Otra circulante / ya está cerrada. ¿Querés ver lo cargado?". |
| Resultado observado | Se pisa en silencio y una cirugía cerrada se reabre con datos inconsistentes. |
| Impacto operativo | Consumos perdidos, cierres que hay que rehacer y diferencias de stock sin explicación. |
| Impacto económico | Cambia lo que se factura al médico (insumos fuera del módulo) y el stock. |
| Solución propuesta | En `cxsave` paso "cons": releer `S.mov` y rechazar si `m.estado!=="entregada"` (o si `m.cons` cambió desde que se abrió el borrador). Guardar `consTs` al abrir y comparar. Al reabrir la app, descartar borradores de cirugías que ya no están "entregada". |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir t06/t09: el segundo guardado debe dar un aviso, y en la base `estado` debe seguir en "cerrada". |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FUN-03 — Al anular una factura ya pagada, el pago sigue vivo: baja el banco pero no figura con el proveedor
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Compras › Facturas y pagos / Caja |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | `anular` sobre una factura marca solo la factura. Sus pagos (`t:"pago"`) quedan activos: `facPagado` ya no los cuenta para el proveedor, pero `ctaMovs` los sigue restando de la cuenta (Banco Galicia) y de "salió en pesos". El pago queda huérfano. |
| Evidencia | t29: factura A-0001-00000002 con un pago de $ 50.000. Antes: Atramat facturado $ 519.365 / pagos $ 50.000. Después de anular la factura: el pago en la base sigue `50000|f` (sin anular), el proveedor dice "pagado $ 0" y la Caja sigue mostrando "Pago a proveedor de farmacia … Atramat −$ 50.000". t34: Banco Galicia $ 450.000 = 500.000 − 50.000 del pago huérfano. Captura `21-caja-pago-de-factura-anulada.png`. |
| Archivo y ubicación | public/app.html:1886-1893 (`anular`), :769 (`facPagado`), :2077-2081 (`ctaMovs`) |
| Pasos para reproducir | Agustina: cargar una factura, registrar un pago y anular la factura con motivo. Mirar el saldo con el proveedor y Caja › Saldos. |
| Resultado esperado | No dejar anular una factura con pagos ("Primero anulá los pagos") o anular los pagos juntos, con el mismo motivo. |
| Resultado observado | El pago queda contado en la caja y el banco, pero no en el saldo con el proveedor. |
| Impacto operativo | La conciliación banco/proveedor no cierra y no hay pista visible del motivo. |
| Impacto económico | Plata pagada que "desaparece" del saldo con el proveedor: riesgo de pagar dos veces o de reclamar mal. |
| Solución propuesta | En `anular`, si `m.t==="fac"` y `facPagado(m)>0`: bloquear con un mensaje, o anular en cascada los `pago` con `fac===m.id` (como ya se hace con los `ped` al anular una OC). |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir t29: o no deja anular, o el pago queda con `anul` y Banco Galicia vuelve a $ 500.000. |
| Estado vs auditoría previa / PR abierto | Nuevo. Relacionado con "el pago a proveedor no se anula por separado" (Tester T7): hoy se puede anular desde Movimientos, pero no desde la hoja de la factura. |

### FUN-04 — Caja: lo cargado con la misma fecha del último arqueo no cuenta en el saldo; los pases no controlan el saldo
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Caja › Saldos y arqueo / Pase entre cuentas |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta (es normal arquear y seguir cargando el mismo día) |
| Descripción | `ctaSaldo` suma solo los movimientos con fecha **posterior** al último arqueo (`x.f > a.fecha`). Todo lo que se carga después del arqueo con la fecha de hoy se ignora en esa cuenta. En un pase, la cuenta de destino (sin arqueo) sí lo suma: aparece plata que no existe. Tampoco se avisa cuando un pase o una salida dejan la cuenta en negativo. |
| Evidencia | t35: arqueo inicial de $ 20.000 y luego uno de $ 19.500 ("faltan $ 500", correcto). Después, un pase de "1.000.000" desde la Caja en pesos → "Pase guardado.". Saldos: Caja en pesos **$ 19.500** (no bajó), Banco Galicia **$ 1.450.000** (subió). t36: una salida en efectivo de $ 5.000 con fecha de hoy → la Caja en pesos sigue en $ 19.500. Captura `25-caja-saldos-arqueo.png`. |
| Archivo y ubicación | public/app.html:2084 (`ctaSaldo`), :2243 (esperado del arqueo), :2246-2248 (`transf` sin control de saldo) |
| Pasos para reproducir | Agustina › Caja › Saldos y arqueo: arqueo de hoy; después, un pase o una salida en efectivo con fecha de hoy; mirar los saldos. |
| Resultado esperado | El arqueo es una foto a una hora: lo cargado después (por `ts`) debe sumar. Un pase debe mover la misma plata en las dos cuentas, y avisar si deja saldo negativo. |
| Resultado observado | La caja no baja, el banco sube y el total de las cuentas aumenta $ 1.000.000. |
| Impacto operativo | Los arqueos siguientes dan diferencias falsas y la caja deja de ser confiable. |
| Impacto económico | Saldos de caja y banco inflados o desinflados por el monto de lo cargado ese día. |
| Solución propuesta | Comparar por fecha y, en el mismo día, por `ts` (`x.f > a.fecha \|\| (x.f===a.fecha && x.m.ts > a.ts)`), igual en el esperado del arqueo. En `transf` y `cajaegr` efectivo, avisar si deja la cuenta por debajo de 0. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Repetir t35/t36: la Caja en pesos debe bajar a −980.500 (con aviso) y luego a −985.500. |
| Estado vs auditoría previa / PR abierto | Nuevo (la funcionalidad de saldos y arqueo es del PR #36, posterior a la auditoría) |

### FUN-05 — Se puede cargar dos veces la misma factura (mismo proveedor y número)
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Compras › Facturas y pagos |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (dos personas, o la misma con dudas de si se guardó; ahora también al leer la factura con foto/QR) |
| Descripción | `facsave` no busca otra factura vigente con el mismo `prov` + `nro`. |
| Evidencia | t18: Atramat "A-0001-00000001" con "$ 250.000,50" → guardada; de nuevo con "250.000,50" → "Factura guardada." En la base hay 2 filas idénticas `Atramat\|A-0001-00000001\|250000.5`. El saldo con Atramat pasa a $ 519.365 y Caja › "Pagar facturas (3)" ofrece las dos. Captura `14-facturas.png`. |
| Archivo y ubicación | public/app.html:1870-1879 (`facsave`) |
| Pasos para reproducir | Agustina: cargar la misma factura (proveedor y número) dos veces. |
| Resultado esperado | "Ya está cargada la factura A-0001-00000001 de Atramat (12/12/26, $ 250.000,50)". No se guarda, o se pide confirmar. |
| Resultado observado | Se guarda duplicada en silencio. |
| Impacto operativo | Saldo con el proveedor inflado y riesgo de pagarla dos veces desde "Pagar facturas". |
| Impacto económico | Pago doble de una factura (el monto entero de la factura). |
| Solución propuesta | Antes de `addDoc`, buscar en `vivos("fac")` el mismo proveedor y número normalizado (sin espacios ni ceros a la izquierda). Si el número está vacío, avisar si coinciden proveedor, fecha y total. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Repetir t18: la segunda carga debe dar el aviso, y la base debe seguir con 1 fila. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FUN-06 — Los permisos existen solo en la pantalla: el usuario "solo ver" puede grabar en la base
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Permisos (todos los módulos) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 Alto |
| Probabilidad | Baja-Media (hace falta tener la clave común y usar la consola del navegador o un script) |
| Descripción | `can()` y `PERM` se aplican solo en el navegador. `/api/write` acepta cualquier operación de cualquiera que tenga la cookie `fq`, sin saber qué usuario es. |
| Evidencia | t40: con el usuario "Directores (solo ver)", `fetch('/api/write', {ops:[{op:'set',col:'mov',id:'qa-dirv-test',data:{t:'egr',monto:1,…}}]})` → **200**, y en la base `count=1`. La salida apareció en Caja como "Cargó Directores (solo ver)". Después la anulé con Juan ("QA: registro de prueba de permisos"). |
| Archivo y ubicación | public/app.html:456-462 (`PERM`, `can`); server.js:268-292 (`/api/write` sin control de usuario ni de tipo) |
| Pasos para reproducir | Entrar con la clave común, elegir "Directores (solo ver)" y ejecutar el `fetch` anterior en la consola. |
| Resultado esperado | El servidor rechaza escrituras de un perfil de solo lectura (y anulaciones de registros ajenos, etc.). |
| Resultado observado | Se graba. |
| Impacto operativo | Cualquiera con la clave puede cambiar caja, cuentas de médicos o stock, y firmar con otro nombre (`por` lo arma el cliente). |
| Impacto económico | Potencialmente alto (manipular pagos o cuentas), sin forma de atribuir la autoría. |
| Solución propuesta | Que lo evalúe el agente de seguridad. Mínimo: identificar al usuario en el servidor (PIN por usuario o cookie firmada con el usuario) y validar en `/api/write` el tipo `t` contra un PERM del servidor; `por` y `ts` los pone el servidor. |
| Complejidad | Media-Alta (8-16 h) |
| Verificación de la corrección | Repetir t40: la respuesta debe ser 403 y no debe aparecer ninguna fila. |
| Estado vs auditoría previa / PR abierto | Ya conocido como diseño ("sin PIN" figuraba como opinión en 7-revision-cruzada §5). Lo dejo como vulnerabilidad comprobada. |

### FUN-07 — Las cantidades con punto de miles se leen como decimales ("1.000" → 1) y se aceptan textos ("10abc" → 10)
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Ingreso de mercadería, Compras (faltante y recepción), Stock mínimo, Cirugía, Ajustes |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Baja-Media (los ingresos de 1.000 unidades son raros, pero posibles con jeringas, agujas o gasas) |
| Descripción | Los montos ya usan `pm()`, pero las cantidades siguen con `pf()` = `parseFloat(v.replace(",","."))`: el punto queda como decimal y la basura del final se ignora. |
| Evidencia | t10: ingreso "1.000" → base `cant=1`, aviso "Ingreso guardado."; "10abc" → `cant=10`. t12: faltante "1.000" → `cant=1`. t37: mínimo "1.000" → `{"51": 1}`. t04: en la cirugía, "1.000" → `q=1`. |
| Archivo y ubicación | public/app.html:1545 (`pf`), :1678 (`ingsave`), :1695 (`pedadd`), :1698 (`minok`), :1849 (`ocrec`), :2324 (cantidad de la cirugía) |
| Pasos para reproducir | Más › Ingreso de mercadería › un producto, cantidad "1.000", guardar. Mirar el stock. |
| Resultado esperado | Interpretar "1.000" como mil (o rechazarlo pidiendo "escribí 1000") y rechazar "10abc". Mostrar debajo "Se guarda: 1.000 unidades". |
| Resultado observado | Entra 1 unidad, sin aviso. |
| Impacto operativo | Stock 999 unidades más bajo que el real, faltantes automáticos falsos y pedidos de más. |
| Impacto económico | Medio: compras innecesarias y valorización de stock errónea. |
| Solución propuesta | `pq()` para cantidades: el mismo criterio que `pm()` (punto + 3 cifras = miles), regex estricta (rechazar letras) y lectura en vivo como en los montos. Avisar si la cantidad tiene decimales en productos que se cuentan por unidad. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Repetir t10/t12/t37: "1.000" → 1000 y "10abc" → "No se entiende la cantidad". |
| Estado vs auditoría previa / PR abierto | Ya reportado en parte (la auditoría marcó solo los montos; las cantidades quedaron afuera a propósito, l.1547). Sigue vigente para cantidades. |

### FUN-08 — Pagos mayores que la deuda, sin aviso (proveedores y médicos)
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Facturas y pagos / Cuenta del médico |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `pagosave` no compara el monto con el saldo de la factura, y `ctapago` no lo compara con el saldo del médico. |
| Evidencia | t19: factura de $ 19.364, pago "50.000" → "Pago registrado.", la factura queda "$ -30.636 pagada" (captura `15-pago-mayor-al-saldo.png`). t23: médico con saldo de $ 99.257, pago "5.000.000" → "Pago registrado.", saldo −4.900.743, sin aviso. |
| Archivo y ubicación | public/app.html:1881-1884 (`pagosave`), :1815-1817 (`ctapago`) |
| Pasos para reproducir | Abrir una factura y registrar un pago mayor que el total. |
| Resultado esperado | "El pago ($ 50.000) supera lo que se debe ($ 19.364). ¿Es a cuenta de otra factura?", y tocar de nuevo para confirmar. |
| Resultado observado | Se guarda en silencio. Para el médico, un cero de más queda como saldo a favor. |
| Impacto operativo | Saldos a favor falsos que después hay que rastrear. |
| Impacto económico | Medio: un pago a proveedor mal tipeado queda registrado como hecho. |
| Solución propuesta | Confirmar con doble toque (como `okChico`) cuando el monto supera el saldo en más de un 5 %. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Repetir t19/t23: debe aparecer el aviso. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FUN-09 — Un precio de ingreso mal confirmado se vuelve la referencia y se propaga
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Ingreso de mercadería → Compras (OC) → costo de la cirugía |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Baja-Media |
| Descripción | El aviso "precio 5× distinto" se saltea tocando dos veces. Desde ese momento, el precio malo es "el último": los ingresos con el precio vacío lo heredan y la OC siguiente se valoriza con él. El precio correcto, en cambio, pasa a ser el "muy distinto". "Montos para revisar" marca solo el primer ingreso. |
| Evidencia | t10: Vicryl con último precio de $ 8.240; ingreso "4,09" confirmado dos veces → `precio=4.09`. Siguiente ingreso con "8.240" → "El precio ($ 8.240) es muy distinto del último ($ 4)". Ingreso con precio vacío → se guarda `4.09`. La ficha queda en "$ 3 último precio, sin IVA". t12/t13: la OC a Atramat valoriza el Vicryl a "$ 4 c/u", con la línea `[168,1,3.38]` en la base. t43: "Montos para revisar" lista solo el ingreso de $ 4. |
| Archivo y ubicación | public/app.html:1678-1684 (`ingsave`; precio vacío = `cIva(d.prod)`), :380 (`compute`: el último ingreso con precio pisa `pr`) |
| Pasos para reproducir | Ver t10: ingreso con precio "4,09", Guardar dos veces; después, otro ingreso del mismo producto sin precio. |
| Resultado esperado | Que el precio confirmado como atípico no se use de referencia hasta que alguien lo revise. Que un precio vacío no copie un precio marcado para revisar. |
| Resultado observado | El precio malo se propaga a ingresos, OC y costo de cirugías. |
| Impacto operativo | Los avisos se dan vuelta y molestan justo cuando se carga el precio bueno. |
| Impacto económico | Abarata lo que se cobra al médico ("insumos al costo +26 %") hasta el siguiente ingreso correcto. |
| Solución propuesta | Marcar `revisar:true` en los ingresos confirmados con precio atípico y excluirlos del "último precio" hasta revisarlos. Para el precio vacío, usar el último precio no marcado. |
| Complejidad | Media (3-4 h) |
| Verificación de la corrección | Repetir t10: después del ingreso de 4,09, la ficha debe seguir en ~$ 6.810 sin IVA y "8.240" no debe disparar el aviso. |
| Estado vs auditoría previa / PR abierto | B1c (7-revision-cruzada): corregido el parseo de "4.090", pero la propagación sigue vigente cuando se confirma un precio malo. |

### FUN-10 — Cantidad de un insumo en la cirugía: 0, negativos o texto se ignoran en silencio
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Cirugía (entrega, uso, sin entrega previa) |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | El evento `input` de la cantidad solo acepta n>0 (o 0 si viene de un kit). Cualquier otro valor se ignora: el campo muestra lo escrito ("0", "-3", "abc") y se guarda la cantidad anterior, sin aviso. |
| Evidencia | t04: guantes con cantidad 1; escribir "0" → `item.q=1`, el campo muestra "0"; "-3" → q=1, muestra "-3"; "abc" → q=1, muestra "abc". La entrega se guardó con las cantidades anteriores. |
| Archivo y ubicación | public/app.html:2324 |
| Pasos para reproducir | Entregar un canasto, agregar un producto (no de kit) y escribir 0 en la cantidad para sacarlo. Guardar y mirar `ent` en la base. |
| Resultado esperado | Con 0: quitar el ítem o preguntar. Con un valor inválido: marcar el campo en rojo y no dejar guardar. |
| Resultado observado | Se entrega 1 unidad que la persona creyó haber sacado. |
| Impacto operativo | Diferencias al cierre y en el control de stock. |
| Impacto económico | Bajo-medio: insumos que figuran entregados o cobrados sin serlo. |
| Solución propuesta | En el evento: si n===0, quitar el ítem (o pedir "¿Quitar?"); si no es válido, `bad()` en el campo y bloquear `cxsave` mientras haya campos inválidos. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir t04: "abc" debe marcar el error y "0" debe quitar el ítem. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FUN-11 — Bajas y roturas mayores que el stock se aceptan y dejan stock negativo
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Stock › ficha › ajustes |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Baja-Media (un cero de más) |
| Descripción | `ajsave` no compara la baja con el stock disponible. |
| Evidencia | t16: Xilocaína con stock 30,5; "Rotura" de 1000 → "Registrado.", stock −969,5 (base `delta=-1000`). También acepta decimales en ampollas ("1,5"). Captura `13-stock-tras-ajustes.png`. |
| Archivo y ubicación | public/app.html:1685-1690 (`ajsave`) |
| Pasos para reproducir | Stock › Xilocaína › Rotura, cantidad 1000, motivo, Guardar. |
| Resultado esperado | "La baja (1000) supera el stock (30,5). Revisá la cantidad", con confirmación explícita si de verdad corresponde. |
| Resultado observado | Stock negativo; dispara el faltante automático con una cantidad sugerida enorme. |
| Impacto operativo | Pedidos de compra desproporcionados y conteos confusos. |
| Impacto económico | Medio (compras de más si nadie lo ve). |
| Solución propuesta | Validar `c <= C.st[id]` en roturas y bajas (doble toque para forzar) y aceptar decimales solo donde tenga sentido (sevorane). |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Repetir t16: debe aparecer el aviso y el stock no debe quedar negativo. |
| Estado vs auditoría previa / PR abierto | Ya reportado ("stock negativo sin explicación", Tester) y sigue. Esta es una vía nueva comprobada. |

### FUN-12 — Recepción de OC: se recibe de más sin aviso, los renglones con texto se ignoran y se puede recibir antes de pedirla
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Compras › Órdenes › Registrar lo que llegó |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `ocrec` filtra `q>0` (lo no numérico desaparece sin aviso), no compara con lo pendiente y no mira el estado de la orden. Marcar como pedida sin elegir "Cómo se pidió" también se acepta. |
| Evidencia | t15: pedido de 20 guantes, "Llegó 25" → entra 25 y queda "Completo". Vicryl "abc" → se ignora, el aviso dice "1 producto(s) ingresados" y no hay ningún error. t14: la hoja de la OC "armada" (antes de pedirla) ya muestra "Registrar lo que llegó". "Marcar como pedida" sin medio → `pedida.medio=""`. Captura `12-oc-recepcion-de-mas.png`. |
| Archivo y ubicación | public/app.html:1847-1852 (`ocrec`) |
| Pasos para reproducir | Abrir una OC, poner 25 en un renglón pedido de 20 y "abc" en otro, y Registrar recepción. |
| Resultado esperado | Avisar "Llegó más de lo pedido (25 de 20)" y "No se entiende la cantidad de Vicryl", y no guardar nada hasta corregir. |
| Resultado observado | Se registra en silencio. |
| Impacto operativo | Mercadería recibida que no coincide con la OC ni con la factura. |
| Impacto económico | Medio: se aceptan (y luego se pagan) unidades no pedidas. |
| Solución propuesta | Validar cada renglón no vacío y confirmar el exceso. Opcional: exigir "pedida" para recibir, o avisar. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir t15. |
| Estado vs auditoría previa / PR abierto | B4 (convención del vacío): corregido, ahora el texto aclara "vacío = no llegó". El control de exceso y de texto es nuevo. |

### FUN-13 — Ingreso con vencimiento ya pasado o sin lote: se acepta sin aviso
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Ingreso de mercadería |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media (error de tipeo del año) |
| Descripción | No hay control del vencimiento contra la fecha de hoy. Lote y vencimiento son opcionales y no se advierte nada. Se aceptan cantidades decimales en unidades (2,5 suturas). |
| Evidencia | t10: ingreso con `venc=2020-01-01` → "Ingreso guardado."; en Vencimientos figura "Lote s/d · 01/01/20 · Vencido" (captura `07-vencimientos.png`). Ingreso "2,5" → `cant=2.5`, stock 26,5. |
| Archivo y ubicación | public/app.html:1677-1684 |
| Pasos para reproducir | Ingreso con vencimiento 01/01/2020 y sin lote. |
| Resultado esperado | "Ese vencimiento ya pasó. ¿Seguro?" y advertencia si vence en menos de 60 días. Pedir el lote en medicación y suturas. |
| Resultado observado | Se guarda sin aviso. |
| Impacto operativo | Alertas de vencido falsas, o lotes vencidos aceptados de verdad. Trazabilidad incompleta. |
| Impacto económico | Bajo-medio. |
| Solución propuesta | Validación de la fecha con confirmación; lote obligatorio para rubros M y S; enteros para productos por unidad. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir t10. |
| Estado vs auditoría previa / PR abierto | Ya reportado en parte (Tester T4: "no hay advertencia por un vencimiento cercano") y sigue. |

### FUN-14 — Anular una OC recibida en parte devuelve todo a "pendiente", incluido lo que ya llegó
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Compras › Órdenes |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Baja-Media |
| Descripción | Al anular una OC, todos sus faltantes vuelven a `pendiente` sin mirar lo recibido. Los ingresos de esa OC siguen vigentes (bien), pero los productos ya recibidos reaparecen en la lista para pedir. |
| Evidencia | t29: OC-0001 "Recibida parcial", con 25 guantes ingresados. Al anularla: `peds 68\|pendiente`, `168\|pendiente`; el ingreso de 25 sigue. La lista vuelve a mostrar "Atramat · listo para armar la orden · 2". |
| Archivo y ubicación | public/app.html:1893 (`anular`: for … `estado:"pendiente"`) |
| Pasos para reproducir | Recibir una parte de una OC y anularla con motivo. Mirar Compras › Lista. |
| Resultado esperado | Devolver a pendiente solo lo que falta recibir (o preguntar), o no dejar anular una OC con recepciones ("cerrala como recibida parcial"). |
| Resultado observado | Lo recibido vuelve a la lista de compras. |
| Impacto operativo | Se vuelve a pedir mercadería que ya llegó. |
| Impacto económico | Medio (compra duplicada). |
| Solución propuesta | Al anular, por cada faltante comparar lo recibido con lo pedido; ofrecer "Cerrar la orden con lo recibido". |
| Complejidad | Baja-Media (2-3 h) |
| Verificación de la corrección | Repetir t29: los guantes no deben volver a la lista. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FUN-15 — Cierre de cirugía: se acepta "volvió" mayor que lo entregado
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Cirugía › Devolución del canasto |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | En `cierreok` solo se valida `c>=0`. |
| Evidencia | t07: entregado 4, usado 4, "Volvió 10" → "Cerrada con 1 diferencia(s)". El detalle muestra "Guantes … sobran 10". |
| Archivo y ubicación | public/app.html:1630-1634 |
| Pasos para reproducir | Cerrar una cirugía poniendo en "Volvió" más de lo entregado. |
| Resultado esperado | "Volvió más de lo que se entregó (10 de 4). Revisá." |
| Resultado observado | Se guarda y queda una diferencia que después hay que corregir. |
| Impacto operativo | Control de stock con ruido. |
| Impacto económico | Bajo. |
| Solución propuesta | Validar `c <= entregado − usado` (con confirmación si de verdad sobran). |
| Complejidad | Baja (30 min) |
| Verificación de la corrección | Repetir t07. |
| Estado vs auditoría previa / PR abierto | Nuevo. La corrección posterior funciona bien (t08). |

### FUN-16 — Número de OC: se renumera después, en silencio, y el aviso mostró el número viejo
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Compras › Órdenes |
| Tipo | Riesgo potencial (comprobado parcialmente) |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | Con dos celulares armando a la vez, los dos reciben "OC-0002 armada". Segundos después, `fixRepetidos` renumera la más nueva (OC-0003), pero solo en el celular de quien la armó y solo mientras tenga la app abierta. |
| Evidencia | t33: Johana y Brenda arman a la vez → las dos ven "OC-0002 armada". En la base hay dos OC-0002; a los 12 s, la de Johana queda OC-0003 con `renum: {antes: "OC-0002"}`. |
| Archivo y ubicación | public/app.html:418-426 |
| Pasos para reproducir | Ver t33. |
| Resultado esperado | Un número único desde el principio (secuencia del servidor). |
| Resultado observado | Número repetido unos segundos o, si el creador cierra la app, hasta que la vuelva a abrir. |
| Impacto operativo | Bajo: si alguien anotó "OC-0002", queda desfasado. |
| Impacto económico | Nulo o bajo. |
| Solución propuesta | Número asignado por el servidor (secuencia) al grabar `t:"oc"`. |
| Complejidad | Media (3-4 h) |
| Verificación de la corrección | Repetir t33: los números deben ser distintos desde el primer aviso. |
| Estado vs auditoría previa / PR abierto | B2/P04: mitigado (ya no queda repetido para siempre); la etapa 2 (servidor) sigue pendiente. |

### FUN-17 — Fechas futuras o raras aceptadas sin aviso; el año se muestra con 2 cifras
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Cirugía, Facturas, Pagos |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | Cirugía con fecha 05/05/2031 y factura con 01/01/2099 se guardan sin aviso. La factura se lista como "01/01/99" (parece 1999). Un pago a proveedor con la fecha vacía se guarda (usa la fecha de carga). |
| Evidencia | t44 (cirugía 2031 → guardada; Dr. Prueba D tiene una semana 05/05/31 en su cuenta), t18 (factura 2099 → "01/01/99 · … Debe $ 19.364"), t48 (pago sin fecha → `fecha=""`, aviso "Pago registrado."). |
| Archivo y ubicación | public/app.html:1644, :1870, :1881, :285 (`fdate` con 2 cifras) |
| Pasos para reproducir | Ver los scripts citados. |
| Resultado esperado | Avisar si la fecha está a más de 30 días del día de hoy, y exigir la fecha. |
| Resultado observado | Se acepta. |
| Impacto operativo | Cirugías fuera de la liquidación de la semana y facturas mal ordenadas. |
| Impacto económico | Bajo (cobros que se demoran). |
| Solución propuesta | Validación común `fechaOk(f)` con confirmación; `fdate` con 4 cifras cuando el año no es el actual. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir los scripts. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FUN-18 — Mensajes y confirmaciones que confunden
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Varios |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | a) En Factura, "-5000" muestra debajo "Se guarda: $ -5.000" y al guardar dice "No se entiende el total" (t18). b) En el mínimo, "-3" da "Escribí un número" (t37). c) "Vaciar" el canasto borra todo sin confirmar (t37). d) Sin conexión, el aviso dice "Anotado en la lista." aunque todavía no se envió; la franja sí lo aclara (t32). e) Ingreso: "diez" o "abc" dan "Falta la cantidad" (t10). |
| Evidencia | Scripts citados. |
| Archivo y ubicación | public/app.html:1552 (`mhTxt` no marca los negativos), :1698, :1678; acción `cxclear` |
| Pasos para reproducir | Ver los scripts. |
| Resultado esperado | Mensajes que digan qué está mal ("El total tiene que ser mayor que 0", "La cantidad tiene que ser un número") y "¿Vaciar los 3 insumos?". |
| Resultado observado | Mensajes genéricos o contradictorios. |
| Impacto operativo | Dudas y reintentos. |
| Impacto económico | Nulo. |
| Solución propuesta | Ajustar los textos; `mhTxt` debería marcar ≤0 como inválido donde no se admite; confirmar "Vaciar". |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Revisar los textos. |
| Estado vs auditoría previa / PR abierto | "Falta la cantidad" con "diez" (Tester T4) sigue; el resto es nuevo. |

### FUN-19 — Búsqueda y listados: casos que todavía no encuentran o se cortan
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Stock |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | "xilo 1%" no encuentra "Xilocaina Al 1 %" (el espacio antes de %). "sutura" trae 1 producto, aunque hay 86 en el rubro Suturas. Los filtros Descartables, Suturas y Medicación muestran 80 y, sin buscador, no hay "ver más" (Suturas tiene 86). |
| Evidencia | t30/t31: "bisturi 15" → 1 OK, "lidocaina" → 6 OK, "Vicryl 5-0 Atramat" → 1 OK; "xilo 1%" → 0; "sutura" → 1; el filtro Suturas → 80; "Se muestran 80 de 362. Usá el buscador para acotar." |
| Archivo y ubicación | public/app.html:278 (`kmatch`), :733 (`stockList` slice 80) |
| Pasos para reproducir | Stock › buscar los textos citados; tocar el filtro Suturas. |
| Resultado esperado | Ignorar espacios antes de "%", buscar también por el nombre del rubro y agregar "Ver más". |
| Resultado observado | Lo de arriba. |
| Impacto operativo | Bajo. |
| Impacto económico | Nulo. |
| Solución propuesta | `norm()` que saque los espacios antes de "%" y "mg"; incluir `RUBRO[p.r]` en la clave; botón "Ver 80 más". |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Repetir t30. |
| Estado vs auditoría previa / PR abierto | B12/P10: **mayormente corregido** (palabras sueltas, sinónimos, tildes). Quedan estos casos. |

### FUN-20 — No existe el alta de producto desde la app
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Productos / Stock |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 Medio |
| Probabilidad | Alta (aparecen productos nuevos: LIO, viscoelástico, marcas nuevas) |
| Descripción | El catálogo (362 productos) está fijo en el código (`PROD_RAW`). No hay ninguna acción para crear un producto, cambiarle el nombre o el rubro, ni darlo de baja. El faltante especial y el ingreso exigen elegir un producto existente. |
| Evidencia | Lista completa de acciones `data-a` de app.html (comando `grep -o 'data-a="…"'`): no hay ninguna de alta de producto. Buscar "insulina" en el catálogo devuelve `[]` (t31). |
| Archivo y ubicación | public/app.html:185 (`PROD_RAW`), :272-273 |
| Pasos para reproducir | Intentar cargar un ingreso de un producto que no está. |
| Resultado esperado | Alta de producto por Paula/Juan (nombre, rubro, unidad, código de barras, controlado, IVA), con historial. |
| Resultado observado | Solo se puede agregar editando app.html y publicando. |
| Impacto operativo | Los insumos nuevos se cargan como "otro" o no se cargan: el stock y el costo de las cirugías quedan incompletos. |
| Impacto económico | Medio: lo que no está en el catálogo no se cobra al médico. |
| Solución propuesta | Registro `t:"prod"` (alta o modificación) que `compute()` sume a `P/PL`, con permiso `ctrl`/`min` (Paula/Juan). |
| Complejidad | Media (6-8 h) |
| Verificación de la corrección | Crear un producto, ingresarlo, usarlo en una cirugía y verlo en la liquidación. |
| Estado vs auditoría previa / PR abierto | Ya mencionado indirectamente (Tester T1: "el catálogo no tiene LIO/viscoelástico"); sigue. |

### FUN-21 — Médicos con nombre parecido: cuentas separadas sin aviso al cargar
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Caja › Cargar una entrada (médico) / Cuenta del médico / Portal |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | En la entrada de Caja el nombre del médico es texto libre: "Dr Prueba A" (sin punto) creó otra cuenta. Existe la herramienta para unir nombres (alias), pero no hay ningún aviso al momento de cargar. |
| Evidencia | t23: entrada de $ 10.000 de "Dr Prueba A" → "Entrada guardada."; `ctaMeds()` = ["Dr Prueba A","Dr. Prueba A","Dr. Prueba B"]; la cuenta "Dr Prueba A" queda "A favor −$ 10.000". t28: el portal de "Dr. Prueba A" no ve ese pago. |
| Archivo y ubicación | public/app.html:2269-2273 (`cajaing`); `parecidos()` solo se usa en el alias (:1184) |
| Pasos para reproducir | Caja › Cargar una entrada › médico "Dr Prueba A" (sin punto) › monto › Guardar. |
| Resultado esperado | "¿Quisiste decir Dr. Prueba A?" antes de crear un nombre nuevo (en Caja, en el cirujano de Cirugía y en "a quién se le cobra"). |
| Resultado observado | Cuenta nueva y pago invisible en la cuenta real. |
| Impacto operativo | Reclamos del médico ("ya pagué") y saldos vencidos falsos. |
| Impacto económico | Medio. |
| Solución propuesta | Usar `parecidos(nombre, nombresMed())` al guardar y pedir confirmación cuando el nombre es nuevo. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Repetir t23: debe aparecer la sugerencia. |
| Estado vs auditoría previa / PR abierto | Ya reportado (P06) y sigue al momento de cargar. Mitigado por la herramienta de alias. |

### FUN-22 — "Generar código de acceso" anula el código anterior del médico sin pedir confirmación
| Campo | Valor |
|---|---|
| Agente | qa |
| Módulo | Cuenta del médico (Juan con la clave de Dirección) |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `medcod` genera y reemplaza el código de un toque. Bien: sin la clave de Dirección no lo permite ("Primero entrá a Dirección…") y el código se muestra una sola vez. |
| Evidencia | t27: un toque → hoja "Código de Dr. Prueba A · TUP4Q-N9H7P". No hubo ningún diálogo previo. t28: el portal entra con "tup4qn9h7p" (minúsculas y sin guion) y ve solo lo suyo (6 documentos, ningún otro médico). |
| Archivo y ubicación | public/app.html:1760-1764 |
| Pasos para reproducir | Juan › Dirección (clave) › Cuenta de un médico › Generar código. |
| Resultado esperado | "Esto anula el código que tiene hoy el Dr. X. ¿Generar uno nuevo?" y botones "Copiar" / "Enviar por WhatsApp". |
| Resultado observado | Lo reemplaza directamente. |
| Impacto operativo | El médico pierde el acceso sin saberlo. |
| Impacto económico | Nulo. |
| Solución propuesta | Confirmación con doble toque y botón para copiar. |
| Complejidad | Baja (30 min) |
| Verificación de la corrección | Repetir t27. |
| Estado vs auditoría previa / PR abierto | Ya reportado (Tester T10) y sigue. |

## Estado de los bugs de la auditoría previa (6-tester y 7-revision-cruzada)

| ID previo | Bug | Estado en main (comprobado) |
|---|---|---|
| B1a / P01 | Montos con punto de miles 1000× menores | **Corregido**: "85.430" → 85430 (Caja), "500.000" → 500000 (médico), "250.000,50" → 250000,5 (factura), "20.000" arqueo, "4.090/8.240" en el precio del ingreso. Hay lectura en vivo "Se guarda: $ …" y confirmación de montos chicos ("85,43" pide tocar dos veces). Sigue vigente para **cantidades** (FUN-07). |
| B1b | "$ 250.000,50" da "Falta el total" | **Corregido** (t18) |
| B1c | Precio de ingreso propagado | Parcial: el parseo está bien; la propagación sigue si se confirma un precio malo (FUN-09) |
| B2 / P04 | Número de OC repetido | **Mitigado**: renumera solo (FUN-16) |
| B3 / P03 | Otra circulante ve precios | **Corregido** (t06, captura 04) |
| B4 / P02 | El vacío en los conteos significa cosas distintas | **Corregido**: cierre y corrección precargados; la recepción aclara "vacío = no llegó" |
| B5 / P07 | Faltantes automáticos duplicados | **Corregido** (18 de 18 distintos, t11; no forcé la carrera entre 2 celulares a medianoche) |
| B6 / P08 | "false" en el Inicio | **Corregido** (barrido t38 de 31 pantallas × 6 usuarios) |
| B9 / P05 | Rechazos 400 en silencio | Corregido en el código (`shim.js`: `fqs_rech` + franja roja); **no forzado** |
| B12 / P10 | Búsqueda por frase exacta | Mayormente corregido (FUN-19) |
| B13 | Hora en UTC | **Corregido** ("07:51 h") |
| B17 / P14 | No abre sin conexión al recargar | **Corregido** (service worker, t32) |
| B19 | `S.cta.med` sobrevive al cambio de usuario | **Corregido** (t24) |
| Tester T5 / O08 | OC de un toque sin vista previa | **Corregido** ("Revisar la orden a …", t13) |
| Tester T7 | Pago a proveedor no se anula por separado | Parcial: se puede desde Movimientos, no desde la factura; y al anular la factura el pago queda huérfano (FUN-03) |
| Tester T8 / P06 | Médicos duplicados por texto libre | Sigue al cargar (FUN-21); hay herramienta de alias |
| Tester T8 / O10 | Sin buscador en la cuenta del médico; pago al fondo | **Corregido** (buscador y botones "Registrar un pago"/"Agregar un cargo" arriba, t22) |
| Tester T9 / O12 | Dirección abre en el mes siguiente | **Corregido** (abre en dic-26, t27) |
| Tester T10 | Código del médico sin confirmación | Sigue (FUN-22) |
| Tester T4 | "diez" → "Falta la cantidad"; sin aviso de vencimiento | Sigue (FUN-18, FUN-13) |
| Tester | Stock negativo sin explicación | Sigue (FUN-11) |
| Tester T2 / O15 | La otra circulante pasa 17 campos antes de los insumos | **Corregido** (equipo médico plegado; una sola pestaña sin barra inferior, t01/t05) |

## Recomendaciones

1. **Antes de usar la app con plata real (1-2 días):** FUN-01 (validar la fecha y blindar el Inicio), FUN-02 (no pisar consumos ni reabrir cerradas), FUN-03 (anular factura con pagos), FUN-04 (saldo de caja después del arqueo) y FUN-05 (factura duplicada).
2. **Con el especialista de seguridad:** FUN-06 (permisos en el servidor, `por`/`ts` del servidor).
3. **Siguiente tanda (2-3 días):** FUN-07 (cantidades), FUN-08 (pagos de más), FUN-09 (precio atípico), FUN-10…FUN-14 (validaciones de cantidades y OC), FUN-20 (alta de producto) y FUN-21 (nombres de médicos).
4. **Una regla para todo el proyecto:** un validador común de fecha, cantidad y monto, usado en todas las acciones que graban, y una prueba automática con Playwright como la de `/home/user/audit/work/qa/` en cada PR. Los scripts de esta auditoría se pueden reutilizar como base.
5. **Un `try/catch` en `render()` por bloque**, para que un dato malo nunca deje una pantalla en blanco.

## Puntaje propuesto para la dimensión funcional / QA

**63 / 100**

- A favor (+): todos los circuitos pedidos funcionan de punta a punta y dejan el registro correcto en la base: cirugía (entrega, uso, cierre, corrección), canasto compartido, ingreso con lote, faltante → OC → pedida → recibida, factura → pago, caja, cuenta del médico, liquidación, Dirección y portal. El doble clic no duplicó en ninguna de las 6 acciones donde lo probé (cerrar cirugía, ingreso, armar OC, recepción, pago del médico, salida de caja). Anular pide motivo y deja historial. Funciona sin conexión. De 22 puntos previos revisados, 13 están corregidos y verificados, 1 corregido en el código sin forzarlo, 4 parciales y 4 siguen.
- En contra (−): 5 errores P1 comprobados que afectan plata o consistencia (FUN-01…05), más los permisos solo en el cliente (FUN-06). Hay validaciones flojas en cantidades, fechas y montos mayores que la deuda (FUN-07…14), y falta el alta de producto (FUN-20).
- No probé: sueldos, importaciones, balance, reportes, mail/IA/QR ni las pestañas internas de Dirección. El puntaje podría bajar si ahí aparecen errores.

## Pedidos de revisión cruzada

- **Seguridad:** FUN-06 (`/api/write` sin control de usuario ni de tipo; `por` lo pone el cliente). Además, *inferido del código* (server.js:209): el portal `/medico` sirve `APP_RAW` completo, es decir, el mismo app.html con el catálogo de costos (PROD_RAW) y la lógica y constantes de Dirección y de cobro. Conviene confirmar qué datos internos quedan visibles para un médico.
- **Datos / backend:** FUN-02 (no hay control de concurrencia: `update` hace merge sin versión), FUN-16 (secuencia de OC en el servidor) y FUN-03/FUN-04 (consistencia contable).
- **Producto / negocio:** FUN-20 (alta de producto); que el pago a cuenta del médico mayor que la deuda sea válido o no (FUN-08); y el caso Plástica con anestesia general y Módulo I, que guarda con solo un aviso: que lo valide el especialista de reglas de cobro (t26: lo liquidó como Módulo IV por tiempo).
- **UX/A11y:** FUN-18 (mensajes) y FUN-19 (búsqueda).
- **Backup (PR #38):** no aplica a estos hallazgos. Corregir datos ya cargados se puede hacer con anulación porque `doc_history` guarda cada escritura (lo verifiqué en t06).

---
*Datos de prueba que quedaron en `audit_qa`: cirugías de "Dr. Prueba A/B/C/D" y "Dra. Prueba C", pacientes "Paciente Prueba 001-008", facturas A-0001/A-0002 de Atramat y GF Sur, pagos y caja sintéticos. Los registros mal cargados a propósito quedaron anulados con motivo "QA: …" o se mencionan en el informe.*
