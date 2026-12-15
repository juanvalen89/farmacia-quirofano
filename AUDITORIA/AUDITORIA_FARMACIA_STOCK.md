# Auditoría 2 de Farmacia y Stock — Agente 5

Fecha: 2026-12-14 · Repo: `/home/user/farmacia-quirofano`, rama `claude/auditoria-2` · Entorno: copia local en el puerto 4105, bases `a2_stk`, `a2_stk_u` y `a2_stk_val` (creadas y borradas por mí), solo datos sintéticos. Ningún pedido a producción ni a sistemas externos. No se modificó código.

## Resumen para directores

- **La cuenta del stock sigue siendo correcta.** Repetí una secuencia completa de 14 pasos (ingreso con y sin precio, "1.000" agujas, orden de compra recibida en dos partes, cirugía, canasto, consumo, cierre con devolución, corrección, rotura, conteo y anulación). Llevé el stock esperado aparte y lo comparé unidad por unidad: **las 60 comparaciones coincidieron**.
- **Se corrigieron dos errores importantes de la auditoría anterior.** Si dos celulares cierran la misma cirugía, el segundo ya no pisa al primero: el servidor lo rechaza y avisa. Y "1.000" en una cantidad ahora son mil (antes era 1).
- **Sigue abierto el error de la cirugía que se reabre.** Si alguien tiene abierta la pantalla "cargar lo usado" y la guarda después de que farmacia cerró, la cirugía vuelve a "Falta cerrar" y descuenta todo el canasto. En la prueba el stock bajó 4 ampollas de golpe.
- **Lotes y vencimientos siguen sin control real.** La app guarda el lote al ingresar, pero no descuenta por lote, no avisa si se ingresa o se usa algo vencido, y no permite saber qué lote recibió cada paciente.
- **Error nuevo en el informe para el balance.** "Stock para el balance" y la pantalla Stock dan valores distintos para la misma fecha cuando hay una recepción "sin precio". En la prueba, un mismo producto figuró a $ 3.000 en Stock y a $ 8.263,64 en el balance.
- **Los permisos del servidor todavía no protegen el stock.** Con la clave común apagada, el perfil "Otra circulante" (que solo carga consumo) pudo, saltando la pantalla, bajar 20 fentanilos por "conteo", ingresar mercadería y sacar el fentanilo del libro de psicotrópicos.
- **Un control nuevo del servidor está mal armado para los ajustes.** Si se activa el modo estricto ("rechazar"), el servidor rechaza todas las roturas, bajas y conteos que carga la app. Hoy está en modo "registrar" y no frena nada, pero anota cada ajuste como si fuera un error.
- **El costo por orden de compra mejoró a medias.** Ahora se puede escribir el precio de la factura al recibir. Si se deja vacío, el costo no cambia (bien), pero nadie queda avisado de que falta ese precio, y cargar la factura después no lo actualiza.
- **El libro de psicotrópicos sigue siendo un borrador.** Anular una cirugía borra la línea sin dejar rastro, y una línea ya "pasada al libro" puede cambiar de cantidad después.
- **Siguen faltando piezas de una farmacia quirúrgica real:** alta de productos desde la app, unidades (caja y ampolla), depósitos, aviso de stock negativo, conteo ciego.
- **Nota propuesta para farmacia y stock: 5,5 sobre 10** (la anterior equivalía a 5,2). El cálculo es confiable; los controles alrededor todavía no.

## Alcance y método

1. **Lectura de código** de `public/app.html` (funciones citadas con línea), `server.js` (`/api/write`), `permisos.js`, `validar.js` y `public/shim.js`.
2. **Simulaciones ejecutadas** con Playwright y Chromium, un celular de 390×844 por usuario. Llamé a los manejadores reales de la app (`A.ingsave`, `A.pedadd`, `A.ocnew`, `A.ocped`, `A.ocrec`, `A.cxsave`, `A.cierreok`, `A.corrok`, `A.ajsave`, `A.anular`, `A.compok`, `A.ccok`, `A.kitok`, `A.provsave`) con los formularios completados, y usé clics reales para el doble toque. Para dos celulares usé dos navegadores separados y corte de conexión.
3. **Dos modos de acceso**: clave común (sim1 a sim4 y sim6) y usuarios personales con la clave común apagada (sim5: circulante de farmacia, otra circulante, jefa, administración, director de solo lectura).
4. **Dos modos de validación del servidor**: "registrar" (por defecto) y "rechazar".
5. Productos sintéticos de prueba tomados del catálogo: 321 Propofol (137 u a $ 2.479,33), 291 Fentanilo (43 u a $ 644), 257 Adrenalina (154 u a $ 696,80), 12 Aguja 21 G (411 u a $ 22), 10 Aguja 18 G, 256 Adenosina, 325 Remifentanilo. Pacientes "Paciente Prueba 001…071", médicos "Dr. Prueba A" y "Dra. Ficticia Dos".

Scripts en `AUDITORIA/scripts/stock/` (`lib.js`, `sim1.js` a `sim6.js`, `historia.js`, `t0.js`). Salidas en `AUDITORIA/evidencias/stock/`.

### Cobertura real

**Probado con ejecución:** ingreso manual (con precio, sin precio "estimado", con lote y vencimiento, vencido, lote repetido), lista de compras, orden de compra y recepción (parcial, casillero vacío, "llegó todo", de más, con precio de factura por renglón, sobre orden sin pedir, sobre orden anulada, dos celulares a la vez), cirugía directa, canasto entregado → consumo → cierre → corrección, cirugía anulada en los tres estados, canasto compartido con reparto, kits, ajustes (rotura, conteo, devolución a stock), stock negativo, cantidades con formato argentino, doble toque, cola sin conexión y reenvío, conteo con datos viejos, mínimos y faltantes automáticos con 4 celulares, último proveedor, proveedor nuevo del padrón, cambio de IVA, corte por fecha, historia de costo, costo $ 0, valorización Stock contra Balance, libro de psicotrópicos, permisos del servidor por perfil, validación del servidor en los dos modos.

**Revisado solo leyendo código:** exportación a Excel del balance (`balcsv`), consumos fuera de lo habitual (`anomalos`), código de barras (`codsave`), pantalla de mínimos sugeridos en bloque (`minall`).

**No auditado:** lo que se cobra al médico por insumos (agente de liquidaciones), facturas y pagos a proveedores (agente financiero), seguridad general del servidor (agente de seguridad), rendimiento con muchos registros, pantallas grandes. No corrí la batería `pruebas/` (es del agente de testing). No tuve un farmacéutico ni el texto completo de la normativa: lo legal está marcado como "a revisar antes de producción".

**No se pudo probar porque no existe en la app:** unidades y presentaciones, varios depósitos y transferencias de mercadería, alta de productos, descuento por lote, conteo del día (está apagado).

## Cómo calcula el stock la app (sin cambios de fondo)

- `computeRaw()` (app.html:376) parte del stock del Excel del 26/11 que está dentro del código (`PROD_RAW`, l.185). Ordena todos los registros por hora y aplica: cirugía o canasto resta `cxSale`, ingreso suma, ajuste suma su diferencia. Lo anulado no cuenta. No hay saldo guardado: se rehace siempre.
- Regla del canasto (`cxSale`, l.362): sin entrega sale lo usado; con entrega y abierta sale el máximo entre entregado y usado; cerrada sale **el máximo entre entregado − devuelto y lo usado**. Comprobada.
- Costo vigente (l.385): el del último ingreso **con precio escrito**. Un ingreso sin precio o una recepción sin precio de factura queda marcado `est` y no cambia el costo. Esto es nuevo y funciona en Stock, pero no en el balance (ver STK2-06).

## Tabla 1 — Secuencia completa: esperado contra la app (sim1.js)

Salida completa en `evidencias/stock/sim1_secuencia_completa.txt`. Resumen (60 de 60 comparaciones "OK"):

| Paso | Propofol esp./app | Fentanilo | Adrenalina | Aguja 21 G | Costo propofol esp./app |
|---|---|---|---|---|---|
| 0 Inicial | 137 / 137 | 43 / 43 | 154 / 154 | 411 / 411 | 2.479,33 / 2.479,33 |
| 1 Ingreso 20 propofol a $ 3.025 con IVA | 157 / 157 | 43 | 154 | 411 | 2.500 / 2.500 |
| 2 Ingreso sin precio (estimado) 5 propofol | 162 / 162 | 43 | 154 | 411 | 2.500 / 2.500 |
| 3 Ingreso de "1.000" agujas | 162 | 43 | 154 | 1.411 / 1.411 | — |
| 4 Orden armada y pedida | 162 / 162 | 43 | 154 | 1.411 | — |
| 5 Recepción parcial: 4 propofol con precio de factura $ 3.000; adrenalina vacía; 100 agujas sin precio | 166 / 166 | 43 | 154 / 154 | 1.511 / 1.511 | 3.000 / 3.000 |
| 6 "Llegó todo": 6 propofol y 25 adrenalinas (pedidas 20) | 172 / 172 | 43 | 179 / 179 | 1.511 | 3.000 / 3.000 |
| 7 Cirugía directa: 3 propofol | 169 / 169 | 43 | 179 | 1.511 | — |
| 8 Canasto: 5 propofol + 4 fentanilo | 164 / 164 | 39 / 39 | 179 | 1.511 | — |
| 9 Consumo: 2 propofol, 1 fentanilo, 1 adrenalina no entregada | 164 / 164 | 39 / 39 | 178 / 178 | 1.511 | — |
| 10 Cierre: vuelven 3 propofol y 2 fentanilo | 167 / 167 | 41 / 41 | 178 | 1.511 | — |
| 11 Corrección: volvieron 3 fentanilo | 167 | 42 / 42 | 178 | 1.511 | — |
| 12 Rotura 1 propofol | 166 / 166 | 42 | 178 | 1.511 | — |
| 13 Conteo: 150 propofol | 150 / 150 | 42 | 178 | 1.511 | — |
| 14 Se anula la cirugía del paso 7 | 153 / 153 | 42 | 178 | 1.511 | 3.000 / 3.000 |

