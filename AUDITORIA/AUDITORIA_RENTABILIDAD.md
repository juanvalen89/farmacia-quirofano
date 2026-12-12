# Auditoría de rentabilidad y Business Intelligence: auditoría especial del tablero de Dirección

Agente 6, Rentabilidad y BI · 2026-12-12 · repositorio `/home/user/farmacia-quirofano` (main, 297cc43) · server local en el puerto 4006, base `audit_rentabilidad`, con datos sintéticos únicamente.

---

## Resumen para directores

1. **Las cuentas internas están bien hechas, pero los datos de entrada no son los reales.** Recalculamos cada indicador por fuera y los números coinciden al peso con lo que muestra la app. El problema es otro: el tablero no lee lo que la app ya registra. Ni las cirugías del mes, ni lo que se cobró, ni lo que se pagó por Caja. Todo sale de valores cargados a mano o escritos dentro del programa.
2. **La app puede decir "Gana" mientras la caja pierde.** En la prueba, Caja de diciembre muestra entradas por $ 500.000 y salidas por $ 2.300.000. Para el mismo mes, el Semáforo dice "Gana $ 19.653.183" y la pestaña Aportes concluye que "no hay nada para cubrir". Con ese número se decide cuánto ponen los socios.
3. **El precio de oftalmología no coincide.** Dirección calcula con $ 718.000, un valor fijo en el código. La liquidación a los médicos cobra $ 598.000. Por cada cirugía de oftalmología, la rentabilidad aparece inflada en unos $ 108.000.
4. **Con datos incompletos la app igual muestra cifras que parecen exactas.** Con un solo gasto fijo cargado de siete, el Semáforo da verde y "cubre el 2.285,9 %". Sin ningún dato cargado, Break-even dice "0 cirugías para no perder".
5. **Aportes de no socios: la app le cuenta cirugías a médicos equivocados.** Busca coincidencias parciales de palabras en el nombre. En la prueba le atribuyó al Dr. Prueba C 4 cirugías en diciembre, cuando tenía 1. Le habría cobrado $ 400.000 en vez de $ 100.000.
6. **Los meses ya cerrados cambian si alguien edita un gasto hoy.** No queda guardado cuánto se gastaba en cada mes.
7. **Qué se puede saber hoy:** cuánto se le cobra a cada médico (cuenta corriente) y cuánto entra y sale de caja, mes por mes. Qué no: facturación real, resultado real, costo por sector, rentabilidad por cirugía o por prestación, y crecimiento de gastos contra el mes anterior.
8. **Puntaje propuesto para la dimensión: 38/100.**

---

## Alcance y método

**Qué hicimos, todo ejecutado en el entorno aislado:**
- Leímos el código completo de Dirección (`public/app.html` l.2339-2725), Reportes (l.1286-1312), Farmacia: consumo y cobro (l.1272-1285), Liquidación (l.999-1048), la cuenta del médico (l.1059-1072), Caja (l.1906-2206), Stock (l.722-731), el modelo de módulos (l.216-262) y el armado de precios y stock (`compute`, l.370-390). En el servidor, `dir_log` y `/api/dir*` (`server.js` l.44-45 y l.347-378).
- Levantamos el server local (`/home/user/audit/env/start.sh rentabilidad 4006`).
- Cargamos datos de Dirección por `POST /api/dir/write` (`/home/user/audit/work/rentabilidad/cargar.js dir`):
  - 8 gastos fijos: 7 de operación, que suman $ 4.000.000, y un plan de pagos de $ 600.000 marcado como deuda.
  - 12 meses de cirugías: oftalmología 30 a 41, Devoto 20 y plástica 10 por mes.
  - Reparto de plástica 50 % módulo I y 50 % módulo II, cobranza 90 %, esterilización $ 10.000 por cirugía, horas de oftalmología 1, 20 días con cirugía por mes.
  - 2 socios (60 % y 30 %), 1 no socio y $ 100.000 de aporte por cirugía.
- Cargamos operaciones por `POST /api/write` (`cargar.js ops`): 5 cirugías sintéticas de oftalmología, plástica y Devoto en noviembre y diciembre, 3 salidas de caja y 1 cobro a médico. Después, 1 ingreso de mercadería con precio nuevo (`cargar.js precio`).
- Recorrimos la interfaz con Playwright (`ui.js`). Entramos por /login, usuario Juan, clave de dirección, y leímos las 9 pestañas de Dirección, Reportes, Liquidación, Farmacia y Caja. Salidas guardadas: `ui_antes.txt` y `ui_despues.txt`.
- Hicimos un **recálculo independiente en Node** (`recalc.js`), con fórmulas escritas a mano y sin copiar el código, y lo comparamos con la interfaz.
- Probamos escenarios en memoria del navegador, sin escribir en el server (`escenarios.js` → `escenarios.txt`): sin datos, con un solo gasto fijo, con impuesto parejo del 3 %, editando un gasto hoy, coincidencia de nombres y comparación con Caja.

## Cobertura

| Auditado | No auditado o fuera de alcance |
|---|---|
| Las 9 pestañas de Dirección y todas las claves de `dir_log` | Datos reales de producción (prohibido por las reglas) |
| Reportes, Farmacia: consumo y cobro, Liquidación, Caja (por categoría, gastos fijos), Stock valorizado | Mails de liquidación, PDF y portal de médicos (no hacen al cálculo) |
| Recálculo numérico de 14 indicadores contra la interfaz | Lectura de facturas con IA (`/api/factura/*`) |
| Datos fijos en el código que alimentan los indicadores | Seguridad de `/api/dir*` y permisos (eso va a revisión cruzada) |
| Importación de Datos (`dirimp`): solo lectura del código | La importación por archivo no se ejecutó en la interfaz (se cargó por la API, que es lo mismo que hace `dirimp`) |

---

## 1. Mapa de indicadores: definición, fuente y validez

Fuentes: **M** = carga manual en `dir_log`. **C** = valor fijo en el código (`dDef`, l.2353-2364, o constantes). **A** = registros de la app (`docs`/`mov`).

