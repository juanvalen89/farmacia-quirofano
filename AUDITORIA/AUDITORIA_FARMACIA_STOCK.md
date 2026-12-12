# Auditoría de Farmacia y Stock — Agente 5 (stock)

Fecha: 2026-12-12 · Repo auditado: `/home/user/farmacia-quirofano` (main, commit 297cc43) · Entorno: server local en el puerto 4005, base `audit_stock`, datos sintéticos.

## Resumen para directores

- La cuenta básica del stock **está bien hecha**: el stock no se guarda en ningún lado, se rehace cada vez a partir del Excel del 26/11 más cirugías, ingresos y ajustes. En una secuencia completa de 9 pasos (ingreso, compra recibida, cirugía, canasto entregado, consumo, cierre con devolución, corrección, rotura, conteo), **los 36 números controlados dieron exactamente lo esperado**, y también la valorización total ($ 42.781.117,12).
- Los problemas aparecen cuando **dos personas tocan la misma cirugía**: si dos celulares cierran la misma cirugía, gana el último sin aviso y se "pierden" ampollas que en realidad volvieron. Si alguien guarda "lo usado" después de que farmacia cerró, la cirugía se reabre sola y descuenta todo lo entregado.
- **Lotes y vencimientos no se controlan de verdad**: la app guarda el lote al ingresar, pero nunca lo descuenta. Puede avisar "lote VENCIDO" de algo que ya se usó hace meses, y no avisa nada si se usa un producto vencido. No hay forma de saber qué lote recibió cada paciente (trazabilidad ANMAT).
- **Riesgo de error por mil en cantidades**: si alguien escribe "1.000" agujas, la app suma 1. Lo mismo en un conteo: el stock quedaría en 1.
- El **costo** de lo que se compra con orden de compra no se actualiza con la factura real: queda el precio con que se armó la orden (para siempre, si siempre se compra con orden), y eso afecta lo que se cobra a los médicos por insumos.
- El **libro de psicotrópicos** de la app sirve como borrador, no como libro oficial: anular una cirugía borra la línea, acepta media ampolla de fentanilo y una circulante puede "acomodar" el saldo con un conteo.
- Prioridad sugerida: bloquear cierres pisados y la reapertura de cirugías cerradas (STK-01, STK-02), arreglar la lectura de "1.000" (STK-03), y armar stock por lote con aviso de vencido (STK-04).

## Alcance y método

1. **Lectura de código** de `public/app.html` (funciones citadas con línea), `server.js` (endpoint `/api/write`) y `public/shim.js` (cola sin conexión).
2. **Simulación ejecutada** en mi server local (`/home/user/audit/env/start.sh stock 4005`) con Playwright + Chromium, un celular de 390×844 por usuario (Johana y Brenda, circulantes). En vez de armar registros a mano, **llamé a los handlers reales de la app** (`A.ingsave`, `A.ocrec`, `A.cxsave`, `A.cxcons`, `A.cierreok`, `A.corrok`, `A.ajsave`, `A.anular`) con los formularios de la app abiertos y completados con `page.fill`, y leí el resultado de `compute()` (`C.st`, `C.pr`, `C.lots`) y de `stockAl()`. Para la concurrencia usé dos contextos de navegador y `context.setOffline(true)`.
3. Scripts y salidas: `/home/user/audit/work/stock/` (`lib.js`, `sim1.js`…`sim5.js`, `sim1.json`, `sim2.json`, `sim3.json`). Productos usados (del catálogo embebido): 321 Propofol (Excel: 137 u a $ 2.479,33), 291 Fentanilo (43 u a $ 644), 257 Adrenalina (154 u a $ 696,80), 12 Aguja 21 G (411 u a $ 22), 256 Adenosina (7 u), 10 Aguja 18 G.
4. Pacientes y médicos ficticios ("Paciente Prueba 001…013", "Dr. Prueba A…E"). Ninguna llamada a producción.

### Cómo calcula el stock la app (lo que encontré)

- `compute()` (app.html:370-389): arranca de `p.s0` (stock del Excel embebido en `PROD_RAW`, l.185 y l.272-273), ordena **todos** los registros por `ts` y aplica: cirugía/canasto `−cxSale(m)`, ingreso `+cant`, ajuste `+delta`. Ignora lo anulado. **Nada se guarda: se recalcula siempre.**
- `cxSale()` (l.360-365): sin entrega sale lo usado; con entrega, abierta sale `max(entregado, usado)`; cerrada sale `max(entregado − volvió, usado)`. Canasto compartido: `entregado − volvió(si cerrado) − asignado a cirugías`, nunca menos de 0. **La regla pedida ("el máximo entre entregado−volvió y lo usado") está implementada tal cual** y lo comprobé.
- Costo vigente (l.380): el del último ingreso con precio (por `ts`). Ingreso manual: precio con IVA ÷ (1+IVA). Recepción de OC: el precio de la línea de la OC, que ya es sin IVA.
- Valorización en Stock (l.726): `Σ max(0, stock) × costo vigente`. "Stock para el balance" (`stockAl`, l.908-917): rehace el stock a una fecha y valoriza a última compra y a precio de reposición (`t:"repo"`).
- No hay depósitos: el `t:"transf"` es un pase entre cuentas de caja (l.2070, 2248), no de mercadería.

### Tabla 1 — Secuencia completa: stock y costo esperado vs. lo que muestra la app (sim1.js, ejecutado)

