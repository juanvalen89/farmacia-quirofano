# Auditoría contable y financiera (Agente 4 · finanzas) — 2026-12-12

## Resumen para directores

- Las cuentas que hace la app están bien en lo central. Comprobé el módulo de plástica con el IVA sobre una parte (módulo I = $ 546.107 con el 50 %), el tiempo excedido, el salto de módulo, la semana de lunes a domingo, los saldos vencidos y los saldos de caja en pesos, dólares y banco. En las pruebas, lo que muestra la app coincide con lo guardado en la base.
- El error de los montos con punto de miles que encontró la auditoría anterior está corregido: hoy "85.430" se guarda como $ 85.430 en todos los campos de plata.
- **El riesgo principal hoy es que se cargue dos veces la misma plata.** Un doble toque en "Guardar" mientras sube la foto del comprobante guarda dos salidas o dos pagos. Además se puede cargar dos veces la misma factura, pagar de más, y anotar el pago de un médico en Caja y también en su cuenta. Nada de eso avisa.
- La deuda con proveedores puede quedar más baja que la real. Un "pago" con forma "Cuenta corriente" da la factura por pagada sin que salga plata. Las notas de crédito no se pueden cargar. Si se anula una factura, sus pagos quedan sueltos, sin que nadie los vea como saldo a favor.
- Si el pago de un médico se carga en Caja con el nombre escrito distinto (por ejemplo "dr prueba b"), se abre otra cuenta. La deuda real queda igual y sigue figurando como vencida.
- Hay definiciones de IVA pendientes con impacto en plata. La app todavía no arma el renglón mensual de IVA de Devoto y los socios (por cada módulo de Devoto pueden quedar $ 125.580 sin cobrar si no se carga a mano). En plástica, los insumos "costo + 26 %" entran en un total "con IVA" sin sumarles IVA, así que una vez facturados el margen real es del 4 %, no del 26 %.
- El saldo del banco no se puede conciliar con el extracto: los e-cheq salen de la cuenta el día que se cargan, no el día que se cobran. En los arqueos, un gasto cargado tarde con fecha del mismo día del arqueo desaparece del saldo sin aviso.
- Ninguno de estos errores borra datos. Todos se corrigen con poco trabajo (de 2 a 6 horas cada uno). Prioridad: el bloqueo del doble guardado y los controles de duplicado.

## Alcance y método

- **Código auditado:** `/home/user/farmacia-quirofano` (main, commit 297cc43). `public/app.html`, `public/shim.js` y `server.js` (endpoints /api/write y /api/docs y el prompt de lectura de facturas). No modifiqué el repo.
- **Entorno:** server propio con `/home/user/audit/env/start.sh finanzas 4004` (base `audit_finanzas`, Postgres local 5433). Solo datos sintéticos ("Dr. Prueba A…E", "Paciente Prueba 0xx", "Empleada Prueba 1", "Proveedor Prueba…"). No hice ningún request a producción.
- **Scripts** (en `/home/user/audit/work/finanzas/`):
  - `h.js`: harness de Playwright. Hace login, elige el usuario Agustina Piccoli y abre la app real.
  - `lib.js`: arma las cirugías igual que `A.cxsave` (app.html:1644-1656).
  - `t1.js`: casos borde de `pm`, `pf`, `modPrecio`, `semDe`, `tExc`, `cxDur` y `prViejo`, ejecutados dentro de la app.
  - `t3.js`: plástica con salto de módulo, plástica con insumos a costo 0, cuatro cirugías de oftalmología, un ECG, pagos en pesos, un pago en U$S sin cotización y otro con cotización. Después, cuentas corrientes, liquidación y vencidos.
  - `t4.js`: Caja con los handlers reales (`A.arqueo`, `A.cajaegr`, `A.cajaing`, `A.transf`, `A.facsave`, `A.pagosave`, `A.cajapf`, `A.anular`). Arqueos, egresos en pesos y en dólares, aportes, cobros, pases entre cuentas, facturas con impuestos, factura duplicada, pago parcial con "Cuenta corriente", pago de más, pago de varias facturas con e-cheq y anulación de una factura pagada.
  - `t5.js`: sueldos con sobre, adelanto en cuotas, sueldo solo en sobre con descuento de adelanto, e ida y vuelta por Excel (importación).
  - `t6.js`: doble clic real con Playwright y subida del comprobante demorada 2,5 s.
  - `t7.js`: cobro en Caja con el nombre distinto, cobro de una cirugía pasado a Fusavi después de pagada, y pago del historial en la caja.
  - `t8.js`: respuesta del servidor cortada (reintentos de la cola offline) y registro con carácter nulo.
  - `t9.js`: ingreso sin precio.
  - `t10.js`: `today()` y `semDe()` en tres husos horarios, con el reloj fijado el domingo 13/12 a las 23:30.
  - `pm_node.js`: copia literal de `pm`/`pf` probada en Node.
- **Control final contra la base:** SQL sobre `docs`. Dr. Prueba B tiene 5 cobros por $ 1.545.050 (incluido el pago duplicado por el doble clic) y 4 × $ 601.124 + ECG $ 50.000 en cargos, así que el saldo es $ 909.446. Es el mismo número que muestra `ctaLineas` en la app.
- Las reglas de negocio de referencia (módulos, costo + 26 %, IVA de plástica sobre una parte, liquidación semanal, renglón mensual de IVA, Fusavi) salen de los comentarios del código y de las notas del proyecto. Lo marco cuando es así.

## Cobertura

**Auditado y ejecutado:**
- Parseo de montos (`pm`/`pf`) en todos los campos.
- Módulos, IVA de plástica, tiempo excedido y salto de módulo.
- Costo + 26 % y reparto de insumos dentro y fuera del módulo.
- Liquidación semanal y mensual, cuenta corriente, vencidos y PDF "lo que se debe" (lectura de código).
- Caja: egresos, entradas, cobros a médicos, USD, cuentas ARS/USD/Galicia, arqueos y pases.
- Facturas de proveedor (impuestos, duplicados, pagos parciales y múltiples, e-cheq, anulación).
- Sueldos, sobre, adelantos y cuotas.
- Importación de Caja desde Excel y del historial.
- Cobro a otra cuenta (Fusavi).
- Cola offline (reintentos, registro inválido) y husos horarios.

**Auditado solo leyendo código (no ejecutado):**
- Lectura de facturas con IA. No hay clave de API: verifiqué que las claves del esquema coinciden con `FAC_IMP` y cómo se llena el formulario.
- QR de ARCA (`qrAfip`).
- Planilla de sueldos del estudio (`liqParse`).
- Fórmulas de Dirección: equilibrio, proyección y aportes.
- PDF y mail semanal.
- Portal del médico, que usa las mismas fórmulas.

**No auditado:**
- Datos reales de producción (prohibido).
- Facturación electrónica / Xubio (no existe en la app).
- Lo impositivo de fondo: si corresponde IVA a cada médico o a cada concepto lo tienen que definir los contadores.
- Rendimiento con volumen real.

## Tabla de fórmulas encontradas