Valorización al final: esperada $ 42.906.737,12; pantalla Stock $ 42.906.737,12 (coincide); **"Stock para el balance" $ 42.830.237,12 (no coincide, faltan $ 76.500)**. La diferencia es exactamente 153 propofol × ($ 3.000 − $ 2.500): el balance tomó como "última compra" el precio estimado de la recepción sin precio (STK2-06).

## Tabla 2 — Casos borde ejecutados

| Caso | Esperado | Lo que hizo la app | Hallazgo |
|---|---|---|---|
| Dos celulares sin señal cierran la misma cirugía (vuelven 3 / vuelven 0) | Detectar el conflicto | El segundo queda rechazado (409) con aviso "1 registro(s) no se pudieron guardar"; stock 135, correcto | Corregido (STK-01) |
| Guardar "lo usado" después del cierre, con el formulario que quedó abierto y con señal | Rechazo | "Consumo guardado"; la cirugía vuelve a "Falta cerrar"; stock 133 → 129 | STK2-01 |
| Lo mismo, pero el segundo celular estaba sin señal | Rechazo | Rechazado (409) | Corregido en parte |
| Doble toque en Guardar cirugía y Guardar ingreso | 1 registro | 1 registro | Bien |
| La misma tanda llega dos veces al servidor (reenvío) | 1 registro | 1 registro (+10 una sola vez) | Bien |
| "1.000" en ingreso y en conteo | 1.000 | 1.000 | Corregido (STK-03) |
| "0.500" en una cantidad | ¿0,5 o 500? | 500, sin aviso | STK2-18 |
| "-5", "10abc" | Rechazo | "No se entiende la cantidad" | Bien |
| Cirugía con 100 fentanilos habiendo 43 | Aviso | "Cirugía guardada"; stock −57; valor $ 0 | STK2-07 |
| Ingreso con vencimiento 15/01/2026 (vencido) y cirugía que lo usa | Aviso | Sin aviso en los dos casos | STK2-03 |
| Se consume todo y entra un lote nuevo | Sin alerta | Ficha: "Hay un lote VENCIDO"; lista de vencimientos sigue mostrando 10 u del lote viejo | STK2-03 |
| Se anula un ingreso de 50 ya consumido | Aviso | "Registro anulado"; stock 3 → −47 | STK2-08 |
| Orden de 10, se reciben 100 | Aviso | Acepta; "Recibida completa" | STK2-09 |
| Dos celulares reciben la misma orden de 10 | 10 | Entraron 20 | STK2-09 |
| Orden anulada | No se puede recibir | La hoja ofrece "Registrar lo que llegó" y la recepción entra al stock | STK2-09 |
| Conteo sin señal (30) mientras otro celular carga una cirugía de 5 | 30 | 25 | STK2-11 |
| Ingreso a las 22:30 del 30/11 (hora argentina) | En el balance al 30/11 | Recién al 01/12 | STK2-15 |
| Cambio de IVA de 21 % a 10,5 % después de comprar | Costo de la compra no cambia | Stock: $ 30 (bien). Balance: $ 32,85 | STK2-06 |
| Faltante automático visto por 4 celulares a la vez | 1 registro | 1 registro (`auto-12-i0`); al quitarlo no vuelve; vuelve tras un ingreso que no alcanza | Bien |
| Último proveedor y proveedor nuevo del padrón | Sugerir el último | Funciona, también con el proveedor nuevo | Bien |

## Historia completa de 3 productos (historia.js)

Reconstruí la historia leyendo los registros del servidor, no la pantalla, y recalculé el saldo aparte. Salida en `evidencias/stock/historia_3_productos.txt`. Los saldos finales coinciden con la app (Propofol 153, Fentanilo 42, Aguja 21 G 1.511).

| Dato que debería tener cada movimiento | Ingreso manual | Ingreso por orden | Cirugía / canasto | Ajuste (rotura, conteo, baja) |
|---|---|---|---|---|
| Producto | Sí | Sí | Sí | Sí |
| Cantidad | Sí | Sí | Sí (entregado, usado, devuelto) | Sí (diferencia) |
| Lote | Opcional | Opcional (faltó en 1 de 3) | **No se guarda** | **No se guarda** |
| Vencimiento | Opcional | Opcional (faltó en 2 de 3) | **No se guarda** | **No se guarda** |
| Fecha | Solo hora del servidor (UTC) | Solo hora del servidor (UTC) | Fecha de la cirugía + hora | Solo hora del servidor (UTC) |
| Tipo | Sí | Sí | Sí, con estado | Sí |
| Usuario | Sí | Sí | Sí (quién entregó, cargó y cerró) | Sí |
| Motivo o referencia | Proveedor y remito (remito opcional) | Orden, proveedor, remito opcional | Paciente y cirujano (paciente obligatorio solo con controlados) | Motivo obligatorio |

Conclusión: de 11 movimientos de los 3 productos, 7 no tienen lote ni vencimiento. Ninguna salida (cirugía, rotura, baja por vencimiento) dice de qué lote salió. El stock inicial tampoco tiene lote.

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| STK-01 Dos celulares cierran la misma cirugía | **CORREGIDO** | sim3 K1: el segundo cierre recibe 409, queda `dev:[[321,3]]`, stock 135, aviso en el celular. |
| STK-02 "Lo usado" después del cierre reabre la cirugía | **PARCIAL** | sim3 K2: con señal y formulario abierto se reabre (stock 133 → 129). Sin señal ahora se rechaza (K2b). |
| STK-03 "1.000" se guarda como 1 | **CORREGIDO** | sim1 paso 3 (+1.000) y sim2 E6 (conteo "1.000" = 1.000). Queda el caso "0.500" (STK2-18). |
| STK-04 Lotes y vencimientos sin control | **SIGUE** | sim2 B y C: sin aviso al ingresar o usar vencidos; alerta falsa de lote vencido ya consumido. |
| STK-05 Costo congelado en el precio de la orden | **PARCIAL** | sim6 C4: con precio de factura en el renglón el costo cambia. C1-C3: sin precio no cambia, la factura no lo actualiza y nadie queda avisado. |
| STK-06 Sin trazabilidad lote → paciente | **SIGUE** | La cirugía guarda `[producto, cantidad, costo, …]` sin lote (app.html:1793). |
| STK-07 Stock negativo sin aviso | **SIGUE** | sim2 A: −57 fentanilos, "Cirugía guardada", valor $ 0. |
| STK-08 Anular un ingreso ya consumido | **SIGUE** | sim2 D: stock 3 → −47, "Registro anulado". |
| STK-09 Sin unidad de medida | **SIGUE** | `PROD_RAW` sigue con 6 campos sin unidad (l.185). No ejecutable: no hay nada que probar. |
| STK-10 Conteo con datos viejos | **SIGUE** | sim3 K4: se contaron 30, quedó 25. |
| STK-11 Recibir más de lo pedido | **SIGUE** | sim1 paso 6 (25 de 20) y sim2 G2 (100 de 10): sin aviso. |
| STK-12 Libro de psicotrópicos | **SIGUE** | sim4 L3: la línea desaparece al anular. L5: una línea "pasada al libro" cambia de −1 a −3. |
| STK-13 Balance corta por fecha UTC | **SIGUE** | sim4 F1: 133 al 30/11 y 163 al 01/12. |
| STK-14 Catálogo fijo en el código | **SIGUE** | sim2 N: no hay alta de producto; un ingreso del producto 9999 se guarda y no aparece en Stock. |
| STK-15 Cambiar el IVA recalcula compras pasadas | **PARCIAL** | sim4 I1: Stock ya no cambia ($ 30); el balance sí ($ 32,85). |
| STK-16 Valorización, depósitos, "Devolución a stock" | **SIGUE** | sim6 E: la devolución a mano suma 3 unidades ya devueltas en el cierre (138 en vez de 135). |
| STK-17 Lo que está bien | **SE MANTIENE** | 60 de 60 comparaciones; doble toque y reenvío sin duplicar. |

Resumen: de 16 hallazgos, **2 corregidos, 3 parciales, 11 siguen**.

## Hallazgos actuales

### STK2-01 — Guardar "lo usado" después del cierre reabre la cirugía y descuenta todo el canasto