| # | Indicador (pantalla) | Definición en el código | Archivo:línea | Fuente | ¿Bien calculado? | ¿Puede verse exacto sin datos suficientes? |
|---|---|---|---|---|---|---|
| 1 | Margen por cirugía y grupo (Break-even) | `m = ing − mat − (ester+resid+hab+otros)`, con `ing = precio × (1 − 0,21/1,21 si lleva IVA) × cobranza`; plástica y Devoto ponderan por el reparto entre módulos | app.html:2403-2419, 2402 | M + C (precio de oftalmología 718.000, material 134.491, módulos D_PM) | Sí, coincide con Node ($ 501.709 / $ 430.343 / $ 423.793) | **Sí.** Sin datos usa los precios del código y reparte 25 % en cada módulo (l.2397) |
| 2 | Cirugías por mes para no perder | `ceil(F ÷ margen promedio ponderado por mezcla)` | 2433-2440, 2493 | M + C | Sí (9; con deudas, 10) | **Sí.** Con F = 0 muestra "0" (escenario B) |
| 3 | Resultado por mes con el promedio | `Σ n̄_g × m_g − F` | 2437, 2495 | M + C | Sí ($ 26.655.451) | **Sí.** Es un modelo, no un resultado contable |
| 4 | Gastos fijos por mes | `Σ cantidad × monto` de `fijo:*`; las deudas solo si `conDeu` | 2387-2390 | M | Sí ($ 4.000.000) | Parcial: los fijos sin monto suman 0 y solo se avisa |
| 5 | Costo fijo por hora usada | `F ÷ Σ n̄_g × horas_g` | 2429, 2497 | M + C (horas de los módulos) | Sí ($ 49.689) | Sí: horas estimadas, no reales |
| 6 | Tendencia y "cuándo se llega" | pendiente de mínimos cuadrados de los últimos 12 meses; `ceil(brecha ÷ pendiente)` | 2430-2432, 2491 | M + C (meses precargados) | Aritmética correcta (pendiente 1) | **Sí.** Extrapolación lineal de una serie estacional |
| 7 | Semáforo (verde, amarillo, rojo), "Gana/Pierde" y % de cobertura | `cob = Σ q_g × m_g ÷ F`; `q` = agenda, promedio de 3 meses o promedio de 12 × índice estacional | 2441-2449, 2473-2488 | M + C (`D_EST`, `agen:2027-01:pl` fijo en l.2359) | Sí ($ 19.653.183, 591,3 %) | **Sí.** Verde con 1 de 7 fijos cargados (escenario C) |
| 8 | Pérdida del mes a cubrir (Aportes) | a mano (`perd:mes`); si no, mes cerrado: `F_hoy − Σ q × m`; si no, la proyección del semáforo | 2582-2585 | M | Aritmética correcta ($ 29.414.850 en noviembre) | **Sí.** Usa los gastos de hoy y no lo real (BI-01, BI-05) |
| 9 | Aporte de cada no socio | `q × apCx`, con `q` contado de las cirugías de la app por coincidencia de palabras | 2587-2590, 2578 | M + A | **No.** Atribuye cirugías ajenas (BI-04) | Sí |
| 10 | Aporte de cada socio | `max(0, pérdida − no socios) × pct ÷ Σpct` | 2589-2590 | M | Sí; renormaliza si los % no suman 100 | Sí |
| 11 | Costo por hora del mes (total, fijo, "se cobra", uso) | `(F + Σ q × v) ÷ h`; `ing ÷ h`; `h ÷ (quirófanos × horas × días)` | 2602-2603, 2635-2645 | M + C (5 quirófanos y de 7 a 21 h, en l.2357) | Sí ($ 170.498 / $ 46.512 / $ 512.531 / 6,1 %) | **Sí.** "Se cobra" es un precio modelado, no lo cobrado |
| 12 | Simulador | lo mismo que el 3 y el 5, con cantidades, precios y fijos editados | 2604-2610 | M | Sí (los valores de partida coinciden) | Sí |
| 13 | Tiempos por cirujano (promedio, mediana, máximo, extra) | `cxDur` = hora de fin − hora de inicio; extra de oftalmología por tramos; plástica con `liqCx().ext` | 2593-2596, 998 | A | Sí (110 y 180 min; extra $ 350.000; 2 tramos) | No |
| 14 | Insumos usados contra cobrados aparte | `costo = Σ cxSale × C.pr` (**precio actual**); `ins = fac`; `mod = módulo + tiempo excedido` | 2598-2601, 2678-2688 | A | Aritmética correcta (Node: 1.055.746 / 479.564 / 15,5 %) | **Sí.** Cambia con cada compra nueva (BI-06) y mezcla bases (BI-08) |
| 15 | "Sin recuperar por mes" (Insumos, referencia) | `(material − recupero) × n̄` | 2686 | M + C | Sí | Sí |
| 16 | Precio mínimo del módulo | `(variable + fijos repartidos por horas) ÷ cobranza ÷ factor de IVA`, o `÷ (1 − imp)` | 2511-2532 | M + C | Sí (215.338 / 226.074 / 409.291) | **Sí.** Además es inconsistente con el impuesto parejo (BI-09) |
| 17 | Material promedio según la app (botón "Usar") | `Σ cxSale × C.pr ÷ n` sobre **toda** la historia | 2455-2456, 2557 | A | Correcto, pero a precio actual | Sí |
| 18 | Reportes: "N cirugías · $X" y costo por cirujano, módulo y procedimiento | `Σ q × precio guardado en la cirugía` | 1287, 1290, 1291 | A | Sí ($ 1.055.746), pero el rótulo es ambiguo | No |
| 19 | Reportes: total a facturar por médico | `módulo (modP o tarifario) + fac`, agrupado por `cirujano` | 1288-1289 | A | **No coincide con la Liquidación** (BI-07) | No |
| 20 | Reportes: salidas según el Excel 2026 | constante `HIST` | 186 | C | Es fija y no se actualiza | **Sí** (BI-14) |
| 21 | Liquidación (módulo, tiempo excedido, insumos) | `liqCx`: `modP ?? tarifario`, `ext = ceil(exceso ÷ 60) × 350.000`, `ins = fac` | 999-1012 | A + C | Sí ($ 1.406.886 del Dr. Prueba C) | No |
| 22 | Caja: entró, salió, diferencia en pesos, por categoría | suma de `egr`, `pago`, `mcobro` e `ingr` del mes, solo en pesos | 1913-1920, 1927-1937, 2202 | A | Sí (500.000 / 2.300.000 / −1.800.000) | No, pero ignora los dólares (BI-17) |
| 23 | Stock valorizado | `Σ max(0, stock) × último precio de compra sin IVA` | 726 | A + C (`PROD_RAW`) | Sí, a costo de reposición | No |

**Claves de `dir_log`** (`server.js` l.44-45; cada cambio es una fila nueva y gana la última, l.2373):
- `fijo:<id>` {n, cant, monto, deu}
- `mes:<AAAA-MM>:<of|dev|pl>`
- `g:<g>:` precio, iva, fact, proc, recup, ingreso, mat, ester, resid, hab, otros, horas, metodo, tramos
- `pm:<id>:` precio, mat, mix, mixdev, horas
- `plEq`, `devEq`, `cobr`, `imp`, `umbV`, `umbA`, `conDeu`
- `agen:<mes>:<g>`
- `cap:` q, hi, hf, d
- `ext:` on, min, tramo, valor
- `soc:<id>` {n, pct}, `ns:<id>` {n}, `apCx`, `nsq:<mes>:<id>`, `perd:<mes>`

Los meses `D_MESES0`, las cantidades `D_TREELAN` (l.2346-2347), la estacionalidad `D_EST` (l.2349), los módulos `D_PM` (l.2350-2351) y los fijos `D_FIJ0` (l.2352) vienen **escritos en el código**. Se usan cuando en `dir_log` no hay nada.

## 2. Verificación numérica: app contra recálculo independiente