| # | Fórmula / función | Archivo:línea | Qué calcula | Evaluación |
|---|---|---|---|---|
| 1 | `pm(v)` | app.html:1548-1551 | Montos en formato argentino | **Correcta** para "85.430", "1.234.567,89", "$ 85.430", "U$S 1.200,50". Mal con formato inglés: "800,000" → 800 y "1,234.56" → 1,23456 (FIN-16). |
| 2 | `pf(v)` | app.html:1545 | Cantidades, %, días y cuotas | Hoy se usa solo fuera de la plata (cantidades, `ivapl` %, días de vencido, cuotas). Bug previo **corregido**. "1.000" unidades da 1 (P3, no es plata). |
| 3 | `okChico(m)` | app.html:1556 | Pide confirmar si el monto es < $ 1.000 | Está en egreso, entrada, cargo, pago de médico, factura, pago y módulo. **Falta** en sueldos, arqueo, pases, cotización, montos en USD y Fusavi. |
| 4 | `money`, `num` | app.html:282-283 | Redondeo para mostrar | `money` redondea al peso. El dato guardado conserva los centavos. Correcto. |
| 5 | `ivaDe`, `cIva` = costo × (1 + IVA) | app.html:350-351 | Costo con IVA (21 % por defecto) | Correcto. El costo interno es sin IVA (comentario l.349). |
| 6 | Costo vigente: `pr = oc ? precio : precio/(1+IVA)` y `prF = fecha` | app.html:380 | Último costo y su fecha | La fecha se renueva aunque no se cargue precio (FIN-13). Hay una pequeña deriva de float (2479,33 → 2479,3305785). |
| 7 | `modBase`, `modPrecio` = round(base/1,21 × (1 + 0,21 × pct/100)) | app.html:239-241 | Módulo de plástica con IVA sobre una parte | **Correcta.** Con 100 % da 598.000. Con 50 % da 546.107 (verificado). Solo plástica, como se pidió. |
| 8 | `pFact` = costo × (1 + 0,26) | app.html:251 | Precio de cobro de lo que queda fuera del módulo | Correcta como fórmula. En plástica el total se presenta "con IVA" sin agregar IVA (FIN-06). Con costo 0 cobra 0 sin aviso (FIN-13). |
| 9 | `prViejo` (costo con más de 2 meses) | app.html:254 | Marca "revisar valor" | Correcta en fechas. Pierde efecto por FIN-13. |
| 10 | `calcMod` | app.html:256-273 | Lo incluido en el módulo, el excedente al costo y lo que se cobra | Correcta y con redondeo final en el registro (`Math.round`, l.1655). El módulo cubre **primero lo más barato** (FIN-19). Sin módulo: todo al costo sin 26 %, con alerta. `incPend`: cobra 0 con alerta. |
| 11 | `T_EXC` = 350.000; `tExc` = ceil((dur − tope)/60) × T_EXC | app.html:986, 997 | Tiempo excedido de plástica y Devoto | **Correcta** (61 min → 350.000; 121 → 700.000). No se reduce con la proporción de IVA (pendiente de definición). |
| 12 | `cxDur` = fin − inicio en minutos | app.html:998 | Duración | Correcta. No admite cirugías que pasan la medianoche (FIN-18). |
| 13 | `saltoHdr` y bucle de salto en `liqCx` | app.html:994-996, 1006-1009 | Si módulo + tiempo ≥ siguiente − margen, se cobra el módulo siguiente con sus insumos | **Correcta.** Caso: módulo I 598.000 + 350.000 = 948.000 ≥ 978.000 − 50.000, entonces módulo II 978.000 e insumos 3.124 (en vez de 14.829). Total 981.124. |
| 14 | `liqCx`: tot = mod + ext + ins | app.html:999-1012 | Liquidación por cirugía | Correcta. `mod` y `ins` quedan fijos al cargar (`modP`, `fac`, `facS`). `T_EXC` se lee del código y no queda guardado. |
| 15 | `semDe`, `semFin`, `enPer` | app.html:1016-1020 | Semana de lunes a domingo | **Correcta** (UTC al mediodía; probada con cambio de año y 29/02/2028). Depende de que `today()` use el huso correcto (FIN-17). |
| 16 | `ctaLineas`: suma acumulada de cargos − pagos | app.html:1059-1071 | Cuenta corriente del médico | Correcta. Comprobé que la app coincide con la base. Un pago en U$S sin cotización vale 0 (FIN-09). |
| 17 | `vencidos` | app.html:552-563 | Saldo de semanas cerradas hace más de N días menos los pagos posteriores | **Correcta** (FIFO): $ 708.322 = 1.853.372 − 1.145.050, verificado a mano. |
| 18 | `debeDatos`, `semDatos` | app.html:1212-1215 | PDF "lo que se debe" y PDF semanal | Coherentes con `ctaLineas` (lectura). |
| 19 | `shCargo`: día × parte/total | app.html:1084 | Planilla compartida entre médicos | Correcta. Avisa si no coincide con lo cobrado. |
| 20 | `cobrasave` (Fusavi: módulo ↔ `fusP`) | app.html:1766-1775 | Cobro a otra cuenta | Correcta en el valor. No avisa si la cirugía ya estaba pagada (FIN-11). |
| 21 | `cajaMes` y totales de `vCaja` | app.html:1913-1919, 1929 | Lo que entró y salió en el mes, en pesos y en USD por separado | No convierte monedas (bien). Cuenta como salida los "pagos" en "Cuenta corriente" (FIN-04) y los pagos del historial (FIN-15). |
| 22 | `ctaDe`, `ctaMovs`, `ctaSaldo` = último arqueo + movimientos con fecha posterior | app.html:2076-2084 | Saldo de caja en pesos, caja en dólares y Galicia | **Cierra** en la simulación (ARS 809.570; GAL 4.050.000 y después 3.836.000; USD 1.300). Lo cargado con fecha ≤ arqueo queda afuera (FIN-07). E-cheq en la fecha de carga (FIN-08). |
| 23 | Arqueo: esperado = contado anterior + Σ movimientos; dif = contado − esperado (a centavos) | app.html:2242-2245 | Diferencia de arqueo | Correcta, con redondeo a centavos. |
| 24 | Pase: `tc` = pesos/dólares redondeado a centavos | app.html:2246-2248 | Cambio de moneda | Correcto. |
| 25 | Egreso o cobro en USD: monto = usd × tc (si hay tc) | app.html:2266, 2270-2271 | Equivalente en pesos | Correcto. Sin tc → monto 0 y no se puede completar después (FIN-09). |
| 26 | `facImpSuma` y control \|total − Σ\| ≤ 1 | app.html:818, 1872-1875 | Neto + IVA + percepciones = total | **Correcto.** Bloquea si no cierra; si falta el total, usa la suma (124.000 verificado). |
| 27 | `facPagado`, `provPend` (saldo > 0,5) | app.html:769, 571 | Saldo con proveedores | Suma bien, pero acepta pagos de más, facturas repetidas y "Cuenta corriente" (FIN-03, FIN-04). |
| 28 | `facControl` (±1 % contra lo recibido) | app.html:770-774 | Factura contra orden de compra | Correcto. |
| 29 | `cajapf`: un `pago` por factura por su saldo, unidos por `grp` | app.html:2259-2262 | Pagar varias facturas | Correcto en montos. Duplica con doble clic y comprobante (FIN-01). |
| 30 | `adelDe`, `adelCuota` = min(pendiente, Σ monto/cuotas) | app.html:2005-2008 | Adelantos y cuota del mes | Correcto (300.000 en 3 cuotas = 100.000 por mes). Se pierde el descuento si el sueldo va solo en sobre (FIN-10). |
| 31 | `suePer`, `liqPagado` | app.html:2017, 2150 | Sueldo directo + sobre por período | Correcto. |
| 32 | `impParse` y `impClave` = tipo, fecha, monto y nombre | app.html:2170-2190 | Importación de Caja | Pierde los dólares en la ida y vuelta (FIN-09). La clave de duplicado es demasiado amplia (FIN-20). |
| 33 | `dIvaF` = 1 − f × 0,21/1,21 | app.html:2402 | Ingreso neto de IVA en Dirección | Correcta (IVA dentro del precio sobre la parte facturada). |
| 34 | `dGrupo`, `dEquilibrio`, `dProy`, `dResMes`, `dAportes` | app.html:2403-2448, 2582-2590 | Margen, equilibrio, semáforo y aportes | Bien armadas, pero salen de valores cargados a mano. No se cruzan con lo facturado ni lo cobrado en la app (FIN-22). |
| 35 | `vFarm`: consumo al costo y "se cobra aparte" | app.html:1272-1285 | Farmacia: consumo y cobro | Agrupa por cirujano y no por la cuenta a la que se cobra (FIN-21). |

## Hallazgos (ordenados por gravedad)

