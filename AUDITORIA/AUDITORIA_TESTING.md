# Auditoría de testing automatizado · Farmacia de Quirófano (segunda auditoría)

Agente 8 – Ingeniero de testing automatizado · 2026-12-14 · código auditado: rama `claude/auditoria-2` (= `main` con los PR 41 a 53).

## Resumen para directores

- **Hay un avance grande y real.** Hace dos días la app no tenía ninguna prueba automática. Hoy tiene una batería de **119 pruebas** que corre sola en cada cambio (GitHub Actions) y tarda un minuto y cuarto.
- **Resultado real, medido por mí:** corrí la batería completa 3 veces seguidas y una cuarta en el orden exacto que usa GitHub. Las 4 veces dio lo mismo: **116 pasan, 0 fallan, 3 quedan marcadas como pendientes conocidos**. No encontré pruebas inestables (que a veces pasan y a veces no).
- **Pero "todo en verde" hoy no significa "la app está bien".** Escribí 43 pruebas nuevas sobre lo que la batería no mira. **16 fallan por errores reales de la app** (plata, permisos y validación de datos), con la batería oficial en verde.
- **Hice "pruebas de mutación":** rompí a propósito 38 reglas del sistema, una por vez, en una copia. La batería se dio cuenta en 25 casos y **no se dio cuenta en 13** (detalle en la sección 4).
- **Las pruebas no frenan nada.** La rama principal no está protegida (lo confirmó GitHub: "Branch not protected") y Render publica cada cambio aunque las pruebas fallen. Hoy la batería avisa, pero no impide que un error llegue a la clínica.
- **Lo que más plata mueve casi no tiene prueba.** De 148 acciones de pantalla, 128 no tienen ninguna prueba: caja completa, sueldos, liquidación en PDF y por mail, órdenes de compra y recepción, canasto compartido, conteo de stock, importaciones, tablero de Dirección y portal del médico por pantalla.
- **Todas las pruebas de pantalla entran con la clave común**, que es el modo en que el servidor no restringe nada. El modo con usuario y clave por persona (el que va a regir) se prueba solo "por atrás", no por pantalla.
- **La batería no se corre nunca en el modo "rechazar" de la validación.** Cuando se active, 3 pruebas oficiales fallan (por datos de prueba incompletos, no por la app).
- **No hay ninguna prueba de restauración de backup, de carga (muchos registros o muchas personas a la vez) ni de las integraciones** (Xubio, Treelan, lectura de facturas, envío real de mail).
- **Los 3 pendientes conocidos siguen pendientes:** montos con coma de miles (TST-13a), "Salir" con clave común (TST-14) y cirugía que cruza la medianoche (TST-15).
- **Nota propuesta para la red de pruebas: 5 sobre 10** (la anterior fue 1). Existe, es estable, es rápida y detecta bien lo que mira. Le falta mirar la mitad de la plata, bloquear la publicación y ser probada contra errores inducidos.

## Alcance y método

**Qué ejecuté (comprobado, con salida guardada en `AUDITORIA/evidencias/testing/`):**

1. La batería oficial `pruebas/run.sh` completa, 3 veces seguidas (`corrida-1.txt`, `corrida-2.txt`, `corrida-3.txt`), una vez con `VALIDACION=rechazar` (`corrida-R.txt`) y una vez en el orden de pasos de GitHub Actions (`corrida-orden-ci.txt`). Siempre contra un servidor local (`127.0.0.1`) y una base descartable.
2. Cobertura medida del servidor con la herramienta de Node (`NODE_V8_COVERAGE`): `cobertura-servidor.txt`. Script: `AUDITORIA/scripts/testing/cobertura-servidor.js`.
3. Inventario cruzado: cada acción de pantalla, función de cálculo, dirección del servidor y tipo de registro que existe en el código, buscada por nombre en los archivos de `pruebas/`: `inventario.txt`. Script: `inventario.js`.
4. Pruebas de mutación: 38 reglas rotas a propósito, una por vez, sobre una **copia** del repo en `/tmp` (nunca sobre el repo). Script: `mutaciones.js`. Resultado: `mutaciones.txt`.
5. 43 pruebas nuevas (10 archivos en `AUDITORIA/scripts/testing/nuevas/`), corridas contra mi servidor local en los dos modos de validación: `nuevas-registrar.txt` y `nuevas-rechazar.txt`. Se corren con `AUDITORIA/scripts/testing/correr-nuevas.sh`.
6. Lectura de `.github/workflows/pruebas.yml`, `render.yaml`, `package.json`, y consultas de solo lectura a GitHub (`gh api .../branches/main/protection` y `gh run list`).

**Qué NO pude auditar (cobertura real de esta auditoría):**

- La cobertura de líneas de `public/app.html` (donde vive toda la lógica de negocio). No se midió: es un solo bloque de código dentro de una página y no hay instrumentación confiable sin separarlo. Para `app.html` solo informo el cruce por nombre (qué funciones aparecen en alguna prueba), que es más débil que una cobertura medida.
- La configuración real de Render (si tiene "Auto-Deploy" o "After CI Checks Pass"). Solo leí `render.yaml`, que no dice nada al respecto; el panel de Render no se puede consultar sin tocar producción. Queda como **a confirmar por Juan en el panel**.
- Pruebas de carga reales (muchas personas a la vez, base de varios años). No las ejecuté; el agente de rendimiento tiene su propio informe.
- Envío real de mail, Xubio, Treelan y lectura de facturas con IA: prohibido salir de `127.0.0.1`. Solo medí que la batería no los ejercita.
- Restauración de un backup de producción: no hay acceso (ni corresponde). Solo verifiqué que la batería no tiene ninguna prueba de restauración.
- El service worker (lo que permite abrir la app sin conexión) y el comportamiento en teléfonos reales (iPhone/Safari). Playwright corre solo Chromium.
- No corrí las mutaciones más de una vez cada una. Una mutación "detectada" podría deberse a una falla casual; revisé que las pruebas que la detectan tengan relación con la regla rota (ver tabla).

## 1. Resultado real de la batería

| Corrida | Pruebas | Pasan | Fallan | Pendientes (TODO) | Tiempo |
|---|---|---|---|---|---|
| 1 (`./run.sh`) | 119 | 116 | 0 | 3 | 74,5 s |
| 2 (`./run.sh`) | 119 | 116 | 0 | 3 | 79,8 s |
| 3 (`./run.sh`) | 119 | 116 | 0 | 3 | 76,0 s |
| Orden de GitHub Actions (3 pasos) | 25 + 79 + 15 = 119 | 116 | 0 | 3 | 0,4 + 49,3 + 25,7 s |
| R (`VALIDACION=rechazar`) | 119 | 113 | **3** | 3 | 76,3 s |

- **Inestables:** ninguna. Las 3 corridas dieron exactamente las mismas 119 pruebas con el mismo resultado (comparación automática de nombres y resultados).
- **Tiempo:** 27 de los ~75 segundos son dos pruebas con esperas fijas (15,1 s y 12,1 s). El resto corre en menos de 7 s por prueba.
- **Composición:** 25 unitarias de cálculo (corren dentro de un navegador, sin servidor), 54 de API, 12 de permisos, 13 de concurrencia y 15 de punta a punta por pantalla (E2E).
- **En GitHub:** las últimas 25 ejecuciones del flujo `pruebas` (PR 45 a 53 y sus merges) terminaron en `success` (consulta de solo lectura `gh run list`, 2026-12-14).
- **Los 3 pendientes (TODO)** son pruebas que afirman lo correcto y hoy fallan; están marcadas para no poner la batería en rojo:
  - **TST-13a:** `pm('1,234.56')` da 1,23456 y `pm('0.500')` da 500. Un monto con coma de miles se lee mil veces menor. Sigue (lo detalla FIN2-16).
  - **TST-14:** con la clave común, "Salir" no corta la sesión; la cookie copiada sirve hasta 180 días. Con usuario propio sí corta (prueba en verde). Sigue en parte (SEC2-08).
  - **TST-15:** una cirugía de 22:00 a 01:00 queda "sin horario" y no cobra tiempo excedido. Sigue (FIN2-17).
- **Modo rechazar:** fallan 3 pruebas oficiales. No es un error de la app: las propias pruebas cargan cirugías sin fecha o sin cirujano como dato de partida y el servidor (bien) las rechaza. Ver TST2-04.