| Indicador | App (puerto 4006) | Node (`recalc.js`) | ¿Coincide? |
|---|---|---|---|
| Gastos fijos sin y con deudas | $ 4.000.000 · 10 cx con deudas | 4.000.000 · 10 | Sí |
| Margen por cx: oftalmología / Devoto / plástica | 501.709 / 430.343 / 423.793 | 501.709 / 430.343 / 423.793 | Sí |
| Margen promedio · cx para no perder | 468.022 · 9 | 468.022 · 8,55 → 9 | Sí |
| Resultado por mes con el promedio | $ 26.655.451 | 26.655.451 | Sí |
| Costo fijo por hora (81 h) | $ 49.689 | 49.689 (80,5 h) | Sí |
| Semáforo dic-26: cx / resultado / cobertura | 50 · Gana $ 19.653.183 · 591,3 % | 50,03 · 19.653.183 · 591,3 % | Sí |
| Costo por hora nov-26: total, fijo, se cobra, uso | 170.498 / 46.512 / 512.531 / 6,1 % | 170.498 / 46.512 / 512.531 / 6,1 % | Sí |
| Precio mínimo: oftalmología / plástica I / plástica II | 215.338 / 226.074 / 409.291 | 215.338 / 226.074 / 409.291 | Sí |
| Insumos (todo): usado / cobrado aparte / absorbe / % | 1.055.746 / 479.564 / 576.182 / 15,5 % | 1.055.746 / 479.564 / 576.182 / 15,5 % | Sí |
| **Aporte del no socio Dr. Prueba C, diciembre** | **4 cx · $ 400.000** | **1 cx · $ 100.000** | **No** (BI-04) |
| **Aporte del no socio, noviembre** | **1 cx · $ 100.000** | **0 cx · $ 0** | **No** (BI-04) |
| Liquidación dic del Dr. Prueba C contra Reportes "a facturar" | 1.406.886 contra 1.056.886 | 1.406.886 (incluye tiempo excedido) | **Reportes no coincide** (BI-07) |
| Insumos después de 1 compra a precio nuevo | 1.681.946 (32,3 %); Reportes sigue en 1.055.746 | 1.681.946 | Coincide, pero revaloriza el pasado (BI-06) |
| Caja dic contra Semáforo dic | Caja −$ 1.800.000; Semáforo "Gana $ 19.653.183" | — | No hay conciliación (BI-01) |

**Conclusión:** las fórmulas internas están bien programadas. Los errores vienen de cuatro lados: la fuente de los datos, la atribución de cirugías a médicos, la falta de historia por período y la presentación.

## 3. ¿La app permite saber...? Respuestas punto por punto

| # | Pregunta | Respuesta | Evidencia |
|---|---|---|---|
| 1 | Cuánto **factura** | **No** (Parcial solo frente a médicos) | No hay facturación electrónica (Xubio pendiente). Lo más cercano es lo **liquidado** a médicos: Liquidación (l.1023-1048) y cargos en la cuenta corriente (l.1059-1071), con plástica con IVA y oftalmología sin IVA, sin sumarse entre sí (nota en l.1045). Reportes muestra "a facturar", que no coincide con la Liquidación (BI-07). Dirección no usa ninguna de las dos fuentes. |
| 2 | Cuánto **cobra** | **Parcial** | Caja suma `mcobro` + `ingr` por mes, en pesos y dólares por separado (l.1913-1920). La cuenta corriente descuenta pagos (l.1071). Dirección usa un "% de cobranza" cargado a mano (`cobr`) y no lo cobrado: en la prueba, liquidado en dic $ 3.601.564, cobrado $ 500.000, y Dirección asume 90 % (escenario H). |
| 3 | Cuánto **gasta** | **Parcial** | Caja: salidas por mes y por categoría libre (`CAT_EGR`, l.1906), pagos a proveedores y gastos fijos repetidos (`cajaFijos`, l.1921). Dirección tiene **otra** lista de fijos, cargada a mano, sin vínculo con Caja (BI-01). No hay compras devengadas contra pagadas por período. |
| 4 | **Resultado operativo** | **No** (solo un modelo) | "Resultado por mes" y "Gana/Pierde" salen de promedio de cirugías × margen teórico − fijos de hoy (l.2437, 2448). No usa ingresos ni gastos reales. No es resultado contable ni caja. |
| 5 | **Costo de cada sector** | **No** | No hay centros de costo (0 coincidencias en el código). Los fijos de Dirección son una lista única. El reparto de fijos por hora entre especialidades (l.2513-2515) es un supuesto. |
| 6 | **Rentabilidad por cirugía** | **No** (Parcial en insumos) | Por cirugía solo están el costo de farmacia, lo liquidado y el tiempo (Liquidación e Insumos). No hay margen por cirugía con costos directos y fijos asignados. Dirección da márgenes **promedio por grupo**, no por cirugía. |
| 7 | **Rentabilidad por prestación** | **No** | Reportes "Por procedimiento" (l.1300) muestra solo el costo de farmacia y "a facturar" por excedentes, sin ingreso por módulo ni margen. "Precio de módulos" da un precio mínimo teórico por módulo, no la rentabilidad observada. |
| 8 | **Peso de los insumos** | **Parcial** | Insumos: "lo absorbe el módulo (X % de los módulos cobrados)" (l.2682). Mezcla bases (BI-08) y cambia con cada compra (BI-06). Farmacia: consumo y cobro da un valor por mes al costo guardado (l.1272-1285). |
| 9 | **Gastos que crecieron contra el período anterior** | **No** | No hay ninguna comparación entre períodos: la única mención de "mes anterior" es de sueldos (l.2019 y siguientes). Caja muestra un mes por vez. Los fijos de Dirección no tienen historia por mes (BI-05). |
| 10 | **Dónde hay pérdidas** | **Parcial** | Insumos marca las cirugías donde el insumo costó más que lo liquidado (l.2600) y los médicos con "lo absorbe el módulo" alto. Farmacia avisa "se cobra menos de lo que costó". El Semáforo y Aportes muestran pérdida o ganancia global **modelada**. No hay pérdidas por sector, prestación ni financiador. |
| 11 | **Oportunidades por sector** | **No** | El Simulador permite probar escenarios a mano (l.2647-2665), pero la app no detecta oportunidades: no hay ranking de márgenes por prestación ni de médicos por rentabilidad, ni capacidad ociosa por franja. |
| 12 | **Evolución mensual** | **Parcial** | Costo por hora lista 12 meses (l.2642), pero con los gastos y precios de hoy y cantidades cargadas a mano. Reportes tiene una serie fija del Excel (BI-14). Caja y Liquidación se consultan de a un mes. No hay gráficos de tendencia de ingresos, gastos ni resultado. |

---

## 4. Hallazgos (ordenados por gravedad)

### BI-01 — El resultado ("Gana/Pierde", "pérdida a cubrir") no sale de datos reales y decide los aportes de los socios
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI (agente 6) |
| Módulo | Dirección: Semáforo, Aportes, Break-even |
| Tipo | Error comprobado |
| Gravedad | P0 Crítico |
| Probabilidad | Alta |
| Descripción | El resultado mensual se calcula como cantidad de cirugías (promedio, agenda o carga manual) × margen teórico por cirugía − gastos fijos cargados a mano en `dir_log`. No lee lo liquidado a médicos, ni lo cobrado (`mcobro`), ni los egresos de Caja (`egr`, `pago`), aunque la app los tiene. Aportes usa ese número como "pérdida a cubrir" por socios y no socios. Además, las deudas y planes de pago quedan afuera por defecto (`conDeu` falso). |
| Evidencia | Datos sintéticos de dic-26. Caja muestra "entró $ 500.000 · salió $ 2.300.000 · diferencia $ −1.800.000" (`ui_antes.txt`, CAJA). El Semáforo dice "Verde: cubre los gastos · Gana $ 19.653.183". Aportes dice "ganancia de dic-26 · proyección del semáforo" y "Ese mes no da pérdida: no hay nada para cubrir". `escenarios.txt` G: 4 cirugías registradas en la app contra 50 proyectadas. |
| Archivo y ubicación | app.html:2441-2449 (`dProy`), 2582-2585 (`dResMes`), 2587-2590 (`dAportes`), 2390 (`dTotFijos`, deudas excluidas); Caja en 1913-1937 (sin vínculo) |
| Pasos para reproducir | 1) `node cargar.js dir && node cargar.js ops`. 2) Entrar como Juan → Más → Dirección → Semáforo y Aportes (dic-26). 3) Ir a Caja → Por categoría (dic-26). |
| Resultado esperado | El resultado del mes debe salir de ingresos devengados reales (liquidado), con lo cobrado y lo gastado al lado, y avisar cuando la proyección contradice la caja. Los aportes deberían calcularse sobre un resultado validado y cerrado. |
| Resultado observado | "Gana $ 19,6 M" y "nada para cubrir" con una caja que perdió $ 1,8 M en el mes. |
| Impacto operativo | Se toman decisiones de aportes, precios y personal sobre un número modelado que se presenta como real. |
| Impacto económico | Puede dejar sin cubrir una pérdida real, o pedir aportes que no corresponden. El desvío posible es del orden de todo el resultado mensual. |
| Solución propuesta | 1) Crear un "Cierre mensual" que tome lo liquidado por especialidad (`liqData`), lo cobrado (`mcobro`/`ingr`), los egresos de Caja por categoría y las compras de farmacia. 2) Mostrar en el Semáforo "Proyección" separada de "Real del mes". 3) Que Aportes use solo meses cerrados y aprobados, con la deuda incluida o excluida de forma explícita. 4) Rotular "Gana/Pierde" como "Proyección". |
| Complejidad | Alta (24-40 h) |
| Verificación de la corrección | Con los mismos datos, "Real dic-26" tiene que mostrar ingreso liquidado $ 3.601.564, cobrado $ 500.000 y salidas $ 2.300.000. Aportes no debe permitir repartir un mes sin cerrar. |
| Estado vs auditoría previa / PR abierto | Nuevo (la auditoría UX no revisó cálculos). No tiene relación con el PR #38. |