### FIN-01 — Doble toque en "Guardar" con comprobante: la plata se registra dos veces
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja (salidas, entradas, pagar facturas, sueldos), Cuenta del médico (registrar pago), Facturas |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (con wifi inestable la foto tarda varios segundos en subir, y el botón sigue activo) |
| Descripción | El despachador de botones no bloquea el botón mientras se guarda. Los handlers esperan la subida del comprobante (`await tomarComp`/`subirComp`) y recién después crean el registro con un id nuevo y limpian el formulario. Un segundo toque durante la subida vuelve a correr el handler con el mismo formulario y crea otro registro con otro id. El servidor no puede detectarlo: son dos ids distintos. |
| Evidencia | `node t6.js`, con la subida demorada 2,5 s y `page.dblclick` en Guardar. Salida: `EGRESOS con doble clic: [["mmxkas6zrzf2g0",123456,"9fe6…"],["mmxkas709r9hi4",123456,"ce1a…"]]` y `PAGOS MEDICO con doble clic: [["mmxkasch2fjrnx","2026-12-12",…],["mmxkaschjvjbe5","2026-12-12",…]]`. En la base, Dr. Prueba B tiene 2 cobros de $ 200.000 y el saldo bajó $ 400.000. |
| Archivo y ubicación | app.html:2304-2308 (despachador sin bloqueo); 2220-2221 (`tomarComp`); 2265-2267 (`cajaegr`); 2269-2273 (`cajaing`); 1815-1817 (`ctapago`); 2048-2058 (`suesave`); 1870-1879 (`facsave`); 2259-2262 (`cajapf`) |
| Pasos para reproducir | 1) Caja › Cargar una salida: monto 123.456, a quién, concepto y una foto. 2) Doble toque rápido en Guardar con la red lenta. 3) Movimientos del mes muestra dos salidas iguales. Lo mismo pasa en Cuenta del médico › Registrar pago con comprobante. |
| Resultado esperado | Un solo registro. El botón queda deshabilitado ("Guardando…") hasta terminar. |
| Resultado observado | Dos registros iguales, cada uno con su comprobante. |
| Impacto operativo | Caja y cuentas de médicos con montos duplicados que hay que encontrar y anular a mano. |
| Impacto económico | Un cobro duplicado baja la deuda del médico: si no se detecta, no se le cobra. Una salida duplicada infla los gastos y descuadra el arqueo. Monto = cada operación repetida. |
| Solución propuesta | En el despachador (l.2306): si `b.dataset.busy` está activo, ignorar el clic. Si no, marcarlo, `b.disabled=true` y liberarlo en `finally`. Sumar un id de operación generado al abrir el formulario (no al guardar), para que dos guardados del mismo formulario pisen el mismo documento (`set` es idempotente). |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir `t6.js`: tiene que quedar 1 egreso y 1 pago. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-02 — Un registro con un carácter nulo bloquea para siempre la cola del celular (incluidos los pagos siguientes)
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Sincronización (shim.js) y servidor /api/write; afecta cualquier carga de plata |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja (pasa con texto pegado de un PDF o de un sistema que trae `\u0000`) |
| Descripción | Postgres rechaza `\u0000` dentro de jsonb y el server responde 500. `shim.js` solo descarta los registros cuando la respuesta es 400. Con 500 reintenta para siempre el mismo lote, así que nada de lo que se cargue después en ese dispositivo llega al servidor. El cartel dice "Sin conexión · N sin enviar", que es falso. Si se cierra la pestaña se pierden. |
| Evidencia | `node t8.js`: egreso con nota `"pegado\u0000de un pdf"` y después un egreso válido. 16 s más tarde: `{"pend":["Proveedor Nulo","Proveedor Valido"],"rech":0,"badge":"Sin conexión · 2 sin enviar"}`. Log del server: `detail: '\\u0000 cannot be converted to text.'`. En la base no hay ninguno de los dos. |
| Archivo y ubicación | shim.js:57-73 (`flush`: solo trata el 400); server.js:268-291 (no limpia ni valida el contenido); server.js:484 (500) |
| Pasos para reproducir | Ver `t8.js`, parte B. |
| Resultado esperado | El server limpia los caracteres de control o responde 400 para ese registro. Los demás se guardan y el aviso dice "No se guardó X". |
| Resultado observado | La cola queda trabada sin límite. |
| Impacto operativo | Agustina cree que está sin wifi. Lo que cargue en ese navegador no lo ve nadie más. |
| Impacto económico | Cobros, pagos y salidas no registrados en el servidor. Si se borra el navegador, se pierden. |
| Solución propuesta | En el server: limpiar `\u0000` de forma recursiva (o responder 400 por operación). Validar cada operación por separado y devolver `done`/`rech` por operación, en lugar de un ROLLBACK de todo el lote. En el shim: después de N fallas 5xx del mismo lote, mostrar "No se puede guardar, avisale a Juan" en lugar de "Sin conexión". |
| Complejidad | Baja (2-4 h) |
| Verificación de la corrección | Repetir `t8.js`: el registro válido tiene que llegar a la base y el inválido quedar avisado en "rech". |
| Estado vs auditoría previa / PR abierto | Nuevo. Relacionado con "registros rechazados (400) descartados en silencio" de la auditoría previa: ese caso hoy queda avisado; este (5xx) no. |