| Campo | Valor |
|---|---|
| Identificador | STK2-01 |
| Agente | 5 – Farmacia y stock |
| Módulo | Cirugías › Paso 2 (cargar lo usado) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media |
| Descripción | El paso "cargar lo usado" guarda `estado:"consumo"` sin revisar si la cirugía ya fue cerrada. El formulario queda guardado en el celular (`fq_cx`) y puede enviarse horas después. El control nuevo del servidor ("otra persona lo cambió antes") no lo frena cuando el celular ya leyó el cierre, porque compara contra lo que el celular vio, no contra una regla de estados. |
| Evidencia concreta | sim3 K2: canasto de 6 propofol, usado 2. Johana cierra con "volvieron 4" (stock 133). Brenda ya ve la cirugía "cerrada" y guarda su formulario abierto: toast "Consumo guardado. Falta que farmacia cierre con la devolución." Resultado: `{"estado":"consumo","dev":[[321,4]],"items":[[321,3]],"stock":129,"sale":{"321":6}}`. |
| Archivo y ubicación | public/app.html:1794-1796 (`cxsave`, paso "cons"), 1734 (`cxcons`), 362-366 (`cxSale`); server.js:466-476 (control `prev`) |
| Pasos para reproducir | 1) Entregar un canasto y cargar lo usado. 2) En otro celular abrir "cargar lo usado" de esa cirugía y dejarlo. 3) Cerrar la cirugía con la devolución. 4) Esperar 5 segundos y guardar en el otro celular. |
| Resultado esperado | "Esta cirugía ya fue cerrada por Johana. Pedile a farmacia una corrección." Sin cambios. |
| Resultado observado | La cirugía se reabre, el stock baja 4 unidades y hay que cerrarla de nuevo; la devolución original queda guardada pero ignorada. |
| Impacto operativo | Cirugías que vuelven solas a "Falta cerrar", diferencias que van y vienen. Con fentanilo es un faltante falso de estupefaciente. Además se recalcula lo que se cobra al médico. |
| Impacto económico | Stock subvaluado hasta el nuevo cierre; cobro al médico alterado sin rastro visible. Con Remifentanilo ($ 14.430 la unidad) cada caso vale decenas de miles de pesos. |
| Solución propuesta | En `cxsave` paso "cons": releer el registro y cortar si el estado es "cerrada" o si tiene `cierre`. En el servidor: regla de estados para `t:"cx"` (de "cerrada" no se vuelve a "consumo"). Borrar `fq_cx` cuando la cirugía que tiene cargada se cierra. |
| Complejidad (horas) | 3 a 5 |
| Verificación de la corrección | Repetir sim3 K2: el guardado de Brenda debe rechazarse y el stock quedar en 133. |
| Estado vs auditoría anterior | Sigue (STK-02), corregido solo cuando el segundo celular está sin señal |

### STK2-02 — Con la clave común apagada, un perfil sin permiso puede cambiar el stock salteando la pantalla

| Campo | Valor |
|---|---|
| Identificador | STK2-02 |
| Agente | 5 – Farmacia y stock |
| Módulo | Servidor › permisos de escritura |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto |
| Probabilidad | Baja (hace falta saber usar las herramientas del navegador) |
| Descripción | `permisos.js` solo restringe por perfil los registros "con plata" (caja, médicos, proveedores, precios). Los registros de stock (`ing` ingreso, `aj` ajuste, `cx` cirugía, `ctrl` medicación controlada, `min` mínimos, `libro`) los puede escribir cualquier usuario que no sea de solo lectura. La pantalla los oculta, pero el servidor los acepta. |
| Evidencia concreta | sim5, clave común apagada (401 para la clave común). Usuario "Circulante Dos Prueba" (perfil `circ2`, solo consumo): S1 ajuste de −20 fentanilos → `200`; S2 ingreso de 500 agujas → `200`; S4 marcar fentanilo como no controlado → `200`; S5 mínimo de agujas a 0 → `200`; S6 marcar el libro como pasado → `200`; S9 cambiar el ajuste de otra persona a −40 → `200`. La app después mostró fentanilo "NO controlado" y mínimo 0. Sí funcionó: solo lectura → `403`; anular lo de otra persona → `403`. |
| Archivo y ubicación | permisos.js:20-29 (`GRUPOS`, no incluye tipos de stock), 45-50 (`puedeEscribir`); public/app.html:475 (`NEED`, permisos solo de pantalla) |
| Pasos para reproducir | Entrar con un usuario `circ2` y enviar a `/api/write` un registro `{t:"aj",prod:291,delta:-20,tipo:"Conteo de inventario",motivo:"x"}`. |
| Resultado esperado | `403 Tu usuario no tiene permiso para cargar esto.` |
| Resultado observado | `200`, el stock y el libro cambian. Queda la firma real del usuario en el registro (eso sí está bien). |
| Impacto operativo | El control por perfiles de farmacia no es real: quien solo debería cargar consumo puede ajustar un estupefaciente o sacarlo del libro. |
| Impacto económico | Riesgo de faltantes encubiertos. No cuantificable. |
| Solución propuesta | Sumar a `GRUPOS` los tipos de stock con el mismo permiso que usa la pantalla: `ing`→"ing", `aj` y `cnt`→"aj", `cx` y `cxc`→"cx"/"farm" (cierre y corrección solo "farm"), `ctrl`→"ctrl", `min`→"min", `libro`→"libro", `ped`→"ped", `oc`→"armaoc"/"pedir"/"compra", `kits`→"kits". Agregar pruebas en `pruebas/permisos`. |
| Complejidad (horas) | 6 a 8 |
| Verificación de la corrección | Repetir sim5 S1 a S6 y S9: todas deben dar 403; A1 a A6 (uso normal) deben seguir funcionando. |
| Estado vs auditoría anterior | Sigue en parte (C-01: los permisos del servidor se hicieron solo para los registros de plata) |

### STK2-03 — Lotes y vencimientos: no hay stock por lote, ni "primero lo que vence primero", ni aviso de vencido

| Campo | Valor |
|---|---|
| Identificador | STK2-03 |
| Agente | 5 – Farmacia y stock |
| Módulo | Ingreso, vencimientos, ficha de producto, cirugía |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta |
| Descripción | El lote y el vencimiento solo quedan escritos en el ingreso. Ninguna salida descuenta un lote. No existe la regla FEFO (sale primero lo que vence primero). La alerta de vencimiento mira todos los ingresos de la historia, aunque ya se hayan consumido. Lote y vencimiento son opcionales, también para estupefacientes. |
| Evidencia concreta | sim2: B1 ingreso con vencimiento 15/01/2026 → "Ingreso guardado."; B2 cirugía que lo usa → "Cirugía guardada. El stock ya se descontó."; B5 tras consumir todo y entrar un lote nuevo (vence 31/05/2028): `vencProd: {"v":"2026-01-15","d":-333,"c":"crit"}` y `vencen60: [["ADV-1","2026-01-15",10]]` con stock real 5 del lote nuevo. C2: mismo lote "L1" con dos vencimientos → aceptado. C3: 60 fentanilos sin lote ni vencimiento → aceptado. |
| Archivo y ubicación | public/app.html:385 (`lots` = lista de ingresos), 447 (`vencProd`), 453-457 (`vencen`), 1051 (`vVenc`), 1815-1822 (`ingsave`), 2005-2012 (`ocrec`) |
| Pasos para reproducir | Ver evidencia (sim2.js, bloques B y C). |
| Resultado esperado | Stock por lote; al consumir se descuenta el lote que vence primero o el indicado; alertas solo sobre lo que queda; aviso fuerte al ingresar o usar algo vencido. |
| Resultado observado | Alertas falsas de "lote VENCIDO" y ninguna alerta real. |
| Impacto operativo | Riesgo clínico de usar medicación vencida. El equipo aprende a ignorar la alerta. |
| Impacto económico | Bajas por vencimiento que no se anticipan; cambios con el proveedor que no se piden a tiempo. |
| Solución propuesta | Calcular en `computeRaw()` el remanente por lote (`{lote, venc, cant}`), descontando por FEFO o por el lote elegido en la cirugía. Vencimiento obligatorio para medicación y suturas. Aviso al ingresar con vencimiento pasado y al usar un producto cuyo lote más viejo esté vencido. Aviso si un lote repetido trae otro vencimiento. Cargar lote y vencimiento del stock inicial en el primer conteo. |
| Complejidad (horas) | 16 a 24 |
| Verificación de la corrección | Repetir sim2 B y C: sin alerta después de consumir el lote vencido; aviso al ingresar y al usar vencidos; aviso de lote repetido. |
| Estado vs auditoría anterior | Sigue (STK-04) |

### STK2-04 — No se puede saber qué lote recibió cada paciente (trazabilidad)

| Campo | Valor |
|---|---|
| Identificador | STK2-04 |
| Agente | 5 – Farmacia y stock |
| Módulo | Cirugías, ingreso |
| Tipo | Funcionalidad pendiente |
| Gravedad | P1 alto |
| Probabilidad | Alta |
| Descripción | La cirugía guarda producto, cantidad y costo, sin lote ni número de serie. El código de barras es uno por producto, sin lectura del código GS1 (que trae producto, lote, vencimiento y serie). El paciente solo es obligatorio si hay medicación controlada. Ante un retiro de lote no se puede listar a los pacientes. |
| Evidencia concreta | `historia_3_productos.txt`: las 3 salidas por cirugía figuran con lote "NO SE GUARDA". Registro real de una cirugía en la base: `"items": [[321, 3, 3000, 0, 0]]`. |
| Archivo y ubicación | public/app.html:1793 (forma de `items`), 1791 (paciente obligatorio solo con controlados), 1858 (`codsave`) |
| Pasos para reproducir | Cargar una cirugía: no hay dónde indicar el lote. |
| Resultado esperado | Lote (y serie cuando corresponda) por insumo y por paciente; reporte "¿quién recibió el lote X?". |
| Resultado observado | No hay vínculo lote-paciente. |
| Impacto operativo | Retiro de lote sin forma de identificar pacientes; inspección sin respaldo. |
| Impacto económico | Riesgo de sanción y de responsabilidad profesional. No cuantificable. |
| Solución propuesta | Lote por insumo en la cirugía, precargado con el lote FEFO (depende de STK2-03) y editable o escaneado. Paciente (HC) obligatorio en toda cirugía. **A revisar antes de producción con un farmacéutico:** qué productos de la clínica están alcanzados por el Sistema Nacional de Trazabilidad de ANMAT y qué registro exige. No es un error del software sino una función que todavía no se hizo. |
| Complejidad (horas) | 24 a 40 (después de STK2-03) |
| Verificación de la corrección | Cargar 2 cirugías con el lote X y obtener el listado de pacientes de ese lote. |
| Estado vs auditoría anterior | Sigue (STK-06) |