| Paso | Producto | Stock esperado | Stock app | Costo esperado (sin IVA) | Costo app | ¿Coincide? |
|---|---|---|---|---|---|---|
| 0 Inicial (Excel 26/11) | Propofol | 137 | 137 | 2.479,33 | 2.479,33 | Sí |
| 1 Ingreso manual 20 u a $ 3.025 con IVA | Propofol | 157 | 157 | 2.500 | 2.500 | Sí |
| 2 Recepción OC 10 u (lote L2) | Propofol | 167 | 167 | 2.500 | 2.500 | Sí |
| 3 Cirugía directa, usa 3 | Propofol | 164 | 164 | 2.500 | 2.500 | Sí |
| 4 Canasto entregado: 5 propofol + 4 fentanilo | Propofol / Fentanilo | 159 / 39 | 159 / 39 | — | — | Sí |
| 5 Consumo: 2 propofol, 1 fenta, 1 adrenalina no entregada | Propofol / Fenta / Adrenalina | 159 / 39 / 153 | 159 / 39 / 153 | — | — | Sí |
| 6 Cierre: vuelven 3 propofol y 2 fenta | Propofol / Fenta | 162 / 41 | 162 / 41 | — | — | Sí (cxDif: fenta "Falta 1", adrenalina "Sobra 1") |
| 7 Corrección: volvieron 3 fenta | Fentanilo | 42 | 42 | 644 | 644 | Sí |
| 8 Rotura 1 propofol | Propofol | 161 | 161 | 2.500 | 2.500 | Sí |
| 9 Conteo: hay 150 propofol | Propofol | 150 | 150 | 2.500 | 2.500 | Sí |
| Valorización total (Stock y Balance al día) | 362 productos | $ 42.781.117,12 | $ 42.781.117,12 (Stock) y $ 42.781.117,12 (Balance) | | | Sí |

Agujas 21 G sin movimientos en esta secuencia: 411 / 411. Las 36 comparaciones producto-paso dieron "OK" (salida completa en `sim1.json`).

### Tabla 2 — Casos borde (sim2.js, sim3.js, sim4.js, sim5.js, ejecutados)

| Caso | Esperado | Lo que hizo la app | Hallazgo |
|---|---|---|---|
| Cirugía con 100 fentanilos habiendo 42 | Aviso o bloqueo | Guardó sin aviso ("El stock ya se descontó"); stock −58; valorización del producto $ 0 | STK-07 |
| Ingreso de Adenosina con vencimiento 15/01/2026 (ya vencido) | Aviso al ingresar | "Ingreso guardado." sin aviso | STK-04 |
| Cirugía que usa ese producto vencido | Aviso o bloqueo | "Cirugía guardada" sin aviso | STK-04 |
| Se consume todo y entra un lote nuevo que vence 31/05/2028 | Sin alerta de vencido | Ficha: "Hay un lote VENCIDO el 15/01/26"; "vencen en 60 días" sigue contando el lote viejo con 10 u | STK-04 |
| Mismo lote "L1" ingresado con vencimiento 30/06/2027 y después 31/12/2026 | Aviso de inconsistencia | Aceptó ambos sin aviso | STK-04 |
| Ingreso de 50 agujas, cirugía que usa 455, se anula el ingreso | Aviso: ya se consumió | "Registro anulado."; stock pasa de 6 a **−44** | STK-08 |
| Ingreso de cantidad "1.000" | +1.000 | **+1** | STK-03 |
| Cirugía con 0,5 fentanilo y 1,25 propofol | Según regla de la clínica | Acepta fracciones; libro de psicotrópicos muestra −0,5 | STK-12 |
| Dos celulares sin señal cierran la misma cirugía (Johana: volvieron 3; Brenda: 0) | Detectar el conflicto | Gana Brenda sin aviso: stock 147,75 en vez de 150,75; "Falta 3" falso | STK-01 |
| Brenda guarda "lo usado" después de que Johana cerró | Rechazo | La cirugía vuelve a "Falta cerrar", descuenta las 6 entregadas (stock 145,75 → 141,75); al volver a cerrar se pierde la devolución original de 4 | STK-02 |
| Doble toque en "Guardar cirugía" y en "Registrar recepción" | Un solo registro | Un solo registro (correcto) | — (bien) |
| OC de 10 u, se reciben 100 | Aviso | Acepta; OC "Recibida completa" | STK-11 |
| Conteo sin señal: se cuentan 100 mientras otro celular carga una cirugía de 5 | Stock 100 | Stock **95** | STK-10 |
| Factura de la OC a $ 30 sin IVA (OC a $ 22) | Costo 30 o aviso | Costo sigue en 22 y además figura "actualizado hoy"; el control de factura sí marca "$ 968 de más" | STK-05 |
| Ingreso a las 22:30 del 30/11 (hora argentina) | En el balance al 30/11 | Aparece recién al 01/12 (154 al 30/11, 184 al 01/12) | STK-13 |

## Cobertura

**Auditado y ejecutado:** cálculo de stock, ingreso manual, recepción de OC (lote, vencimiento, precio), consumo directo, canasto entregado/usado/devuelto, corrección posterior, ajustes (rotura, conteo), anulación, stock negativo, vencidos y lotes, cantidades con decimales y separador de miles, valorización en Stock y en Balance, doble toque, dos celulares sin conexión, conteo con datos viejos, libro de psicotrópicos (saldo, anulación, ajuste).

**Auditado solo leyendo código:** canasto compartido (`cxc`, `compok`) y su reparto con 4 decimales, kits (`A.kit`, l.1591; los kits base son un único producto "Equipo …"), stock mínimo y faltante automático (`autoFalt`, l.408-436), conteo del día (`conteoHoy`, l.1316), control de stock (`vControl`, l.1370), cambios de IVA por producto, permisos de anulación.