### FIN-03 — Facturas de proveedor: se acepta la misma factura dos veces, se paga de más y al anular quedan pagos sueltos
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Compras › Facturas y pagos; Caja › Pagar facturas |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | (a) `facsave` no revisa si ya hay una factura viva del mismo proveedor con el mismo número. (b) `pagosave` acepta cualquier monto > 0, aunque supere el saldo. Lo pagado de más desaparece: `provPend` filtra saldo > 0,5 y no hay "saldo a favor del proveedor". (c) Anular una factura no anula ni avisa de sus pagos. Esos pagos siguen como salida de caja y del banco, pero ya no están asociados a ninguna deuda. |
| Evidencia | `node t4.js`. Dos veces "0001-00000002" de GF Sur por $ 50.000, ambas guardadas: `FAC […,{"nro":"0001-00000002","total":50000},{"nro":"0001-00000002","total":50000}]`. Pago de $ 70.000 sobre una factura de $ 50.000, aceptado. Después de anularla: `pagos: [["…","FAC ANULADA",70000,"Transferencia","2026-12-05"…]]`, `pend: []` y Galicia −70.000. Además `cajapf` pagó también la factura duplicada (otros $ 50.000 en el mismo e-cheq). |
| Archivo y ubicación | app.html:1870-1879 (`facsave`); 1881-1884 (`pagosave`); 1886-1895 (`anular`); 571 (`provPend`); 769 (`facPagado`) |
| Pasos para reproducir | Cargar la misma factura dos veces y después usar "Pagar facturas" con las dos tildadas. Registrar en otra factura un pago mayor al saldo y anularla. |
| Resultado esperado | Aviso "Esta factura ya está cargada". El pago se limita al saldo o pide confirmar el excedente como "a cuenta". Al anular una factura con pagos, se pide qué hacer con ellos (anularlos o dejarlos como saldo a favor visible). |
| Resultado observado | Se acepta todo en silencio. |
| Impacto operativo | Saldo con proveedores mal, pagos dobles a proveedores y conciliación con el estado de cuenta del proveedor imposible. |
| Impacto económico | Pago duplicado de facturas (monto completo de cada factura repetida) y plata a favor en proveedores que nadie reclama. |
| Solución propuesta | Clave única proveedor + número (normalizado `PPPPP-NNNNNNNN`) con confirmación. Tope del pago = saldo, o confirmación explícita. Saldo a favor por proveedor en el Inicio. `anular` de una `fac` con pagos: pedir la acción a tomar. |
| Complejidad | Media (4-6 h) |
| Verificación de la corrección | Repetir `t4.js`: el segundo guardado tiene que pedir confirmación; el pago de 70.000 tiene que pedir confirmación; la anulación tiene que avisar. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-04 — Un "pago" con forma "Cuenta corriente" da la factura por pagada y cuenta como salida de caja, sin que salga plata
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Facturas › Registrar pago; Caja › Movimientos del mes |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (la opción está en la lista de "Medio de pago" de la factura) |
| Descripción | Según el comentario de l.2071-2073, "Cuenta corriente" con un proveedor no mueve plata, y `ctaDe` la deja fuera de las cuentas. Pero `facPagado` la descuenta de la deuda y `cajaMes` la suma a "salió en pesos" del mes. Una compra a crédito queda como pagada y como gasto pagado. |
| Evidencia | `t4.js`: pago de $ 30.000 en "Cuenta corriente" sobre la factura 0001-00000001. Después: la factura figura con $ 30.000 pagados; `cajaDic.salio = 329.430`, que incluye esos 30.000; las cuentas no cambian (ARS y Galicia no se mueven por ese pago). |
| Archivo y ubicación | app.html:1533 (opciones del pago: "Transferencia", "Cuenta corriente", …); 769 (`facPagado`); 1913-1916 (`cajaMes` cuenta todo `pago`); 2076-2077 (`ctaDe` devuelve null) |
| Pasos para reproducir | Abrir una factura, poner Monto 30.000, Medio "Cuenta corriente" y Registrar pago. Mirar el saldo de la factura y Caja › diferencia del mes. |
| Resultado esperado | "Cuenta corriente" no debería ser un medio de pago: la factura ya está en cuenta corriente mientras no se pague. |
| Resultado observado | Deuda subestimada y caja del mes con una salida que no existió. |
| Impacto operativo | Facturas impagas que no aparecen en "Saldo con proveedores"; la diferencia del mes en Caja no coincide con los arqueos. |
| Impacto económico | Deuda real con proveedores mayor a la que muestra la app, por el monto de cada "pago" de este tipo. |
| Solución propuesta | Sacar "Cuenta corriente" y "Otro" de los medios de pago de facturas, o no contarlos en `facPagado` ni en `cajaMes`. Revisar en producción (solo lectura) los `pago` con `medio="Cuenta corriente"`. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir `t4.js`: la opción no aparece o no descuenta. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-05 — Cobro cargado en Caja con el nombre del médico escrito distinto: se abre otra cuenta y la deuda queda vencida
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja › Cargar una entrada (pago de médico); Cuenta de cada médico; Vencidos |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (el campo es texto libre con sugerencias) |
| Descripción | `cajaing` guarda `med` tal como se escribe. `ctaLineas` busca con `canon(m.med)===med` (alias exactos). "dr prueba b" no es "Dr. Prueba B", así que se abre una cuenta nueva con saldo negativo y la deuda real no baja. Caja no usa `parecidos()` (sí se usa en el campo cirujano de la cirugía, l.1575). |
| Evidencia | `t7.js`: `{"antes":909446,"despues":909446,"cuentaNueva":[["2026-12-10",-100000,-100000]],"meds":[…,"Dr. Prueba B",…,"dr prueba b"]}` |
| Archivo y ubicación | app.html:2269-2273 (`cajaing`); 1069-1070 (`ctaLineas`); 1072 (`ctaMeds`); 533 (`parecidos`, no usado acá) |
| Pasos para reproducir | Caja › Cargar una entrada › Pago de médico, escribir el nombre en minúscula y sin punto. Mirar la cuenta original. |
| Resultado esperado | Aviso "¿Quisiste decir Dr. Prueba B?" o elección obligatoria de una cuenta existente (con opción explícita de crear una nueva). |
| Resultado observado | Dos cuentas. La original sigue con la deuda y en vencidos. |
| Impacto operativo | Se reclama una deuda ya pagada; el médico ve en el portal una deuda que no reconoce. |
| Impacto económico | Errores de cobranza: reclamos indebidos o compensaciones mal hechas. |
| Solución propuesta | En `cajaing` y en la importación: si el nombre no está en `ctaMeds()`, mostrar `parecidos()` y pedir confirmación. Normalizar con `nomK` al comparar. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Repetir `t7.js`: el cobro tiene que bajar la cuenta "Dr. Prueba B". |
| Estado vs auditoría previa / PR abierto | Ya reportado (médicos duplicados por tilde) y sigue en Caja; mitigado en parte por los alias de Juan (PR 30). |

### FIN-06 — IVA en plástica: insumos y tiempo excedido van dentro de un total "con IVA" sin sumarles IVA (margen real del 4 %, no del 26 %)
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Liquidación de plástica y oculoplástica |
| Tipo | Riesgo potencial (lo tienen que definir directores y contador) |
| Gravedad | P2 Medio |
| Probabilidad | Alta (afecta a toda cirugía plástica con insumos fuera del módulo) |
| Descripción | El módulo de plástica incluye IVA (y desde el PR 22 solo sobre una parte). Los insumos se cobran al costo sin IVA × 1,26 (`pFact`) y se suman al "Total a cobrar (con IVA)". Si ese total se factura con IVA incluido, el neto de los insumos es costo × 1,26 / 1,21 = costo × 1,041: el recargo real es 4,1 %, no 26 %. El tiempo excedido ($ 350.000 "con IVA") no sigue la proporción de IVA del módulo (pendiente según notas del proyecto). |
| Evidencia | `t3.js`: propofol, costo 2.479,33 → se cobra 3.124 (2.479,33 × 1,26). La pantalla lo muestra dentro de "Total a cobrar (con IVA)". Cuenta: 3.124 / 1,21 = 2.582 neto, que es costo + 4,1 %. |
| Archivo y ubicación | app.html:251 (`pFact`); 1012 (`tot=mod+ext+ins`); 1106 (etiqueta "Total a cobrar (con IVA)"); 986 (`T_EXC`); 241 (`modPrecio` solo afecta al módulo) |
| Pasos para reproducir | Cargar una plástica con un medicamento fuera del módulo y abrir su liquidación. |
| Resultado esperado | Regla explícita: insumos de plástica = costo × 1,26 × 1,21 (si van con IVA), o una etiqueta que diga que van sin IVA. |
| Resultado observado | Mezcla de conceptos con y sin IVA bajo un mismo "con IVA". |
| Impacto operativo | Confusión al facturar (qué parte lleva IVA). |
| Impacto económico | Por cada $ 100.000 de insumos de plástica facturados, unos $ 17.355 de IVA salen del margen de la clínica. |
| Solución propuesta | Que directores y contador definan si los insumos de plástica llevan IVA y si el tiempo excedido sigue la proporción. Después, guardar la regla por cirugía (como `ivaPl`) y mostrar neto e IVA por renglón. |
| Complejidad | Baja (2 h de código; la decisión es de negocio) |
| Verificación de la corrección | Una cirugía de prueba con 1 propofol: el renglón muestra neto e IVA según la regla elegida. |
| Estado vs auditoría previa / PR abierto | Nuevo (las notas del proyecto dejan pendiente el alcance a tiempo excedido e insumos) |