### BI-02 — Precios de los módulos duplicados y desalineados entre Dirección y Liquidación (oftalmología $ 718.000 contra $ 598.000)
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección (Datos, Break-even, Semáforo, Precio de módulos) y Liquidación |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | Dirección toma el precio de oftalmología de un valor fijo en el código (718.000). La liquidación usa el tarifario `MODS` (598.000), que además no se puede editar para oftalmología (`ESP_MODPR` solo tiene Plástica). Los módulos de plástica también están en dos lugares: `pm:<id>:precio` en `dir_log` con ids p1..p4, cap1, cap2 y men, y `modpr` en `mov` con ids p1..p4, pm, pc1 y pc2. Si Juan cambia un valor en Liquidación, Dirección no se entera. La proporción de IVA de plástica también está dos veces: `ivaPl` en `mov` y `g:pl:fact` en `dir_log`. |
| Evidencia | `escenarios.txt` A: `dn('g:of:precio') = 718000`, `modPrecio("Oftalmología","of") = 598000`, `"g:of:precio" in DIR.cfg = false`. En la interfaz, Precio de módulos dice "hoy $ 718.000 sin IVA" y Liquidación dice "Oftalmología: módulo $ 598.000 sin IVA". |
| Archivo y ubicación | app.html:2355 (`dDef` g:of:precio 718000), 217 (MODS oftalmología 598000), 1112 (`ESP_MODPR`), 2350-2351 (`D_PM`), 237-241 (`modBase`, `modPrecio`) |
| Pasos para reproducir | Dirección → Precio de módulos (oftalmología) contra Más → Liquidación (nota final). |
| Resultado esperado | Un único tarifario vigente, con historia, que lean tanto la liquidación como Dirección. |
| Resultado observado | Dos precios distintos. El margen de oftalmología queda sobrestimado en $ 120.000 × 90 % = $ 108.000 por cirugía. |
| Impacto operativo | Break-even, Semáforo y precio mínimo se calculan con un ingreso que no se cobra. |
| Impacto económico | Con 35,5 cirugías por mes (datos sintéticos), unos $ 3,8 M por mes de margen inexistente. Con datos reales depende del volumen. |
| Solución propuesta | Que Dirección lea `modPrecio()` y el tarifario vigente de la app. Eliminar `g:of:precio` y `pm:*:precio` del código, o dejarlos como "escenario" explícito. Unificar los ids de módulo. Hacer editable el módulo de oftalmología con historia. |
| Complejidad | Media (6-10 h) |
| Verificación de la corrección | Cambiar el valor de un módulo en Liquidación y ver que Break-even cambie. `dn('g:of:precio')` tiene que coincidir con `modPrecio`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-03 — Con datos insuficientes los indicadores se muestran como exactos (valores por defecto escondidos en el código)
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección (todas las pestañas) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | `dDef` devuelve valores fijos cuando no hay nada cargado: precio y material de oftalmología, 5 quirófanos de 7 a 21 h, equipo de Devoto, agenda de plástica de ene-27, cantidades de 12 meses, estacionalidad, módulos y su material. "Qué datos faltan" (`dFaltan`) **no** los lista, así que parecen datos confirmados. Si faltan gastos fijos, la app solo pone un cartel "Cálculo incompleto" y muestra igual el verde, el "Gana" y porcentajes con decimales. |
| Evidencia | `escenarios.txt` B, sin ningún dato: Break-even "0 cirugías/mes para no perder" y "resultado por mes $ 61.805.031". C, con un solo fijo de 7 cargado: "Verde: cubre los gastos · Gana $ 43.717.381 · cubre el 2.285,9 % de los gastos fijos ($ 2.000.000)". |
| Archivo y ubicación | app.html:2353-2364 (`dDef`), 2420-2428 (`dFaltan`), 2468-2471 (cartel), 2475-2481 (semáforo) |
| Pasos para reproducir | En la consola del navegador (Juan, Dirección): `DIR.cfg={};render()` o `DIR.cfg={"fijo:circ":{n:"C",cant:2,monto:1000000}};render()` y mirar Semáforo y Break-even. |
| Resultado esperado | Si faltan datos críticos (fijos, precio vigente, cantidades reales), mostrar "Sin datos suficientes" en lugar de color y monto, o un rango. Marcar con un distintivo de "supuesto" cada valor que viene del código. |
| Resultado observado | Verde, "Gana" y "0 cirugías", con el mismo peso visual que un dato real. |
| Impacto operativo | Se lee como diagnóstico una cifra armada con supuestos. |
| Impacto económico | Decisiones de precio, personal o aportes basadas en números ficticios. |
| Solución propuesta | 1) Bloquear el Semáforo, Break-even y Aportes mientras falte un fijo sin monto, la cobranza o el precio vigente. 2) Marcar cada valor que viene de `dDef` como "supuesto (código)" en Datos y en `dFaltan`. 3) Mostrar redondeos honestos ("≈ 590 %", "entre X e Y"). |
| Complejidad | Media (6-8 h) |
| Verificación de la corrección | Repetir los escenarios B y C: no tiene que aparecer color ni monto. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-04 — Aportes: la app atribuye a un no socio cirugías de otros médicos (coincidencia parcial de palabras)
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Aportes |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (alcanza con que dos médicos compartan un tramo de apellido o de palabra; "dr" está incluido en "Dra", "Alejandro", "Sandra", etc.) |
| Descripción | `dEsDe` considera que una cirugía es del médico si **cada palabra** del nombre cargado (de 2 letras o más) aparece como **subcadena** en el campo cirujano. "Dr. Prueba C" se reduce a ["dr", "prueba"], que coincide con "Dr. Prueba A", "Dr. Devoto Prueba" y "Alejandro Pruebas". Con "Dr. Gómez" pasaría lo mismo frente a "Alejandro Gómez Pérez". |
| Evidencia | UI dic-26: "Dr. Prueba C · En la app: 4 cirugías en dic-26 · $ 400.000"; tenía 1. UI nov-26: "1 cirugías · $ 100.000"; tenía 0. `escenarios.txt` F: atribuidas ["Dr. Prueba A","Dr. Prueba C","Dr. Devoto Prueba","Alejandro Pruebas","Dr. Prueba A"]; `dEsDe({cirujano:"Alejandro Gómez Pérez"},"Dr. Gómez") = true`. |
| Archivo y ubicación | app.html:2578 (`dEsDe`), 2588 (uso) |
| Pasos para reproducir | Cargar las cirugías de `cargar.js` y el no socio "Dr. Prueba C" → Dirección → Aportes → dic-26. |
| Resultado esperado | 1 cirugía y $ 100.000. |
| Resultado observado | 4 cirugías y $ 400.000. |
| Impacto operativo | Administración le reclama al médico un aporte que no corresponde. A la vez se descuenta mal lo que cubren los socios. |
| Impacto económico | Directo: $ 100.000 por cirugía mal atribuida (valor sintético). |
| Solución propuesta | Usar el nombre canónico del médico que ya existe (`canon`, `pagaDe`, alias `malias`) y comparar por igualdad, no por subcadena. Mostrar la lista de cirugías contadas para que se pueda revisar. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir la prueba: 1 cirugía en dic y 0 en nov. "Dr. Gómez" no tiene que coincidir con "Alejandro Gómez Pérez" si no es la misma persona según el alias. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-05 — Los meses cerrados se recalculan con los gastos y precios de hoy (no hay historia por período)
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Aportes, Costo por hora, Break-even |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | `dir_log` guarda cada cambio con fecha, pero la app solo usa el último valor de cada clave (l.2373). La pérdida de un mes cerrado (`dResMes`) y el costo por hora de los últimos 12 meses (`dHoraMes`) usan los gastos fijos, precios y márgenes vigentes **hoy**. Si alguien edita un sueldo, cambia el resultado de meses ya repartidos entre socios. |
| Evidencia | `escenarios.txt` E: resultado de nov-26 −29.414.850 (ganancia). Después de subir hoy el monto de las circulantes, da −25.414.850. La nota de la propia app (l.2643) reconoce: "para los meses pasados no hay historia de gastos". |
| Archivo y ubicación | app.html:2373, 2582-2585, 2602-2603, 2643 |
| Pasos para reproducir | Dirección → Aportes → nov-26, anotar. Datos → cambiar el monto de un fijo. Volver a Aportes → nov-26. |
| Resultado esperado | Cada mes cerrado conserva sus gastos y precios (vigencia por fecha) o un cierre congelado. |
| Resultado observado | El mes cerrado cambia $ 4.000.000. |
| Impacto operativo | No se puede auditar a posteriori cuánto se pidió a cada socio ni por qué. |
| Impacto económico | Repartos de aportes que no se pueden reconstruir y posibles reclamos entre socios. |
| Solución propuesta | Guardar la vigencia (`desde`) en los fijos, o usar el `at` de `dir_log` para tomar el valor vigente a fin de cada mes. Agregar "Cerrar mes" que congele el resultado y los aportes en un registro inmutable. |
| Complejidad | Media (8-12 h) |
| Verificación de la corrección | Editar un fijo hoy no tiene que cambiar el resultado de nov-26 cerrado. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-06 — El costo de insumos se revaloriza al último precio de compra: Insumos y Reportes muestran costos distintos de las mismas cirugías
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Insumos, botón "Usar" de material (Datos), Reportes |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta (con inflación, cada compra cambia el precio) |
| Descripción | Dirección › Insumos y `dMatApp` valorizan lo consumido con `C.pr`, que es el **último** precio de compra (`compute`, l.380). Reportes y Farmacia usan el precio guardado en cada cirugía (`it[2]`). Resultado: cada compra nueva reescribe el costo histórico de todas las cirugías pasadas en Dirección, y dos pantallas muestran números distintos para lo mismo. |
| Evidencia | Antes de la compra: Insumos (todo) "$ 1.055.746 · absorbe 15,5 %". Después de una compra de guantes a $ 12.400 (`cargar.js precio`): "$ 1.681.946 · absorbe 32,3 %". Reportes sigue en "$ 1.055.746" (`ui_despues.txt`). Coincide con Node. |
| Archivo y ubicación | app.html:2599 (`dInsumos`), 2456 (`dMatApp`), 380 (`pr` = último precio), 1287 y 1291 (Reportes con precio guardado) |
| Pasos para reproducir | Mirar Dirección › Insumos (Todo), cargar un ingreso con precio nuevo de un producto usado y volver a mirar. Comparar con Reportes. |
| Resultado esperado | El costo de una cirugía se fija al momento del consumo (precio guardado o costo promedio ponderado a esa fecha). |
| Resultado observado | El costo histórico cambia con compras posteriores. Además, el botón "Usar" guarda en `g:<g>:mat` un material calculado a precio de hoy sobre toda la historia. |
| Impacto operativo | El "peso de insumos" no se puede comparar entre meses. El material del break-even puede saltar por una sola compra. |
| Impacto económico | Sobre o subestima el margen por cirugía según la inflación del período. |
| Solución propuesta | Usar `it[2]` (precio guardado) o un costo promedio ponderado a la fecha. Mostrar aparte "a costo de reposición" si interesa. Limitar `dMatApp` a un período elegido. |
| Complejidad | Baja-Media (3-5 h) |
| Verificación de la corrección | Repetir: después de la compra, Insumos de cirugías anteriores no cambia e iguala a Reportes. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-07 — Reportes "Total a facturar por médico" no coincide con la Liquidación (omite el tiempo excedido y agrupa distinto)
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Reportes |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Alta (toda cirugía de plástica o Devoto con exceso de tiempo, o con "cobra" distinto del cirujano) |
| Descripción | Reportes suma módulo + `fac` por `cirujano`. La Liquidación suma módulo + tiempo excedido + insumos, aplica el salto de módulo y agrupa por quien paga (`pagaDe`). |
| Evidencia | Dr. Prueba C: Reportes "$ 1.056.886" contra Liquidación dic "$ 1.406.886" (diferencia de $ 350.000 de tiempo excedido) (`ui_antes.txt`). |
| Archivo y ubicación | app.html:1288-1289, 1293 (Reportes); 999-1012 (`liqCx`) |
| Pasos para reproducir | Cargar `cxa2` (plástica, 180 min en módulo II) y comparar las dos pantallas. |
| Resultado esperado | El mismo total, o un rótulo distinto que aclare que no es lo facturable. |
| Resultado observado | Diferencia de $ 350.000 en un médico. |
| Impacto operativo | Confusión sobre cuánto cobrar. |
| Impacto económico | Si se factura desde Reportes, quedan sin cobrar los tiempos excedidos. |
| Solución propuesta | Que Reportes reutilice `liqCx` y `pagaDe`, o quitar esa tabla y dejar el enlace a Liquidación. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | Los dos totales iguales para cada médico y período. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-08 — Insumos: "% de los módulos cobrados" y "cirugías a pérdida" mezclan bases (con y sin IVA, tiempo excedido, liquidado contra cobrado)
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Insumos |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | El denominador "módulos cobrados" es lo **liquidado** (no lo cobrado). Incluye el tiempo excedido (`L.mod+L.ext`) y, en plástica y Devoto, el IVA. El costo de insumos está sin IVA. "Cirugías donde los insumos costaron más que todo lo cobrado" compara el costo sin IVA contra el total con IVA. |
| Evidencia | Dr. Prueba C: "módulos $ 1.328.000" = 978.000 (con IVA) + 350.000 (tiempo excedido). En dic-26, lo liquidado fue $ 3.601.564 y lo cobrado $ 500.000 (`escenarios.txt` H). |
| Archivo y ubicación | app.html:2600, 2681-2684 |
| Pasos para reproducir | Dirección › Insumos › dic-26. |
| Resultado esperado | Comparar contra el módulo **neto de IVA** y sin tiempo excedido, rotulado "liquidado". Si se quiere "cobrado", usar `mcobro`. |
| Resultado observado | Porcentajes subestimados en plástica en un 17 % o más, y rótulo engañoso. |
| Impacto operativo | Se subestima el peso de los insumos en plástica. |
| Impacto económico | Decisiones de precio de módulo con un indicador sesgado. |
| Solución propuesta | Usar el neto de IVA (`dIvaF`) y separar el tiempo excedido. Cambiar "cobrados" por "liquidados". |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | El % de cxa2 tiene que ser `(67.647 − 78.886) ÷ (978.000 ÷ 1,21)`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-09 — "Impuestos sobre lo cobrado" (%) se aplica distinto en Break-even y en Precio de módulos
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Datos, Break-even, Precio de módulos |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media (solo si se carga `imp`) |
| Descripción | Con `imp` cargado, `dGrupo` solo descuenta el impuesto al "ingreso real" y al recupero: con precio de lista sigue sacando el IVA y **no** descuenta el impuesto. En cambio, el precio mínimo reemplaza el IVA por el impuesto (`imp ? eqSin/(1−imp) : eqSin/iva`). |
| Evidencia | `escenarios.txt` D: margen por cirugía [501.709, 430.343, 423.793] igual con y sin `imp` del 3 %. Precio mínimo de plástica I: $ 226.074 sin impuesto y $ 192.616 con 3 % (se cae el IVA). |
| Archivo y ubicación | app.html:2412-2415, 2517 |
| Pasos para reproducir | Datos → Impuestos = 3 → comparar Break-even y Precio de módulos. |
| Resultado esperado | Aplicar el mismo tratamiento fiscal en las dos pantallas: IVA más ingresos brutos, por separado. |
| Resultado observado | Margen sin cambios, precio mínimo de plástica 15 % más bajo. |
| Impacto operativo | Precio mínimo mal calculado. |
| Impacto económico | Se podría fijar un módulo de plástica por debajo del costo. |
| Solución propuesta | Separar IVA (débito, no es ingreso) de impuestos sobre ingresos (IIBB, débitos y créditos bancarios) y aplicar ambos en `dGrupo` y en `fila`. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Con `imp` del 3 %, el margen baja alrededor del 3 % y el precio mínimo de plástica sube. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-10 — Dirección no usa la actividad ni la cobranza que la app ya registra
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Semáforo, Datos, Costo por hora |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Las cirugías por mes se escriben a mano (`mes:*`) o vienen fijas del código. Las horas son "horas promedio" cargadas y la cobranza es un % manual. La app ya tiene: cirugías cerradas por especialidad y mes (`dCx`), duración real (`cxDur`), liquidado (`liqData`) y cobrado (`mcobro`). Solo se usan para Tiempos, Insumos y el conteo de no socios. |
| Evidencia | `escenarios.txt` G y H. Costo por hora nov-26: "86 h usadas" estimadas contra "Hojas de la app: 1 cirugía con horario, 2,2 h reales". |
| Archivo y ubicación | app.html:2383-2386, 2441-2445, 2602, 2637 |
| Pasos para reproducir | Comparar Datos › Cirugías por mes con las cirugías registradas del mes. |
| Resultado esperado | Columna "según la app" al lado de la carga manual, con aviso de diferencia, y cobranza real = cobrado ÷ liquidado del período. |
| Resultado observado | Dos fuentes sin conciliar. |
| Impacto operativo | Doble carga y riesgo de discrepancia. |
| Impacto económico | Indirecto: decisiones sobre datos desactualizados. |
| Solución propuesta | Calcular por defecto desde la app cuando el mes tenga cobertura completa y dejar la carga manual solo para el histórico previo. |
| Complejidad | Media (8-12 h) |
| Verificación de la corrección | El mes actual muestra las cirugías, horas y cobranza de la app. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-11 — "Cuándo se llega" y la proyección dan plazos exactos a partir de una recta y una estacionalidad fija
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Break-even, Semáforo |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | La tendencia es una recta de mínimos cuadrados sobre 12 meses **sin desestacionalizar**, extrapolada sin límite ("En unos N meses"). Los índices estacionales `D_EST` y la agenda de plástica de ene-27 están escritos en el código. |
| Evidencia | Código en l.2430-2432 y 2491. En la prueba, la pendiente vale 1 cirugía por mes y la app la usa como crecimiento indefinido. |
| Archivo y ubicación | app.html:2349, 2359, 2430-2432, 2443, 2491 |
| Pasos para reproducir | Break-even → "¿En cuánto tiempo?". |
| Resultado esperado | Mostrar un rango o un escenario, con aviso de que es una extrapolación. Desestacionalizar antes de ajustar la recta. |
| Resultado observado | Un número entero de meses, sin incertidumbre. |
| Impacto operativo | Expectativas irreales. |
| Impacto económico | Indirecto. |
| Solución propuesta | Usar la serie desestacionalizada, mostrar escenarios (pesimista, base, optimista) y mover `D_EST` y la agenda a `dir_log`. |
| Complejidad | Baja (3 h) |
| Verificación de la corrección | Un enero flojo no tiene que cambiar el signo de la tendencia. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-12 — La importación de datos de Dirección escribe sin validar ni previsualizar y no tiene deshacer
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Datos (Importar) y `/api/dir/write` |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | `dirimp` acepta cualquier `k` que cumpla el formato y cualquier `v` (texto en lugar de número, negativos, objetos), en tandas de 150, sin vista previa. El server tampoco valida `v` (`server.js` l.364-378). Se guarda la historia, pero la pantalla muestra solo los últimos 25 cambios y no hay "volver al valor anterior". |
| Evidencia | Lectura de código (no se ejecutó en la interfaz): app.html:2700-2705; `server.js`:368-373. Por API se cargaron 56 claves sin ningún control de tipo. |
| Archivo y ubicación | app.html:2700-2705, 2568; server.js:364-378 |
| Pasos para reproducir | Importar un .json con `{"items":[{"k":"cobr","v":"noventa"}]}`: `dn` da NaN y los cálculos se propagan. |
| Resultado esperado | Vista previa con el antes y el después, validación por clave (número ≥ 0, % de 0 a 100) y botón para revertir. |
| Resultado observado | Escritura directa. |
| Impacto operativo | Un archivo mal armado cambia todo el tablero. |
| Impacto económico | Indirecto. |
| Solución propuesta | Un esquema de validación por prefijo de clave, más pantalla de confirmación y deshacer por lote. |
| Complejidad | Media (5-8 h) |
| Verificación de la corrección | Importar un valor inválido tiene que mostrar un error y no guardar nada. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-13 — Funcionalidad pendiente: facturación, comparación entre períodos, centros de costo y gasto por categoría en el tiempo
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | BI general |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | No hay facturación emitida (Xubio pendiente), ni comparación mes contra mes, ni centros de costo (quirófano, farmacia, administración, cardiología), ni categorías de egreso normalizadas (`cat` es texto libre con sugerencias). |
| Evidencia | Búsqueda en el código: sin "centro de costo" y sin comparaciones entre períodos. Respuestas 1, 5, 9 y 11 de la sección 3. |
| Archivo y ubicación | app.html:1906 (`CAT_EGR`), 2202 (`vCajaCat`, un solo mes) |
| Pasos para reproducir | — |
| Resultado esperado | Un tablero mensual con facturado, cobrado, gastado y resultado, con variación contra el mes anterior y el mismo mes del año anterior. |
| Resultado observado | No existe. |
| Impacto operativo | La dirección no puede responder cuál es el gasto que más creció ni qué sector pierde. |
| Impacto económico | Oportunidades de ahorro no detectadas. |
| Solución propuesta | Ver la sección 6 (indicadores nuevos) y la 7 (datos a registrar). |
| Complejidad | Alta (30-50 h en total) |
| Verificación de la corrección | Que existan los indicadores BI-N1 a BI-N12, con datos de la app. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-14 — Reportes: serie fija "Salidas según el Excel 2026" y rótulo ambiguo "N cirugías · $X"
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Reportes |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Alta |
| Descripción | `HIST` es una constante con 7 meses y no se actualiza. "5 cirugías · $ 1.055.746" es costo de farmacia, pero puede leerse como ingreso. |
| Evidencia | `ui_antes.txt` REPORTES; app.html:186, 1293 y 1309. |
| Archivo y ubicación | app.html:186, 1293, 1309 |
| Pasos para reproducir | Más → Reportes. |
| Resultado esperado | Una serie mensual calculada de la app, con la parte del Excel marcada como histórica, y el rótulo "costo de farmacia". |
| Resultado observado | Serie congelada y rótulo ambiguo. |
| Impacto operativo | Lectura equivocada. |
| Impacto económico | Bajo. |
| Solución propuesta | Calcular las salidas por mes desde `cxSale` con el precio guardado y empalmarlas con `HIST`. Renombrar el KPI. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Un mes nuevo aparece solo en la serie. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-15 — La especialidad (grupo) se decide por el nombre del cirujano
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Tiempos, Insumos, material desde la app |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `dGr` y `dMatApp` clasifican como Devoto cualquier cirujano cuyo nombre contenga "devoto". Una cirugía de oculoplástica de otro cirujano queda como "pl" en Tiempos e Insumos y **queda afuera** de `dMatApp` (que exige `esp==="Plástica"`). |
| Evidencia | Lectura de código: app.html:2455 y 2575. |
| Archivo y ubicación | app.html:2455, 2575 |
| Pasos para reproducir | Cargar una cirugía de oculoplástica de otro cirujano y mirar Tiempos. |
| Resultado esperado | Clasificar por `esp`, o por un campo explícito de convenio o financiador. |
| Resultado observado | Clasificación por texto. |
| Impacto operativo | Bajo hoy. |
| Impacto económico | Bajo. |
| Solución propuesta | Usar `esp` ("Oculoplástica" → dev). |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | La cirugía de oculoplástica cuenta como Devoto en todas las pestañas. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-16 — La regla de reparto de aportes está en el código sin confirmación explícita de los socios
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Dirección › Aportes |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | Si los % de los socios no suman 100, la app los lleva al 100 % entre los que aportan. El "resto" queda sin aportar. El sobrante de no socios cuando no hay pérdida no se asigna. La regla es razonable, pero es un acuerdo societario. |
| Evidencia | UI: "Los porcentajes cargados suman 90 %. El 10 % restante no aporta…"; app.html:2589-2590. |
| Archivo y ubicación | app.html:2586-2590, 2623 |
| Pasos para reproducir | Cargar socios con el 60 % y el 30 %. |
| Resultado esperado | Una regla documentada y aprobada, visible en la pantalla con fecha de aprobación. |
| Resultado observado | Regla implícita. |
| Impacto operativo | Bajo. |
| Impacto económico | Medio si hay desacuerdo entre socios. |
| Solución propuesta | Una clave `regla:aportes` con texto aprobado y fecha, más el registro mensual de lo pedido a cada uno. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | La pantalla muestra la regla aprobada. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### BI-17 — Caja: "diferencia en pesos" ignora los dólares y se puede leer como resultado
| Campo | Valor |
|---|---|
| Agente | Rentabilidad y BI |
| Módulo | Caja |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | El KPI "diferencia en pesos" es flujo de caja en pesos. Excluye los movimientos en dólares y no incluye lo devengado ni pendiente. |
| Evidencia | app.html:1929 y 1935; UI: "$ −1.800.000 diferencia en pesos". |
| Archivo y ubicación | app.html:1927-1937 |
| Pasos para reproducir | Caja → mes con entradas en dólares. |
| Resultado esperado | Rótulo "flujo de caja en pesos (no es resultado)" y total convertido con tipo de cambio cargado. |
| Resultado observado | Rótulo genérico. |
| Impacto operativo | Bajo. |
| Impacto económico | Bajo. |
| Solución propuesta | Cambiar el rótulo y agregar una conversión opcional. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Ver el rótulo nuevo. |
| Estado vs auditoría previa / PR abierto | Nuevo |