## 2. Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| TST-01 Sin pruebas ni integración continua | **PARCIAL** | Hay 119 pruebas y corren en cada PR y cada push (25 ejecuciones en `success`). Pero no bloquean: rama sin protección y Render publica igual (TST2-01). |
| TST-02 El servidor no conoce usuarias ni roles | **PARCIAL** | Con usuario propio: 12 pruebas de permisos en verde. Con clave común (por defecto) no rige nada, y con usuario propio quedan huecos que la batería no ve (TST2-02: 7 pruebas nuevas fallan). |
| TST-03 Freno de intentos evadible con X-Forwarded-For | **CORREGIDO** | `TST-03: el freno no se puede evadir…` pasa en las 4 corridas. Solo probado con `TRUST_PROXY=1`. |
| TST-04 SVG ejecuta código | **CORREGIDO** | `TST-04`, `TST-04b`, `TST-04c` pasan (no se puede subir; uno viejo se descarga y no ejecuta). |
| TST-05 Registro con error 500 o de más de 2 MB traba la cola | **CORREGIDO** | `# respuesta a 2,1 MB: 413`; `# a los 15 s: pendientes 0 … la cirugía llegó: true`. |
| TST-06 Un registro inválido descarta uno válido | **CORREGIDO** | `# rechazados en el celular: ["id con espacios"] | A en servidor: true | C en servidor: true`. |
| TST-07 Dos personas agregan a la misma lista: se pierde una | **CORREGIDO** | `# items finales: [[89,1,418.5],[291,0.5,900],[56,1,16000]]` (antes quedaban 2). Depende de que el celular mande `prev` (DAT2-10). |
| TST-08 Número de orden de compra repetido | **CORREGIDO** | El número lo da el servidor; prueba nueva N05e: 20 órdenes a la vez, 20 números distintos y seguidos. |
| TST-09 JSON mal formado da 500 | **CORREGIDO** | `TST-09: JSON mal formado debería dar 400` pasa. |
| TST-10 El portal del médico guarda parte de un envío con error | **CORREGIDO** | `TST-10: un lote del médico con una operación inválida no debería guardar las válidas` pasa. |
| TST-11 Unir médicos sin clave de Dirección | **PARCIAL** | La prueba pasa para el alta. El agente de seguridad muestra otro camino sin prueba (SEC2-05, `update` de un alias). |
| TST-12 Una fecha mala deja afuera a Administración y Dirección | **PARCIAL** | Por pantalla ya no se puede guardar sin fecha (`Falta la fecha de la cirugía.`). Pero con el dato malo cargado, Inicio de Agustina y de Juan muestra "No se pudo mostrar esta pantalla" **y la prueba pasa igual** (TST2-06 y TST2-07). |
| TST-13 `pm()` convierte formatos ambiguos | **SIGUE** | TODO `TST-13a` falla en las 4 corridas. |
| TST-14 Salir no cierra la sesión | **PARCIAL** | Con usuario propio corta (verde). Con clave común sigue (TODO). |
| TST-15 Cirugía que cruza la medianoche | **SIGUE** | TODO `TST-15` falla en las 4 corridas: `22:00 a 01:00 → duración null`. |
| TST-16 La lógica no se puede probar sin navegador | **SIGUE** | Las 25 unitarias siguen abriendo `app.html` en Chromium. `app.html` creció a ~470 KB. No hay cobertura medible (TST2-10). |

Resumen: 8 corregidos, 5 parciales, 3 siguen, 0 sin verificar.

## 3. Cobertura medida

**Servidor (medida de verdad, con la batería oficial completa):**

| Archivo | Líneas de código | Líneas con algo ejecutado | Funciones con nombre ejecutadas |
|---|---|---|---|
| `server.js` | 708 | 595 (84,0 %) | 37 de 42 |
| `permisos.js` | 45 | 45 (100 %) | 5 de 5 |
| `validar.js` | 33 | 33 (100 %) | 11 de 12 |
| `xubio.js` | 109 | 21 (19,3 %) | **0 de 9** |
| `treelan.js` | 133 | 34 (25,6 %) | 5 de 17 |
| **Total servidor** | 1.028 | 728 (70,8 %) | 58 de 85 |

Aclaración importante: "línea ejecutada" no quiere decir "regla comprobada". `permisos.js` y `validar.js` tienen 100 % de líneas ejecutadas y, sin embargo, 5 de las 8 mutaciones que hice en esos dos archivos pasaron sin que nadie se entere (sección 4). Las líneas se recorren, pero casi ninguna prueba mira el resultado tipo por tipo.

**Navegador (`public/app.html`, donde está la lógica de negocio): NO MEDIDA.** No informo porcentaje. Lo que sí conté, por nombre:

| Qué | Total en el código | Con al menos una prueba | Sin ninguna |
|---|---|---|---|
| Acciones de pantalla (botones, `A.*`) | 148 | 20 | **128** |
| Funciones de cálculo y de apoyo | 266 | 35 | **231** |
| Direcciones del servidor (endpoints) | 39 | 23 | 16 |
| Tipos de registro (`t`) | 34 | 20 | 14 |
| Tipos protegidos por `permisos.js` con prueba de permiso | 20 | 7 | **13** |
| Tipos con reglas en `validar.js` ejercitados | 13 | 6 | 7 |

## 4. Calidad de las pruebas: mutaciones

Una "mutación" es romper a propósito una regla del programa (por ejemplo, quitar el control que impide a una circulante cargar un pago) y correr la batería. Si la batería sigue en verde, la mutación "sobrevivió": ese error llegaría a producción sin que nadie se entere.

Hice 38 mutaciones, una por vez, sobre una copia en `/tmp`: 24 en el servidor (permisos, validación, sesiones, integraciones) y 14 en las cuentas de `app.html` (stock, plata, liquidación). Para cada una corrí primero el grupo de pruebas donde debería saltar y, si no saltó, la batería completa.

**Resultado: 25 detectadas y 13 sobreviven (34 %).** En el servidor: 15 de 24 detectadas. En las cuentas de `app.html`: 10 de 14 detectadas.