### FIN-07 — Arqueo: lo cargado tarde con fecha igual o anterior al último arqueo desaparece del saldo sin aviso
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja › Saldos y arqueo |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media (es común cargar al día siguiente los gastos del día) |
| Descripción | `ctaSaldo` arranca en el último arqueo y suma solo los movimientos con `fecha > arqueo.fecha`. Un gasto del mismo día del arqueo (o anterior) cargado después del arqueo no entra en el saldo ni aparece como diferencia. En el mes de Caja sí aparece. |
| Evidencia | `t4.js`: arqueo de pesos 500.000 al 30/11; después, salida en efectivo de $ 1.500 con fecha 30/11. Saldo ARS = 809.570 (no incluye los 1.500), mientras que `cajaMes("2026-11")` muestra la salida de 1.500. |
| Archivo y ubicación | app.html:2084 (`ctaSaldo`); 2242-2245 (`arqueo`) |
| Pasos para reproducir | Hacer un arqueo hoy y después cargar una salida en efectivo con fecha de hoy. Mirar el saldo. |
| Resultado esperado | Que el arqueo guarde también su `ts` y el saldo sume lo cargado después del arqueo aunque tenga la misma fecha. Para lo retroactivo anterior al arqueo: aviso "Este movimiento es anterior al último arqueo: va a aparecer como diferencia". |
| Resultado observado | Lo cargado tarde se pierde del saldo sin aviso. |
| Impacto operativo | El próximo arqueo da "sobran $ X" sin explicación. |
| Impacto económico | Faltantes o sobrantes de caja que no se pueden rastrear. |
| Solución propuesta | Comparar por (fecha, ts), o marcar los movimientos posteriores al arqueo por `ts`. Avisar al cargar movimientos retroactivos. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir `t4.js`: el saldo ARS tiene que dar 808.070 o mostrar el aviso. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-08 — E-cheq y cheques diferidos bajan el banco el día que se cargan, no el día que se cobran
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja › Saldos (Banco Galicia), Pagar facturas, Registrar pago |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Alta (la clínica paga con e-cheq) |
| Descripción | `ctaMovs` usa `movFecha` (la fecha del pago) aunque el registro tenga `cheq.cobro`. El saldo de Galicia baja meses antes de que el banco debite. Lo mismo pasa con los cheques de médicos que entran. |
| Evidencia | `t4.js`: pago de 2 facturas con E-cheq, fecha 06/12/2026 y cobro 15/01/2027. Galicia pasa de 4.050.000 a 3.836.000 el 06/12 (−144.000 de e-cheq − 70.000 de transferencia). |
| Archivo y ubicación | app.html:2078-2082 (`ctaMovs`); 1057-1058 (`chqLeer` guarda `cobro`) |
| Pasos para reproducir | Pagar una factura con E-cheq a 40 días y mirar el saldo de Galicia ese mismo día. |
| Resultado esperado | Saldo "hoy" (con los cheques por fecha de cobro) más una lista de "cheques emitidos a debitar" y "cheques a depositar". |
| Resultado observado | El saldo no coincide con el extracto bancario hasta la fecha de cobro. |
| Impacto operativo | No se puede conciliar con el banco; riesgo de girar en descubierto si el saldo aparenta menos o más de lo real. |
| Impacto económico | Errores de previsión de caja (fondos comprometidos y disponibles). |
| Solución propuesta | Para `Cheque`/`E-cheq` con `cheq.cobro`, imputar en Galicia por la fecha de cobro y mostrar los pendientes aparte. |
| Complejidad | Media (3-4 h) |
| Verificación de la corrección | Repetir `t4.js`: el saldo GAL al 06/12 tiene que bajar solo los 70.000 y los 144.000 tienen que figurar "a debitar el 15/01". |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-09 — Dólares: cobro sin cotización que nunca descuenta, y exportar/importar Excel lo pasa a pesos
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja (entradas en U$S), Cuenta del médico, Importar Excel |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media (hay médicos que pagan en dólares, según las notas del proyecto) |
| Descripción | (a) Un cobro de médico en U$S sin cotización guarda `monto:0`: en la cuenta corriente vale $ 0 ("cotización sin definir, no descuenta") y no hay forma de completar la cotización después, salvo anular y volver a cargar. (b) "Bajar a Excel" de Caja exporta los dólares con su equivalente en la columna Pesos y no tiene columna Moneda. Al reimportar esa planilla, como Pesos > 0, el registro entra como cobro **en pesos** (`monto 145.050`, sin `usd`) y va a la caja en pesos en lugar de la caja en dólares. |
| Evidencia | `t3.js`: pago de U$S 500 sin tc → renglón `"Pago",0`. `t5.js` (IMP): la fila "Pesos 145050, Dólares 100, Cotización 1450.5" da `{"t":"mcobro","monto":145050}` sin `usd` y `cta:"ARS"`. |
| Archivo y ubicación | app.html:1070 (renglón de pago en `ctaLineas`); 2270-2271 (`cajaing`); 2287 (`cajacsv`, columna Pesos); 2181-2183 (`impParse`, `enUsd`) |
| Pasos para reproducir | (a) Caja › entrada de médico en U$S sin cotización. (b) Bajar a Excel un mes con un cobro en U$S con cotización y reimportar el archivo. |
| Resultado esperado | (a) Botón "Cargar cotización" en el movimiento, con registro de cambio. (b) La exportación incluye "Moneda" o la importación prioriza la columna Dólares. |
| Resultado observado | Deuda sin descontar y dólares convertidos en pesos. |
| Impacto operativo | Reclamos a médicos que ya pagaron; caja en dólares con saldo menor al real y caja en pesos con más. |
| Impacto económico | Errores de saldo por el equivalente del cobro (U$S 100 ≈ $ 145.050 en el ejemplo). |
| Solución propuesta | (a) Acción `cajatc` que haga `updDoc` de `{tc, monto, tcH:[…]}`. (b) Agregar la columna "Moneda" a `cajacsv` y, en `impParse`, si hay Dólares > 0 tratar la fila como USD aunque tenga Pesos. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir el bloque IMP de `t5.js`: tiene que dar `usd:100, tc:1450.5`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-10 — Sueldos: el descuento de adelanto se pierde si el sueldo va solo en sobre, y un adelanto se guarda aunque el aviso diga que no
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja › Sueldos y aguinaldos |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Baja / Media |
| Descripción | (a) `descAdel` se guarda solo en la parte directa. Si el sueldo es todo en sobre (dir = 0), el descuento no se guarda y el adelanto queda pendiente para siempre. (b) Para "Adelanto", la validación "va sin sobre" se hace **después** de guardar la parte directa. Si quedó un monto de sobre de una carga anterior (el campo se oculta al cambiar a Adelanto), se guarda el adelanto, sale el aviso "El adelanto va sin sobre", el formulario no se limpia y el usuario vuelve a tocar Guardar. |
| Evidencia | `t5.js`. SOLO SOBRE + DESC: `"recs":[[900000,"sobre",null]]` y `"pend":300000` sin cambios. ADEL: `t1:"El adelanto va sin sobre."`, el registro de 100.000 quedó guardado, y el segundo toque muestra "Ya hay un adelanto… tocá Guardar de nuevo" (un tercer toque lo duplica). |
| Archivo y ubicación | app.html:2048-2058 (`suesave`: l.2056 `descAdel` solo si `dir>0`; l.2057 la validación va después del `addDoc`) |
| Pasos para reproducir | Ver `t5.js`. |
| Resultado esperado | Validar todo antes de guardar. Guardar el descuento aunque el sueldo vaya solo en sobre (o en un registro propio). |
| Resultado observado | Adelantos que no se cancelan y riesgo de adelanto duplicado. |
| Impacto operativo | Recordatorio de "adelanto sin descontar" falso; cuotas mal sugeridas. |
| Impacto económico | Adelantos no descontados al empleado o descontados dos veces. |
| Solución propuesta | Mover la línea 2057 antes de los `addDoc` y vaciar `d.sobre` al elegir Adelanto. Guardar `descAdel` en la parte que exista (o en un registro `t:"suedesc"`). |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Repetir `t5.js`: el pendiente baja a 200.000 y el adelanto con sobre no se guarda. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-11 — Pasar el cobro de una cirugía ya pagada a otra cuenta, o corregirla después, cambia saldos sin aviso (no hay cierre de período)
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Cobro a otra cuenta (Fusavi), liquidación semanal, cuentas corrientes |
| Tipo | Error comprobado (pase de cobro) / Riesgo potencial (correcciones) |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `cobrasave` no revisa si la cirugía ya fue cobrada (plástica paga al instante). La cuenta del cirujano queda con saldo a favor y la de destino con la deuda, sin aviso ni registro de devolución. En general, las liquidaciones se recalculan en vivo (`liqCx`) y no hay "semana cerrada": anular, corregir el consumo (reparto de canasto, l.1612-1615) o cambiar el cobro modifica semanas ya mandadas por PDF o cobradas. |
| Evidencia | `t7.js` (pasarCobro): `D:[["Pago",-598000,-598000]]` y `Fusavi:[["Paciente Prueba 020 · Módulo I",598000,598000]]` |
| Archivo y ubicación | app.html:1766-1775 (`cobrasave`); 999-1012 (`liqCx` en vivo); 1612-1615 (corrección por canasto compartido) |
| Pasos para reproducir | Cargar una plástica, registrar el pago y después "Cambiar a quién se le cobra" a Fusavi. |
| Resultado esperado | Aviso "Esta cirugía ya fue pagada por X: ¿devolver o dejar a favor?". Semanas o liquidaciones "cerradas" que solo Juan o administración reabren, con motivo. |
| Resultado observado | Movimientos de saldo silenciosos. |
| Impacto operativo | Diferencias entre el PDF enviado al médico y su cuenta actual. |
| Impacto económico | Saldos a favor no devueltos ni compensados, o cobros dobles (médico + Fusavi). |
| Solución propuesta | Guardar un "cierre" por semana y médico (registro `t:"liqcierre"` con el total), avisar si el total cambia después, y bloquear `cobrasave` sobre cirugías con pagos posteriores salvo confirmación. |
| Complejidad | Media (4-6 h) |
| Verificación de la corrección | Repetir `t7.js`: tiene que aparecer el aviso. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-12 — Cobros duplicados entre Caja, cuenta del médico y "Plástica de hoy: para cobrar ahora"
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja › entrada de médico; Cuenta del médico › Registrar pago; Cuenta › Plástica de hoy |
| Tipo | Riesgo potencial (la falta de control está comprobada; el doble registro manual es inferido) |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | El mismo pago se puede registrar desde dos pantallas (las dos crean `t:"mcobro"`) sin control de "ya hay un pago igual de este médico ese día". "Plástica de hoy: para cobrar ahora" lista todas las plásticas del día aunque ya estén pagadas. Además, un cargo manual "Medicación" (`mcargo tipo med`) puede duplicar los insumos que la cirugía ya cobra sola. |
| Evidencia | Código: app.html:2272 y 1817 (dos `addDoc` de `mcobro` sin buscar duplicados); 1136-1138 (`hoyPl` sin estado de pago); 1046 (`CARGOS.med`). En la base de prueba, Dr. Prueba B quedó con 2 cobros iguales de $ 200.000 del mismo día y ningún aviso. |
| Archivo y ubicación | app.html:1815-1817, 2269-2273, 1136-1138, 1812-1814 |
| Pasos para reproducir | Registrar $ 300.000 en Caja para un médico y después lo mismo desde su cuenta. |
| Resultado esperado | "Ya hay un pago de $ 300.000 de este médico el 10/12: ¿es otro?". Marca "pagada" en Plástica de hoy (saldo de la cuenta ≤ 0 o pago del día ≥ total). |
| Resultado observado | Dos pagos y la deuda baja el doble. |
| Impacto operativo | Saldo a favor falso del médico. |
| Impacto económico | Deuda que deja de cobrarse por el monto duplicado. |
| Solución propuesta | Control de duplicados (médico + fecha + monto) con doble toque, como `confirmar2` en sueldos. Estado "cobrada" en `hoyPl`. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Prueba manual con los dos caminos: tiene que aparecer el aviso. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-13 — Costos de insumos: un ingreso sin precio "rejuvenece" el costo, y los productos con costo $ 0 se cobran $ 0 sin aviso
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Ingresos de mercadería, precios de insumos, costo + 26 % |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Alta (muchos ingresos se cargan sin precio o desde la orden de compra) |
| Descripción | (a) `ingsave` sin precio guarda `precio = cIva(prod)` (el costo viejo con IVA). La recepción de una OC guarda `precio = l[2]` (el costo al armar la OC). En los dos casos `compute` actualiza `prF` a la fecha del ingreso, así que "revisar valor" (más de 2 meses) deja de avisar aunque nadie haya cargado un precio nuevo. (b) 19 de 362 productos tienen costo 0 (alcohol, iodopovidona, sonda K 9…): fuera del módulo se cobran $ 0 y la cirugía no queda marcada. |
| Evidencia | `t9.js`: `antes {"pr":2479.33,"prF":null}` y, después de un ingreso sin precio, `{"pr":2479.3305785123966,"prF":"2026-12-12"}`. `t2.js`: `"sinPrecio":19`. `t3.js` A2: 3 alcohol + 2 sonda K 9 → `fac:0`, `rev:[]`. |
| Archivo y ubicación | app.html:380 (`compute`: `prF` con cualquier precio > 0); 1682 (`ingsave` precio por defecto); 1851 (`ocrec`); 254 (`prViejo`); 251 (`pFact`) |
| Pasos para reproducir | Ver `t9.js` y la cirugía A2 de `t3.js`. |
| Resultado esperado | `prF` cambia solo con un precio escrito por alguien (o tomado de una factura). Los productos con costo 0 cobrados fuera del módulo quedan "para revisar". |
| Resultado observado | Costos viejos que parecen al día; insumos regalados. |
| Impacto operativo | La regla provisoria "costo + 26 %" se aplica sobre costos desactualizados con inflación. |
| Impacto económico | Recupero de insumos menor al costo de reposición. |
| Solución propuesta | Guardar `precioManual:true` solo si el usuario escribió el precio y usar solo esos para `prF`. Sumar `C.pr[id]<=0` a `rev`. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Repetir `t9.js`: `prF` sigue en null. La cirugía A2 queda con "revisar valor". |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-14 — No se pueden cargar notas de crédito ni facturas en dólares
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Compras › Facturas |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `facsave` exige total > 0 y no tiene tipo de comprobante: una nota de crédito (que la lectura por QR detecta, l.829) no se puede descontar de la deuda. Una factura en U$S se tiene que pasar a pesos a mano: no hay diferencia de cambio entre la factura y el pago. |
| Evidencia | Código: app.html:1873 (`!(tot>0)` bloquea); 829 y 859-861 (`QR_NC`: avisa "no la guardes como factura"); 856-857 (USD: "cargá el total en pesos a mano"). |
| Archivo y ubicación | app.html:1870-1879, 827-829, 849-865 |
| Pasos para reproducir | Intentar cargar una NC de $ 10.000 de un proveedor. |
| Resultado esperado | Tipo "Nota de crédito" que resta del saldo del proveedor (y se puede aplicar a una factura). |
| Resultado observado | No hay forma de cargarla. |
| Impacto operativo | Para cuadrar con el proveedor hay que inventar "pagos". |
| Impacto económico | Deuda con proveedores sobreestimada por el monto de las NC. |
| Solución propuesta | Campo `tipo` en `fac` (Factura, NC, ND). La NC resta en `provPend` y se puede aplicar a una factura. Moneda y cotización opcionales. |
| Complejidad | Media (4-6 h) |
| Verificación de la corrección | Cargar factura de 100.000 y NC de 10.000: la deuda da 90.000. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-15 — La app no arma el renglón mensual de IVA (Devoto y socios); Devoto se cobra con IVA incluido
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Cuenta corriente de médicos |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Según las notas del proyecto, el renglón de IVA 21 % sobre (módulos + medicación + suturas) sigue mensual para Devoto y los socios oftalmólogos alcanzados. En la app no existe un cargo tipo IVA (`CARGOS` no lo tiene). Devoto ("Oculoplástica") usa los valores de plástica con IVA incluido (`MODS["Oculoplástica"]=MODS["Plástica"]`), mientras administración le cobraba $ 598.000 + 21 %. Lo decide Juan (pendiente). |
| Evidencia | app.html:1046 (`CARGOS={ecg,caf,otro,saldo,med}`); 228 (`MODS["Oculoplástica"]=MODS["Plástica"]`); 241 (`modPrecio` no toca Oculoplástica) |
| Archivo y ubicación | app.html:1046, 228, 241 |
| Pasos para reproducir | Revisar la cuenta de un médico que paga IVA: no hay renglón de IVA salvo que se cargue a mano como "Otro cargo". |
| Resultado esperado | Botón "Generar IVA del mes" por médico marcado como "paga IVA", con base configurable y registro. |
| Resultado observado | Depende de que Agustina lo cargue a mano. |
| Impacto operativo | Olvido o diferencias de criterio mes a mes (las notas del proyecto registran meses sin ese renglón en 2026; montos reales omitidos en este informe). |
| Impacto económico | Por cada módulo de Devoto: $ 598.000 × 21 % = $ 125.580 si la regla es "+ 21 %" y no se carga. |
| Solución propuesta | Marca "paga IVA" en la ficha del médico y un cargo `tipo:"iva"` mensual calculado sobre la base acordada, con detalle. |
| Complejidad | Media (4-6 h) |
| Verificación de la corrección | Generar el IVA de un mes de prueba y compararlo con el cálculo manual. |
| Estado vs auditoría previa / PR abierto | Ya conocido (pendiente de decisión de Juan); sigue |