---

## 5. Indicadores que hoy NO deberían mostrarse como exactos

| Indicador (pantalla) | Por qué no es exacto | Cómo mostrarlo mientras tanto |
|---|---|---|
| "Gana / Pierde $X" y color del Semáforo | Proyección con promedios, precios del código y fijos posiblemente incompletos; ignora la caja (BI-01, BI-03) | "Proyección ≈ $X", sin color si faltan datos críticos |
| "Pérdida/ganancia del mes" en Aportes | Usa los fijos de hoy y no los reales; la atribución de no socios falla (BI-01, BI-04, BI-05) | Solo para meses cerrados, con detalle de las cirugías contadas |
| "Cirugías/mes para no perder" | Depende de un margen teórico con precio de oftalmología fijo en el código (BI-02); da 0 sin fijos | Rango, o "sin datos suficientes" |
| "Resultado por mes con ese promedio" (Break-even y Simulador) | Modelo, no resultado contable | Rótulo "resultado teórico" |
| "El margen cubre el 591,3 % / 2.285,9 %" | Falsa precisión con fijos incompletos | Redondear y bloquear si hay fijos sin monto |
| "En unos N meses" | Extrapolación lineal sin desestacionalizar (BI-11) | Escenarios |
| "Se cobra por hora usada" (Costo por hora) | Es precio modelado × % de cobranza, no lo cobrado | "Ingreso teórico por hora" |
| "Uso del quirófano X %" | Horas estimadas × capacidad fija en el código (5 quirófanos, 7 a 21 h) | Con horas reales de las hojas y capacidad cargada |
| Costo por hora de meses pasados | Gastos y precios de hoy (BI-05) | Solo el mes actual, o con vigencias |
| "Lo absorbe el módulo (X % de los módulos cobrados)" | Precio de hoy, bases mezcladas (BI-06, BI-08) | Precio guardado, neto de IVA, "liquidados" |
| "Precio mínimo del módulo" | Fijos repartidos por topes de horas teóricos, IVA e impuesto inconsistentes (BI-09) | Rotular "estimado" |
| "Total a facturar por médico" (Reportes) | No coincide con la Liquidación (BI-07) | Quitar o derivar de `liqCx` |
| "Salidas según el Excel" (Reportes) | Serie fija (BI-14) | Marcar "histórico, no se actualiza" |