| N.º | Archivo | Regla rota a propósito | Resultado | Prueba que la detectó (primera) |
|---|---|---|---|---|
| S01 | permisos.js | Filtro de lectura por perfil apagado: todos reciben caja, sueldos y cuentas | Detectada | E1-2: cada perfil recibe solo lo que puede ver (las circulantes no reciben caja, sueldos,  |
| S02 | permisos.js | Filtro de lectura parcial: las circulantes reciben ingresos de caja, transferencias y arqueos | **SOBREVIVE** | — |
| S03 | permisos.js | Filtro de lectura parcial: las circulantes reciben cargos, historial, fichas y cierres de médicos | **SOBREVIVE** | — |
| S04 | permisos.js | Permiso de escritura por grupo apagado (una circulante carga pagos y cambia precios) | Detectada | TST-02a: un pago de médico (mcobro, solo Administración) no se acepta de una circulante |
| S05 | permisos.js | Cualquiera anula registros de otra persona | Detectada | TST-02d: anular un registro ajeno necesita permiso; la anulación queda firmada por quien l |
| S06 | permisos.js | IVA de plástica, precio de fusión y margen de salto los cambia cualquiera | **SOBREVIVE** | — |
| S07 | server.js | Sin 409 de 'prev': la última escritura pisa en silencio | Detectada | E1-5: si otra persona cambió el mismo campo, el servidor avisa (409) en vez de pisar |
| S08 | server.js | Freno de intentos de clave apagado | Detectada | freno de intentos: al 11.º intento desde la misma IP responde 429 (aunque la clave sea cor |
| S09 | server.js | Un 'set' reemplaza entero un registro existente | **SOBREVIVE** | — |
| S10 | server.js | Una anulación se puede quitar o cambiar | Detectada | E1-3: una anulación no se quita ni se cambia |
| S11 | server.js | La firma 'por' se puede falsificar | Detectada | lo que carga queda firmado por la persona real, aunque el celular diga otro nombre (SEG-06 |
| S12 | server.js | Portal del médico: un médico recibe cargos, pagos y fichas de TODOS los médicos | Detectada | cada médico ve solo lo suyo: nada de otros médicos, stock ni compras |
| S13 | server.js | Número de orden de compra repetido | Detectada | dos celulares arman una OC a la vez: el número se repite y luego se corrige solo (fixRepet |
| S14 | server.js | Backup completo sin clave de Dirección | Detectada | backup: con la clave del equipo sola, 403; con Dirección trae docs y dir_log (SEG-12) |
| S15 | server.js | Lote no atómico: si una operación falla, las anteriores quedan guardadas | Detectada | lote con una operación inválida en el medio: no se guarda NINGUNA (transacción) |
| S16 | validar.js | Validación: un ingreso de mercadería con cantidad negativa o de texto pasa sin aviso | **SOBREVIVE** | — |
| S17 | validar.js | Validación: un pago a proveedor sin monto o sin fecha pasa sin aviso | **SOBREVIVE** | — |
| S18 | server.js | El perfil 'solo ver' puede grabar | **SOBREVIVE** | — |
| S19 | server.js | Cualquiera manda mails de liquidación | Detectada | E1-8: una circulante no puede mandar liquidaciones |
| S20 | server.js | La misma factura se puede mandar dos veces a Xubio | **SOBREVIVE** | — |
| S21 | server.js | Unir cuentas de médicos sin clave de Dirección | Detectada | TST-11: unir cuentas de médicos (malias) debería requerir la clave de Dirección |
| S22 | server.js | Una sesión personal vencida sigue valiendo | **SOBREVIVE** | — |
| S23 | server.js | Cuota diaria de archivos apagada | Detectada | E1-9: cuota de archivos por día (el portal del médico, más estricta) |
| S24 | server.js | Liquidación enviada a un mail que cargó el médico sin aprobación | Detectada | E1-8: un mail que cargó el propio médico no se usa hasta que Administración lo confirme |
| A01 | public/app.html | Stock al cerrar la cirugía: la devolución no vuelve al stock | Detectada | stock: inicial + ingresos − salidas de cirugía ± ajustes; lo anulado no cuenta |
| A02 | public/app.html | pm(): '85.430' se lee 85,43 en vez de 85.430 | Detectada | pm(): montos en formato argentino |
| A03 | public/app.html | Nota de crédito: se descuenta entera de cada factura (no se agota) | Detectada | E2-8: la nota de crédito se descuenta de la factura más vieja pendiente del mismo proveedo |
| A04 | public/app.html | Cierre de semana: un ajuste ya cobrado se vuelve a cobrar en cada cierre siguiente | Detectada | E2-5: cierre de semana: lo que cambia después va como ajuste en la siguiente y se absorbe  |
| A05 | public/app.html | Insumos fuera del módulo se facturan al costo, sin el 26 % | Detectada | calcMod(): oftalmología — incluido en el módulo, excedente al costo y a facturar costo + 2 |
| A06 | public/app.html | Tiempo excedido: no se cobra la fracción de hora | Detectada | liqCx(): plástica cobra tiempo excedido por hora o fracción; oftalmología no |
| A07 | public/app.html | Cuenta del médico: un pago anulado sigue descontando | Detectada | cuenta del médico: cirugía cerrada + cargo − pagos; lo anulado no cuenta |
| A08 | public/app.html | Costo con historia: una cirugía vieja toma el costo de hoy | Detectada | E2-6: el costo guarda historia; un ingreso sin precio (estimado) no pisa el costo |
| A09 | public/app.html | Cheque a futuro cuenta en el banco el mismo día que se carga | Detectada | E2-1: un cheque o e-cheq cuenta en el banco el día de cobro; antes queda por acreditar o p |
| A10 | public/app.html | Canasto compartido cerrado: la devolución no vuelve al stock | Detectada | canasto compartido: descuenta lo no asignado a ninguna cirugía; al cerrar, la diferencia q |
| A11 | public/app.html | Aviso de lotes por vencer: nunca avisa | **SOBREVIVE** | — |
| A12 | public/app.html | Deudas vencidas de médicos: la lista sale siempre vacía | **SOBREVIVE** | — |
| A13 | public/app.html | Caja en dólares: suma los pesos como si fueran dólares | **SOBREVIVE** | — |
| A14 | public/app.html | Transferencia entre cuentas: entra en destino pero no sale del origen (plata duplicada) | **SOBREVIVE** | — |

Lectura del resultado:

- **Lo bueno:** las cuentas centrales de plata y stock están bien cuidadas. Romper la devolución al stock, el 26 % de recargo, la fracción de hora, la nota de crédito, el costo con historia, el cheque a futuro o el pago anulado hace fallar una prueba unitaria en menos de un segundo.
- **Sobreviven en permisos (S02, S03, S06, S09, S18):** la batería prueba el filtro de lectura y la escritura con uno o dos tipos por grupo. Si mañana un cambio deja de ocultar los arqueos o los cargos de médicos a las circulantes, o deja que cualquiera cambie el IVA de plástica, nada falla. La prueba de "solo ver" usa un egreso, que ya está frenado por otra regla; la de "no reemplazar un registro" cambia el tipo, que también frena otra regla.
- **Sobreviven en validación (S16, S17):** se puede vaciar la regla de pagos a proveedores o de ingresos de mercadería sin que nadie lo note.
- **Sobreviven en sesiones e integraciones (S20, S22):** nadie prueba que una sesión vencida deje de servir ni que una factura no se mande dos veces a Xubio.
- **Sobreviven en caja y avisos (A11 a A14):** una transferencia que duplica la plata, la caja en dólares que suma pesos, el aviso de lotes por vencer que nunca avisa y la lista de deudas vencidas siempre vacía pasan con las 119 pruebas en verde.
- **Las pruebas nuevas cierran 11 de las 13:** N01a/N01b (S02, S03, S06), N03c (S16, S17), N05a (S22), N06b (S20), N08a (A14), N08c (A13), N09c (A11). No cubren S09, S18 ni A12; quedan como pruebas a escribir. Aclaración: esta correspondencia es por lo que cada prueba afirma; no volví a correr las mutaciones contra las pruebas nuevas.

## 5. Qué encontraron las pruebas nuevas (43 pruebas, 16 fallan por errores reales)

Las 10 pruebas nuevas están en `AUDITORIA/scripts/testing/nuevas/` y se pueden sumar a `pruebas/` tal cual (cambiando una línea de cada archivo). Resultado real, igual en los dos modos de validación: **43 pruebas, 27 pasan, 16 fallan**.

| Prueba nueva | Resultado | Qué muestra | Lo detalla |
|---|---|---|---|
| N01a escritura: 20 tipos con plata × 6 perfiles | Pasa | La matriz de escritura de `permisos.js` se cumple para los 20 tipos | — |
| N01b lectura: 14 tipos × 6 perfiles | Pasa | Cada perfil recibe solo lo que puede ver | — |
| **N01c** stock | **Falla** | "Otra circulante" y Administración ajustan stock y cargan ingresos por fuera de la pantalla (200) | SEC2-03 |
| **N01d** configuración | **Falla** | "Otra circulante" cambia mínimos, IVA, libro de psicotrópicos, control y kits (200) | SEC2-03 |
| **N02a, N02b** firma | **Fallan** | Con `create` o con `update` sobre un registro nuevo, la firma queda como "Juan" aunque lo cargó otra persona | SEC2-10, DAT2-07 |
| **N02c** apropiarse y anular | **Falla** | Una circulante cambia la firma de una cirugía de la jefa y después la anula | SEC2-03, DAT2-07 |
| **N02d** valor cobrado | **Falla** | "Otra circulante" cambia el módulo de una cirugía cerrada de $ 598.000 a $ 1 | FIN2-03 |
| **N03a, N03b** validación | **Fallan** | Una cirugía sin fecha o un pago sin monto creados con `update` entran sin rechazo y sin aviso, **también en modo rechazar** | DAT2-06 |
| N03c reglas por tipo | Pasa | Las reglas de `validar.js` que la batería no ejercita funcionan | — |
| **N03d** | **Falla** | Transferencia o arqueo con importe de texto entran sin aviso | DAT2-06 |
| **N03e** | **Falla** | El 30 de febrero pasa como fecha válida | DAT2-06, QA2-13 |
| N04 lectura en tandas | Pasa | 5.600 registros: la circulante recibe en 2 tandas exactamente los 4.900 que puede ver | — |
| N05a–e sesiones y reintentos | Pasan (5) | Sesión vencida no sirve; reenvío no duplica; doble envío a la vez queda una vez; 20 órdenes con 20 números | — |
| N06a, N06b Xubio | Pasan | Factura inexistente o ya enviada no se envía | — |
| **N06c** Xubio por perfil | **Falla** | "Otra circulante" y "solo ver" llegan hasta el envío (422 por falta de configuración, no 403) | SEC2-06, INT2-02 |
| N07a–c portal del médico | Pasan (3) | Un médico no ve nada de otro; `/m/salir` y quitar acceso funcionan | — |
| N08a–d, N08g caja y cuenta | Pasan (5) | Transferencias, compra de dólares, cobro en dólares, medios que no mueven caja, cuenta del médico | — |
| **N08e** arqueo del día | **Falla** | Arqueo de $ 1.000 a la mañana y salida de $ 300 a la tarde con la misma fecha: la caja muestra $ 1.000 | FIN2-02, QA2-10 |
| **N08f** dos cierres | **Falla** | Dos cierres de la misma semana: al médico se le ajustan $ 2.000 en vez de $ 1.000 | FIN2-09, DAT2-09 |
| N09a–d stock | Pasan (4) | 200 historias al azar: el stock da igual sin importar el orden; anular deja todo como antes; vencimientos; costo | — |
| N10a pantallas por perfil (6) | 3 pasan, **3 fallan** | Con registros incompletos de otras pruebas, Control, Farmacia y Reportes no se muestran a jefa, Administración ni Dirección. Sola, con base limpia, pasan las 6 | TST2-07, QA2-04 |
| N10b cirugía completa con clave común apagada | Pasa | Entrega, consumo y cierre por pantalla con usuario propio; todo firmado por la persona real | — |

Dos fallas de la primera pasada resultaron errores **de mis pruebas**, no de la app, y los corregí antes de informar: una cirugía de siembra sin lista de insumos, y la ayuda `docs()` de la batería que lee solo los primeros 5.000 registros (TST2-11).

## 6. Integración continua y publicación

- **Qué corre** (`.github/workflows/pruebas.yml`): en cada PR y en cada push a `main`, con Postgres 16 descartable: chequeo de sintaxis, unitarias, API + permisos + concurrencia, y E2E. Si falla, sube el registro del servidor y las capturas. Límite de 15 minutos.
- **Qué pasa de verdad:** las últimas 25 ejecuciones dieron `success`.
- **No bloquea:** `gh api repos/juanvalen89/farmacia-quirofano/branches/main/protection` responde `404 Branch not protected`. Se puede hacer merge, o push directo a `main`, con las pruebas en rojo o sin esperar a que terminen.
- **Render publica igual:** `render.yaml` no tiene `autoDeploy: false` ni un paso previo de control. Por defecto Render publica cada push a `main` apenas llega, sin mirar el resultado de GitHub Actions (la opción "After CI Checks Pass" se elige en el panel y no pude verla: a confirmar).
- **Señal de cómo se usa hoy:** los PR 50, 51 y 52 se integraron a `main` en 45 segundos (14:59:23, 14:59:45 y 15:00:08 del 13/12), menos de lo que tarda una corrida. Cada merge se publicó antes de que terminara la prueba del anterior.
- **No hay prueba de humo después de publicar:** Render solo consulta `/healthz` (que el proceso responda y la base conteste). Nada comprueba que la pantalla cargue ni que se pueda entrar.
- **Diferencias entre GitHub y `run.sh`:** GitHub instala Playwright con `npm i --no-save playwright@1` (versión sin fijar, fuera de `package.json`) y corre los archivos en orden alfabético; `run.sh` usa otro orden. Probé los dos órdenes y dan lo mismo. GitHub no corre nunca con `VALIDACION=rechazar`.

## 7. Inventario de funcionalidades sin prueba, ordenado por riesgo

"Sin prueba" quiere decir que ningún archivo de `pruebas/` la nombra ni la ejercita. Incluye lo que señalaron los otros agentes en su sección "visto al pasar".

**A. Plata (riesgo alto)**

| Funcionalidad | Qué falta probar | Quién lo señaló |
|---|---|---|
| Caja: ingresos, pases entre cuentas, gastos fijos, cierre de mes, Excel | 12 de 15 acciones de Caja sin prueba (`cajaing`, `transf`, `cajafijo`, `cajafin`, `cajafinok`, `cajacsv`, `cajapf`…). Arqueo del mismo día (N08e falla) | FIN2-02, QA2-10 |
| Cierre de semana y de mes | Ajustes posteriores al cierre, dos cierres del mismo período (N08f falla), reabrir (`liqreabrir`), cierre mensual | Financiera ("no tiene casos de cierre con ajustes ni de conciliación"), FIN2-01, FIN2-09 |
| Liquidación a médicos: PDF, mail, Excel | `semdoc`, `sempdf`, `semmail`, `liqcsv`, `liqpagar`: sin prueba. El mail solo se prueba hasta "sin configurar" | INT2-08, INT2-09, INT2-10 |
| Cuenta del médico: cargos y aliases | `ctacargo`, `cobrasave`, `aliasok`: sin prueba por pantalla | FIN2-11, FIN2-14 |
| Sueldos y adelantos | `suesave`, `suecopy`, `adelDe`, `adelCuota`: ninguna prueba | FIN2-10 |
| Facturas en dólares y pago | El pago de una factura en dólares y la diferencia de cambio | FIN2-05 |
| Valores: módulo, IVA de plástica, fusión, salto | `modprsave`, `ivaplsave`, `fusprsave`, `saltomgsave` sin prueba por pantalla; permiso probado solo para `modpr` (mutación S06 sobrevive) | — |
| Tablero de Dirección (punto de equilibrio, rentabilidad) | 0 de ~40 funciones `d*` con prueba | Rentabilidad (propone `sembrar.js` + `verdad.js` + `comparar.js` como regresión) |
| Lectura de montos | Coma de miles (TODO TST-13a) | FIN2-16 |
| Importaciones (Excel de caja, historial, liquidaciones) | `impleer`, `impok`, `histimp`, `liqleer`, `liqok`: ninguna prueba | INT2-13, INT2-14, INT2-15, QA2-05, FIN2-12, FIN2-20 |
| Enviar a Xubio | 0 de 9 funciones de `xubio.js` ejecutadas; permiso por perfil (N06c falla); factura en dólares | INT2-01 a INT2-05, INT2-21, SEC2-06 |

**B. Stock (riesgo alto)**

| Funcionalidad | Qué falta probar | Quién lo señaló |
|---|---|---|
| Canasto compartido por pantalla | `ccent`, `ccadd`, `cccomp`, `cccerrar`, `ccok`: solo hay prueba de la cuenta, no del flujo | Farmacia (propone `sim1.js` y `sim3.js`) |
| Ajuste y conteo de stock | `ajsave`, `cntsave`, `cntrec`, `cntaj`: ninguna prueba | Farmacia ("sumar una prueba que compare Stock contra Balance") |
| Órdenes de compra y recepción | `ocnew`, `ocped`, `recibir`, `recsin`, `ocrec`: solo se prueba la numeración | — |
| Faltantes y mínimos | `autoFaltantes`, `minok`, `minauto`, `pedadd`: ninguna prueba | QA2-14 |
| Libro de psicotrópicos, kits, vencimientos | `libromark`, `kitsave`, `vencen`: sin prueba en la batería oficial (N09c nueva pasa) | SEC2-03 |
| Corrección de un cierre y reapertura | `cxcorr`, `corrok`; cirugía cerrada pisada desde otro celular | QA2-01 |

**C. Permisos y seguridad (riesgo alto)**

| Funcionalidad | Qué falta probar | Quién lo señaló |
|---|---|---|
| Matriz completa perfil × tipo | La batería prueba 7 de 20 tipos protegidos; mutaciones S02, S03 y S06 sobreviven | Seguridad ("`pruebas/permisos` no cubre SEC2-03, SEC2-05 ni Xubio por perfil") |
| Tipos operativos (stock, mínimos, kits, libro) | Ningún control ni prueba (N01c, N01d fallan) | SEC2-03 |
| `update` y `create`: firma y campos de plata | N02a–d fallan | SEC2-10, DAT2-07, FIN2-03 |
| Pantallas con usuario personal | Toda la E2E oficial entra con clave común (TST2-05) | — |
| Apagar la clave común sin clave personal de Dirección | Sin prueba del caso "quedan todos afuera" | SEC2-02, QA2-02 |
| Portal del médico por pantalla | Solo API; `/m/salir` sin prueba (N07 nuevas pasan) | INT2-19 |
| Lectura de facturas con IA, Treelan | `POST /api/factura/leer`, `/api/dir/treelan*`: sin prueba | SEC2-17, INT2-06, INT2-07, INT2-11 |

**D. Datos y operación (riesgo medio)**

| Funcionalidad | Qué falta probar | Quién lo señaló |
|---|---|---|
| Backup y restauración | Ninguna prueba restaura una copia y compara | Integridad ("no cubre backup ni restauración"), DAT2-01, DAT2-02, DAT2-14 |
| Dos pestañas sin conexión; respuesta perdida | Sin prueba | DAT2-04, DAT2-05 |
| Validación en modo rechazar | La batería no corre en ese modo (TST2-04) | DAT2-03, DAT2-06 |
| Service worker y versión de la app | `sw.js` sin prueba | DAT2-17 |
| Carga | Ninguna prueba con base grande salvo C-03 (4.041 registros) y N04 nueva (5.600) | — |
| Formularios: fechas futuras, cantidades negativas, doble toque | Solo B-11 (un caso de doble toque) | QA2-03, QA2-12, QA2-13 |
| Exportaciones CSV/Excel | `faccsv`, `balcsv`, `cajacsv`, `liqcsv`, `medcodcsv`: ninguna | INT2-16 |

Nota de entorno (visto por Farmacia e Integraciones): la ayuda `/tmp/audit2/srv.sh` no aplicaba `EXTRA_ENV`. En esta retoma ya funciona (`env ${EXTRA_ENV:-}`); lo usé para el modo rechazar.

## 8. Estrategia de pruebas que falta

| Tipo de prueba | Qué hay hoy | Qué falta (en orden de valor) |
|---|---|---|
| Unitarias | 25, dentro de Chromium | Sacar las cuentas de plata y stock a un archivo aparte (`calculos.js`) para probarlas en Node, medir cobertura y hacer mutación automática. Meta: 100 a 150 casos. |
| Integración (API) | 54 | Matriz completa de permisos (N01), firma con `create`/`update` (N02), validación en los dos modos (N03), paginado (N04), Xubio/Treelan/mail/IA contra servidores simulados locales (las cuatro admiten cambiar la dirección por variable). |
| E2E por pantalla | 15, todas con clave común | Repetir los flujos críticos con usuario personal (N10). Sumar: canasto compartido, orden de compra → recepción → factura → pago, caja del día con arqueo, cierre de semana con ajuste, liquidación PDF, portal del médico. |
| Regresión | Cada error corregido dejó su prueba (bien) | Regla escrita: ningún arreglo sin prueba que falle antes y pase después. Sumar como TODO los hallazgos P0/P1 de esta auditoría. |
| Formularios | 1 (doble toque) | Por cada formulario con plata: vacío, negativo, fecha futura, monto con coma de miles, doble toque, texto largo. |
| Permisos | 12 | Matriz perfil × tipo × operación (set, create, update, anular), generada desde `permisos.js` para que no quede vieja. |
| Concurrencia | 13 | Dos pestañas sin conexión, respuesta perdida, cierre de semana desde dos celulares, cirugía cerrada pisada. |
| Económicas | 14 unitarias de plata | "Verdad calculada aparte": un escenario sembrado y sus totales calculados por otro camino (lo hicieron Rentabilidad y Farmacia; falta pasarlo a la batería). Invariantes: la plata total no cambia con un pase; el saldo del médico es la suma de sus renglones. |
| Inventario | 2 unitarias + 2 E2E | Propiedades al azar (N09a), Stock contra Balance, vencimientos, conteo con diferencia. |
| Restauración de backup | Ninguna | Prueba mensual automática: bajar copia, restaurarla en una base vacía, levantar la app y comparar cantidades y saldos. |
| Carga | Ninguna | Base de 3 años sintética (50.000 registros): tiempo de primera carga y de cada pantalla en un celular medio; 20 celulares escribiendo a la vez. |
| Humo después de publicar | Ninguna | Tras cada despliegue: `/healthz`, login de un usuario de prueba y que la pantalla abra. Si falla, volver atrás. |
| Mutación | Manual (esta auditoría) | Dejar `mutaciones.js` como control trimestral; meta: que ninguna mutación de plata o permisos sobreviva. |

## 9. Hallazgos actuales

Resumen: **P0: 0 · P1: 3 · P2: 7 · P3: 2** (12 hallazgos). Los errores de la app que destaparon las pruebas nuevas ya están descritos por los agentes de Seguridad, Finanzas, Datos y Funcional (se citan); acá se informa lo propio de la red de pruebas.

### TST2-01 — Las pruebas no frenan nada: la rama principal no está protegida y Render publica aunque fallen

| Campo | Valor |
|---|---|
| Identificador | TST2-01 |
| Agente | 8 – Testing |
| Módulo | Integración continua y publicación |
| Tipo | Riesgo potencial |
| Gravedad | P1 alto |
| Probabilidad | Alta (es el camino normal de cada cambio) |
| Descripción | El flujo `pruebas` corre en cada PR y en cada push, pero su resultado no condiciona nada. GitHub no exige el control para integrar a `main`, se puede hacer push directo, y Render publica cada push a `main` sin esperar el resultado. Tampoco hay prueba de humo después de publicar. |
| Evidencia concreta | `gh api repos/juanvalen89/farmacia-quirofano/branches/main/protection` → `{"message":"Branch not protected","status":"404"}` (`evidencias/testing/ci-proteccion-rama.txt`). `render.yaml`: sin `autoDeploy` ni paso previo. `gh run list`: merges de los PR 50, 51 y 52 a las 14:59:23, 14:59:45 y 15:00:08 (45 s; la corrida tarda más). |
| Archivo y ubicación | `.github/workflows/pruebas.yml:3-6`; `render.yaml:1-9`; configuración del repo en GitHub |
| Pasos para reproducir | Correr el comando `gh api` de arriba. Abrir un PR con una prueba rota: el botón de merge sigue habilitado. |
| Resultado esperado | Sin pruebas en verde no se puede integrar a `main`, y Render publica solo si el control pasó. |
| Resultado observado | La rama no tiene ninguna regla. La publicación no depende de las pruebas. |
| Impacto operativo | Un cambio que rompe cirugías, stock o caja llega a la clínica en minutos aunque la batería lo haya detectado. |
| Impacto económico | Indirecto y alto: errores de cobro a médicos o de caja en producción que la batería ya sabía detectar. |
| Solución propuesta | (1) En GitHub: proteger `main`, exigir el control `pruebas` y PR obligatorio. (2) En Render: Auto-Deploy "After CI Checks Pass" (o `autoDeploy: false` y publicar con un "deploy hook" como último paso del flujo). (3) Paso de humo después de publicar. |
| Complejidad (horas) | 1 a 2 |
| Verificación de la corrección | El comando `gh api …/protection` devuelve la regla con `required_status_checks: pruebas`. Un PR con un error inducido no se puede integrar. |
| Estado vs auditoría anterior | Sigue (TST-01, la parte de "bloquear el merge") |

### TST2-02 — La batería da por bueno "permisos en el servidor" mirando 7 de 20 tipos y una sola forma de escribir

| Campo | Valor |
|---|---|
| Identificador | TST2-02 |
| Agente | 8 – Testing |
| Módulo | `pruebas/permisos` · `/api/write` |
| Tipo | Error comprobado (de la red de pruebas; destapa errores de la app) |
| Gravedad | P1 alto |
| Probabilidad | Alta (rige apenas se apague la clave común) |
| Descripción | Las 12 pruebas de permisos usan casi siempre `set` y los tipos `mcobro`, `modpr`, `egr`, `fac`, `pago`, `sueliq`, `mficha`. No prueban `create`, ni `update` sobre un registro nuevo o ajeno, ni los tipos de stock y configuración, ni Xubio. Con la batería en verde, 7 pruebas nuevas fallan por errores reales. |
| Evidencia concreta | `nuevas-registrar.txt`: `circ2 escribe aj: esperado 403, dio 200`; `circ2 escribe libro: esperado 403, dio 200`; N02a `actual: 'Juan'` (firma falsa); N02c `cambiar 'por': 200 … anular después: 200 | anulada: true`; N02d `respuesta 200 | modP quedó en 1 | fac quedó en 0`; N06c `circulante: 422 … | solo ver: 422`. `inventario.txt`: tipos protegidos con prueba 7, sin prueba 13. |
| Archivo y ubicación | `pruebas/permisos/servidor.test.js:16-95`; `server.js:440` (la firma solo se corrige con `set`); `server.js:574` (Xubio sin control de perfil); `permisos.js:20-28` |
| Pasos para reproducir | `cd AUDITORIA/scripts/testing && ./correr-nuevas.sh nuevas/n01-permisos-matriz.test.js nuevas/n02-firma-anulacion.test.js nuevas/n06-xubio.test.js` |
| Resultado esperado | Las pruebas de permisos recorren toda la matriz perfil × tipo × operación y fallan si un perfil hace algo que no le corresponde. |
| Resultado observado | La batería oficial pasa. Las pruebas nuevas muestran 7 casos en que el servidor acepta lo que no debería. |
| Impacto operativo | Juan puede apagar la clave común creyendo que "los permisos están probados". No lo están para stock, psicotrópicos, firma ni valores de cirugías cerradas. |
| Impacto económico | El de los errores que tapa: una cirugía de $ 598.000 puede pasar a $ 1 sin rastro de autor (FIN2-03, SEC2-03, SEC2-10). |
| Solución propuesta | Sumar N01, N02 y N06 a `pruebas/permisos` como TODO y corregir la app hasta que pasen. Generar la matriz desde `permisos.js`. |
| Complejidad (horas) | 2 (sumar las pruebas); la corrección de la app la estiman Seguridad y Finanzas |
| Verificación de la corrección | Las 9 pruebas de N01, N02 y N06 pasan; las mutaciones S02, S03 y S06 pasan a "detectada" (S09 y S18 necesitan una prueba más cada una). |
| Estado vs auditoría anterior | Sigue (TST-02, parcial) |

### TST2-03 — Reglas rotas a propósito que la batería no detecta (mutaciones que sobreviven)

| Campo | Valor |
|---|---|
| Identificador | TST2-03 |
| Agente | 8 – Testing |
| Módulo | Toda la batería |
| Tipo | Error comprobado (de la red de pruebas) |
| Gravedad | P1 alto |
| Probabilidad | Media (cada cambio futuro de `permisos.js`, `validar.js` o de las cuentas de `app.html`) |
| Descripción | De 38 reglas rotas a propósito, 13 no hicieron fallar ninguna prueba. Un cambio futuro que rompa esas reglas por accidente se publicaría con todo en verde. |
| Evidencia concreta | `evidencias/testing/mutaciones.txt` (tabla completa en la sección 4). Ejemplos: `S02 SOBREVIVIÓ · … las circulantes reciben ingresos de caja, transferencias y arqueos · permisos:12t/0f all:119t/0f`; `A14 SOBREVIVIÓ · Transferencia entre cuentas: entra en destino pero no sale del origen (plata duplicada) · unit:25t/0f e2e:15t/0f all:119t/0f`; `A13 SOBREVIVIÓ · Caja en dólares: suma los pesos como si fueran dólares`. |
| Archivo y ubicación | `pruebas/permisos/servidor.test.js`, `pruebas/api/write.test.js`, `pruebas/api/usuarios.test.js:67-71`, `pruebas/unit/calculos.test.js` |
| Pasos para reproducir | `node AUDITORIA/scripts/testing/mutaciones.js S02` (trabaja sobre `/tmp/a2_tst_mut`; necesita la copia intacta en `/tmp/a2_tst_orig`). |
| Resultado esperado | Cada regla de plata, stock o permisos tiene al menos una prueba que falla si la regla se rompe. |
| Resultado observado | 13 de 38 sobreviven: S02, S03, S06, S09, S16, S17, S18, S20, S22, A11, A12, A13 y A14. |
| Impacto operativo | Falsa tranquilidad: "pasaron las pruebas" no garantiza que esas reglas sigan funcionando. |
| Impacto económico | Indirecto: según la regla (ver tabla). |
| Solución propuesta | Una prueba por cada mutación que sobrevive (varias ya están en `nuevas/`). Repetir `mutaciones.js` cada trimestre. |
| Complejidad (horas) | 6 a 10 |
| Verificación de la corrección | `node mutaciones.js` informa 0 sobrevivientes en plata y permisos. |
| Estado vs auditoría anterior | Nuevo |

### TST2-04 — La batería nunca corre en modo "rechazar": al activarlo fallan 3 pruebas oficiales y los huecos de la validación no se ven

| Campo | Valor |
|---|---|
| Identificador | TST2-04 |
| Agente | 8 – Testing |
| Módulo | `pruebas/` · `validar.js` |
| Tipo | Error comprobado (de la red de pruebas) |
| Gravedad | P2 medio |
| Probabilidad | Alta (el plan es pasar a "rechazar" después de una semana de observación) |
| Descripción | El servidor tiene dos modos de validación. GitHub y `run.sh` prueban solo "registrar" (el que guarda igual). En "rechazar", 3 pruebas fallan porque sus propios datos de partida son inválidos (cirugías sin fecha ni cirujano) y no revisan la respuesta. Además, ninguna prueba oficial mira los huecos de la validación: 4 pruebas nuevas fallan en los dos modos. |
| Evidencia concreta | `corrida-R.txt`: `pass 113 · fail 3`: `reenviar el mismo lote… set es idempotente` (`0 !== 1`), `TST-07…` y `TST-02c…` (`Cannot read properties of undefined (reading 'data')`). `nuevas-rechazar.txt`: N03a `respuesta 200 | ¿quedó guardada? true | avisos de validación: 0`; N03d `transf con importe de texto: entró sin rechazo ni aviso`; N03e `30 de febrero pasó como fecha válida`. |
| Archivo y ubicación | `pruebas/api/write.test.js:59`; `pruebas/concurrencia/servidor.test.js:36`; `pruebas/permisos/servidor.test.js:27`; `.github/workflows/pruebas.yml:18-26` (sin `VALIDACION`); `validar.js:10-28`; `server.js:486` (un `update` que crea el registro se valida como parcial) |
| Pasos para reproducir | `EXTRA_ENV="VALIDACION=rechazar" /tmp/audit2/srv.sh 4008 audit_testing` y `NO_SERVER=1 ./run.sh`; o `VALIDACION=rechazar ./correr-nuevas.sh nuevas/n03-validacion.test.js` |
| Resultado esperado | La batería pasa en los dos modos y GitHub corre los dos. Un registro creado con `update` se valida entero. |
| Resultado observado | 3 fallas en modo rechazar; 4 huecos de validación sin prueba. |
| Impacto operativo | El día que se active "rechazar" en Render, GitHub sigue en verde (no lo prueba) y nadie sabe si la app sigue andando en ese modo. |
| Impacto económico | Bajo directo; los registros inválidos que pasan los cuantifica DAT2-06 (44 de 62). |
| Solución propuesta | Completar los datos de partida de las 3 pruebas; agregar al flujo una segunda pasada de API con `VALIDACION=rechazar`; sumar N03. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | `corrida-R` con 0 fallas; N03a–e en verde. |
| Estado vs auditoría anterior | Nuevo (la validación es de la etapa 1) |

### TST2-05 — Todas las pruebas por pantalla entran con la clave común: el modo con usuario personal no se prueba de punta a punta

| Campo | Valor |
|---|---|
| Identificador | TST2-05 |
| Agente | 8 – Testing |
| Módulo | `pruebas/e2e`, `pruebas/permisos/ui.test.js` |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Alta (es el modo que va a regir) |
| Descripción | Las 15 pruebas E2E y las de `concurrencia/navegador` entran con la clave común y eligen un nombre de la lista. Con usuario personal el servidor filtra lo que manda a cada perfil y la app se comporta distinto (no hay lista, faltan tipos de registro). Ninguna prueba oficial recorre las pantallas en ese modo. Una sola (`TST-02f`) usa usuario propio, y escribe desde la consola. |
| Evidencia concreta | `pruebas/e2e/flujos.test.js:14`, `plata.test.js:8` y `concurrencia/navegador.test.js:8`: `C = (await login()).cookie` (clave común). `grep -c "usuario(" pruebas/e2e/*.js pruebas/concurrencia/navegador.test.js` da 0 en los cinco archivos; solo `permisos/ui.test.js` lo usa una vez. Prueba nueva N10 (`nuevas-n10-solo-base-vacia.txt`): 6 perfiles abren 69 pantallas en total sin romperse y la cirugía completa con clave común apagada queda firmada por la persona real (7 de 7 pasan). |
| Archivo y ubicación | `pruebas/e2e/flujos.test.js`, `pruebas/e2e/plata.test.js`, `pruebas/e2e/robustez.test.js`; `pruebas/lib/h.js` (`usuario(rol)` existe y no se usa en E2E) |
| Pasos para reproducir | `./correr-nuevas.sh nuevas/n10-perfiles-pantallas.test.js` |
| Resultado esperado | Cada flujo crítico se prueba por pantalla en los dos modos. |
| Resultado observado | Solo con clave común. |
| Impacto operativo | Un error que aparezca solo con datos filtrados (una pantalla que espera registros de caja y no los recibe) no se detecta antes de apagar la clave común. |
| Impacto económico | Indirecto. |
| Solución propuesta | Sumar N10 a `pruebas/e2e`; parametrizar los 3 flujos críticos para correr con clave común y con usuario propio. |
| Complejidad (horas) | 3 a 4 |
| Verificación de la corrección | Los flujos E2E corren dos veces (dos modos) en GitHub. |
| Estado vs auditoría anterior | Nuevo |

### TST2-06 — Una prueba oficial pasa con la pantalla rota (falso verde en TST-12)

| Campo | Valor |
|---|---|
| Identificador | TST2-06 |
| Agente | 8 – Testing |
| Módulo | `pruebas/e2e/robustez.test.js` |
| Tipo | Error comprobado (de la red de pruebas) |
| Gravedad | P2 medio |
| Probabilidad | Alta (pasa en cada corrida) |
| Descripción | La prueba "un pago con fecha dd/mm/aaaa no debería trabar la app de Administración y Dirección" solo revisa que no haya errores sin atrapar. Desde la etapa 0 la app atrapa el error y muestra "No se pudo mostrar esta pantalla". La prueba pasa, pero Agustina y Juan siguen sin ver Inicio. |
| Evidencia concreta | `corrida-1.txt`: `# Agustina Piccoli | errores: - | pantalla: No se pudo mostrar esta pantallaProbablemente hay un registro con un d…` · `# Juan | errores: - | pantalla: No se pudo mostrar esta pantalla…` · `✔ TST-12: un pago de médico con fecha en formato dd/mm/aaaa no debería trabar…`. |
| Archivo y ubicación | `pruebas/e2e/robustez.test.js:22-36` (afirma solo `errs` vacío) |
| Pasos para reproducir | `cd pruebas && ./run.sh e2e` y leer las líneas `#` de TST-12. |
| Resultado esperado | La prueba falla si Inicio no muestra su contenido (saldos, pendientes). |
| Resultado observado | Pasa con la pantalla reemplazada por el cartel de error. |
| Impacto operativo | TST-12 figura como corregido y no lo está del todo: en el modo por defecto, un pago con fecha mal escrita deja a Administración y Dirección sin Inicio (pueden usar el resto). |
| Impacto económico | Bajo. |
| Solución propuesta | Afirmar también que la pantalla no contiene "No se pudo mostrar esta pantalla" y que aparece "Saldos". Revisar con el mismo criterio las demás pruebas E2E. |
| Complejidad (horas) | 0,5 |
| Verificación de la corrección | La prueba falla hoy en modo registrar y pasa cuando Inicio tolera la fecha mala. |
| Estado vs auditoría anterior | Nuevo (sobre la prueba de TST-12) |

### TST2-07 — Un solo registro de cirugía incompleto, que el servidor acepta sin aviso, deja sin Control, Farmacia y Reportes a jefa, Administración y Dirección

| Campo | Valor |
|---|---|
| Identificador | TST2-07 |
| Agente | 8 – Testing |
| Módulo | Más › Control de stock, Farmacia, Reportes · `validar.js` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja por pantalla (la app siempre guarda la lista); media por importaciones, integraciones futuras o un usuario que escriba por fuera |
| Descripción | Tres pantallas recorren la lista de insumos de cada cirugía sin comprobar que exista. El servidor acepta una cirugía sin esa lista (la validación de `cx` solo pide fecha y cirujano), sin aviso. La puede cargar cualquier perfil con permiso de escribir cirugías, incluida "Otra circulante". Es el mismo patrón de TST-12 en otras pantallas; la batería solo prueba el caso de la fecha. |
| Evidencia concreta | `evidencias/testing/pantallas-rotas-cx-sin-items.txt`: `'Otra circulante' guarda una cirugía cerrada sin 'items' ni 'ent': respuesta 200 | avisos de validación: 0` · `error: pantalla TypeError: m.items is not iterable at anomalos (app.html:1445:41)` → `ROTA (jefa): Más › control` · `TypeError: Cannot read properties of undefined (reading 'reduce') at vFarm (app.html:1382:22)` → `ROTA (jefa): Más › farm` · `at vRep (app.html:1399:51)` → `ROTA (jefa): Más › rep`. |
| Archivo y ubicación | `public/app.html:1445` (`anomalos`), `:1382` (`vFarm`), `:1399` (`vRep`); `validar.js:15` (regla de `cx`) |
| Pasos para reproducir | Levantar un servidor local en `:4108` con base `a2_tst_p5` y correr `node AUDITORIA/scripts/testing/repro-pantallas-rotas.js`. |
| Resultado esperado | El servidor rechaza o anota la cirugía incompleta; las pantallas ignoran el registro malo y muestran el resto. |
| Resultado observado | Las tres pantallas muestran "No se pudo mostrar esta pantalla" hasta que alguien anule el registro. El aviso general de "registro con datos inválidos" no aparece. |
| Impacto operativo | Paula no puede ver Control de stock ni Farmacia; Administración y Dirección quedan sin Reportes. Encontrar el registro culpable requiere ayuda técnica. |
| Impacto económico | Bajo a medio (días sin control de stock ni reportes). |
| Solución propuesta | En `validar.js`: `items`, `ent` y `dev` de `cx`, si vienen, deben ser listas. En `app.html`: usar `(m.items||[])` en las 19 lecturas de `m.items`. Sumar a la batería una prueba que cargue registros incompletos de cada tipo y abra todas las pantallas (N10a hace el recorrido). |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | `repro-pantallas-rotas.js` no informa pantallas rotas; N10a pasa junto con las demás pruebas nuevas. |
| Estado vs auditoría anterior | Sigue (TST-12, mismo patrón en otras pantallas); coincide con QA2-04 |

### TST2-08 — Caja y cierres: las reglas nuevas de la etapa 2 tienen prueba del caso feliz y no de los casos donde hoy fallan

| Campo | Valor |
|---|---|
| Identificador | TST2-08 |
| Agente | 8 – Testing |
| Módulo | Caja (arqueos) · cierre de semana |
| Tipo | Error comprobado (dos pruebas nuevas fallan por errores de la app) |
| Gravedad | P2 medio |
| Probabilidad | Media (un arqueo a media mañana y un pago a la tarde es un día normal) |
| Descripción | La batería prueba el arqueo con diferencia y el cierre de semana simple. No prueba qué pasa con lo que se carga el mismo día después del arqueo, ni dos cierres del mismo período. En los dos casos la app da un resultado equivocado. |
| Evidencia concreta | `nuevas-registrar.txt`: `# saldo de caja en pesos después de arqueo $ 1.000 y salida posterior de $ 300 del mismo día: 1000` → `la salida de $ 300 no se descontó`. `# ajustes … con dos cierres iguales: [{"per":"2026-11-02","med":"Dr. Prueba C","v":1000},{"per":"2026-11-02","med":"Dr. Prueba C","v":1000}]` → `al médico se le ajustaría $ 2000 en vez de $ 1.000`. |
| Archivo y ubicación | `AUDITORIA/scripts/testing/nuevas/n08-caja-cierres.test.js:41-60`; `public/app.html:1097-1102` (`cierres`, `ajustesPend`) |
| Pasos para reproducir | `./correr-nuevas.sh nuevas/n08-caja-cierres.test.js` |
| Resultado esperado | Saldo $ 700; ajuste $ 1.000. |
| Resultado observado | Saldo $ 1.000; ajuste $ 2.000. |
| Impacto operativo | Caja que no coincide con lo contado al día siguiente; ajuste duplicado en la liquidación del médico. |
| Impacto económico | Lo cuantifican FIN2-02 y FIN2-09. |
| Solución propuesta | Sumar N08 a `pruebas/unit` (N08e y N08f como TODO hasta corregir la app). |
| Complejidad (horas) | 1 |
| Verificación de la corrección | N08e y N08f pasan. |
| Estado vs auditoría anterior | Nuevo (funciones de la etapa 2) |

### TST2-09 — Integraciones, backup y carga: ninguna prueba

| Campo | Valor |
|---|---|
| Identificador | TST2-09 |
| Agente | 8 – Testing |
| Módulo | `xubio.js`, `treelan.js`, lectura de facturas, mail, `/api/backup` |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | La batería no ejecuta ninguna de las 9 funciones de `xubio.js` y solo 5 de 17 de `treelan.js`. `POST /api/xubio/factura`, `/api/factura/leer` y `/api/dir/treelan*` no aparecen en ninguna prueba. El mail se prueba hasta "sin configurar". El backup se prueba solo en "pide clave de Dirección y trae datos": nadie restaura una copia. No hay ninguna prueba de carga. |
| Evidencia concreta | `cobertura-servidor.txt`: `xubio.js … con algo ejecutado 21 (19.3 %) … funciones con nombre ejecutadas 0/9`; `treelan.js … 34 (25.6 %) … 5/17`. `inventario.txt`: `SIN PRUEBA: … POST /api/factura/leer, GET /api/xubio/estado, POST /api/xubio/factura, GET /api/dir/treelan, POST /api/dir/treelan/leer…`. Mutación S20 (mandar dos veces la misma factura a Xubio): sobrevive. |
| Archivo y ubicación | `xubio.js`, `treelan.js`, `server.js:574-590`; `pruebas/api/mail.test.js`, `pruebas/api/dir.test.js` |
| Pasos para reproducir | `node AUDITORIA/scripts/testing/cobertura-servidor.js /tmp/a2_tst_cov` |
| Resultado esperado | Cada integración se prueba contra un servidor simulado local; hay una prueba de restauración y una de carga. |
| Resultado observado | Nada de eso existe. |
| Impacto operativo | Un cambio en "Enviar a Xubio" o en la lectura de la agenda se publica sin ninguna verificación. Nadie sabe si un backup sirve hasta que haga falta. |
| Impacto económico | Facturas duplicadas en la contabilidad (INT2-01); pérdida de datos si la copia no restaura (DAT2-01). |
| Solución propuesta | Servidores simulados locales (las cuatro integraciones admiten cambiar la dirección por variable de entorno, lo confirma INT2-21); sumar N06; prueba mensual de restauración; prueba de carga con base sintética. |
| Complejidad (horas) | 12 a 16 |
| Verificación de la corrección | `xubio.js` y `treelan.js` por encima de 80 % de líneas ejecutadas; S20 detectada; restauración automática en verde. |
| Estado vs auditoría anterior | Nuevo (Xubio y Treelan son posteriores); coincide con INT2-21 y con lo señalado por Integridad de datos |

### TST2-10 — La lógica de negocio sigue sin poder probarse ni medirse fuera de un navegador

| Campo | Valor |
|---|---|
| Identificador | TST2-10 |
| Agente | 8 – Testing |
| Módulo | `public/app.html` |
| Tipo | Recomendación de mejora |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | Todas las cuentas (stock, módulos, liquidación, caja, tablero) están en un único bloque de ~470 KB dentro de la página. Las "unitarias" abren la página en Chromium. No se puede medir cobertura ni correr mutación automática. De 266 funciones de cálculo y apoyo, 231 no aparecen en ninguna prueba; de 148 acciones de pantalla, 128. |
| Evidencia concreta | `inventario.txt`: `Acciones de la interfaz A.*: 148 · con al menos una prueba: 20 · sin ninguna: 128` · `Funciones de cálculo y de apoyo…: 266 · con al menos una prueba: 35 · sin ninguna: 231`. |
| Archivo y ubicación | `public/app.html` (todo el `<script>`); `pruebas/unit/calculos.test.js:1-30` |
| Pasos para reproducir | `node AUDITORIA/scripts/testing/inventario.js` |
| Resultado esperado | Las cuentas de plata y stock viven en un archivo que Node puede cargar, medir y mutar. |
| Resultado observado | No hay cobertura medible del 90 % del código de negocio. |
| Impacto operativo | Cada prueba unitaria nueva cuesta más y la red crece despacio justo donde está el riesgo. |
| Impacto económico | Indirecto. |
| Solución propuesta | Extraer sin cambiar comportamiento las funciones puras (`pm`, `pq`, `calcMod`, `liqCx`, `computeRaw`, `ctaLineas`, `cajaS`, `ajustesCalc`, `d*`) a `public/calculos.js`, cargado por la página y por las pruebas. Las 25 unitarias actuales sirven de red para ese cambio. |
| Complejidad (horas) | 16 a 24 |
| Verificación de la corrección | `node --test --experimental-test-coverage pruebas/unit` informa cobertura de `calculos.js`. |
| Estado vs auditoría anterior | Sigue (TST-16) |

### TST2-11 — Fragilidades de la propia batería

| Campo | Valor |
|---|---|
| Identificador | TST2-11 |
| Agente | 8 – Testing |
| Módulo | `pruebas/lib/h.js`, `pruebas/run.sh`, flujo de GitHub |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Media (aparece cuando la batería crezca) |
| Descripción | (a) La ayuda `docs()` lee una sola tanda de 5.000 registros y no sigue aunque el servidor avise que hay más. La batería termina con unos 4.040 registros en la base: con unos 1.000 más, las pruebas que buscan "lo recién cargado" empiezan a fallar sin motivo. Me pasó con mis pruebas nuevas. (b) Todas las pruebas comparten una base y un servidor, y dependen del orden. (c) Dos pruebas usan esperas fijas de 12 y 15 segundos (36 % del tiempo total). (d) GitHub instala Playwright sin versión fija y fuera de `package.json`. (e) Los TODO no tienen fecha ni responsable. (f) `run.sh` trae por defecto la dirección de un Postgres local en el puerto 5433 que solo existe en el entorno de auditoría. |
| Evidencia concreta | `pruebas/lib/h.js:42`: `async function docs(cookie, since = 0) { return (await req("/api/docs?since=" + since, { cookie })).data.docs; }`. `corrida-1.txt`: `# registros en la copia local tras reabrir sin wifi: 4041`. Primera pasada de N10b: `la entrega llegó al servidor` falló hasta leer en tandas. Tiempos: 15.162 ms y 12.120 ms. `pruebas.yml:35`: `npm i --no-save playwright@1`. |
| Archivo y ubicación | `pruebas/lib/h.js:42-43`; `pruebas/concurrencia/navegador.test.js`; `.github/workflows/pruebas.yml:35`; `pruebas/run.sh:9` |
| Pasos para reproducir | Correr `nuevas/n04` (carga 5.600 registros) y después cualquier prueba que use `docs()` de `h.js`. |
| Resultado esperado | Ayudas que leen todo; pruebas independientes; versiones fijas. |
| Resultado observado | Lo descrito. |
| Impacto operativo | Fallas falsas que quitan confianza en la batería, y terminan en "ignorar el rojo". |
| Impacto económico | Ninguno directo. |
| Solución propuesta | `docs()` que siga mientras `more` sea verdadero (versión corregida en `nuevas/_h.js`); Playwright como dependencia de desarrollo con versión fija; reemplazar esperas fijas por esperas de condición; cada TODO con el ID del hallazgo y fecha. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | La batería pasa aunque se le agregue N04 al principio. |
| Estado vs auditoría anterior | Nuevo |

### TST2-12 — Los 3 pendientes conocidos siguen abiertos y no bloquean nada

| Campo | Valor |
|---|---|
| Identificador | TST2-12 |
| Agente | 8 – Testing |
| Módulo | `pm()` (montos), sesión con clave común, duración de cirugía |
| Tipo | Error comprobado |
| Gravedad | P3 bajo (lo clasifican con más detalle FIN2-16, FIN2-17 y SEC2-08) |
| Probabilidad | Baja a media |
| Descripción | Las tres pruebas marcadas TODO afirman el comportamiento correcto y fallan en cada corrida. Como TODO no pone la batería en rojo, nada obliga a resolverlas. |
| Evidencia concreta | `corrida-1.txt`: `# pm('1,234.56') = 1.23456 | pm('0.500') = 500` · `✖ TST-13a…` · `✖ TST-14 (clave del equipo): /salir debería invalidar la sesión… la cookie copiada sigue válida (hasta 180 días)` · `# 22:00 a 01:00 → duración null | extra 0 | avisos sin horario` · `✖ TST-15…`. |
| Archivo y ubicación | `pruebas/unit/calculos.test.js:31` y `:121`; `pruebas/api/auth.test.js:59` |
| Pasos para reproducir | `cd pruebas && ./run.sh unit` y `./run.sh api` |
| Resultado esperado | `pm('1,234.56')` avisa o da 1.234,56; "Salir" corta la sesión; 22:00 a 01:00 son 180 minutos. |
| Resultado observado | 1,23456; la cookie sigue sirviendo; duración nula. |
| Impacto operativo | Un monto pegado desde un PDF con formato de EE. UU. se guarda mil veces menor; una cirugía de plástica que pasa la medianoche no cobra tiempo excedido. |
| Impacto económico | Por caso: el monto entero (TST-13a) o las horas excedidas de esa cirugía (TST-15). |
| Solución propuesta | Las de cada informe (FIN2-16, FIN2-17, SEC2-08). TST-14 se resuelve sola al apagar la clave común. |
| Complejidad (horas) | 2 a 3 en total |
| Verificación de la corrección | Las 3 pruebas pasan y se les quita el TODO: `todo 0`. |
| Estado vs auditoría anterior | Sigue (TST-13, TST-14 parcial, TST-15) |

## 10. Lo que se comprobó que funciona bien

- La batería es **estable**: 4 corridas, mismo resultado, sin pruebas intermitentes.
- Es **rápida**: 75 segundos. Sirve para correrla antes de cada cambio.
- **Protege de producción**: `run.sh` y las ayudas se niegan a correr si la dirección no es local.
- **Buena práctica de regresión**: cada error corregido en las etapas 0 a 2 dejó una prueba con su código (B-11, B-12, E1-2 a E1-9, E2-1 a E2-8, C-03, DAT-07).
- Donde la batería mira, **mira bien**: las mutaciones de permisos de escritura, anulación, firma con `set`, portal del médico, backup, lote atómico y numeración de órdenes fueron detectadas al instante.
- Pruebas nuevas que **pasan** y confirman cosas importantes: lectura en tandas con 5.600 registros sin fuga de caja a circulantes; sesión vencida; 20 órdenes de compra simultáneas sin número repetido; aislamiento total entre médicos; stock invariante al orden en 200 historias al azar; cirugía completa por pantalla con clave común apagada.

## 11. Nota propuesta para "red de pruebas automatizadas": 5 / 10

| Criterio | Valoración |
|---|---|
| Existe y corre sola en cada cambio | Sí (antes no existía). Suma mucho. |
| Estable y rápida | Sí: 0 inestables en 4 corridas, 75 s. |
| Bloquea la publicación de errores | **No.** Rama sin protección y Render publica igual. Resta mucho. |
| Cubre el riesgo de plata | A medias: módulos, cuenta del médico, facturas y notas de crédito sí; caja, sueldos, liquidación PDF/mail, importaciones y tablero no. |
| Cubre permisos | A medias: 7 de 20 tipos; 16 de 43 pruebas nuevas fallan por errores reales. |
| Detecta errores inducidos | A medias: detecta 25 de 38 reglas rotas a propósito. Muy bien en las cuentas de cirugía y stock; flojo en permisos por tipo, validación y caja. |
| Cobertura medible del código de negocio | No (`app.html` no se puede medir). |
| Backup, carga, integraciones | Nada. |

La nota anterior fue 1 (no había nada). Subir a 5 en dos días es un salto real. No pongo más porque hoy la batería da una tranquilidad mayor de la que justifica: está en verde con errores comprobados de plata y permisos por debajo, y aunque se ponga en rojo no frena la publicación.

## 12. Recomendaciones (en orden)

1. **Hoy (1 a 2 h):** proteger `main` en GitHub exigiendo el control `pruebas`, y poner Render en "After CI Checks Pass" (TST2-01).
2. **Antes de apagar la clave común (2 a 4 h):** sumar a `pruebas/` las 10 pruebas nuevas; las 16 que fallan entran como TODO con el ID del hallazgo que las explica. Así cada corrección de Seguridad, Finanzas y Datos tiene su prueba esperándola (TST2-02, TST2-04, TST2-08).
3. **Antes de pasar la validación a "rechazar":** arreglar los datos de partida de las 3 pruebas que fallan y correr la batería en los dos modos en GitHub (TST2-04).
4. **Esta semana:** corregir el falso verde de TST-12 y revisar las afirmaciones de las demás E2E; `docs()` en tandas; versión fija de Playwright (TST2-06, TST2-11).
5. **Este mes:** E2E con usuario personal para los flujos críticos; canasto compartido, orden de compra completa, caja del día y cierre con ajuste; servidores simulados para Xubio, Treelan, mail e IA (TST2-05, TST2-09).
6. **Este trimestre:** extraer las cuentas a un archivo propio para medir cobertura (TST2-10); prueba mensual de restauración de backup; prueba de carga; repetir `mutaciones.js`.
7. **Regla permanente:** ningún arreglo sin una prueba que falle antes y pase después; ningún TODO sin ID, responsable y fecha.

## 13. Visto al pasar (para la revisión cruzada)

- **Seguridad / Datos:** con usuario propio, la validación se saltea creando el registro con `update` en lugar de `set` (se valida como "cambio parcial"), también en modo rechazar. Evidencia: N03a, N03b. Coincide con DAT2-06.
- **Seguridad:** el perfil "solo ver" está frenado por una única línea (`server.js:437`); si esa línea se rompe, ninguna prueba lo nota para tipos operativos (mutación S18).
- **Funcional:** en el modo por defecto, un pago de médico con fecha `15/11/2026` deja a Administración y Dirección sin Inicio (cartel "No se pudo mostrar esta pantalla"); en modo rechazar no pasa porque el registro no entra.
- **Arquitectura:** el control que impide reemplazar entero un registro existente con `set` funciona (409), pero la prueba oficial solo cubre el caso en que cambia el tipo (mutación S09 sobrevive). Si alguien quita ese control, un `set` con otro monto pisaría un pago entero sin que la batería avise.
- **Proceso:** tres PR integrados en 45 segundos el 13/12 (50, 51, 52): se publicaron sin esperar la corrida del anterior.