### STK2-05 — La validación del servidor está mal armada para los ajustes: en modo estricto rechaza todas las roturas, bajas y conteos

| Campo | Valor |
|---|---|
| Identificador | STK2-05 |
| Agente | 5 – Farmacia y stock |
| Módulo | Servidor › validación (`validar.js`) |
| Tipo | Error comprobado |
| Gravedad | P2 medio (pasa a P1 el día que se active el modo "rechazar") |
| Probabilidad | Alta al activar "rechazar"; hoy solo genera avisos falsos |
| Descripción | La regla de los ajustes exige un campo `cant`, pero la app guarda los ajustes con el campo `delta` (la diferencia). En el modo por defecto ("registrar") cada ajuste normal queda anotado como problema, lo que arruina la semana de observación prevista. En el modo "rechazar" el servidor rechaza todos los ajustes. Además las cirugías no tienen ninguna regla de cantidades. |
| Evidencia concreta | sim5 modo registrar, A0c: `["aj: cantidad (falta)", …]` por cada ajuste normal. sim5 modo rechazar: V3 ajuste normal → `400 Datos incompletos o inválidos: cantidad (falta).`; A4 rotura cargada desde la app: toast "Registrado." y después "1 registro(s) no se pudieron guardar"; A6 conteo: 2 rechazados. V5 cirugía con −10 propofol → `200` en los dos modos. |
| Archivo y ubicación | validar.js:18 (`aj: [["prod", num, …], ["cant", num, "cantidad"]]`), 16 (regla de `cx` sin cantidades); public/app.html:1827 (`ajsave` guarda `delta`) |
| Pasos para reproducir | Levantar el servidor con `VALIDACION=rechazar` y cargar una rotura desde la ficha de un producto. |
| Resultado esperado | El ajuste se guarda. |
| Resultado observado | Rechazado. La app dice "Registrado." y recién después aparece el aviso de que no se guardó. |
| Impacto operativo | Si se activa "rechazar" sin corregir, farmacia no puede registrar roturas, vencimientos ni conteos. |
| Impacto económico | Stock sin ajustar; diferencias que no se registran. |
| Solución propuesta | Cambiar la regla a `["delta", num, "diferencia"]` y exigir `tipo` y `motivo`. Agregar reglas a `cx`/`cxc` (cantidades numéricas y ≥ 0 en `items`, `ent`, `dev`) y a `cnt`. Sumar una prueba en `pruebas/api` que cargue un ajuste real de la app en modo "rechazar". |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | Repetir sim5 con `VALIDACION=rechazar`: A4 y A6 sin rechazados, V5 rechazado. |
| Estado vs auditoría anterior | Nuevo (código de la etapa 1) |

### STK2-06 — "Stock para el balance" no coincide con Stock: toma precios estimados y el IVA de hoy

| Campo | Valor |
|---|---|
| Identificador | STK2-06 |
| Agente | 5 – Farmacia y stock |
| Módulo | Más › Stock para el balance |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta (pasa cada vez que se recibe una orden sin escribir el precio) |
| Descripción | El cálculo del costo se corrigió en Stock (`computeRaw`): un ingreso "estimado" no cambia el costo y el IVA es el del día de la compra. El cálculo del balance (`stockAl`) no se actualizó: toma como "última compra" cualquier ingreso con precio, también el estimado, y divide por el IVA cargado hoy. |
| Evidencia concreta | sim1: Stock $ 42.906.737,12 contra Balance $ 42.830.237,12 el mismo día; propofol `propC:[153,3000]` contra `propBal:[153,2500]`. sim4 H1: costo vigente 3.000 y `"balance":8263.636363636364` (tomó un estimado de $ 9.999 con IVA). sim4 I1: tras cambiar el IVA, Stock 30 y Balance 32,85. sim6 C6 y capturas `01_stock_aguja18_costo.png` / `02_balance_aguja18_costo.png`: $ 36,30 contra $ 22. |
| Archivo y ubicación | public/app.html:981 (`stockAl`: `if(m.precio>0){ pr=…/(1+ivaDe(m.prod)/100)`), comparar con 385 (`computeRaw`: `if(m.precio>0&&!m.est)` y `m.iva`) |
| Pasos para reproducir | 1) Ingresar un producto con precio nuevo. 2) Recibir una orden vieja de ese producto sin escribir el precio. 3) Comparar el costo en Stock y en Más › Stock para el balance. |
| Resultado esperado | El mismo costo y el mismo total en las dos pantallas para la fecha de hoy. |
| Resultado observado | Dos valores distintos; el balance además muestra la fecha del estimado como "última compra". |
| Impacto operativo | Administración entrega al contador un stock valorizado que no coincide con el de la app. |
| Impacto económico | En la prueba, $ 76.500 de diferencia con un solo producto. El error crece con cada recepción sin precio y puede ir en cualquier sentido. |
| Solución propuesta | Que `stockAl` use exactamente la misma regla que `computeRaw` (una sola función de costo compartida, con `!m.est` y `m.iva`). Agregar una prueba que compare `stockAl(hoy)` con `C.st`/`C.pr`. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | Repetir sim1 y sim4 H1/I1: los dos totales deben coincidir al centavo. |
| Estado vs auditoría anterior | Regresión (aparece con el cambio de costos de la etapa 2; STK-15 quedó corregido solo en Stock) |

### STK2-07 — Se puede consumir más de lo que hay: stock negativo sin aviso

| Campo | Valor |
|---|---|
| Identificador | STK2-07 |
| Agente | 5 – Farmacia y stock |
| Módulo | Cirugías, Stock, Control de stock |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | Ninguna carga compara contra el stock. El negativo se muestra como "Sin stock" y la valorización lo cuenta como cero. No hay un listado de negativos en Control de stock. |
| Evidencia concreta | sim2 A: 43 fentanilos, cirugía con 100 → "Cirugía guardada. El stock ya se descontó."; `{"st":-57,"estado":["crit","Sin stock"],"valorEnStock":0}`. Captura `03_stock_negativo_fentanilo.png`. |
| Archivo y ubicación | public/app.html:1771-1803 (`cxsave`), 405-411 (`estado`), 757 (valorización con `Math.max(0, …)`), 1475 (`vControl` sin sección de negativos) |
| Pasos para reproducir | Cargar una cirugía con más unidades de las que hay. |
| Resultado esperado | Aviso con confirmación ("Vas a dejar fentanilo en −57: ¿falta cargar un ingreso?"). Para controlados, solo jefa o dirección. Lista de negativos en Control de stock. |
| Resultado observado | Se guarda en silencio. |
| Impacto operativo | Números negativos que restan confianza; un error de tipeo (100 por 10) no se detecta. |
| Impacto económico | Valorización sobreestimada, porque los negativos no restan. |
| Solución propuesta | Confirmación al guardar; bloqueo para controlados; sección "Stock negativo" en Control con su monto. |
| Complejidad (horas) | 3 a 4 |
| Verificación de la corrección | Repetir sim2 A: aparece el aviso y el negativo figura en Control. |
| Estado vs auditoría anterior | Sigue (STK-07) |

### STK2-08 — Anular un ingreso ya consumido deja el stock negativo sin aviso

| Campo | Valor |
|---|---|
| Identificador | STK2-08 |
| Agente | 5 – Farmacia y stock |
| Módulo | Movimientos › Anular |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Anular solo pide motivo y permiso. No mira si esa mercadería ya salió ni si el ingreso pertenece a una orden con factura. |
| Evidencia concreta | sim2 D: ingreso de 50 agujas, cirugía de 215, stock 3; anular el ingreso → "Registro anulado."; stock **−47**. |
| Archivo y ubicación | public/app.html:2058-2066 (`anular`) |
| Pasos para reproducir | Ingresar, consumir, anular el ingreso. |
| Resultado esperado | "De este ingreso ya salieron unidades: el stock quedará en −47. ¿Seguro?" |
| Resultado observado | Anulación inmediata. |
| Impacto operativo | Stock negativo; la orden vuelve a "Recibida parcial" y se puede recibir otra vez. |
| Impacto económico | Valorización y control de facturas alterados. |
| Solución propuesta | Calcular el stock resultante antes de anular y pedir confirmación; si el ingreso es de una orden con factura, pedir permiso de administración o compras. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | Repetir sim2 D: aparece la confirmación. |
| Estado vs auditoría anterior | Sigue (STK-08) |