## 6. Indicadores nuevos propuestos

| ID | Indicador | Fórmula | Fuente | Frecuencia | Gráfico sugerido |
|---|---|---|---|---|---|
| BI-N1 | Facturado (liquidado) neto de IVA por especialidad | Σ (módulo + tiempo excedido) ÷ factor de IVA + insumos cobrados aparte, por mes de la cirugía | `liqData`, `ivaPl` | Mensual (semanal opcional) | Barras apiladas por especialidad |
| BI-N2 | Cobrado | Σ `mcobro` + `ingr` (en pesos; dólares × tipo de cambio) por fecha de cobro | Caja | Mensual | Línea junto a BI-N1 |
| BI-N3 | Cobranza real y días de cobro | cobrado ÷ facturado del período; promedio de días entre cargo y pago | cuenta corriente | Mensual | KPI + línea |
| BI-N4 | Saldo a cobrar por antigüedad | saldo de la cuenta de cada médico por tramos de 0-30, 31-60 y más de 60 días | `ctaLineas` | Semanal | Barras apiladas |
| BI-N5 | Gasto por categoría y variación | Σ `egr` + `pago` por categoría normalizada; Δ% contra el mes anterior y contra el mismo mes del año anterior | Caja | Mensual | Tabla con barras de variación (cascada) |
| BI-N6 | Resultado operativo real | BI-N1 − costo de insumos consumidos (precio guardado) − gastos operativos devengados | Liquidación, cirugías, Caja y facturas de proveedores | Mensual, con cierre | Cascada (ingresos → resultado) |
| BI-N7 | Flujo de caja | BI-N2 − salidas pagadas | Caja | Mensual | Barras positivas y negativas + saldo acumulado |
| BI-N8 | Margen de contribución por cirugía | liquidado neto − insumos al costo guardado − variables (esterilización, residuos) | `liqCx`, `cxSale` con `it[2]` | Por cirugía, agregado por mes | Histograma, más ranking por procedimiento y por médico |
| BI-N9 | Peso de insumos | insumos al costo ÷ liquidado neto | Ídem | Mensual | Línea por especialidad |
| BI-N10 | Uso real del quirófano | Σ duración real (`cxDur`) ÷ horas disponibles cargadas por día | Hojas de consumo + `cap:*` | Semanal | Mapa de calor por día y franja |
| BI-N11 | Costo por hora real | (gastos del mes con vigencia + insumos) ÷ horas reales | BI-N6 + BI-N10 | Mensual | Línea |
| BI-N12 | Pérdidas de stock | Σ bajas, faltantes al cerrar cirugías y vencidos, valorizados | `aj`, `cxDif`, vencimientos | Mensual | Barras por causa |
| BI-N13 | Calidad del dato | % de cirugías con módulo, horario, cierre y precio vigente; % de egresos con comprobante y categoría | app | Semanal | Semáforo de completitud |