**No auditado:** facturación a médicos (excedentes y módulos: agente de liquidaciones), seguridad del servidor y permisos solo en el cliente (agente de seguridad), backup (PR #38), la UI en pantallas grandes. No tuve un farmacéutico ni la normativa ANMAT completa a mano: las referencias regulatorias son recomendaciones a validar.

## Hallazgos (ordenados por gravedad)

### STK-01 — Dos celulares cierran la misma cirugía: el último pisa la devolución sin aviso
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Cirugías › Cierre con devolución |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | El cierre guarda `{estado:"cerrada", dev, cierre}` con una operación `update` que en el servidor mezcla campos (`docs.data || EXCLUDED.data`). Si dos celulares cierran la misma cirugía (sin señal, o casi al mismo tiempo antes del refresco de 5 s), la segunda devolución reemplaza a la primera. No queda registro visible de la primera (no se guarda en `corr`), no hay aviso de conflicto. |
| Evidencia | `sim3.js` K1: entrega 5 propofol, usado 2. Johana (sin señal) cierra con "volvieron 3"; Brenda (sin señal) cierra con "volvieron 0". Al volver la señal: `estado:"cerrada", dev:[], cierrePor:"Brenda", corr:null`, stock 147,75 (debería 150,75), cxDif "Falta 3". `doc_history` del servidor tiene las dos escrituras (Johana `[[321,3]]`, después Brenda `[]`), pero la app no las muestra. |
| Archivo y ubicación | public/app.html:1630-1634 (`cierreok`, solo valida `m.estado==="consumo"` con lo que ve el celular); server.js:281-283; public/shim.js:71-78 |
| Pasos para reproducir | 1) Entregar canasto y cargar lo usado. 2) Abrir la app en dos celulares, cortar la señal en ambos. 3) Cerrar en los dos con devoluciones distintas. 4) Volver la señal. |
| Resultado esperado | El segundo cierre se rechaza o queda como conflicto a revisar, mostrando las dos versiones. |
| Resultado observado | Queda la del último en enviar; 3 ampollas de propofol figuran como faltante que no existe. |
| Impacto operativo | Diferencias falsas en Control de stock; si es fentanilo, un faltante falso de estupefaciente. Desconfianza en el control. |
| Impacto económico | Stock subvaluado y "faltante sin explicar" inflado; con medicación cara (Remifentanilo $ 14.430) cada error vale miles. |
| Solución propuesta | Cierre con control de versión: guardar `cierre` solo si el servidor todavía tiene `estado:"consumo"` (nuevo op `update` condicional en `/api/write`, p. ej. `WHERE data->>'estado'='consumo'`, y si no, devolver conflicto). En el cliente, si al sincronizar llega un cierre distinto, guardar el pisado en `corr` y avisar. |
| Complejidad | Media (6-10 h) |
| Verificación de la corrección | Repetir `sim3.js` K1: el segundo cierre debe quedar rechazado o como conflicto visible; stock 150,75. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-02 — Guardar "lo usado" después del cierre reabre la cirugía y descuenta todo lo entregado
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Cirugías › Paso 2 (cargar lo usado) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | `cxsave` en el paso "cons" hace `updDoc(..., {estado:"consumo", ...})` sin comprobar que la cirugía siga sin cerrar. El formulario queda guardado en el celular (`fq_cx` en localStorage), así que puede guardarse horas después, con o sin señal. Al volver a "consumo", `cxSale` toma `max(entregado, usado)` y descuenta todo lo entregado; la devolución queda guardada pero ignorada; aparece de nuevo "Falta cerrar" y el segundo cierre propone otro valor y pisa el primero. |
| Evidencia | `sim3.js` K2: entrega 6 propofol, usado 2. Brenda abre "cargar lo usado"; Johana cierra con "volvieron 4" (stock 145,75). Brenda guarda (usado 3): `estado:"consumo"`, `sale:{321:6}`, stock **141,75**. Segundo cierre: el casillero propone 3, `dev` queda `[[321,3]]`: la devolución real de 4 se perdió sin registro de corrección. |
| Archivo y ubicación | public/app.html:1656-1658 (`cxsave` paso cons), 1598-1599 (`cxcons`), 292 y 1558 (`fq_cx` persistente), 363-364 (`cxSale`) |
| Pasos para reproducir | Ver evidencia; también: abrir "cargar lo usado", dejar el celular, que farmacia cierre, y guardar. |
| Resultado esperado | "Esta cirugía ya fue cerrada por X. Pedile a farmacia una corrección." Sin cambios. |
| Resultado observado | La cirugía se reabre, el stock baja 4 de golpe y se puede cerrar dos veces. |
| Impacto operativo | Doble cierre, diferencias que van y vienen, devoluciones perdidas; también cambia lo facturado al médico (se recalculan `inc/exc/fac`). |
| Impacto económico | Stock y cobros al médico alterados sin rastro. |
| Solución propuesta | En `cxsave` paso "cons": releer el registro y abortar si `estado!=="entregada"&&estado!=="consumo"` o si ya tiene `cierre`; del lado del servidor, update condicional (igual que STK-01). Borrar `fq_cx` cuando la cirugía se cierra. |
| Complejidad | Baja en el cliente (2 h) + Media en el servidor (compartida con STK-01) |
| Verificación de la corrección | Repetir `sim3.js` K2: tras el cierre de Johana el guardado de Brenda debe rechazarse; stock 145,75 se mantiene. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-03 — "1.000" en una cantidad se guarda como 1 (error por mil en ingresos, recepciones y conteos)
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Ingreso, recepción de OC, ajustes, conteo, cirugía |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | Las cantidades usan `pf()`, que reemplaza la coma por punto y hace `parseFloat`: "1.000" = 1, "1.500" = 1,5. La auditoría previa arregló esto solo para montos de plata (`pm()`), no para cantidades. En Argentina se escribe el punto de miles. En un **conteo**, "1.000" pone el stock en 1 y registra un faltante de 999. |
| Evidencia | `sim2.js` caso F: ingreso de agujas con cantidad "1.000": stock de −44 a −43 (sumó **1**). Código: `function pf(v){const n=parseFloat(String(v).replace(",","."));...}` (l.1545); comentario l.1546-1547 "Solo para plata: cantidades siguen con pf()". |
| Archivo y ubicación | public/app.html:1545 (`pf`); usos en 1678, 1686, 1714, 1849, 1609, 1620, 1626, 1632 |
| Pasos para reproducir | Más › Ingreso de mercadería › cantidad "1.000" › Guardar. |
| Resultado esperado | 1.000 unidades, o un aviso "¿1.000 o 1?". |
| Resultado observado | 1 unidad, sin aviso. |
| Impacto operativo | Stock de descartables de alto volumen (agujas, gasas, jeringas) mal por miles; pedidos automáticos disparados por error. |
| Impacto económico | Faltantes falsos o compras innecesarias; en conteo, un ajuste de −999 unidades valorizado como pérdida. |
| Solución propuesta | Función `pq()` para cantidades: aceptar coma decimal y rechazar o pedir confirmación ante "\d{1,3}(\.\d{3})+" ; además, tope de sentido común (p. ej. más de 10× el stock o el pedido → confirmar). |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir `sim2.js` F: "1.000" suma 1.000 o pide confirmación; "2,5" sigue siendo 2,5. |
| Estado vs auditoría previa / PR abierto | Nuevo (la previa corrigió solo montos) |