### STK2-09 — Recepción de órdenes: de más, dos veces y sobre órdenes anuladas

| Campo | Valor |
|---|---|
| Identificador | STK2-09 |
| Agente | 5 – Farmacia y stock |
| Módulo | Compras › Recibir mercadería |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Cuatro huecos en la recepción: (a) el casillero "Llegó" no tiene tope ni aviso; (b) si dos personas reciben la misma orden a la vez, entra dos veces; (c) una orden anulada sigue mostrando "Registrar lo que llegó" y la recepción entra al stock; (d) se puede recibir una orden que todavía nadie marcó como pedida. |
| Evidencia concreta | (a) sim1 paso 6: pedidas 20 adrenalinas, recibidas 25, toast "2 producto(s) ingresados al stock."; sim2 G2: 100 de 10, "Recibida completa". (b) sim3 K7: `{"antes":152,"despues":172,"recibido":{"257":20},"estado":["ok","Recibida completa"],"rechJ":[],"rechB":[]}`. (c) sim3 K8: `{"anulada":true,"ofreceRecibir":true,"botonRecepcion":true}`; sim2 G4-G5: recepción sobre orden anulada, adrenalina 256 → 266; captura `06_orden_anulada_ofrece_recibir.png`. (d) sim2 G1: `true`. |
| Archivo y ubicación | public/app.html:2005-2012 (`ocrec`: no revisa `o.anul`, ni lo pendiente, ni lo ya recibido en el servidor), 1615-1629 (`shOc` no mira `o.anul`), 770 (`ocRec`) |
| Pasos para reproducir | (b) Abrir la misma orden en dos celulares, tocar "Llegó todo lo pedido" y "Registrar recepción" en los dos. (c) Anular una orden y volver a abrirla. |
| Resultado esperado | Aviso si lo recibido supera lo pendiente; segunda recepción rechazada o con confirmación; orden anulada sin opción de recibir. |
| Resultado observado | Todo entra al stock sin aviso. |
| Impacto operativo | Stock inflado: se cree tener mercadería que no existe y no se pide a tiempo. |
| Impacto económico | Diferencias de inventario y control de facturas distorsionado (lo "recibido" duplica lo facturado). |
| Solución propuesta | En `ocrec`: cortar si la orden está anulada; confirmar si recibido > pendiente; identificador fijo por orden, producto y número de recepción (con `create`) para que dos celulares no dupliquen. En `shOc`: mostrar "Anulada" y ocultar la recepción. |
| Complejidad (horas) | 4 a 6 |
| Verificación de la corrección | Repetir sim3 K7 (deben entrar 10) y K8 (sin casilleros). |
| Estado vs auditoría anterior | Sigue (STK-11) para (a); Nuevo para (b), (c) y (d) |

### STK2-10 — Costo de lo comprado por orden: quedó a medias

| Campo | Valor |
|---|---|
| Identificador | STK2-10 |
| Agente | 5 – Farmacia y stock |
| Módulo | Compras › Recepción, costos, Control de stock |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | Lo nuevo funciona: al recibir se puede escribir el "precio de la factura, sin IVA" por renglón y ese precio pasa a ser el costo; si se deja vacío, el costo no cambia ni se "rejuvenece". Quedan tres problemas: (1) una recepción sin precio no queda pendiente en ningún listado; (2) cargar después la factura de esa orden no actualiza el costo; (3) el ingreso manual pide el precio **con** IVA y la recepción **sin** IVA: quien escribe por costumbre el precio con IVA sube el costo 21 % sin aviso. |
| Evidencia concreta | sim6: C1 recepción sin precio `{"pr":22,"prF":"(Excel 26/11)"}`; C2 factura de $ 3.630 por 100 unidades (= $ 30 c/u): costo sigue en 22 y el control dice "Factura $ 968 de más"; C3 búsqueda de la palabra "estimad" en Control, Montos para revisar, Órdenes e Inicio: `false` en todas; C4 con precio 30 → `{"pr":30}`; C5 con "36,30" → `{"pr":36.3}` sin aviso. |
| Archivo y ubicación | public/app.html:2010 (`ocrec`: `precio:x.l[2], est:1`), 1626 (etiqueta "sin IVA"), 1024 (etiqueta "con IVA" del ingreso manual), 385 (`computeRaw`), 1482 (tarjeta "Costos para revisar": solo costo $ 0 y costo de más de 2 meses) |
| Pasos para reproducir | Recibir una orden sin precio, cargar su factura con otro precio y mirar el costo. |
| Resultado esperado | Lista "Recepciones sin precio de factura" para completar; al cargar la factura de la orden, pedir el precio por renglón; aviso si el precio escrito difiere más de 15 % del de la orden. |
| Resultado observado | El costo queda viejo sin que nadie lo vea hasta que pasen 2 meses. |
| Impacto operativo | Costos desactualizados con inflación alta. |
| Impacto económico | Lo que queda fuera del módulo se cobra "costo + 26 %": en el ejemplo se cobraría 27 % menos de lo debido ($ 22 en vez de $ 30). |
| Solución propuesta | Tarjeta en "Costos para revisar" con las recepciones `est` de los últimos 60 días y un casillero para completar el precio; completar desde la factura; misma convención de IVA en las dos pantallas (o mostrar "= $ X con IVA" al lado). |
| Complejidad (horas) | 6 a 8 |
| Verificación de la corrección | Repetir sim6 C1-C5: la recepción sin precio figura como pendiente; "36,30" pide confirmación. |
| Estado vs auditoría anterior | Sigue en parte (STK-05) |

### STK2-11 — Un conteo hecho con datos viejos deja el stock mal

| Campo | Valor |
|---|---|
| Identificador | STK2-11 |
| Agente | 5 – Farmacia y stock |
| Módulo | Ficha de producto › Conteo de inventario |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (wifi inestable) |
| Descripción | El conteo se guarda como diferencia contra el stock que ve ese celular. Si el celular no tiene las últimas cirugías, la diferencia es vieja y el stock no queda en lo contado. |
| Evidencia concreta | sim3 K4: Johana sin señal cuenta 30 fentanilos (su celular decía 43); Brenda carga una cirugía de 5. Resultado: `{"291":{"st":25}}`. |
| Archivo y ubicación | public/app.html:1823-1828 (`ajsave`: `delta = c − C.st[id]`) |
| Pasos para reproducir | Ver evidencia. |
| Resultado esperado | Stock = 30, o no dejar contar sin conexión. |
| Resultado observado | 25. |
| Impacto operativo | La herramienta para corregir el stock lo descorrige. En un estupefaciente genera un faltante falso de 5. |
| Impacto económico | Diferencias falsas de inventario. |
| Solución propuesta | Guardar el conteo como valor absoluto con su hora (`cont`) y que el cálculo fije el stock a ese valor en ese momento; no permitir el conteo sin conexión o con registros sin enviar. |
| Complejidad (horas) | 4 a 6 |
| Verificación de la corrección | Repetir sim3 K4: stock 30 (menos lo cargado después del conteo). |
| Estado vs auditoría anterior | Sigue (STK-10) |

### STK2-12 — El libro de psicotrópicos y estupefacientes no sirve como registro oficial

| Campo | Valor |
|---|---|
| Identificador | STK2-12 |
| Agente | 5 – Farmacia y stock |
| Módulo | Más › Libro de psicotrópicos |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | El libro se arma al vuelo con los movimientos vigentes. (a) Si se anula una cirugía, su línea desaparece sin rastro. (b) Una línea marcada "Pasado al libro" puede cambiar después por una corrección y sigue figurando como pasada. (c) Muestra solo el neto por cirugía, no entrega y devolución. (d) Acepta fracciones (0,5 ampolla; el reparto del canasto compartido deja 0,33 por paciente y suma 0,9999). (e) Una circulante puede cambiar el saldo con un conteo, sin segunda firma. (f) La app no tiene firma del director médico: solo una marca "pasado al libro" que puede poner la circulante. (g) Midazolam, diazepam, clonazepam y tramadol están en el catálogo y no van al libro. |
| Evidencia concreta | sim4 L3: antes `"Paciente Prueba 022 … FALTAN 1 sin justificar … -2 | saldo 41"`; después de anular, el libro solo tiene "Saldo inicial 43" (capturas `04_` y `05_`). L5: línea "Pasado al libro" pasa de `-1 | saldo 42` a `-3 | saldo 40`. CC8: `-0,33 | saldo 30,67`, `30,34`, `30,01`. L6: conteo a 30 → "Registrado." L7: `benzoEnCatalogo: ["clonazepam … [NO va al libro]","Diazepan … [NO va al libro]","Midazolan amp [NO va al libro]","Tramadol … [NO va al libro]"]`. |
| Archivo y ubicación | public/app.html:1495-1513 (`vLibro`), 1983-1984 (`libromark`), 464 (`CTRL0`), 1750 (reparto con 4 decimales) |
| Pasos para reproducir | Ver evidencia (sim4.js, bloque L). |
| Resultado esperado | Registro que solo se agrega: lo anulado queda tachado con motivo; lo corregido genera una línea nueva; entrega, uso, devolución y descarte por separado; ajustes de controlados con segunda firma. |
| Resultado observado | Un borrador que cambia hacia atrás. La app lo dice: "Sirve para pasar al libro oficial, que sigue firmando el director médico". |
| Impacto operativo | Si alguien copia el libro de la app al oficial y después se anula o corrige una cirugía, los dos libros dejan de coincidir sin aviso. |
| Impacto económico | Riesgo regulatorio. No cuantificable. |
| Solución propuesta | Mostrar anuladas tachadas; línea nueva "corrección" cuando cambia algo ya pasado al libro (y volver a marcarla "Falta pasar"); bloquear fracciones y ajustes de controlados para la circulante o pedir segunda firma; registrar descarte. **A revisar antes de producción con un farmacéutico:** lista de drogas alcanzadas (Leyes 17.818 y 19.303), formato del libro y firma del director médico. Lo legal no es un error del software. |
| Complejidad (horas) | 8 a 12 |
| Verificación de la corrección | Repetir sim4 L3 y L5: la línea anulada sigue visible tachada; la corrección aparece como línea nueva sin marca de pasada. |
| Estado vs auditoría anterior | Sigue (STK-12); (b) y el reparto 0,33 son nuevos |