## 7. Datos que faltan registrar para calcularlos

1. **Facturación emitida** (número, fecha, receptor, neto, IVA, total), vinculada a cada cirugía o cargo. Depende de Xubio. Sin eso, BI-N1 sigue siendo "liquidado".
2. **Vigencia por fecha** de gastos fijos, precios de módulos y porcentajes de socios (campo `desde` o cierre mensual congelado).
3. **Categoría normalizada y centro de costo** en cada egreso (lista cerrada: personal de quirófano, farmacia, cardiología, limpieza, alquiler, servicios, impuestos, financieros) y **período devengado** (mes al que corresponde el gasto, distinto de la fecha de pago).
4. **Tipo de cambio** del día en los movimientos en dólares (hoy es opcional).
5. **Financiador o convenio** por cirugía (particular, obra social, Fusavi, Devoto) para la rentabilidad por prestación y por financiador.
6. **Horario de inicio y fin obligatorio** al cerrar la cirugía, y **disponibilidad real** del quirófano por día.
7. **Esterilización, residuos y otros costos variables reales** por cirugía o por mes (hoy son un monto fijo supuesto).
8. **Aportes efectivamente pagados** por cada socio y no socio (hoy solo se calcula cuánto debería ponerse, no lo que se puso).
9. **Compras devengadas por mes**: las facturas de proveedores ya existen (`fac`). Falta usarlas como gasto del período.