### FIN-16 — Parseo de montos: el bug de miles está corregido, pero el formato con coma de miles da montos 1000 veces menores
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Todos los campos de plata |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Baja (la lectura "Se guarda: $ 800" debajo del campo ayuda) |
| Descripción | `pm()` resuelve bien el formato argentino. Pero "800,000" (coma de miles, formato inglés o planillas pegadas) da 800 y "1,234.56" da 1,23. `okChico` (confirmar montos < $ 1.000) no está en sueldos, arqueo, pases, cotización, montos en U$S ni en el valor de Fusavi. En esos campos un sueldo de "800,000" se guarda como $ 800 con un solo toque. |
| Evidencia | `node pm_node.js`: `"800,000" pm= 800`, `"1,234.56" pm= 1.23456`, `"85.430" pm= 85430`, `"U$S 1.200,50" pm= 1200.5`. En la app (`t1.js`): todos los campos de plata usan `pm`; `pf` quedó solo para cantidades, %, días y cuotas. |
| Archivo y ubicación | app.html:1548-1551 (`pm`); 1556 (`okChico`); 2048-2052 (`suesave` sin `okChico`); 2242 (`arqueo`); 2246 (`transf`) |
| Pasos para reproducir | Sueldos: parte directa "800,000" y Guardar. |
| Resultado esperado | Si hay una coma seguida de exactamente 3 cifras y no hay punto, preguntar ("¿800 o 800.000?"). `okChico` en todos los campos en pesos. |
| Resultado observado | Se guardan $ 800. |
| Impacto operativo | Corregir exige anular y volver a cargar. "Más › Montos para revisar" no revisa sueldos ni arqueos. |
| Impacto económico | Errores de 1000 veces en gastos, sueldos o saldos. |
| Solución propuesta | Regla extra en `pm` para `^\d{1,3}(,\d{3})+$` (pedir confirmación o NaN). Aplicar `okChico` a sueldos, arqueos y pases. Sumar sueldos y arqueos a `revMontos`. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | `pm_node.js` con "800,000" tiene que pedir confirmación. |
| Estado vs auditoría previa / PR abierto | Bug de miles (pf) **corregido** (PR 29). Este es un residuo nuevo. |