### STK2-13 — No hay unidad de medida ni presentaciones (caja, ampolla, frasco)

| Campo | Valor |
|---|---|
| Identificador | STK2-13 |
| Agente | 5 – Farmacia y stock |
| Módulo | Catálogo, ingreso, órdenes, cirugía |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | El catálogo tiene 6 datos por producto (número, rubro, nombre, costo, stock, consumo diario) y ninguna unidad. La unidad está mezclada en el nombre ("(cajas)", "x 10 unid", "caja x 100", "amp"). Si llega una caja de 10 ampollas y se ingresa "1", el stock queda en 1 y el costo por unidad queda 10 veces mal. El único freno es el aviso de precio 5 veces distinto, que se saltea tocando Guardar de nuevo. |
| Evidencia concreta | Código: `PROD_RAW = [[1,"D","Abbocath Jelco Nº 14",1480.0,32.0,0.1], …]` (l.185). sim2 M1-M3: precio 10 veces mayor aceptado al segundo toque, costo del propofol `24793.39`. No ejecutable como caso de caja: la app no tiene ninguna noción de unidad. |
| Archivo y ubicación | public/app.html:185, 273, 1819 |
| Pasos para reproducir | Ingresar "1" de un producto que el proveedor factura por caja de 10. |
| Resultado esperado | Unidad de stock explícita y unidad de compra con factor (caja = 10). |
| Resultado observado | Sin conversión. |
| Impacto operativo | Faltantes o sobrantes "fantasma". |
| Impacto económico | Costo unitario 10 veces mal, que se traslada al cobro de insumos al médico. |
| Solución propuesta | Agregar unidad de stock, unidad de compra y factor por producto; mostrar la unidad junto a cada cantidad; orden y recepción en unidad de compra, convertidas al ingresar. Depende de STK2-14. |
| Complejidad (horas) | 8 a 12 |
| Verificación de la corrección | Recibir "1 caja x 10" y ver +10 ampollas y costo por ampolla = precio de la caja ÷ 10. |
| Estado vs auditoría anterior | Sigue (STK-09) |

### STK2-14 — El catálogo sigue fijo en el código: no se puede dar de alta un producto

| Campo | Valor |
|---|---|
| Identificador | STK2-14 |
| Agente | 5 – Farmacia y stock |
| Módulo | Catálogo |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 medio |
| Probabilidad | Alta (todos los meses aparece un insumo nuevo) |
| Descripción | Los 362 productos, su costo y su stock inicial están escritos dentro de `app.html`. No hay pantalla para agregar, renombrar ni dar de baja un producto. Para un insumo nuevo hay que pedir un cambio de programa. Un registro de un producto que no está en el catálogo se guarda en el servidor pero no aparece en Stock. |
| Evidencia concreta | sim2 N1: ingreso del producto 9999 → `http 200`, `"enStock":"no existe en Stock"`, en Movimientos figura como "Ingreso · ?". N2: `{"accionesConProd":[],"tiposProd":0,"textoIngreso":false}`. Texto de la app: "Productos, precios y stock inicial salen del Excel de farmacia (al 26/11)". |
| Archivo y ubicación | public/app.html:185 (`PROD_RAW`), 272-273, 384 (`if(st[m.prod]==null)continue`) |
| Pasos para reproducir | Buscar en Ingreso de mercadería un producto que no existe: "Sin coincidencias" y nada más. |
| Resultado esperado | "Agregar producto nuevo" (nombre, rubro, unidad, IVA, controlado sí/no), con permiso de jefa o administración. |
| Resultado observado | No existe. En la práctica el insumo nuevo se usa sin registrar o se carga bajo otro nombre. |
| Impacto operativo | Stock incompleto; insumos que se usan y no se cobran. |
| Impacto económico | Consumo fuera de registro: ni costo ni cobro al médico. |
| Solución propuesta | Registro `t:"prod"` (alta y edición) que el cálculo sume al catálogo base; permiso propio en el servidor; sacar `PROD_RAW` a un archivo de datos. |
| Complejidad (horas) | 8 a 12 |
| Verificación de la corrección | Dar de alta "Producto Prueba", ingresarlo, usarlo en una cirugía y verlo en Stock, Balance y liquidación. |
| Estado vs auditoría anterior | Sigue (STK-14) |

### STK2-15 — Los cortes por fecha usan la hora de Londres (UTC), no la de Argentina

| Campo | Valor |
|---|---|
| Identificador | STK2-15 |
| Agente | 5 – Farmacia y stock |
| Módulo | Stock para el balance, historia de costo, Movimientos |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (lo cargado entre las 21 y las 24) |
| Descripción | Ingresos y ajustes no guardan fecha local: se usa la hora del servidor recortada a 10 letras, que está 3 horas adelantada. Lo cargado después de las 21:00 cae en el día siguiente. Afecta el balance a una fecha, la fecha del costo (`prF`) y la historia de costo (`costoAl`). |
| Evidencia concreta | sim4 F1: ingreso de 30 unidades con hora `2026-12-01T01:30Z` (30/11 22:30 en Argentina): `stockAl("2026-11-30")=133`, `stockAl("2026-12-01")=163`; Movimientos lo muestra con fecha "01/12/26". |
| Archivo y ubicación | public/app.html:975 (`movFecha`), 385 (`f=(m.fecha||m.ts).slice(0,10)`), 1820 y 2010 (ingresos sin `fecha`), 1827 (ajustes sin `fecha`) |
| Pasos para reproducir | Cargar un ingreso a las 22:00 del último día del mes y pedir el balance a esa fecha. |
| Resultado esperado | El ingreso figura en el día en que se cargó, hora argentina. |
| Resultado observado | Figura al día siguiente. |
| Impacto operativo | El stock de cierre de mes no incluye lo cargado a última hora. |
| Impacto económico | Corrimiento de valor entre dos meses en el balance. |
| Solución propuesta | Guardar `fecha` local (como hacen las cirugías con `today()`) en ingresos, ajustes y recepciones, y usarla en `movFecha` y en la historia de costo. |
| Complejidad (horas) | 2 a 4 |
| Verificación de la corrección | Repetir sim4 F1: 163 al 30/11. |
| Estado vs auditoría anterior | Sigue (STK-13) |

### STK2-16 — En el modo por defecto el servidor acepta cantidades inválidas y el stock se rompe en pantalla

| Campo | Valor |
|---|---|
| Identificador | STK2-16 |
| Agente | 5 – Farmacia y stock |
| Módulo | Servidor › validación; cálculo de stock |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Baja (la app no los genera; hace falta un envío directo o una versión vieja o defectuosa) |
| Descripción | Con `VALIDACION=registrar` (valor por defecto; `render.yaml` no lo cambia) el servidor guarda registros de stock con cantidades en texto o negativas y solo lo anota. El cálculo de la app suma sin revisar el tipo: un texto se pega en vez de sumarse. |
| Evidencia concreta | sim5 modo registrar: V1 ingreso con `cant:"10"` → `200`; V2 `cant:-50` → `200`; V4 ajuste con `delta:"-5"` → `200`. La app mostró: `"abbo22":"13310"` (133 + "10"), `"abbo16":"19-5"`, y en la pantalla Stock: "Abbocath Jelco Nº 22 … 13.310" y "Abbocath Jelco Nº 16 … NaN". En modo rechazar V1 y V2 dan `400`. |
| Archivo y ubicación | validar.js:28-37 (modo "registrar" guarda igual); public/app.html:384-386 (`st[m.prod]+=m.cant`, `st[m.prod]+=m.delta`) |
| Pasos para reproducir | Enviar a `/api/write` un ingreso con `cant:"10"`. |
| Resultado esperado | Rechazo, o que el cálculo ignore y avise el registro inválido. |
| Resultado observado | Stock "13.310" o "NaN" para todos los usuarios hasta que alguien anule el registro. |
| Impacto operativo | Un solo registro malo deja un producto con un número absurdo; nadie sabe cuál registro es. |
| Impacto económico | Valorización inflada mientras dure. |
| Solución propuesta | Corregir primero STK2-05 y pasar a "rechazar". En `computeRaw`, convertir a número y saltear (con aviso en "Costos para revisar") cualquier registro cuya cantidad no sea un número. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | Repetir sim5 V1, V2, V4: rechazados; Stock sin "NaN". |
| Estado vs auditoría anterior | Nuevo (relacionado con C-08, validación) |

### STK2-17 — No hay conteo ciego ni rutina de conteo: el "Conteo del día" está apagado