### STK-04 — Lotes y vencimientos: no hay stock por lote, ni FEFO, ni aviso al usar o ingresar algo vencido
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Vencimientos, ficha de producto, ingreso |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | El lote y vencimiento solo se guardan en el registro de ingreso (`C.lots` = lista de ingresos con vencimiento). Nunca se descuenta un lote al consumir: no hay stock por lote ni regla FEFO. `vencProd` toma el vencimiento más viejo de **todos los ingresos de la historia** si hay algo de stock; `vencen()` lista ingresos con su cantidad ingresada, no la remanente. Ni el ingreso ni la cirugía avisan si el producto está vencido. Se acepta el mismo lote con dos vencimientos distintos. Lote y vencimiento son opcionales, y el stock inicial del Excel no tiene lote. |
| Evidencia | `sim2.js` B: ingreso de Adenosina vencida el 15/01/2026 → "Ingreso guardado."; cirugía que la usa → "Cirugía guardada". Se consume todo y entra un lote nuevo que vence 31/05/2028: ficha "Hay un lote VENCIDO el 15/01/26", `vencen(60)` = `[ADV-1, 2026-01-15, 10]`. Caso C: lote L1 con 2027-06-30 y 2026-12-31 aceptados sin aviso. |
| Archivo y ubicación | public/app.html:380 (`lots`), 437 (`vencProd`), 443-447 (`vencen`), 981-984 (`vVenc`), 1429 (banner), 1677-1684 (`ingsave`), 1849-1851 (`ocrec`) |
| Pasos para reproducir | Ver evidencia. |
| Resultado esperado | Stock por lote; al consumir, descontar el que vence primero (o el elegido/escaneado); alertas solo sobre lo que queda; bloqueo o aviso fuerte al ingresar o usar algo vencido. |
| Resultado observado | Alertas falsas de vencido (fatiga de alertas) y ninguna alerta real al usar un vencido. |
| Impacto operativo | Riesgo clínico de administrar medicación vencida; el equipo aprende a ignorar el aviso. |
| Impacto económico | Bajas por vencimiento no anticipadas; imposibilidad de reclamar cambios al proveedor a tiempo. |
| Solución propuesta | Modelo mínimo: `lotes[prod]=[{lote,venc,cant}]` calculado en `compute()`; consumo descuenta FEFO (o el lote indicado en la cirugía); ajustes por vencimiento descuentan ese lote; vencimiento obligatorio para medicación y suturas; aviso/bloqueo al ingresar con venc < hoy y al usar un producto cuyo lote FEFO esté vencido; validar lote repetido con otro vencimiento. Cargar lote y vencimiento del stock inicial en el próximo conteo. |
| Complejidad | Media-Alta (16-24 h) |
| Verificación de la corrección | Repetir `sim2.js` B y C: sin alerta tras consumir el lote vencido; aviso al ingresar/usar vencidos; aviso de lote duplicado. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-05 — El costo de lo comprado con orden de compra queda en el precio estimado de la orden, no en el de la factura
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Compras › Recepción de OC, costos |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | Al armar la OC, cada línea toma `C.pr` (el costo vigente). Al recibirla, el ingreso guarda ese mismo precio y `compute()` lo toma como "última compra" y además marca la fecha de hoy en `prF`. La factura (`t:"fac"`) no toca el costo. Resultado: un producto que siempre se compra por OC queda con el costo del Excel para siempre, y `prViejo()` (aviso de costo viejo en la liquidación) lo considera actualizado. |
| Evidencia | `sim5.js`: aguja 18 G con costo 22. OC de 100 a 22, recepción, factura de $ 3.630 (= $ 30 sin IVA c/u). Resultado: `pr:22, prF:"2026-12-12", viejo:false`; el control de factura sí dice "Factura $ 968 de más". |
| Archivo y ubicación | public/app.html:1838 (línea de OC con `C.pr`), 1851 (`ocrec` guarda `precio:x.l[2]`), 380 (`compute`), 254 (`prViejo`), 770 (`facControl`) |
| Pasos para reproducir | Armar OC, recibirla, cargar la factura con otro precio, mirar el costo en Stock. |
| Resultado esperado | Al recibir (o al cargar la factura) se pide/actualiza el precio real; si difiere de la OC, aviso. |
| Resultado observado | Costo congelado y con fecha "nueva". |
| Impacto operativo | Valorización de stock y reportes de costo desactualizados con apariencia de actualizados. |
| Impacto económico | Los insumos fuera del módulo se cobran "al costo + 26 %" (l.249-251): con inflación, se cobra por debajo del costo real. En el ejemplo, 36 % menos. |
| Solución propuesta | En la recepción, campo "precio unitario de la factura" precargado con el de la OC; o que al cargar una factura asociada se reparta el precio por línea y se genere el costo. No actualizar `prF` cuando el precio sale de la OC sin confirmar. |
| Complejidad | Media (6-8 h) |
| Verificación de la corrección | Repetir `sim5.js`: costo 30 tras la factura (o tras indicarlo en la recepción); `prViejo` coherente. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-06 — No hay trazabilidad producto → lote → paciente (ANMAT)
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Cirugías, ingreso |
| Tipo | Funcionalidad pendiente |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | La cirugía guarda `items:[[prod, cant, costo, abiertaSinUsar, vuelve]]`, sin lote ni número de serie. El código de barras es un código por producto (`t:"cod"`), sin lectura GS1 (GTIN, lote, vencimiento, serie). Ante un retiro de lote (alerta ANMAT o del proveedor) no se puede saber qué pacientes recibieron ese lote. El paciente solo es obligatorio si hay medicación controlada (l.1653). |
| Evidencia | Código: l.1655 (forma de `items`), l.1435 (código de barras simple), l.1720-1722 (`codsave`). No existe ningún campo de lote en la cirugía. |
| Archivo y ubicación | public/app.html:1653-1655, 1435, 1720-1722 |
| Pasos para reproducir | Cargar una cirugía: no hay dónde indicar lote. |
| Resultado esperado | Para medicamentos y productos médicos alcanzados por el Sistema Nacional de Trazabilidad (Res. MS 435/2011 y disposiciones ANMAT complementarias, p. ej. 3683/2011 para medicamentos y 2303/2014 para productos médicos), registrar lote/serie por paciente. Validar con un farmacéutico qué productos de la clínica están alcanzados (por ejemplo, lentes intraoculares si se manejan desde farmacia). |
| Resultado observado | No hay vínculo lote-paciente. |
| Impacto operativo | Retiro de lote sin forma de identificar pacientes; inspección sin respaldo. |
| Impacto económico | Riesgo de sanción y de responsabilidad profesional; no cuantificable aquí. |
| Solución propuesta | Lote por ítem de cirugía (precargado con el lote FEFO de STK-04, editable o escaneado); lector GS1 DataMatrix (AI 01/10/17/21) en ingreso y cirugía; paciente (HC) obligatorio en toda cirugía; reporte "¿quién recibió el lote X?". |
| Complejidad | Alta (24-40 h, depende de STK-04) |
| Verificación de la corrección | Cargar 2 cirugías con el lote X y obtener el listado de pacientes por lote. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-07 — Se puede consumir más de lo que hay: stock negativo sin aviso y fuera de la valorización
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Cirugías, Stock |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Ninguna carga valida contra el stock. El stock negativo se muestra como "Sin stock" y la valorización usa `max(0, stock)`: el desfasaje no se ve en plata. Puede ser legítimo (ingreso no cargado), pero hoy no se explica ni se pide revisar. |
| Evidencia | `sim2.js` A: 42 fentanilos, cirugía con 100 → "Cirugía guardada. El stock ya se descontó.", stock −58, `estado: Sin stock`, valor 0. |
| Archivo y ubicación | public/app.html:1635-1665 (`cxsave`), 398 (`estado`), 726 (`vStock`), 921 (balance excluye `q<=0`) |
| Pasos para reproducir | Ver evidencia. |
| Resultado esperado | Aviso "Vas a dejar fentanilo en −58: ¿falta cargar un ingreso?" y, para controlados, bloqueo salvo jefa/dirección; listado de negativos en Control de stock. |
| Resultado observado | Se guarda en silencio. |
| Impacto operativo | Números en negativo que restan confianza (ya visto por el tester previo: "−44"). |
| Impacto económico | Valorización sobreestimada (los negativos no restan). |
| Solución propuesta | Aviso con confirmación al guardar; bloqueo para controlados; sección "Stock negativo" en Control de stock con el monto. |
| Complejidad | Baja (3-4 h) |
| Verificación de la corrección | Repetir `sim2.js` A: aparece el aviso; el negativo figura en Control. |
| Estado vs auditoría previa / PR abierto | Ya reportado y sigue (6-tester.md: "stock negativo sin explicación") |