## 8. Recomendaciones (en orden)

1. **Hacer ya (bajo esfuerzo):**
   - Corregir la atribución de no socios (BI-04).
   - Unificar el precio de oftalmología con el de la liquidación (BI-02, parcial).
   - Rotular "Proyección" y "Liquidado", y bloquear color y monto con datos incompletos (BI-03).
   - Hacer que Reportes use `liqCx` (BI-07).
   - Valorizar los insumos con el precio guardado (BI-06).
2. **Próximo mes:** "Cierre mensual" con lo real (liquidado, cobrado y gastado) y congelamiento de aportes (BI-01, BI-05). Vigencias en los fijos.
3. **Después:** el tablero de indicadores BI-N1 a BI-N13, con categorías y centros de costo (BI-13) y la integración con la facturación electrónica cuando exista.

## Puntaje propuesto para la dimensión (Rentabilidad y BI): **38 / 100**

- **+** Las fórmulas internas son correctas: 14 de 14 indicadores numéricos coinciden al peso con un recálculo independiente.
- **+** El historial de `dir_log` no se pisa.
- **+** Hay avisos de "Cálculo incompleto", notas explicativas honestas en varias pantallas, y datos operativos ricos (duración, consumo y liquidación por cirugía, cobros, egresos).
- **−** El tablero de Dirección no usa esos datos reales.
- **−** El resultado y los aportes se basan en un modelo.
- **−** Hay precios duplicados y desalineados.
- **−** Se ven números exactos sin datos suficientes.
- **−** No hay historia por período.
- **−** Falla la atribución de aportes.
- **−** No responde 8 de las 12 preguntas de negocio (respuesta No o Parcial débil).

## Pedidos de revisión cruzada

| Para | Qué revisar |
|---|---|
| Seguridad y permisos | Reportes ("Costo de farmacia por cirujano", "Productos de mayor gasto") y Farmacia muestran información económica a cualquier perfil que entre a Reportes. Dirección se habilita por `S.user==="Juan"` solo en el cliente (lo protege `DIR_PASSWORD` en el server). `/api/dir/write` no valida los valores (BI-12). |
| Datos e integridad, backup | `dir_log` es la única fuente del tablero y entra en `/api/backup` solo con la cookie de dirección (`server.js` l.407). Verificar que el respaldo diario del PR #38 (pg_dump) incluya `dir_log`. |
| Administración y finanzas (Caja y cuenta corriente) | Categorías libres de egreso, falta de período devengado y dólares sin tipo de cambio (BI-13, BI-17). |
| Farmacia y stock | Precio "último de compra" como costo (`compute` l.380) y su efecto en la valorización y en Insumos (BI-06). |
| QA / Tester | Agregar pruebas automáticas con los datos de `/home/user/audit/work/rentabilidad/cargar.js` y los valores esperados de `recalc.js`. |
| UX | Rótulos "Gana", "cobrado" y "a facturar" que mezclan conceptos (BI-01, BI-08, BI-14). |

---

### Anexo: archivos de trabajo
- `/home/user/audit/work/rentabilidad/cargar.js`: carga sintética (Dirección, operaciones, compra con precio nuevo).
- `/home/user/audit/work/rentabilidad/recalc.js`: recálculo independiente.
- `/home/user/audit/work/rentabilidad/ui.js`: lectura de pantallas con Playwright. Salidas en `ui_antes.txt` y `ui_despues.txt`.
- `/home/user/audit/work/rentabilidad/escenarios.js`: escenarios en memoria. Salida en `escenarios.txt`.