| Campo | Valor |
|---|---|
| Identificador | STK2-17 |
| Agente | 5 – Farmacia y stock |
| Módulo | Conteo del día, Control de stock |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | El "Conteo del día" (10 productos por día: 4 controlados, 3 caros, 3 al azar, sin mostrar cuánto dice el sistema, con revisión de Paula) está programado pero apagado por una constante (`CONTEO_CIEGO=false`, decisión de Juan del 02/12). No figura en el menú. El único conteo es el de la ficha del producto: muestra el stock del sistema antes de contar y ajusta en el acto, sin segunda persona. |
| Evidencia concreta | sim4 CD2: `{"CONTEO_CIEGO":false,"enMenu":0,"abreLaPantalla":false}`. sim5 A7: Control de stock muestra "1 de 319 productos contados en 30 días". |
| Archivo y ubicación | public/app.html:1417 (`CONTEO_CIEGO=false`), 959 (ruta condicionada), 1432 (`difPend`), 1529-1549 (conteo en la ficha) |
| Pasos para reproducir | Más › Farmacia del día: no aparece "Conteo del día". |
| Resultado esperado | Rutina de conteo diario, al menos para los controlados, con diferencia revisada por otra persona. |
| Resultado observado | Conteo solo voluntario, no ciego y de una sola firma. |
| Impacto operativo | Las diferencias entre stock físico y registrado se acumulan sin detectarse. |
| Impacto económico | Faltantes que se descubren tarde. |
| Solución propuesta | Decisión de la dirección: encender el conteo del día al menos para estupefacientes y psicotrópicos. No es un error del programa. |
| Complejidad (horas) | 1 (encender) + 3 a 4 de prueba con dos celulares |
| Verificación de la corrección | Con el conteo encendido: contar un producto con diferencia y ver que aparece en "Diferencias para revisar" sin tocar el stock hasta que la jefa acepta. |
| Estado vs auditoría anterior | Nuevo (antes solo se había leído el código) |

### STK2-18 — "0.500" en una cantidad se guarda como 500

| Campo | Valor |
|---|---|
| Identificador | STK2-18 |
| Agente | 5 – Farmacia y stock |
| Módulo | Todas las cantidades (`pq`) |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | La lectura nueva de cantidades trata el punto seguido de 3 cifras como separador de miles. Es correcto para "1.000", pero "0.500" (medio frasco escrito con punto y tres decimales) se guarda como 500. "0.5" y "0,5" se leen bien. |
| Evidencia concreta | sim2 E: `"0.500":"500"`, `"0.5":"0.5"`, `"0,5":"0.5"`, `"1.000":"1000"`, `"1,000":"1"`, `"1.0000":"1"`. E4: ingreso con "0.500" → "Ingreso guardado." y el stock sube 500. |
| Archivo y ubicación | public/app.html:1658-1664 (`pm`, `pq`) |
| Pasos para reproducir | Ingreso de mercadería con cantidad "0.500". |
| Resultado esperado | Pedir confirmación cuando el número empieza con "0." y tiene 3 decimales, o mostrar "Se guarda: 500" debajo del casillero como ya se hace con los montos. |
| Resultado observado | 500 sin aviso. |
| Impacto operativo | Error por mil en un caso raro. |
| Impacto económico | Bajo. |
| Solución propuesta | Mostrar la lectura en vivo ("Se guarda: 500 unidades") en los casilleros de cantidad y tratar "0.xxx" como decimal. |
| Complejidad (horas) | 1 a 2 |
| Verificación de la corrección | Repetir sim2 E. |
| Estado vs auditoría anterior | Nuevo (efecto secundario del arreglo de STK-03) |

### STK2-19 — Cargas repetidas a mano que la app no detecta

| Campo | Valor |
|---|---|
| Identificador | STK2-19 |
| Agente | 5 – Farmacia y stock |
| Módulo | Ingreso, ajustes, cierre de cirugía |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | El doble toque está bien resuelto, pero no hay aviso cuando la misma carga se repite a propósito o por distracción: (a) mismo proveedor, remito, producto y cantidad ingresados dos veces; (b) ajuste "Devolución a stock" de unidades que ya volvieron en el cierre de la cirugía; (c) en el cierre se puede escribir que volvió más de lo entregado. |
| Evidencia concreta | sim3 K3.3: el mismo remito "R-DT", producto y cantidad cargado otra vez con un segundo de diferencia → "Ingreso guardado." sin aviso. sim6 E: devolución a mano de 3 propofol ya devueltos en el cierre → stock 138 (físico 135). sim6 D: "volvieron 50" con 5 entregados → se acepta; el stock no se infla (135, correcto) pero queda "sobran 47". |
| Archivo y ubicación | public/app.html:1815-1822 (`ingsave`), 1823-1828 (`ajsave`), 1766-1769 (`cierreok`) |
| Pasos para reproducir | Ver evidencia. |
| Resultado esperado | Aviso "Ya hay un ingreso igual de este remito"; "Devolución a stock" con referencia a la cirugía; tope en "Volvió". |
| Resultado observado | Sin avisos. |
| Impacto operativo | Stock inflado por cargas dobles. |
| Impacto económico | Bajo a medio según el producto. |
| Solución propuesta | Usar el mismo aviso de "tocá Guardar de nuevo" que ya existe para facturas repetidas. |
| Complejidad (horas) | 3 a 4 |
| Verificación de la corrección | Repetir sim3 K3.3 y sim6 D-E: aparecen los avisos. |
| Estado vs auditoría anterior | Nuevo para (a) y (c); Sigue (STK-16) para (b) |

### STK2-20 — No hay depósitos ni transferencias de mercadería

| Campo | Valor |
|---|---|
| Identificador | STK2-20 |
| Agente | 5 – Farmacia y stock |
| Módulo | Stock |
| Tipo | Funcionalidad pendiente |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | La clínica tiene varios depósitos, pero la app lleva un solo número por producto. El único "pase" que existe (`t:"transf"`) es entre cuentas de caja, no de mercadería. La valorización es siempre al último precio de compra (no hay promedio ponderado); el balance agrega el precio de reposición, que carga administración a mano. |
| Evidencia concreta | Código: no hay ningún campo de depósito en `ing`, `aj`, `cx`. Texto del conteo (l.1436): "Si un producto está en más de un depósito, sumá todo". Captura `02_balance_aguja18_costo.png`: "322 con stock y sin precio de reposición". |
| Archivo y ubicación | public/app.html:376-399, 1436, 986-990 |
| Pasos para reproducir | Buscar dónde indicar el depósito en un ingreso: no existe. |
| Resultado esperado | Al menos farmacia central, quirófanos y carro de paro, con pases entre ellos. |
| Resultado observado | Un solo stock total. |
| Impacto operativo | No se sabe dónde está la mercadería; el conteo por depósito no se puede conciliar. |
| Impacto económico | Bajo. |
| Solución propuesta | Decidir con Paula si hace falta. Si sí: campo `dep` en los movimientos y registro de pase. Acordar con el contador el criterio de valorización. |
| Complejidad (horas) | 16 a 24 |
| Verificación de la corrección | Pasar 5 unidades de farmacia a quirófano 2 y ver los dos saldos. |
| Estado vs auditoría anterior | Sigue (STK-16) |

### STK2-21 — Un registro rechazado por el servidor se sigue viendo en pantalla y el aviso no dice cuál fue

| Campo | Valor |
|---|---|
| Identificador | STK2-21 |
| Agente | 5 – Farmacia y stock |
| Módulo | Cola de envío (`shim.js`) |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Baja (solo cuando hay un rechazo) |
| Descripción | Cuando el servidor rechaza un registro, la app primero muestra "Registrado" o "Cerrada", después lo aparta y avisa. Pero no vuelve a dibujar la pantalla: el stock sigue contando el registro rechazado hasta el próximo cambio. El aviso dice "un ajuste de stock" o "un registro", sin producto ni paciente. |
| Evidencia concreta | sim5 modo rechazar, A5: rotura rechazada (400), el stock mostrado sigue en 162 (con la rotura) cuando lo guardado es 163; A6: tras el segundo rechazo muestra 151. sim3 K1.2: Brenda ve "Cerrada con 1 diferencia(s)" y su cierre fue rechazado. |
| Archivo y ubicación | public/shim.js:105-110 (`apartar` no llama a `notify()`), 196 (texto del aviso) |
| Pasos para reproducir | Provocar un rechazo (por ejemplo, sim3 K1) y mirar el stock en el celular rechazado antes de tocar nada. |
| Resultado esperado | La pantalla vuelve al valor real en el acto y el aviso nombra el producto o el paciente. |
| Resultado observado | Pantalla desactualizada por unos segundos o minutos; aviso genérico. |
| Impacto operativo | Confusión justo en el caso en que hay que recargar algo. |
| Impacto económico | Bajo. |
| Solución propuesta | Llamar a `notify()` al apartar; incluir producto, paciente o cirujano en el aviso. |
| Complejidad (horas) | 1 a 2 |
| Verificación de la corrección | Repetir sim5 A5 en modo rechazar: el stock mostrado es 163 apenas llega el rechazo. |
| Estado vs auditoría anterior | Nuevo (código de la etapa 0) |

### STK2-22 — Productos con costo $ 0: la app los lista, pero deja cargar la cirugía sin aviso