### STK-08 — Anular un ingreso ya consumido deja el stock negativo sin aviso
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Movimientos › Anular |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `anular` solo pide motivo y permiso (la circulante puede anular sus propios ingresos). No mira si esa mercadería ya salió ni si el ingreso pertenece a una OC con factura. |
| Evidencia | `sim2.js` D: ingreso de 50 agujas → cirugía de 455 → stock 6 → anular ingreso: "Registro anulado.", stock **−44**. |
| Archivo y ubicación | public/app.html:1886-1894 |
| Pasos para reproducir | Ver evidencia. |
| Resultado esperado | Aviso "De este ingreso ya salieron N: el stock quedará en −44. ¿Seguro?" y, si es de una OC con factura, solo jefa/administración. |
| Resultado observado | Anulación inmediata. |
| Impacto operativo | Stock negativo; la OC vuelve a "Recibida parcial" y puede re-recibirse. |
| Impacto económico | Valorización y control de facturas alterados. |
| Solución propuesta | Calcular el stock resultante antes de anular y pedir confirmación; para ingresos de OC con factura, requerir `admin` o `compra`. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir `sim2.js` D: aparece la confirmación. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-09 — No hay unidad de medida ni conversión (caja, unidad, ampolla, frasco)
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Catálogo, ingreso, OC, cirugía |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | El catálogo (`PROD_RAW`: id, rubro, nombre, costo, stock, consumo diario) no tiene unidad. La unidad está solo en el nombre y es mixta: "Guantes Examen M (cajas)", "Gasa … x 10 unid", "Tiras … (caja x 100)", "Adrenalina amp", "Sevorane (50 cc = 0,2 frasco)" en el módulo. Si llega una caja de 10 ampollas y se ingresa "1" (o se recibe una OC armada por cajas), el stock queda en 1 ampolla. El único control es el de precio (5 veces más caro que el anterior, l.1681), que se puede saltear tocando Guardar de nuevo. |
| Evidencia | Código: l.185 (estructura de `PROD_RAW`), l.273; búsqueda en el catálogo de "caja", "unid", "amp" (ver `/home/user/audit/work/stock/prods.txt`). No ejecutado con un caso de caja porque la app no tiene ninguna noción de unidad que probar. |
| Archivo y ubicación | public/app.html:185, 273, 1681, 958 |
| Pasos para reproducir | Ingresar "1" de un producto que el proveedor factura por caja de 10. |
| Resultado esperado | Unidad de stock explícita (p. ej. ampolla) y unidad de compra con factor (caja = 10). |
| Resultado observado | Sin conversión: error de 10× posible en silencio. |
| Impacto operativo | Faltantes "fantasma" o sobrantes; error de dosis de inventario de una ampolla. |
| Impacto económico | Costo unitario 10× mal (precio de caja como precio de ampolla) que se traslada al cobro de insumos al médico. |
| Solución propuesta | Agregar `u` (unidad de stock) y `uc`/`f` (unidad de compra y factor) por producto; mostrar la unidad junto a cada cantidad; la OC y la recepción por unidad de compra, convertidas al ingresar. |
| Complejidad | Media (8-12 h) |
| Verificación de la corrección | Recibir "1 caja x 10" y ver +10 ampollas y costo por ampolla = precio de caja / 10. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-10 — Un conteo hecho con datos desactualizados deja el stock mal
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Ficha de producto › Conteo de inventario |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | El conteo se guarda como ajuste `delta = contado − stock que ve el celular`. Si el celular no tiene todavía las cirugías cargadas en otro (sin señal o antes del refresco), el delta es viejo y al sincronizar el stock queda distinto de lo contado. |
| Evidencia | `sim3.js` K4: Johana sin señal cuenta 100 propofol; mientras, Brenda carga una cirugía de 5. Resultado: stock **95**, ajuste −44,75. |
| Archivo y ubicación | public/app.html:1685-1690 (`ajsave`), 1718-1719 (`cntaj` usa `sis` del momento del conteo) |
| Pasos para reproducir | Ver evidencia. |
| Resultado esperado | Stock = 100, o la app no deja contar sin estar sincronizada. |
| Resultado observado | 95. |
| Impacto operativo | El conteo, que es la herramienta para corregir el stock, lo descorrige. |
| Impacto económico | Diferencias falsas de inventario. |
| Solución propuesta | Bloquear "Conteo de inventario" si `S.stale` o hay pendientes sin enviar; guardar el conteo como valor absoluto con fecha y hora (`t:"cnt"` con `cont`) y que `compute()` fije el stock a ese valor en ese momento, aplicando después solo lo posterior. |
| Complejidad | Media (4-6 h) |
| Verificación de la corrección | Repetir K4: stock 100 o conteo bloqueado sin señal. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-11 — Se puede recibir más de lo pedido en una OC sin aviso
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Compras › Recepción |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | El casillero "Llegó" no tiene tope ni aviso. |
| Evidencia | `sim3.js` K3_sobreRecepcion: OC de 10 adrenalinas, recibidas 100 → `ocRec {257:100}`, estado "Recibida completa". |
| Archivo y ubicación | public/app.html:1847-1853, 1519 |
| Pasos para reproducir | Abrir una OC pedida, escribir 100 donde se pidieron 10, Registrar recepción. |
| Resultado esperado | Aviso "Llegó más de lo pedido (100 de 10). ¿Es correcto?". |
| Resultado observado | Se acepta. |
| Impacto operativo | Un cero de más (combinado con STK-03 o STK-09) entra al stock sin control. |
| Impacto económico | Stock inflado; la factura puede pagarse por más de lo pedido sin alerta en la recepción. |
| Solución propuesta | Confirmación si recibido > pendiente; dejarlo registrado como "excedente de OC". |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Repetir el caso: aparece la confirmación. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-12 — El libro de psicotrópicos y estupefacientes no sirve como registro oficial
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Más › Libro de psicotrópicos |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | El libro se arma al vuelo con `C.movs`: (a) por cirugía muestra solo el neto (entregó 4, volvieron 3 → "−1"), no entrega y devolución; (b) si se anula la cirugía, la línea desaparece sin dejar rastro en el libro; (c) acepta fracciones (−0,5 ampolla) sin registro de descarte; (d) la circulante puede hacer un "Conteo de inventario" de un estupefaciente y el saldo cambia sin segunda firma; (e) incluye por defecto fentanilo, remifentanilo, morfina y ketamina; midazolam y diazepam (benzodiacepinas) no están. La propia app aclara que el oficial lo firma el director médico (l.1399). |
| Evidencia | `sim4.js`: libro de fentanilo con "Paciente Prueba 003 … −100 saldo −58"; tras anular la cirugía la línea ya no figura (saldo 41,5); Johana hace conteo a 30 → línea "Conteo de inventario … −11,5 saldo 30". Línea "−0,5" de Paciente Prueba 007. |
| Archivo y ubicación | public/app.html:1388-1406 (`vLibro`), 454 (`CTRL0`), 456 (PERM: `circ` tiene `aj` y `libro`), 1685-1690 |
| Pasos para reproducir | Ver evidencia. |
| Resultado esperado | Registro correlativo e inalterable: entrega, devolución y descarte por separado; anulaciones como contra-asiento visible; ajustes de controlados solo con jefa/dirección y motivo; ampollas enteras + descarte. |
| Resultado observado | Registro reconstruible que cambia retroactivamente. |
| Impacto operativo | Si se usa para pasar al libro oficial, se pueden copiar saldos que después cambian. |
| Impacto económico | Riesgo regulatorio (Ley 17.818 estupefacientes, Ley 19.303 psicotrópicos); no cuantificable aquí. |
| Solución propuesta | Mostrar anuladas tachadas con motivo; separar entrega/devolución/descarte; bloquear ajustes y fracciones de controlados para `circ`; exportar PDF numerado por fecha; revisar con un farmacéutico la lista (benzodiacepinas). |
| Complejidad | Media (8-12 h) |
| Verificación de la corrección | Repetir `sim4.js`: la línea anulada sigue visible; la circulante no puede ajustar fentanilo. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-13 — "Stock para el balance" corta los ingresos y ajustes por fecha UTC
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Más › Stock para el balance |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `movFecha()` usa `m.fecha` (fecha local; solo la tienen las cirugías) o `m.ts.slice(0,10)`. Ingresos y ajustes no tienen `fecha`, y `ts` es UTC (3 h más). Todo lo cargado entre las 21:00 y las 24:00 del día de cierre cae en el día siguiente. |
| Evidencia | `sim2.js` H: ingreso de 30 adrenalinas con `ts 2026-12-01T01:30Z` (30/11 22:30 en Argentina): `stockAl("2026-11-30")=154`, `stockAl("2026-12-01")=184`. |
| Archivo y ubicación | public/app.html:908 (`movFecha`), 911 |
| Pasos para reproducir | Cargar un ingreso a las 22:00 del último día del mes y pedir el balance a ese día. |
| Resultado esperado | Incluido en el día local. |
| Resultado observado | Excluido. |
| Impacto operativo | Balance de cierre que no coincide con el conteo físico del cierre. |
| Impacto económico | Diferencia en el inventario contable de cierre. |
| Solución propuesta | Convertir `ts` a fecha local (`today()`-style) en `movFecha`, o guardar `fecha` local en ingresos y ajustes. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Repetir H: 184 al 30/11. |
| Estado vs auditoría previa / PR abierto | Nuevo (la previa vio "hora en UTC" en pantallas; esto es el efecto en el balance) |