### FIN-17 — La fecha de las cargas depende del huso horario del celular
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Todas las cargas con fecha por defecto (cirugías, caja), liquidación semanal |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `today()` usa el reloj local. Con el celular en UTC o en otro huso, una cirugía del domingo 23:30 (Buenos Aires) se carga con fecha del lunes y pasa a la semana siguiente. `semDe` en sí es robusta. Los informes de bajas de farmacia usan el `ts` en UTC por mes (l.1277). |
| Evidencia | `t10.js`, reloj fijo el 13/12 23:30 ART: Buenos Aires `today 2026-12-13`, semana `2026-12-07`; UTC y Madrid `today 2026-12-14`, semana `2026-12-14`. |
| Archivo y ubicación | app.html:284 (`today`); 1277 (`ts.slice(0,7)`) |
| Pasos para reproducir | Ver `t10.js`. |
| Resultado esperado | Fechas calculadas en America/Argentina/Buenos_Aires (`Intl.DateTimeFormat` con `timeZone`). |
| Resultado observado | Depende del dispositivo. |
| Impacto operativo | Cirugías en la semana equivocada (solo con celulares mal configurados). |
| Impacto económico | Corrimiento de cobro de una semana. |
| Solución propuesta | `today()` con `toLocaleDateString("sv-SE",{timeZone:"America/Argentina/Buenos_Aires"})`. |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | Repetir `t10.js`: las tres filas tienen que dar 2026-12-13. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-18 — Una cirugía que pasa la medianoche no se puede cargar con horario (no cobra tiempo excedido)
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Cirugía y liquidación de plástica |
| Tipo | Error comprobado (en la función) |
| Gravedad | P3 Bajo |
| Probabilidad | Baja (urgencias nocturnas) |
| Descripción | Si fin < inicio, el guardado se bloquea ("La hora de finalización es anterior…") y `cxDur` devuelve null. Una cirugía de 23:30 a 00:40 no se puede cargar con horario y queda "sin horario", sin tiempo excedido. |
| Evidencia | `t1.js`: `cxDur({hIni:"23:30",hFin:"00:40"}) = null` |
| Archivo y ubicación | app.html:998, 1648 |
| Pasos para reproducir | Cargar una plástica 23:30 a 00:40. |
| Resultado esperado | Si fin < inicio, sumar 24 h (con confirmación). |
| Resultado observado | Bloqueo o "sin horario". |
| Impacto operativo | Carga incompleta. |
| Impacto económico | Tiempo excedido no cobrado ($ 350.000 por hora o fracción). |
| Solución propuesta | `d<0 ? d+1440 : d` con confirmación. |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | `cxDur` tiene que dar 70. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-19 — El módulo incluye primero lo más barato (se cobra aparte lo más caro): regla no visible para los médicos
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Cálculo de insumos incluidos y excedentes (`calcMod`) |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Alta (siempre que se usan variantes de distinto precio) |
| Descripción | Dentro de cada renglón del módulo (por ejemplo "Jeringas, 3"), `calcMod` ordena por precio ascendente y da por incluidas las más baratas. El excedente que se cobra son las más caras. Es la regla que más le conviene a la clínica; está en un comentario del código, pero no se le explica al médico. |
| Evidencia | app.html:255 (comentario "El módulo cubre primero lo de menor precio"); 260 (`sort((x,y)=>x.pf-y.pf)`) |
| Archivo y ubicación | app.html:255-262 |
| Pasos para reproducir | Cirugía con 3 jeringas de $ 60 y 2 de $ 380 en el módulo I: se cobran las de $ 380. |
| Resultado esperado | Regla aprobada por los directores y explicada en el PDF que recibe el médico. |
| Resultado observado | Regla implícita. |
| Impacto operativo | Posibles reclamos de médicos. |
| Impacto económico | Favorable a la clínica; menor si se elige otra regla. |
| Solución propuesta | Confirmar la regla con los directores y agregar una línea al PDF y al portal. |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | Texto visible en el PDF. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-20 — Importación de Caja: dos movimientos iguales del mismo día se toman como uno
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja › Importar Excel |
| Tipo | Riesgo potencial (inferido del código) |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `impClave` = tipo + fecha + monto + persona. Dos cafés de $ 1.500 al mismo kiosco el mismo día se consideran duplicados: el segundo se saltea al cargar (`impok` vuelve a revisar contra `S.mov`). |
| Evidencia | app.html:2190 (`impClave`); 2228-2230 (`impok`). En `t5.js` las dos filas iguales salen `dup:false` al previsualizar. El salteo al confirmar está inferido del código. |
| Archivo y ubicación | app.html:2190, 2228-2230 |
| Pasos para reproducir | Importar una planilla con dos filas idénticas. |
| Resultado esperado | Considerar duplicadas solo las filas que ya están en la app, no las repetidas dentro del mismo archivo, o pedir confirmación. |
| Resultado observado | Se puede perder un movimiento real. |
| Impacto operativo | Bajo. |
| Impacto económico | Gastos chicos sin registrar. |
| Solución propuesta | Contar las ocurrencias de la clave en el archivo contra las de la app. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Importar 2 filas idénticas: tienen que entrar 2. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-21 — Pagos del historial importado aparecen como plata que entró en meses pasados y como movimiento de banco
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja (meses anteriores), cuentas |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Media (si se cargó el historial) |
| Descripción | Los `mcobro` importados del historial (`origen: planilla`) entran en `cajaMes` ("entró en pesos") y en `ctaMovs` (Galicia o caja). Si el historial es posterior a un arqueo, mueven el saldo actual; en los meses viejos inflan lo que entró. |
| Evidencia | `t7.js`: `hist: {"caja":[["2025-06-10","mcobro",0,700000]],"cta":"GAL"}` |
| Archivo y ubicación | app.html:1913-1919 (`cajaMes`); 2078-2082 (`ctaMovs`); 1742-1745 (`histimp`) |
| Pasos para reproducir | Importar el historial y mirar Caja de un mes anterior. |
| Resultado esperado | Los registros con `origen` (historial) se muestran aparte, o no cuentan en Caja ni en cuentas salvo que estén marcados. |
| Resultado observado | Se mezclan con la caja real. |
| Impacto operativo | Totales de meses viejos que no coinciden con la caja de esos meses. |
| Impacto económico | Ninguno directo; da lecturas equivocadas. |
| Solución propuesta | Excluir `m.origen` de `cajaMes` y `ctaMovs`, o mostrarlo como "historial". |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | Repetir `t7.js`: la caja de 2025-06 tiene que quedar vacía o marcada como historial. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### FIN-22 — No hay vista de resultado (devengado): Caja es flujo de fondos y Dirección usa números cargados a mano
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Caja, Dirección, Liquidación |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | La "diferencia en pesos" de Caja mezcla aportes de socios (`ingr`), cobros de deudas viejas y pagos de facturas de otros meses: es flujo de fondos, no resultado. Dirección calcula la pérdida del mes con cantidades y márgenes cargados a mano (`dResMes`, `dGrupo`), sin cruzarlos con lo facturado a médicos (`liqCx` + `mcargo`) ni con los gastos cargados en Caja. Tampoco hay un tablero "facturado vs cobrado" (A/B es opcional en cada cobro). |
| Evidencia | app.html:1929 (totales de Caja); 2582-2586 (`dResMes`); 2403-2419 (`dGrupo`) |
| Archivo y ubicación | app.html:1927-1944, 2403-2448, 2582-2590 |
| Pasos para reproducir | Comparar en un mes Caja › diferencia, Dirección › resultado y Liquidación › total: no hay una pantalla que los reconcilie. |
| Resultado esperado | Un "Resultado del mes" con ingresos devengados (liquidaciones + cargos), gastos (Caja por categoría, sin aportes ni pases) y la conciliación con Caja (aportes, variación de deudas de médicos y de proveedores). |
| Resultado observado | Tres números sin relación explícita. |
| Impacto operativo | Los directores pueden tomar el aporte de socios como ingreso, o la proyección como real. |
| Impacto económico | Decisiones de aportes con base incierta (el pedido de aportes de diciembre es de varias decenas de millones; monto real omitido). |
| Solución propuesta | Pantalla de resultado mensual con esas tres partes y su conciliación. Categorías de Caja cerradas (pendiente de Agustina). |
| Complejidad | Alta (12-20 h) |
| Verificación de la corrección | En un mes de prueba: resultado + aportes − variación de deudas = diferencia de Caja. |
| Estado vs auditoría previa / PR abierto | Nuevo (la auditoría previa señaló que Dirección muestra la proyección como real) |