| Campo | Valor |
|---|---|
| Identificador | STK2-22 |
| Agente | 5 – Farmacia y stock |
| Módulo | Costos, cirugía, Control de stock |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | 19 productos del catálogo tienen costo $ 0; 3 de ellos tienen stock o consumo. La tarjeta nueva "Costos para revisar" de Control de stock los lista bien, y también cuenta los costos de más de 2 meses. Falta el aviso en el momento: una cirugía que usa un producto de costo $ 0 se guarda sin advertencia y con $ 0 a cobrar. |
| Evidencia concreta | sim4 Z1: `{"total":19,"conStockOConsumo":3,"tarjetaControl":["COSTOS PARA REVISAR","","3 producto(s) que se usan tienen costo $ 0: fuera del módulo se cobrarían $ 0. …"]}`. Z2-Z3: cirugía con Iodopovidona → "Cirugía guardada."; `{"itemCosto":0,"exc":0,"fac":0,"rev":[84]}` (queda marcada "para revisar" en la liquidación). |
| Archivo y ubicación | public/app.html:1481-1482 (tarjeta), 256 (`prViejo`), 1793 (`rev`) |
| Pasos para reproducir | Cargar una cirugía con "Iodopovidona Sol al 4% 5ML". |
| Resultado esperado | Aviso al cargar y acceso directo para completar el costo. |
| Resultado observado | Solo se ve después, en Control de stock o en la liquidación. |
| Impacto operativo | Bajo. |
| Impacto económico | Insumos que se cobrarían $ 0 si nadie revisa. |
| Solución propuesta | Cargar el costo de los 3 productos en uso; aviso al guardar la cirugía. |
| Complejidad (horas) | 1 a 2 |
| Verificación de la corrección | Repetir sim4 Z2: aparece el aviso. |
| Estado vs auditoría anterior | Nuevo (la tarjeta "Costos para revisar" es de la etapa 2 y funciona) |

## Lo que está bien y conviene no romper

- El stock se rehace desde los movimientos: no hay un saldo que se pueda desincronizar. 60 de 60 comparaciones.
- La regla "sale el máximo entre entregado − devuelto y lo usado" funciona en cirugía y en canasto compartido. Anular una cirugía devuelve el stock en los tres estados (sim4 L1-L3: 43, 43, 43).
- Canasto compartido: cada cirugía descuenta lo suyo, el canasto descuenta lo no asignado, y al cerrar el total cuadra (sim4 CC6: propofol 130, agujas 402, coincide con el cálculo aparte). No deja anular un canasto con cirugías cargadas.
- Kits: cargan los insumos y descuentan bien (sim4 K). Los 5 kits iniciales son un solo producto "Equipo …" cada uno.
- Dos celulares cerrando la misma cirugía: el segundo se rechaza y se avisa. Correcciones simultáneas de una lista se suman en vez de pisarse.
- Doble toque y reenvío de la cola: no duplican.
- Faltantes automáticos: un solo registro aunque 4 celulares lo detecten a la vez; no vuelve si alguien lo quita; vuelve después de un ingreso que no alcanza.
- "El proveedor de la última vez" funciona, también con un proveedor nuevo del padrón. El padrón valida el CUIT y no deja repetirlo.
- Ingreso sin precio y recepción sin precio no cambian el costo ni su fecha (en Stock).
- Con usuario personal, la firma del registro la pone el servidor (sim5 A6).
- Control de stock: el "faltante sin explicar" coincide con el cálculo aparte ($ 34.122 = 40 fentanilos × $ 644 + 12 adrenalinas × $ 696,80).

## Riesgo de diferencias entre stock físico y registrado

Con lo observado, el stock registrado se puede apartar del físico por estas vías, de mayor a menor peso:

1. **Lo que no se registra**: insumos nuevos sin alta (STK2-14), consumo que no se carga porque nada lo exige, mercadería en otro depósito (STK2-20).
2. **Errores de unidad**: caja contra unidad (STK2-13).
3. **Cargas dobles**: recepción repetida o de más (STK2-09), ingreso repetido y devolución a mano (STK2-19).
4. **Cirugías reabiertas** (STK2-01) y conteos con datos viejos (STK2-11).
5. **Falta de conteo sistemático** (STK2-17): hoy nada obliga a contar, así que las diferencias anteriores no se detectan.

### Controles que faltan para una farmacia quirúrgica real

Lo legal va marcado como **a revisar antes de producción** con un farmacéutico o director técnico. No son errores del software.

| Control | Estado en la app | Tipo |
|---|---|---|
| Stock por lote y vencimiento, salida FEFO | No existe | Operativo |
| Bloqueo o aviso de vencidos | No existe | Operativo y clínico |
| Trazabilidad lote → paciente; lectura de código GS1 | No existe | Legal (ANMAT, trazabilidad): a revisar antes de producción |
| Libro de estupefacientes y psicotrópicos inalterable, foliado, con firma del director médico | Borrador que cambia hacia atrás | Legal (Leyes 17.818 y 19.303): a revisar antes de producción |
| Doble firma en ajustes y descartes de controlados | No existe | Legal y operativo |
| Conteo ciego periódico con revisión | Programado y apagado | Operativo |
| Alta y baja de productos con responsable | No existe | Operativo |
| Unidades de compra y de uso | No existe | Operativo |
| Depósitos y pases internos | No existe | Operativo |
| Permisos de stock aplicados en el servidor | Solo en pantalla | Seguridad |
| Aviso de stock negativo y de recepción mayor a lo pedido | No existe | Operativo |
| Cadena de frío, cuarentena de recibidos, retiros de mercado | No existe | Legal y operativo: a revisar antes de producción |
| Habilitación de la farmacia y dirección técnica | Fuera de la app | Legal: a revisar antes de producción |

## Nota propuesta para farmacia y stock: 5,5 sobre 10

- **A favor (+):** cálculo de stock exacto en el flujo normal (60 de 60) y diseño sano; cierre simultáneo resuelto; "1.000" resuelto; costo que ya no se pisa con estimados; faltantes automáticos y último proveedor funcionando; padrón de proveedores.
- **En contra (−):** sigue la cirugía que se reabre (STK2-01); el servidor no aplica los permisos de stock (STK2-02); lotes, vencimientos y trazabilidad siguen sin existir como control (STK2-03, STK2-04); dos errores nuevos en código nuevo (validación de ajustes STK2-05 y balance STK2-06); recepción de órdenes con varios huecos (STK2-09); libro de psicotrópicos como borrador (STK2-12); sin alta de productos ni unidades.
- La nota anterior equivalía a 5,2. Sube poco porque se arreglaron 2 de 16 hallazgos y aparecieron 2 errores nuevos de impacto medio.

Aporte sugerido a las dimensiones del Índice: **Funcionamiento y QA**: el flujo principal de farmacia funciona y es exacto, pero hay 8 errores comprobados en casos borde reales. **Integridad de datos**: mejora por el control de escrituras simultáneas; resta por STK2-01, STK2-05, STK2-06, STK2-09 y STK2-16.

## Recomendaciones (orden sugerido)

1. **Antes de activar el modo "rechazar":** corregir la regla de ajustes (STK2-05). Si no, farmacia se queda sin poder registrar roturas ni conteos.
2. **Esta semana (cambios chicos):** STK2-01 (no guardar "lo usado" en una cirugía cerrada), STK2-06 (una sola regla de costo para Stock y Balance), STK2-09 (no recibir sobre orden anulada; aviso si llega de más), STK2-21.
3. **Este mes:** STK2-02 (permisos de stock en el servidor), STK2-07 y STK2-08 (avisos de negativo), STK2-10 (recepciones sin precio a la vista), STK2-11 (conteo absoluto), STK2-15 (fecha argentina), STK2-17 (decidir el conteo del día).
4. **Próximo trimestre:** STK2-14 (alta de productos), STK2-13 (unidades), STK2-03 y STK2-04 (lotes, FEFO, vencidos, lote por paciente), STK2-12 (libro), con un farmacéutico.
5. **Pruebas automáticas:** pasar `sim1.js` (60 comparaciones) y `sim3.js` (dos celulares) a la batería `pruebas/e2e`, y sumar una prueba que compare Stock contra Balance.

## Vistos al pasar (para la revisión cruzada)

- **Seguridad:** STK2-02 es la parte de stock de C-01. Además, en las actualizaciones (cierre, corrección, consumo) el servidor no pone la firma: `cierre.por`, `cons.por` y `corr[].por` los escribe el celular (`server.js:440` solo corrige `por` en altas).
- **Testing / Arquitectura:** `/tmp/audit2/srv.sh` no aplica `EXTRA_ENV` (da "command not found"); funcionó exportando la variable antes. La función `mesTxt` sigue definida dos veces en `app.html` (l.1092 y l.2098), con el mismo resultado.
- **Financiera:** el control de factura contra orden usa el precio de la orden, no el precio de factura cargado en la recepción (`ocRecVal`, l.772): tras recibir con otro precio, el control puede marcar diferencias que no existen. No lo probé a fondo.
- **Liquidaciones / Rentabilidad:** STK2-10 y STK2-22 afectan "insumos al costo + 26 %". `costoAl` solo se usa en las pantallas de Dirección (l.2670 y l.2820) y corta por fecha UTC (STK2-15).
- **UX:** el selector de fecha del balance se vio en formato mes/día/año en el navegador de prueba (depende del idioma del dispositivo).