### STK-14 — Catálogo y stock inicial fijos en el código
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Catálogo |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Los 362 productos, su costo y stock inicial están embebidos en `PROD_RAW`. No hay alta de producto desde la app: un insumo nuevo (o un cambio de presentación) requiere modificar el código. Registros de productos que no existen en el catálogo se ignoran en el stock (`if(st[m.prod]==null)continue`). |
| Evidencia | l.185, 272-273, 380-381. |
| Archivo y ubicación | public/app.html:185, 272-273, 379-381 |
| Pasos para reproducir | Intentar cargar un producto nuevo: no hay opción. |
| Resultado esperado | Alta y baja de productos con unidad, rubro, IVA y controlado. |
| Resultado observado | Solo por programación. |
| Impacto operativo | Se usan productos "parecidos" para cargar lo nuevo, ensuciando stock y costos. |
| Impacto económico | Costos y cobros erróneos por producto equivocado. |
| Solución propuesta | Registro `t:"prod"` (alta/edición) que `compute()` sume al catálogo base. |
| Complejidad | Media (6-8 h) |
| Verificación de la corrección | Dar de alta un producto, ingresarlo y consumirlo. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-15 — Cambiar el IVA de un producto recalcula el costo de todas sus compras pasadas
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Costos |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `compute()` primero toma el último IVA cargado (`iva0`) y con ese divide todos los ingresos manuales. Si un producto pasa de 21 % a 10,5 %, cambia hacia atrás el costo de compras viejas. Inferido del código, no ejecutado. |
| Evidencia | l.376 (`iva0` = último), l.380. `stockAl` usa `ivaDe` actual (l.914). |
| Archivo y ubicación | public/app.html:376, 380, 914 |
| Pasos para reproducir | Ingreso manual con IVA 21 %, luego cambiar el IVA del producto. |
| Resultado esperado | Cada ingreso se convierte con el IVA vigente a su fecha (o se guarda el precio sin IVA en el ingreso). |
| Resultado observado | (Por código) se recalcula todo. |
| Impacto operativo | Bajo. |
| Impacto económico | Pequeñas diferencias de valorización histórica. |
| Solución propuesta | Guardar `precioSinIva` en cada ingreso al momento de cargarlo. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Cambiar el IVA y ver que el costo de ingresos anteriores no cambia. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-16 — Valorización solo a "última compra", sin depósitos ni transferencias
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Stock, Balance |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | Todo el stock (incluido el del Excel) se valoriza al precio de la última compra; no hay costo promedio ponderado ni FIFO. El balance agrega precio de reposición (bien), pero no hay depósitos (quirófano, farmacia, carro de paro) ni transferencias de mercadería: el conteo pide "si está en más de un depósito, sumá todo" (l.1331). El ajuste "Devolución a stock" suma sin vincularse a la cirugía, y puede duplicar una devolución ya cargada en el cierre. |
| Evidencia | l.380, 726, 909-917, 1331, 1689. |
| Archivo y ubicación | public/app.html:380, 726, 909-917, 1331, 1438, 1689 |
| Pasos para reproducir | — |
| Resultado esperado | Criterio de valuación definido con el contador; depósitos si el carro de paro o el quirófano guardan stock propio. |
| Resultado observado | Un único depósito, última compra. |
| Impacto operativo | Bajo hoy; crece si se agregan sedes o carros. |
| Impacto económico | Valorización contable discutible frente al contador. |
| Solución propuesta | Acordar criterio con el contador (reposición ya está); opcional PPP; "Devolución a stock" con referencia obligatoria a la cirugía. |
| Complejidad | Media (8 h) |
| Verificación de la corrección | Revisión con el contador. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### STK-17 — Lo que está bien (para no romperlo)
| Campo | Valor |
|---|---|
| Agente | 5 – Farmacia y stock |
| Módulo | Cálculo de stock |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | El stock se recalcula de los movimientos (no hay un saldo que pueda desincronizarse); la regla `max(entregado − volvió, usado)` está bien; la corrección posterior guarda el antes/después con motivo; nada se borra (se anula con motivo); el doble toque en "Guardar cirugía" y "Registrar recepción" no duplica; el balance a fecha y el precio de reposición existen. |
| Evidencia | Tabla 1 (36/36 OK) y `sim3.js` K3 (1 cirugía y 1 ingreso tras doble toque). |
| Archivo y ubicación | public/app.html:370-389, 360-368, 1623-1629 |
| Pasos para reproducir | `node sim1.js` |
| Resultado esperado | Igual. |
| Resultado observado | Igual. |
| Impacto operativo | — |
| Impacto económico | — |
| Solución propuesta | Agregar `sim1.js` como prueba automática para que futuros cambios no rompan estas reglas. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | La prueba corre en CI. |
| Estado vs auditoría previa / PR abierto | — |