### FIN-23 — "Farmacia: consumo y cobro" agrupa por cirujano y no por la cuenta a la que se cobra
| Campo | Valor |
|---|---|
| Agente | 4 · finanzas |
| Módulo | Más › Farmacia: consumo y cobro |
| Tipo | Error comprobado (lectura de código) |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | `vFarm` agrupa por `m.cirujano` sin `canon()` ni `pagaDe()`, mientras la liquidación agrupa por `pagaDe`. Con alias o cobro a otra cuenta, los totales por médico de las dos pantallas no coinciden. |
| Evidencia | app.html:1274 (`g[m.cirujano||"Sin dato"]`) contra 1034 (`pagaDe(x.m)`) |
| Archivo y ubicación | app.html:1272-1285 |
| Pasos para reproducir | Pasar una cirugía a Fusavi y comparar las dos pantallas. |
| Resultado esperado | Mismo criterio que la liquidación. |
| Resultado observado | Criterios distintos. |
| Impacto operativo | Confusión al comparar. |
| Impacto económico | Ninguno directo. |
| Solución propuesta | Usar `pagaDe(m)`. |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | Los totales coinciden en las dos pantallas. |
| Estado vs auditoría previa / PR abierto | Nuevo |

## Lo que está bien (comprobado)

- **Montos argentinos:** "85.430", "1.234.567,89", "$ 85.430" y "U$S 1.200,50" se guardan bien en todos los campos de plata. El bug previo está corregido.
- **Módulo con IVA parcial de plástica:** 546.107 con el 50 %. Cada cirugía guarda `modP`, `ivaPl`, `salto` y `facS`, así que cambiar los precios no altera lo ya cargado.
- **Tiempo excedido, salto de módulo, anestesia mínima y semana de lunes a domingo:** correctos.
- **Vencidos:** cálculo FIFO correcto.
- **Monedas:** pesos y dólares nunca se convierten por su cuenta. Los saldos de las tres cuentas cierran con lo cargado. Los arqueos redondean a centavos.
- **Reintentos de la cola offline:** idempotentes. Con 2 respuestas cortadas quedó 1 solo registro, porque `set` con el mismo id hace upsert.
- **Coherencia app y base:** lo que muestra la app coincide con lo guardado en Postgres (control SQL).

## Recomendaciones (orden sugerido)

1. **Esta semana:** bloquear el botón mientras guarda (FIN-01). Control de duplicados en facturas, pagos de facturas y cobros de médicos (FIN-03, FIN-12). Sacar "Cuenta corriente" como medio de pago (FIN-04). Validar el nombre del médico en Caja (FIN-05). Limpiar caracteres nulos y destrabar la cola (FIN-02).
2. **Próximas dos semanas:** arqueo con `ts` y aviso de cargas retroactivas (FIN-07). E-cheq por fecha de cobro (FIN-08). Cotización editable y Excel con moneda (FIN-09). Arreglos de sueldos (FIN-10). Costos con fecha real y costo 0 marcado (FIN-13). `okChico` y coma de miles (FIN-16).
3. **Con decisión de directores y contador:** IVA de insumos y tiempo excedido en plástica (FIN-06). Renglón mensual de IVA y Devoto (FIN-15). Notas de crédito y facturas en U$S (FIN-14). Cierre semanal de liquidaciones (FIN-11). Resultado mensual conciliado (FIN-22).
4. **En producción (solo lectura):** buscar `pago` con `medio="Cuenta corriente"`, facturas con mismo proveedor y número, pagos de facturas anuladas, `mcobro` con `usd>0` y `tc=0`, `mcobro` duplicados (mismo médico, fecha y monto) y cuentas de médicos con saldo negativo y nombre parecido a otra.

## Puntaje propuesto para la dimensión "lógica contable y financiera": **60 / 100**

- **A favor (+):** fórmulas centrales correctas y probadas (módulos, IVA parcial, salto, tiempo excedido, semanas, vencidos, saldos por cuenta). Bug de miles corregido. Separación de monedas. Datos inmutables con anulación y motivo. Reintentos idempotentes. Trazabilidad (quién y cuándo) en todo.
- **En contra (−):** sin protección contra doble registro (comprobado en 2 pantallas). Sin control de duplicados en facturas ni cobros. Deuda con proveedores distorsionable (Cuenta corriente, pagos de más, anulaciones, sin NC). Saldo bancario no conciliable con e-cheq. IVA pendiente de definición con impacto directo. Sin cierre de períodos ni vista de resultado.

## Pedidos de revisión cruzada

- **Backend / seguridad:**
  - FIN-02 (`/api/write` sin limpieza ni validación de contenido; un 5xx traba la cola). Riesgo derivado: si un lote de la cola incluye una operación inválida (400), el server hace ROLLBACK de todo y `shim.js` descarta `pend[0]`, que puede ser un registro válido (server.js:276-277, shim.js:70; inferido, no ejecutado). Un lote > 2 MB da 413 y también traba la cola.
  - El server no valida montos (negativos, NaN→null) ni tipos: cualquier cliente con la clave común puede escribir cualquier saldo.
- **UX / tester:** FIN-01 (el botón no muestra "Guardando…"), FIN-05 (sugerencias de nombre en Caja), FIN-12 (estado "cobrada" en Plástica de hoy), FIN-10 (campo de sobre oculto con valor).
- **Datos / backup (PR #38):** ninguno de estos hallazgos borra datos, pero FIN-02 puede dejar registros solo en el navegador, y el backup de la base no los incluye.
- **Producto / dirección:** FIN-06, FIN-15, FIN-19 y FIN-22 necesitan decisiones de Juan, de los directores y del contador.