## Recomendaciones (orden sugerido)

1. **Esta semana:** STK-02 (no dejar guardar "lo usado" en una cirugía cerrada) y STK-03 (cantidades "1.000"). Son cambios chicos con mucho impacto.
2. **Este mes:** STK-01 (cierre con control de versión en el servidor; sirve también para STK-02), STK-07/08/11 (avisos de negativo, anulación y sobre-recepción), STK-10 (conteo solo sincronizado), STK-13 (fecha local en balance), STK-05 (precio real al recibir).
3. **Próximo trimestre:** STK-04 + STK-06 (stock por lote, FEFO, vencidos, lote por paciente, lector GS1), STK-09 (unidades), STK-14 (alta de productos), STK-12 (libro de controlados, con farmacéutico).
4. Convertir `sim1.js`–`sim3.js` en pruebas automáticas.

## Puntaje propuesto para la dimensión Farmacia y Stock

**52 / 100.**
- Cálculo de stock y valorización en el flujo normal: correcto y comprobado (36/36), diseño sano (recalculado desde movimientos, nada se borra): **+**.
- Concurrencia: dos errores comprobados que alteran stock y devoluciones sin rastro visible (STK-01, STK-02): **−**.
- Lotes, vencimientos y trazabilidad prácticamente inexistentes como control (STK-04, STK-06): **−−**.
- Validaciones de entrada débiles (miles, negativos, sobre-recepción, unidades): **−**.
- Costeo: la compra por OC congela el costo (STK-05): **−**.

## Pedidos de revisión cruzada

- **Liquidaciones / cobros a médicos:** STK-05 (el costo congelado afecta "insumos al costo + 26 %") y STK-02 (al reabrir, `cxsave` recalcula `inc/exc/fac` de la cirugía).
- **Seguridad / servidor:** STK-01 y STK-02 necesitan un `update` condicional en `/api/write` (server.js:281-283); hoy cualquier `update` pisa campos sin control de versión. Los permisos de anulación y de ajuste de controlados son solo del cliente (l.456, 1889).
- **Offline / sincronización:** STK-01 y STK-10 (cola de `shim.js` sin detección de conflictos).
- **Legal / regulatorio:** STK-06 y STK-12 (trazabilidad ANMAT y libro de estupefacientes y psicotrópicos), validar con un farmacéutico.
- **UX:** el cierre con casilleros precargados (ya reportado como K9 en la auditoría previa) contribuye a STK-02 (el segundo cierre propone un valor que pisa la devolución real).
