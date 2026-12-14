# Auditoría de rentabilidad y Business Intelligence (segunda auditoría)
## Incluye la AUDITORÍA ESPECIAL DEL DASHBOARD DE DIRECCIÓN

Agente 6, Analista de rentabilidad y BI · 2026-12-14 · rama `claude/auditoria-2` · copia local en el puerto 4106, base `a2_bi`, solo datos sintéticos. No se tocó producción ni el código.

---

## Resumen para directores

1. **La app todavía no permite conocer la rentabilidad real de la clínica.** Lo que sí registra bien (lo liquidado a cada médico, lo que entra y sale de caja, lo que deben los médicos y lo que se debe a proveedores) coincide **al peso** con nuestro cálculo independiente. Pero el tablero de Dirección no usa esos registros: sigue siendo un **modelo** armado con valores cargados a mano y con valores escritos dentro del programa.
2. **Mejoró la honestidad del tablero, no su contenido.** Ahora dice "Modelo… no es el resultado contable", y el semáforo queda gris con "≈" cuando falta alguno de seis datos. Eso es un avance real. El cálculo de fondo es el mismo de la auditoría anterior.
3. **El gris no alcanza.** En la prueba, completando solo lo que la app pide, el semáforo pasó a **verde: "Gana $ 27.564.991"**. Seguía usando el precio de oftalmología de $ 718.000 (la liquidación cobra $ 598.000), el material de $ 134.491 y las cirugías por mes escritas en el código. En el escenario de prueba el resultado real era una **pérdida de $ 1.145.117**.
4. **Break-even, Aportes, Simulador y Precio de módulos muestran cifras exactas aunque falten datos.** Sin ningún dato cargado, Break-even dice "0 cirugías por mes para no perder" y Aportes dice "ganancia de nov-26 $ 66.068.834".
5. **Los meses pasados se recalculan con los gastos de hoy.** Para septiembre, Dirección informó una pérdida de $ 2.277.745. La real del escenario era de $ 392.540. Con inflación, todo mes viejo se ve peor de lo que fue. Además, si alguien edita un sueldo hoy, cambia el resultado de meses ya repartidos.
6. **Aportes reparte al peso sobre ese modelo.** La cuenta de cirugías de los no socios quedó bien cuando sale de la app (corregido). Cuando sale de la agenda de Treelan sigue comparando pedazos de palabras: un médico cargado como "Dr. Gómez Juan" contó 0 cirugías y "Dr. Gómez" tomó 3 de otro médico.
7. **Corregido de verdad:** el costo de los insumos de cada cirugía ya no cambia cuando entra una compra nueva (costo con historia). Lo verificamos con una compra a $ 9.999: el costo de septiembre no se movió.
8. **Cierres:** cerrar un mes congela la liquidación, pero Dirección y Reportes no leen lo cerrado. Anulamos una cirugía de un mes cerrado y ambos cambiaron.
9. **Caja:** el indicador "diferencia en pesos" suma los aportes de los socios como si fueran ingresos. En noviembre mostró **+$ 887.094** con una operación que perdió **$ 1.387.906** de caja.
10. **De las 12 preguntas del dueño:** ninguna tiene un "Sí" completo. 6 quedan en "Parcial" (cuánto se liquida, cuánto se cobra, cuánto se gasta, peso de insumos, dónde se pierde, evolución) y 6 en "No" (resultado operativo, costo por sector, rentabilidad por cirugía y por prestación, gastos que crecieron, oportunidades).
11. **No hay ajuste por inflación en ningún lado.** La app nunca compara pesos de meses distintos en moneda homogénea.
12. **Estado de los 17 hallazgos anteriores:** 1 corregido, 4 parciales, 12 siguen. Hallazgos actuales: 20 (0 críticos, 4 altos, 11 medios, 5 bajos).
13. **Nota propuesta para el dashboard de Dirección: 4 sobre 10** (la dimensión completa: 42/100; antes, 38/100). Sirve como simulador para pensar escenarios. No sirve todavía para decidir aportes ni para afirmar si un mes dio ganancia o pérdida.

---

## Alcance, método y cobertura real

**Qué hicimos (todo ejecutado, nada supuesto):**
- Leímos el código actual de Dirección (`public/app.html` l.2532-2956), Reportes (l.1391-1416), Liquidación y cierres (l.1063-1143), Farmacia (l.1377-1390), Caja y saldos (l.2081-2118, l.2248-2292), Stock para el balance (l.975-1003), costo con historia (`costoAl`, l.255, y `computeRaw`, l.376-399) y el servidor (`server.js`: tabla `dir_log` l.65-66, `/api/dir*` l.613-676).
- Sembramos un **escenario sintético de 3 meses** (septiembre, octubre y noviembre de 2026) con `scripts/rentabilidad/sembrar.js`: 26 cirugías de oftalmología, plástica y Devoto con módulo, horario e insumos; 14 compras con precios que suben entre 25 % y 32 % en el trimestre; 5 facturas de proveedor (una en dólares), 1 nota de crédito y 4 pagos (uno con e-cheq sin debitar); sueldos, honorarios, alquiler y luz que suben mes a mes; un gasto no fijo; un plan de pagos; 14 cobros a médicos (uno con e-cheq sin acreditar y uno en dólares); 3 aportes de socios. **Agosto y diciembre quedaron sin datos a propósito.** En Dirección se cargaron los gastos fijos de noviembre, las cirugías contadas de septiembre y noviembre (octubre **no**), 2 socios y 2 no socios.
- Calculamos el resultado **por fuera de la app** con `scripts/rentabilidad/verdad.js` (no usa ninguna función de la app) → `evidencias/rentabilidad/verdad.txt`.
- Leímos con un navegador automático (Playwright) lo que **muestra** cada pantalla → `evidencias/rentabilidad/app.txt`, y comparamos número por número con `comparar.js` → `comparacion.txt`.
- Probamos 10 situaciones sobre el tablero cambiando datos solo en la memoria del navegador (`escenarios.js` → `escenarios.txt`, `escenarios_validez.txt`, `iva_balance.txt`).
- Probamos el acceso con usuarios personales por rol (`usuarios_direccion.txt`).
- El escenario es reproducible: lo sembramos dos veces en una base vacía y dio idéntico.
- **Retoma:** la primera corrida se cortó. En la segunda levantamos de nuevo el servidor con base vacía, resembramos y repetimos `verdad.js`, `comparar.js` y `escenarios.js`: las salidas fueron idénticas a las guardadas. Agregamos `extras.js` y `extras_balance.js` → `extras_retoma.txt`. La sección 15 lista qué afirmaciones quedaron con respaldo solo de la primera corrida o por inspección.

**Supuestos de nuestro cálculo (para que se pueda discutir):**
- Ingreso devengado = lo liquidado a los médicos, neto de IVA. En plástica y Devoto, módulo y tiempo excedido traen IVA 21 % adentro (así lo trata la app); los insumos cobrados aparte, no.
- Costo de insumos = cantidad consumida × precio neto de la última compra anterior a la fecha de la cirugía.
- Gastos del mes = salidas de caja del mes sin el plan de pagos (se muestra aparte).
- Flujo de caja = cobrado − pagado, por fecha de carga, con los dólares a su cotización. Los aportes de socios se muestran aparte: son financiación, no ingreso.

| Auditado con pruebas | No auditado (y por qué) |
|---|---|
| Las 9 pestañas de Dirección y sus funciones de cálculo | Datos reales de producción (prohibido) |
| Reportes, Liquidación mensual, cierre de mes, Farmacia, Caja (por categoría, saldos, cheques, dólares), Cuentas de médicos, saldo con proveedores, Stock para el balance | Lectura real de la agenda de Treelan (sistema externo, prohibido). El camino Treelan de Aportes se probó con una agenda sintética en memoria |
| 42 comparaciones numéricas contra el cálculo independiente | Envío a Xubio, mails, PDF y portal de médicos (no hacen al cálculo) |
| Semáforo gris, valores por defecto, IVA, costo con historia, cierres, valores inválidos | Importación de datos de Dirección por archivo desde la pantalla (se probó el mismo camino por la API) |
| Acceso con clave común y con usuarios personales (dir, dirv, adm) | Módulo de sueldos con sobres y adelantos (en el escenario los sueldos son salidas simples), historial importado (`mhist`), canastos compartidos y cierre semanal |
| | Rendimiento del tablero con muchos datos y uso en celular |

---

## 1. El escenario y su resultado calculado por fuera de la app

Salida real de `verdad.js` (`evidencias/rentabilidad/verdad.txt`), resumida:

| Concepto | sep-26 | oct-26 | nov-26 |
|---|---:|---:|---:|
| Cirugías hechas (oftalmología / Devoto / plástica) | 5 / 1 / 2 | 5 / 1 / 2 | 6 / 1 / 3 |
| Liquidado a médicos, bruto | $ 5.928.776 | $ 5.339.392 | $ 7.183.159 |
| Liquidado neto de IVA (ingreso devengado) | $ 5.435.710 | $ 4.962.086 | $ 6.490.333 |
| Insumos consumidos, al costo de su fecha | $ 278.250 | $ 307.350 | $ 445.450 |
| Los mismos insumos, al costo de hoy | $ 353.100 | $ 353.100 | $ 451.450 |
| Gastos operativos del mes | $ 5.550.000 | $ 6.850.000 | $ 7.190.000 |
| **Resultado operativo devengado** | **−$ 392.540** | **−$ 2.195.264** | **−$ 1.145.117** |
| Plan de pagos (deuda) | $ 400.000 | $ 400.000 | $ 400.000 |
| Cobrado a médicos | $ 2.313.056 | $ 5.336.620 | $ 7.179.694 |
| Pagado a proveedores | $ 1.226.940 | $ 678.810 | $ 977.600 |
| Otras salidas de caja | $ 5.950.000 | $ 7.250.000 | $ 7.590.000 |
| **Flujo de caja operativo (sin aportes)** | **−$ 4.863.884** | **−$ 2.592.190** | **−$ 1.387.906** |
| Aportes de socios | $ 2.000.000 | $ 2.500.000 | $ 3.000.000 |
| Flujo de caja con aportes | −$ 2.863.884 | −$ 92.190 | $ 1.612.094 |

Al 30/11 quedaban $ 3.621.957 por cobrar a médicos y $ 1.211.290 por pagar a proveedores. De lo cobrado en noviembre, $ 1.207.088 era un e-cheq que se acredita el 20/12 y U$S 500 entraron en dólares.

Las cifras son inventadas y chicas. No dicen nada sobre la clínica real. Sirven para ver **qué lee** cada pantalla y **si calcula bien**.

## 2. Comparación indicador por indicador (app contra cálculo propio)

Salida real de `comparar.js` (`evidencias/rentabilidad/comparacion.txt`). 24 comparaciones coinciden y 18 no.

| Indicador de la app | sep-26 | oct-26 | nov-26 | ¿Coincide? |
|---|---:|---:|---:|---|
| Liquidación: total liquidado | $ 5.928.776 | $ 5.339.392 | $ 7.183.159 | **Sí, al peso** |
| Caja: salió en pesos | $ 7.176.940 | $ 7.928.810 | $ 8.567.600 | **Sí** |
| Caja: entró en pesos | $ 4.313.056 | $ 7.836.620 | $ 9.454.694 | Sí en sep y oct. En nov faltan los $ 725.000 que entraron en dólares (se muestran aparte como U$S 500) |
| Caja: "diferencia en pesos" | −$ 2.863.884 | −$ 92.190 | **+$ 887.094** | **No** es el flujo operativo (−4.863.884 / −2.592.190 / −1.387.906): suma los aportes de socios (BI2-07) |
| Dirección › Insumos: salió de farmacia | $ 278.250 | $ 307.350 | $ 419.050 | **Sí** (noviembre excluye la cirugía sin cerrar). Usa el costo de la fecha: BI-06 corregido |
| Farmacia: salió de farmacia | $ 284.050 | $ 307.350 | $ 445.450 | Sep no: una cirugía cargada tarde quedó al precio del día de carga (BI2-14) |
| **Dirección: resultado del mes** | **−$ 2.277.745** | **+$ 68.499.072** | **−$ 1.031.516** | **No.** Real: −392.540 / −2.195.264 / −1.145.117 (BI2-01, BI2-04) |
| Dirección: cirugías del mes | 8 | **120** | 10 | Octubre no: como nadie lo cargó, usa las 120 escritas en el código (BI2-03) |
| Dirección: gastos fijos usados | $ 7.190.000 | $ 7.190.000 | $ 7.190.000 | Solo noviembre: usa los de hoy para todos los meses (BI2-04) |

| Indicador de todo el período | App | Cálculo propio | ¿Coincide? |
|---|---:|---:|---|
| Cuentas: falta cobrar a los médicos | $ 3.621.957 | $ 3.621.957 | **Sí** |
| Saldo con proveedores (con la nota de crédito aplicada) | $ 1.211.290 | $ 1.211.290 | **Sí** |
| Reportes: "25 cirugías · $ 1.036.850" | $ 1.036.850 | $ 1.031.050 | No (precio del día de carga) |
| Reportes: total a facturar por médico | $ 18.051.807 | $ 18.451.327 | **No**, faltan $ 399.520 (BI2-08) |
| Semáforo dic-26 | "≈ Gana $ 31.607.844" (gris) | promedio real −$ 1.244.307 | **No** |
| Break-even: resultado por mes | $ 45.064.662 | −$ 1.244.307 | **No** |

**Lectura correcta de las dos últimas filas:** las cirugías por mes de dic-25 a nov-26 que trae el código son las de la agenda real de la clínica. En producción esos números son reales, no inventados. En nuestra base de prueba no tienen nada que ver con las 8 a 10 cirugías sembradas. La prueba no demuestra que el promedio de la clínica esté mal. Demuestra que el tablero **no mira lo que la app registra** y que **no avisa** cuando usa esos valores.

**La comparación justa es noviembre**, donde cargamos en Dirección las cirugías y los gastos reales del mes: el modelo dio −$ 1.031.516 contra −$ 1.145.117 reales (10 % de diferencia). Esa cercanía es casual. El modelo sobrestimó el ingreso en $ 1.354.031 (usa $ 718.000 en vez de $ 598.000 y 25 % de cada módulo de plástica) y sobrestimó el material en $ 1.240.430 (usa los valores del código). Los dos errores se compensaron.

Hicimos una segunda prueba ajustando **a mano** todo lo ajustable con los datos reales del escenario (precio $ 598.000, material real, reparto real de módulos, insumos recuperados). Resultado del modelo: sep −$ 2.290.056 (real −392.540), oct −$ 2.290.056 (real −2.195.264), nov −$ 946.982 (real −1.145.117). Aun en el mejor caso, el modelo se aparta entre 4 % y 480 %, y exige que alguien recalcule y cargue a mano lo que la app ya sabe.

---

# AUDITORÍA ESPECIAL DEL DASHBOARD DE DIRECCIÓN

## 3. Qué es hoy el tablero

El tablero vive en Más › Dirección del quirófano. Lo abre solo el usuario llamado "Juan" con la clave de Dirección. Tiene 9 pestañas. Sus datos se guardan en una tabla aparte (`dir_log`): cada cambio es un renglón nuevo y vale el último.

El tablero combina tres clases de datos. Es la clave para leerlo bien:

- **M, carga manual** en la pestaña Datos (gastos fijos, cirugías por mes, cobranza, socios).
- **C, valores escritos en el código** (función `dDef` y constantes, `app.html` l.2539-2559). Se usan cuando no hay nada cargado y **no se distinguen en pantalla** de un dato cargado.
- **A, registros de la app** (cirugías, horarios, insumos). Solo los usan Tiempos, Insumos, el conteo de no socios y el botón "Usar" del material.

**Valores escondidos en el código** (verificados en `escenarios.txt`, prueba B3: ninguno figura en `dir_log` y ninguno aparece en "Qué datos faltan"):

| Valor | Dónde | Qué es |
|---|---|---|
| Precio del módulo de oftalmología: **$ 718.000** | l.2548 | La liquidación cobra $ 598.000 (l.217) |
| Material de oftalmología por cirugía: $ 134.491 | l.2548 | Planilla de 10-2026 |
| Módulos de plástica I a IV: $ 598.000, $ 978.000, $ 1.265.000, $ 1.438.000; material $ 108.841, $ 195.805, $ 286.449, $ 294.389; horas 1 a 4 | l.2543 | Lista de mayo 2026. Copia separada del tarifario de la liquidación |
| Cirugías por mes de dic-25 a nov-26 (por ejemplo, oct-26: 52, 43 y 25) | l.2539-2540 | Agenda de Treelan. Dato real, pero fijo en el código |
| Estacionalidad por mes (enero 0,53 en oftalmología, etc.) | l.2542 | Agenda 2016-2025 |
| Agenda de plástica de ene-27: 6 | l.2552 | Leída el 09/12/2026 |
| 5 quirófanos, de 7 a 21 h | l.2550 | |
| Equipo descartable: Devoto $ 21.950, plástica $ 28.500 | l.2549 | |
| Cobranza 100 %; verde desde 100 %, amarillo desde 85 % | l.2553 | La cobranza sí se avisa como faltante |
| Reparto de plástica: 25 % en cada módulo I a IV | l.2611 | Se avisa como faltante |
| Costo de un producto sin compras anteriores: precio del Excel del 26/11/2026 | l.255 | Se aplica también a cirugías anteriores a esa fecha |

## 4. Mapa de indicadores: fórmula exacta, fuente y validez

| # | Indicador (pestaña) | Fórmula del código | Línea | Fuente | ¿Dato real o modelo? | ¿Coincide con nuestro cálculo? |
|---|---|---|---|---|---|---|
| 1 | Margen por cirugía de cada grupo (Break-even) | `m = ingreso − material − (esterilización + residuos + habitación + otros)`. `ingreso = precio × (1 − parte con IVA × 0,21/1,21) × cobranza`. Plástica y Devoto: promedio de los módulos según el reparto | 2616-2633 | M + C | **Modelo** | No se puede comparar por cirugía. Por grupo: oftalmología $ 583.509 contra $ 577.774 reales en nov (casual); plástica $ 662.720 contra $ 894.370 reales |
| 2 | Cirugías por mes para no perder | `techo(F ÷ margen promedio ponderado por la mezcla de 12 meses)` | 2647-2654, 2710 | M + C | **Modelo** | La aritmética es correcta. Con F = 0 muestra "0" |
| 3 | Resultado por mes con el promedio | `Σ promedio_12m(g) × m(g) − F` | 2652, 2712 | M + C | **Modelo** | $ 45.064.662 contra −$ 1.244.307 (ver sección 2) |
| 4 | Gastos fijos por mes (F) | `Σ cantidad × monto`. Las deudas entran solo si se tilda "incluir deudas" | 2601-2604 | M | Dato cargado a mano, sin vínculo con Caja | Coincide solo en el mes para el que se cargó ($ 7.190.000 = noviembre) |
| 5 | Costo fijo por hora usada | `F ÷ Σ promedio(g) × horas(g)` | 2643, 2714 | M + C | **Modelo** (horas estimadas) | — |
| 6 | Tendencia y "cuándo se llega" | pendiente de la recta de mínimos cuadrados de 12 meses; `techo(brecha ÷ pendiente)` | 2644-2646, 2709 | M + C | **Modelo** | Aritmética correcta (−2,75 por mes) |
| 7 | Semáforo: color, "Gana/Pierde", % de cobertura | `cobertura = Σ q(g) × m(g) ÷ F`. `q` = agendadas, o promedio de 3 meses, o promedio de 12 meses × estacionalidad. Verde ≥ 100 %, amarillo ≥ 85 %, rojo debajo. **Gris si F = 0 o si falta alguno de los datos de `dFaltan`** | 2655-2663, 2688-2697 | M + C | **Modelo** | No (ver sección 2) |
| 8 | Pérdida del mes a cubrir (Aportes) | La cargada a mano. Si no: mes pasado con cirugías → `F de hoy − Σ q × m de hoy`. Si no: la proyección del semáforo | 2803-2806 | M + C | **Modelo** | sep −2.277.745 contra −392.540; nov −1.031.516 contra −1.145.117 |
| 9 | Aporte de cada no socio | `cirugías del mes × aporte por cirugía`. Cirugías: de la app por nombre exacto de quien paga; si la app no tiene ninguna ese mes, de Treelan por pedazos de palabras | 2808-2811, 2570-2571, 2798-2799 | M + A | Dato real (app) | **Sí** con la app (2 y 1). **No** por Treelan (BI2-06) |
| 10 | Aporte de cada socio | `máx(0, pérdida − aportes de no socios) × % ÷ Σ %` | 2810-2811 | M | Regla sin confirmar | Aritmética correcta ($ 457.198 y $ 274.319) |
| 11 | Costo por hora del mes | `(F + Σ q × variable) ÷ horas`; "se cobra" = `Σ q × ingreso ÷ horas`; uso = `horas ÷ (quirófanos × horas del día × días)` | 2823-2824 | M + C | **Modelo**. "Se cobra" es precio modelado, no lo cobrado | Horas: 11,7 estimadas contra 12,8 reales en nov |
| 12 | Simulador | Lo mismo que 3 y 5, con cantidades, precios y fijos editados | 2825-2831 | M + C | **Modelo** (y lo dice) | — |
| 13 | Tiempos por cirujano | Duración = hora de fin − hora de inicio. Promedio, mediana, máximo. Extra: tramos sobre el tope | 2814-2817 | A | **Dato real** | Sí (medianas y máximos verificados) |
| 14 | Insumos usados contra cobrados aparte | `costo = Σ cantidad que salió × costoAl(producto, fecha de la cirugía)`. `cobrado aparte = insumos de la liquidación`. `% = (costo − cobrado aparte) ÷ (módulo + tiempo excedido)` | 2819-2822, 2899-2910 | A | **Dato real** | Costo y cobrado aparte: **sí, al peso**. El % mezcla bases (BI2-09) |
| 15 | "Sin recuperar por mes" (Insumos, referencia) | `(material − recupero) × promedio de 12 meses` | 2909 | M + C | **Modelo**, sin el cartel | — |
| 16 | Precio mínimo del módulo | `(variable + fijos repartidos) ÷ cobranza ÷ factor de IVA`. Con impuesto parejo: `÷ (1 − impuesto)` | 2729-2750 | M + C | **Modelo** | Aritmética correcta. Inconsistente con el Break-even (BI2-11) |
| 17 | Material promedio "según la app" (botón Usar) | `Σ consumo × costoAl(fecha) ÷ cirugías`, sobre toda la historia | 2669-2670 | A | Dato real, en pesos de fechas distintas | Sí ($ 23.114 / $ 24.133 / $ 86.950). A precio de hoy serían $ 26.400 / $ 24.400 / $ 98.350 |
| 18 | Reportes: "N cirugías · $" y costo por cirujano, módulo y procedimiento | `Σ cantidad × precio guardado en la hoja` (el vigente el día de la carga) | 1392, 1395 | A | Dato real | Casi ($ 1.036.850 contra $ 1.031.050) |
| 19 | Reportes: total a facturar por médico | `módulo guardado + insumos fuera del módulo` | 1393-1394 | A | Dato real, incompleto | **No** (BI2-08) |
| 20 | Reportes: salidas según el Excel 2026 | Constante `HIST` | 186, 1415 | C | Fija | — |
| 21 | Liquidación | `módulo + tiempo excedido (350.000 por hora o fracción, con salto de módulo) + insumos` | 1069-1082 | A | **Dato real** | **Sí, al peso** |
| 22 | Caja: entró, salió, diferencia | Suma de salidas, pagos a proveedores, cobros y otras entradas del mes, por fecha de carga. Pesos y dólares por separado | 2086-2092, 2102 | A | **Dato real** | Sí. La "diferencia" incluye aportes (BI2-07) |
| 23 | Saldos, cheques por acreditar y conciliación | Último arqueo + movimientos posteriores. Cheques por fecha de cobro | 2248-2266 | A | **Dato real** | Sí (+$ 1.207.088 por acreditar, −$ 300.000 por debitar) |
| 24 | Stock para el balance | `Σ stock a la fecha × precio de la última compra hasta esa fecha` | 976-990 | A + C | Dato real | Sí en el escenario. Distinto criterio que el costo (BI2-13) |

## 5. Verificaciones pedidas, una por una

**a) Precio del módulo de oftalmología: $ 718.000 en Dirección contra $ 598.000 en la liquidación (BI-02).** **Sigue.** `dn("g:of:precio")` devuelve 718.000 y no está en `dir_log`; `modPrecio("Oftalmología","of")` devuelve 598.000 (`escenarios.txt`, A). Precio de módulos dice "hoy $ 718.000 sin IVA" y la liquidación dice "módulo $ 598.000 sin IVA". Es una decisión pendiente de los directores, pero mientras tanto Dirección calcula con $ 120.000 más por cirugía de los que se liquidan, **sin avisarlo**. Además el tarifario de plástica está duplicado: subimos el módulo I a $ 700.000 en Liquidación y Dirección siguió en $ 598.000.

**b) ¿Costo histórico de insumos o el de hoy?** **Histórico. Corregido.** `dInsumos` y `dMatApp` usan `costoAl(producto, fecha de la cirugía)`. Prueba D: con una compra nueva de propofol a $ 9.999 el 10/12, Insumos de sep-26 siguió en $ 278.250 y el total en $ 1.004.650. Dos límites: un producto sin compras anteriores toma el precio del Excel del 26/11 aunque la cirugía sea de septiembre; y los textos de la pantalla todavía dicen "al costo actual" y "con precios actuales" (l.2906 y l.2775), lo que ya no es cierto.

**c) ¿Distingue facturado de cobrado, y resultado de flujo de caja?** **No.** Dirección no lee los cobros (`mcobro`) ni la caja. La cobranza es un porcentaje cargado a mano (100 % si no se carga). En el escenario, en septiembre se liquidaron $ 5.928.776 y se cobraron $ 2.313.056 (39 %). El tablero no muestra ni lo uno ni lo otro. El rótulo "se cobró aparte" y "módulos cobrados" de Insumos en realidad es **lo liquidado**. El tablero no tiene ninguna vista de caja.

**d) ¿Usa lo cerrado o lo recalculado?** **Lo recalculado.** Ninguna función de Dirección lee los cierres (`escenarios.txt`, E: "¿Dirección lee algún cierre? false"). Cerramos septiembre ($ 5.928.776) y anulamos después una cirugía: la Liquidación conservó lo cerrado y generó un ajuste de −$ 1.043.268, pero Insumos de Dirección bajó de $ 5.831.000 a $ 4.853.000 en módulos y Reportes también cambió.

**e) IVA incluido o no.** Ingresos: Dirección saca el 21 % a plástica y Devoto y deja oftalmología sin IVA (coherente con la liquidación). Costos: los insumos van sin IVA y los gastos fijos van como se carguen (la pantalla no dice si con o sin IVA). Tres problemas: (1) el % de Insumos divide un costo sin IVA por módulos con IVA; (2) la "parte del cobro que lleva IVA" está dos veces, con definiciones distintas: en Liquidación baja el precio que se cobra ($ 546.107 con 50 %) y en Dirección sube el ingreso neto (de $ 494.215 a $ 546.107 con 50 %), cuando el neto real para la clínica es $ 494.215 en los dos casos (`iva_balance.txt`); (3) Caja mezcla movimientos con IVA y no separa el IVA a pagar.

**f) Cheques por acreditar.** Bien resueltos en Saldos y arqueo: el e-cheq de $ 1.207.088 figura "por acreditar" el 20/12 y el de $ 300.000 "por debitar". Pero el resumen mensual de Caja y la cuenta del médico los cuentan en la fecha de carga: noviembre "entró" incluye un cheque que no se acreditó. Dirección no los ve.

**g) Dólares.** Caja los muestra aparte ("U$S 500 entró en dólares") y no los suma a los pesos: correcto y prudente. Consecuencia: "entró en pesos" y "diferencia en pesos" de noviembre no incluyen esos $ 725.000. Las facturas en dólares quedan en pesos a la cotización del día de la factura, sin revalúo. Dirección no contempla dólares.

**h) ¿El semáforo gris y el cartel "Modelo" aparecen cuando faltan datos?** **Parcial.**
- Sí: el cartel "Modelo" aparece en 6 de las 9 pestañas. Con datos faltantes el círculo queda gris, dice "Sin color: faltan datos para calcularlo" y el monto lleva "≈" (captura `semaforo_gris_escenario.png`). Sin gastos fijos, el monto es "—".
- No: "faltan datos" mira solo 6 cosas (montos de fijos, material de módulos usados, consumo y reparto de Devoto, cobranza, reparto de plástica, esterilización). Completando esas 6, el semáforo se puso **verde, "Gana $ 27.564.991"**, sin "≈", con precio, material y cirugías del código (captura `semaforo_verde_con_valores_del_codigo.png`).
- No: el "≈" existe solo en el Semáforo. Con 6 datos faltantes, Break-even mostró "0 cirugías/mes para no perder" y "$ 61.805.031 resultado por mes", y Aportes "$ 66.068.834 ganancia de nov-26 · cirugías contadas del mes (104)".
- Un gasto fijo cargado en $ 0 a propósito cuenta como "falta" y deja el semáforo gris para siempre.

**i) Reparto de aportes.** La regla sigue en el código y sin confirmar (pendiente de directores). Con socios de 50 % y 30 % y una pérdida de $ 1.000.000, pagan $ 625.000 y $ 375.000: el 20 % que no figura no aporta. Si los no socios aportan más que la pérdida ($ 300.000 contra $ 100.000), el sobrante de $ 200.000 no se asigna a nada. La pantalla calcula el aporte de cada socio **al peso** ($ 457.198) sobre una pérdida modelada.

## 6. Las 12 preguntas del dueño

| # | ¿La app permite conocer…? | Respuesta | Dónde y con qué evidencia | Qué falta |
|---|---|---|---|---|
| 1 | Cuánto **factura** la clínica | **Parcial** | Liquidación a médicos, por mes o semana, coincide al peso ($ 5.928.776 en sep). Es lo **liquidado**, no lo facturado: no hay comprobantes emitidos | Facturas emitidas (ARCA/Xubio). Un total único neto de IVA: la pantalla da tres totales por especialidad que "no se suman entre sí". Otros ingresos (consultorios, cardiología) |
| 2 | Cuánto **cobra** efectivamente | **Parcial** | Caja por mes: "Cobros a médicos" $ 2.313.056 en sep, coincide. Cuentas: "falta cobrar $ 3.621.957", coincide. Saldos: cheques por acreditar | El cobro del mes cuenta cheques sin acreditar. Los dólares van aparte. No hay "% cobrado de lo liquidado" ni antigüedad de la deuda. Dirección no lo usa |
| 3 | Cuánto **gasta** | **Parcial** | Caja › Por categoría, un mes por vez, coincide ($ 7.176.940 en sep) | Es lo **pagado**, no lo devengado: una factura de proveedor cuenta cuando se paga. La categoría es texto libre. No hay total anual ni serie |
| 4 | El **resultado operativo** | **No** | El único "resultado" es el modelo de Dirección: sep −$ 2.277.745 contra −$ 392.540 reales | Un estado de resultados mensual: liquidado neto − insumos consumidos − gastos devengados |
| 5 | Cuánto cuesta mantener **cada sector** | **No** | No existe el concepto de sector ni de centro de costo (0 apariciones en el código) | Marcar cada salida de caja con un sector (quirófano, farmacia, administración, consultorios, cardiología) |
| 6 | La rentabilidad de **cada cirugía** | **No** | Por cirugía están lo liquidado (hoja de la cirugía) y el costo de insumos, en pantallas distintas. Insumos de Dirección cuenta las cirugías "a pérdida" solo en insumos | Margen por cirugía: liquidado neto − insumos − costo del tiempo de quirófano |
| 7 | La rentabilidad de **cada prestación** | **No** | Reportes › Por procedimiento y Por módulo muestran solo el costo de farmacia y "a facturar" por excedentes | Ingreso, costo y margen por procedimiento y por módulo |
| 8 | Cuánto representan los **insumos** | **Parcial** | Dirección › Insumos: "salió de farmacia $ 278.250, lo absorbe el módulo 3,1 %", con costo de la fecha (coincide). Farmacia: consumo por mes | El % usa una base mezclada. Falta "insumos ÷ ingreso neto" (5,1 %, 6,2 % y 6,9 % en el escenario) y su evolución |
| 9 | Qué **gastos crecieron** contra el período anterior | **No** | Caja muestra un mes por vez. La única comparación con el mes anterior es la de sueldos por persona | Comparación mes contra mes y contra el mismo mes del año anterior, nominal y ajustada por inflación. En el escenario los sueldos subieron 30 % en dos meses y ninguna pantalla lo dice |
| 10 | Dónde se producen **pérdidas** | **Parcial** | Insumos marca cirugías "a pérdida" y médicos con mucho consumo absorbido. Farmacia avisa "se cobra menos de lo que costó". Reportes: bajas y roturas | Pérdida por especialidad, prestación, médico o sector con todos los costos |
| 11 | Qué sectores tienen **oportunidades de mejora** | **No** | El Simulador permite probar hipótesis a mano; Tiempos muestra quién excede el tope | La app no ordena ni señala nada: no hay ranking de márgenes ni uso real del quirófano por franja |
| 12 | Cómo **evoluciona el resultado mensual** | **Parcial (casi No)** | Costo por hora lista 12 meses, pero con gastos y precios de hoy: solo refleja el volumen. Reportes trae una serie fija de 2026 | Serie mensual de ingreso, gasto y resultado reales, en pesos corrientes y constantes |

## 7. La lista del encargo

| Tema | ¿Está? | Comentario |
|---|---|---|
| Ingresos totales | Parcial | Liquidado por especialidad y por mes; sin total único ni otros ingresos |
| Egresos totales | Parcial | Pagado por mes en Caja; no devengado |
| Resultado operativo | No | Solo modelo |
| Rentabilidad por período | No | Solo modelo, con gastos de hoy |
| Rentabilidad por prestación | No | |
| Rentabilidad por cirugía | No | Solo insumos contra liquidado |
| Costos de insumos y farmacia | Sí | Lo mejor resuelto: por cirugía, médico, módulo, procedimiento y mes, con costo de la fecha |
| Gastos administrativos | Parcial | Categorías libres de Caja; no hay grupo "administración" |
| Gastos fijos y variables | Parcial | Dos listas de fijos sin vínculo: la de Caja (pagos reales marcados "fijo") y la de Dirección (a mano). En el escenario coinciden solo porque las cargamos iguales |
| Evolución mensual | No | |
| Comparaciones entre períodos | No | |
| Márgenes | Parcial | Margen modelado por grupo; ninguno observado |
| Desvíos presupuestarios | No | No existe presupuesto (la palabra aparece solo para compras especiales) |
| Productividad | Parcial | Tiempos por cirujano con datos reales; uso del quirófano con horas estimadas |
| Sectores más y menos rentables | No | No hay sectores |

---

## 8. Estado de los hallazgos de la auditoría anterior

| ID anterior | Tema | Estado | Evidencia en una línea |
|---|---|---|---|
| BI-01 | El resultado no sale de datos reales y decide los aportes | **PARCIAL** | Ahora dice "Modelo… compará con la caja real". El cálculo es el mismo: sep −$ 2.277.745 contra −$ 392.540 reales (`comparacion.txt`) → BI2-01 |
| BI-02 | Precio de oftalmología $ 718.000 contra $ 598.000; tarifario duplicado | **SIGUE** | `dn("g:of:precio")` = 718000; `modPrecio` = 598000; cambio en Liquidación no llega a Dirección (`escenarios.txt` A) → BI2-02 |
| BI-03 | Con datos insuficientes muestra cifras exactas | **PARCIAL** | Semáforo gris con "≈" si falta alguno de 6 datos. Verde con valores del código; Break-even "0 cirugías" y Aportes "ganancia $ 66.068.834" sin datos (B1, B3) → BI2-03 |
| BI-04 | Aportes cuenta cirugías de otros médicos | **PARCIAL** | Con cirugías de la app: corregido (2 y 1, exacto; "Dr. Gómez" ya no toma a "Alejandro Gómez Pérez"). Por Treelan sigue comparando pedazos (G) → BI2-06 |
| BI-05 | Meses cerrados se recalculan con gastos de hoy | **SIGUE** | Subir hoy un sueldo cambia nov-26 de −1.417.729 a −2.517.729 (C) → BI2-04 |
| BI-06 | Costo de insumos al último precio de compra | **CORREGIDO** | Compra nueva a $ 9.999: Insumos sep-26 sigue en $ 278.250 (D). Quedan detalles → BI2-14 |
| BI-07 | Reportes "a facturar" no coincide con la Liquidación | **SIGUE** | $ 18.051.807 contra $ 18.451.327 → BI2-08 |
| BI-08 | Insumos: el % mezcla bases | **SIGUE** | Mismo código (l.2821 y l.2904); 3,1 % informado contra 3,4 % sobre módulos netos → BI2-09 |
| BI-09 | Impuesto parejo aplicado distinto | **SIGUE** | Con 3 %: margen igual (583.509 / 669.270 / 662.720); precio mínimo baja de $ 173.625 a $ 147.929 (`escenarios_validez.txt`) → BI2-11 |
| BI-10 | Dirección no usa la actividad ni la cobranza de la app | **SIGUE** | oct-26: 120 cirugías del código contra 8 en la app. Se agregó la lectura de Treelan, que no pudimos probar → BI2-01 |
| BI-11 | "Cuándo se llega" con una recta | **SIGUE** | "En unos 11 meses" con crecimiento 1,5; texto "-2,8 cirugías más por mes" → BI2-16 |
| BI-12 | Importación y carga sin validar | **SIGUE** | El servidor aceptó texto y objetos como valor (200). Cobranza 900 → "Gana $ 428.823.684" → BI2-10 |
| BI-13 | Falta facturación, comparación, centros de costo | **SIGUE** | 0 apariciones de centro de costo, presupuesto de gastos o inflación en el código → BI2-15 |
| BI-14 | Reportes: serie fija y rótulo ambiguo | **SIGUE** | "25 cirugías · $ 1.036.850" y serie `HIST` siguen igual → BI2-17 |
| BI-15 | Grupo por el nombre del cirujano | **SIGUE** | Mismo código (l.2793 y l.2669); verificado por lectura → BI2-18 |
| BI-16 | Regla de reparto de aportes sin confirmar | **SIGUE** (pendiente de directores) | 50 % y 30 % pagan 62,5 % y 37,5 %; sobrante de no socios sin asignar (I) → BI2-19 |
| BI-17 | Caja: la "diferencia en pesos" se lee como resultado | **PARCIAL** | Hay saldos por cuenta, cheques por acreditar y conciliación. La diferencia sigue sumando aportes → BI2-07 |

**Resumen:** 1 corregido, 4 parciales, 12 siguen.

---

## 9. Hallazgos actuales

Son 20 hallazgos: 0 críticos (P0), 4 altos (P1), 11 medios (P2) y 5 bajos (P3). Están ordenados por gravedad.

**Preparación común para reproducir (la llamamos "P" en cada hallazgo):** `/tmp/audit2/srv.sh 4106 a2_bi`; `cd AUDITORIA/scripts/rentabilidad`; `node sembrar.js dir`; `node verdad.js`. Después, según el caso: `node comparar.js`, `node capturar.js`, `node escenarios.js`, `node extras.js`, `node extras.js api`, `node extras_balance.js`. Todas las salidas están en `AUDITORIA/evidencias/rentabilidad/`.

**Por qué no hay ningún P0.** El hallazgo BI-01 anterior era P0. Hoy las pantallas que calculan el resultado llevan el cartel "Modelo… no es el resultado contable… compará con la caja real y con los contadores", y la pérdida a repartir se puede fijar a mano. El error económico ya no es automático: depende de que una persona ignore el cartel. Por eso lo bajamos a P1. Sigue siendo el problema más importante del área.

### BI2-01 — El "resultado del mes" y la "pérdida a cubrir" siguen saliendo de un modelo que no lee lo liquidado, lo cobrado ni la caja

| Campo | Valor |
|---|---|
| Identificador | BI2-01 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección: Semáforo, Break-even, Aportes, Costo por hora |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta (ocurre siempre: es el diseño) |
| Descripción | El resultado se calcula como cantidad de cirugías (cargada a mano, o la que trae el código) × margen teórico por cirugía − gastos fijos cargados a mano. Ninguna función de Dirección lee la liquidación, los cobros a médicos, las salidas de caja ni las facturas de proveedores, aunque la app los registra y coinciden al peso con nuestro cálculo. Aportes reparte ese número entre los socios. |
| Evidencia concreta | `comparacion.txt`: "Dirección: resultado del mes (dResMes) vs resultado operativo $ -2.277.745 / $ -392.540 NO COINCIDE (-480 %)" (sep); "$ 68.499.072 / $ -2.195.264 NO COINCIDE (3220 %)" (oct); "$ -1.031.516 / $ -1.145.117 NO COINCIDE (10 %)" (nov). `extras_retoma.txt` 8): "¿alguna función de Dirección lee 'ingr' o 'mcobro' o 'egr'? false". `extras_retoma.txt` 6): para oct-26 Aportes dice "ganancia de oct-26 · cirugías contadas del mes (120)… Ese mes no da pérdida: no hay nada para cubrir", con 8 cirugías reales en la app y una pérdida real de $ 2.195.264. |
| Archivo y ubicación | `public/app.html`:2655-2663 (`dProy`), 2803-2806 (`dResMes`), 2808-2811 (`dAportes`), 2617-2633 (`dGrupo`), 2604 (`dTotFijos`) |
| Pasos para reproducir | P. `node comparar.js`. O a mano: entrar como Juan, Más › Dirección › Aportes, elegir oct-26; comparar con Liquidación de oct-26 y Caja › Por categoría de oct-26. |
| Resultado esperado | El resultado de un mes pasado sale de lo registrado: liquidado neto de IVA − insumos consumidos − gastos del mes. La proyección se muestra aparte y rotulada como proyección. |
| Resultado observado | Resultado modelado que se aparta entre 10 % y 3.220 % del real del escenario. Un mes con pérdida real aparece como "ganancia… no hay nada para cubrir". |
| Impacto operativo | Los socios no pueden saber con la app si un mes dio ganancia o pérdida. Hay que rehacer la cuenta afuera (contadores, planilla). |
| Impacto económico | El desvío posible es del orden de todo el resultado mensual. Puede pedirse a los socios más o menos de lo que hace falta. No cuantificable sin datos reales. |
| Solución propuesta | Crear en Dirección una pestaña "Resultado real" (ver indicadores N1 a N7 de la sección 11) que lea `liqData`, los cobros, las salidas de caja y `dInsumos`. Dejar el modelo actual como "Proyección". Hacer que Aportes use el resultado real de un mes cerrado, o el monto fijado a mano, y nunca la proyección. |
| Complejidad (horas) | 30 a 45 |
| Verificación de la corrección | Con el escenario de `sembrar.js`, "Resultado real" debe mostrar −$ 392.540, −$ 2.195.264 y −$ 1.145.117 (o documentar por qué difiere). `comparar.js` debe dar "COINCIDE" en esas tres filas. |
| Estado vs auditoría anterior | Sigue (BI-01 y BI-10). Mejoró el aviso, no el cálculo. |

### BI2-02 — Dirección calcula con un módulo de oftalmología de $ 718.000 y la liquidación cobra $ 598.000; el tarifario de plástica está duplicado

| Campo | Valor |
|---|---|
| Identificador | BI2-02 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección (todas las pestañas del modelo) y Liquidación |
| Tipo | Error comprobado (la duplicación sin aviso). El valor correcto es una decisión pendiente de los directores |
| Gravedad | P1 alto |
| Probabilidad | Alta |
| Descripción | El precio de oftalmología que usa Dirección está escrito en el código ($ 718.000) y no es el que usa la liquidación ($ 598.000). No figura en "Qué datos faltan" ni se distingue de un dato cargado. Los módulos I a IV de plástica están en dos tablas separadas: cambiar el precio en Liquidación no cambia Dirección. |
| Evidencia concreta | `escenarios.txt` A: "Dirección = 718000 (cargado en dir_log: false ) / Liquidación = 598000" y "Juan sube el módulo I de plástica a $ 700.000 en Liquidación → liquidación usa 700000 / Dirección sigue con 598000". Efecto medido en nov-26: ingreso modelado $ 1.354.031 mayor que el real (sección 2). |
| Archivo y ubicación | `public/app.html`:2548 (718.000 y material 134.491), 2543 (módulos de plástica de Dirección), 217 (tarifa de la liquidación), 1956 (cambio de precio en Liquidación) |
| Pasos para reproducir | P. `node escenarios.js` (bloque A). A mano: Dirección › Precio de módulos dice "hoy $ 718.000 sin IVA"; Liquidación dice "módulo $ 598.000 sin IVA". |
| Resultado esperado | Un solo tarifario. Si Dirección usa un precio distinto del que se liquida, debe decirlo en pantalla junto al número. |
| Resultado observado | Dos precios distintos, sin aviso. $ 120.000 de diferencia por cirugía (20 %). |
| Impacto operativo | El margen por cirugía, el break-even, el semáforo y el precio mínimo de oftalmología salen con un precio que nadie cobra. |
| Impacto económico | Con 38 cirugías de oftalmología por mes (promedio que trae el código), el ingreso modelado queda unos $ 4.560.000 por mes arriba del liquidado. |
| Solución propuesta | Que `dGrupo` y `vDirMod` lean el precio con `modPrecio()` (el de la liquidación, con su historia). Si los directores quieren simular otro precio, que lo hagan en el Simulador. Hasta la decisión, mostrar "precio de Dirección $ 718.000 · se liquida a $ 598.000". |
| Complejidad (horas) | 3 a 5 |
| Verificación de la corrección | `escenarios.js` A debe mostrar el mismo valor en las dos columnas, antes y después de cambiar un precio en Liquidación. |
| Estado vs auditoría anterior | Sigue (BI-02). |

### BI2-03 — El semáforo se pone verde y las demás pestañas muestran cifras exactas con valores que salen del código

| Campo | Valor |
|---|---|
| Identificador | BI2-03 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección: Semáforo, Break-even, Aportes, Costo por hora, Simulador, Precio de módulos |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta |
| Descripción | El control de "faltan datos" (`dFaltan`) mira solo 6 cosas. No mira el precio, el material, las cirugías por mes, la capacidad ni la agenda, que salen del código cuando nadie los cargó. Además, el signo "≈" y el color gris existen solo en el Semáforo. Un mes pasado sin cirugías cargadas se calcula con las cirugías escritas en el código y se rotula "cirugías contadas del mes". |
| Evidencia concreta | `escenarios.txt` B3: "completando solo lo que la app pide → faltan [] … Verde: cubre los gastos … Gana $ 27.564.991" y "valores que siguen saliendo del código sin aviso: {precioOf:[718000,false], matOf:[134491,false], cxOct:[[52,43,25],false], quirofanos:[5,false]…}". B1 (sin ningún dato): Break-even "0 cirugías/mes para no perder … $ 61.805.031 resultado por mes"; Aportes "$ 66.068.834 ganancia de nov-26 · cirugías contadas del mes (104)". `extras_retoma.txt` 5): con 5 datos faltantes, Aportes calcula "Socio Prueba A 457198" y "¿lleva '≈'? false"; Break-even, Costo por hora, Simulador y Precio de módulos: false; Semáforo: true. B4: un gasto fijo cargado en $ 0 a propósito queda como faltante. Capturas `semaforo_verde_con_valores_del_codigo.png` y `aportes_nov.png`. |
| Archivo y ubicación | `public/app.html`:2634 (`dFaltan`), 2539-2559 (valores del código), 2581 (`dn`: devuelve el valor del código si no hay carga), 2598 (`dMesCnt`), 2688-2697 (único lugar con "≈"), 2707-2716 y 2835 (sin "≈") |
| Pasos para reproducir | P. `node escenarios.js` (bloque B) y `node extras.js` (punto 5). |
| Resultado esperado | Si un dato que entra en la cuenta no fue cargado ni confirmado por Dirección, ningún indicador que lo use muestra color ni cifra exacta. Cada valor de fábrica se ve como tal ("supuesto"). Un $ 0 confirmado no cuenta como faltante. |
| Resultado observado | Verde y "Gana $ 27.564.991" con precio, material y cirugías del código. Cifras al peso en cinco pestañas con datos faltantes. |
| Impacto operativo | El tablero puede dar una señal tranquilizadora con datos que nadie cargó. En producción, a medida que pasen los meses, las cirugías del código quedarán viejas y el promedio de 12 meses seguirá usándolas. |
| Impacto económico | Indirecto: decisiones de aportes, precios o personal sobre cifras sin sustento. |
| Solución propuesta | 1) Marcar el origen de cada dato (cargado, del código, de la app) y sumar a `dFaltan` todo valor del código que entre en el cálculo. 2) Llevar el "≈" y el gris a todas las pestañas con una sola función. 3) Para meses pasados, contar las cirugías de la app; si no hay, no calcular. 4) Sacar del código las cirugías por mes y guardarlas en `dir_log` con fecha. 5) Aceptar el $ 0 confirmado. |
| Complejidad (horas) | 10 a 16 |
| Verificación de la corrección | `escenarios.js` B3 debe dar gris y listar precio, material y cirugías como supuestos. B1 no debe mostrar ningún monto en Break-even ni en Aportes. |
| Estado vs auditoría anterior | Sigue en parte (BI-03: PARCIAL). |

### BI2-04 — Los meses pasados se recalculan con los gastos y márgenes de hoy

| Campo | Valor |
|---|---|
| Identificador | BI2-04 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección: Aportes, Costo por hora |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta (con inflación, los gastos cambian todos los meses) |
| Descripción | Los gastos fijos, los precios y el material de Dirección tienen un solo valor vigente, sin fecha de inicio. `dResMes` y `dHoraMes` usan ese valor para cualquier mes. Con inflación, todo mes viejo se ve peor de lo que fue. Editar hoy un sueldo cambia el resultado de meses cuyos aportes ya se repartieron. `dir_log` guarda la historia de cada cambio, pero ningún cálculo la usa. |
| Evidencia concreta | `escenarios.txt` C: "resultado nov-26 = -1417729 / sep-26 = -2601616; después de subir HOY el sueldo de circulantes a 2.500.000: nov-26 = -2517729 / sep-26 = -3701616". `comparacion.txt`: "Dirección: gastos fijos que usa vs gastos operativos del mes $ 7.190.000 / $ 5.550.000 NO COINCIDE (30 %)" (sep). |
| Archivo y ubicación | `public/app.html`:2803-2806, 2823-2824, 2604; `server.js`:65-66 y 622-627 (la historia existe con fecha `at`) |
| Pasos para reproducir | P. `node escenarios.js` (bloque C). A mano: anotar la pérdida de sep-26 en Aportes, cambiar un gasto fijo en Datos, volver a mirar sep-26. |
| Resultado esperado | El resultado de un mes pasado usa los gastos y precios vigentes en ese mes, y queda fijo una vez cerrado. |
| Resultado observado | Septiembre pasó de −$ 2.601.616 a −$ 3.701.616 por un cambio hecho en diciembre. |
| Impacto operativo | No se puede comparar un mes con otro ni reconstruir por qué se pidió un aporte. |
| Impacto económico | En el escenario, la pérdida de septiembre se sobrestima en $ 1.885.205 (480 %). Con inflación real, el sesgo crece cada mes. |
| Solución propuesta | Calcular cada mes con el valor de `dir_log` vigente al último día de ese mes (la fecha `at` ya existe), o mejor, tomar los gastos del mes desde Caja (BI2-01). Congelar el resultado al cerrar el mes. |
| Complejidad (horas) | 8 a 12 (dentro de BI2-01 si se hace junto) |
| Verificación de la corrección | Repetir `escenarios.js` C: el resultado de sep-26 no debe cambiar al editar un gasto hoy. |
| Estado vs auditoría anterior | Sigue (BI-05). |

### BI2-05 — Dirección y Reportes no leen los meses cerrados: cambian después del cierre

| Campo | Valor |
|---|---|
| Identificador | BI2-05 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección (Insumos, Aportes), Reportes, Cierre de liquidación |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (cada vez que se corrige o anula algo de un mes cerrado) |
| Descripción | El cierre de mes (función nueva) congela la liquidación y genera ajustes. Dirección y Reportes siguen recalculando desde las cirugías vivas. Después de un cierre, la misma cifra puede valer distinto en Liquidación y en Dirección. |
| Evidencia concreta | `escenarios.txt` E: "septiembre cerrado. Total cerrado = 5928776; después de anular la cirugía s-cx-06: cerrado sigue = 5928776 / recalculado liqData = 4885508 / ajustes pendientes: [{per:2026-09, med:Dr. Prueba C, v:-1043268}]; Dirección › Insumos sep-26: módulos = 4853000 (antes 5.831.000) / Aportes cuenta para Dr. Prueba C en sep: 0 / ¿Dirección lee algún cierre? false". |
| Archivo y ubicación | `public/app.html`:1098-1102 (`cierreDe`, `liqTot`, `ajustesPend`), 2819-2822 (`dInsumos`), 2808-2811 (`dAportes`), 1391-1395 (Reportes) |
| Pasos para reproducir | P. `node escenarios.js` (bloque E). |
| Resultado esperado | Un mes cerrado muestra en todos lados lo cerrado, y los cambios posteriores aparecen como ajustes en el mes en que se hicieron. |
| Resultado observado | Insumos de septiembre bajó $ 978.000 en módulos y el conteo de cirugías del no socio pasó a 0, con el mes cerrado. |
| Impacto operativo | Los aportes de un no socio de un mes ya repartido pueden cambiar sin que nadie lo decida. Dirección y administración ven números distintos. |
| Impacto económico | En la prueba, el no socio pasó de 1 cirugía a 0 en el mes cerrado: $ 100.000 de aporte (a $ 100.000 por cirugía) que pasan a cargo de los socios; y $ 1.043.268 de liquidación que Dirección deja de ver. |
| Solución propuesta | Que Dirección y Reportes tomen del cierre los meses cerrados (el cierre ya guarda totales por médico) y muestren los ajustes aparte. Guardar en el cierre también el conteo de cirugías por médico y el costo de insumos. |
| Complejidad (horas) | 8 a 12 |
| Verificación de la corrección | `escenarios.js` E: "¿Dirección lee algún cierre?" debe ser true y los módulos de sep-26 deben seguir en $ 5.831.000. |
| Estado vs auditoría anterior | Nuevo (los cierres llegaron con los PR 41 a 53). |

### BI2-06 — Aportes: cuando la cuenta de cirugías sale de la agenda de Treelan, compara pedazos de palabras

| Campo | Valor |
|---|---|
| Identificador | BI2-06 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección › Aportes |
| Tipo | Error comprobado (con una agenda sintética en memoria; no leímos Treelan) |
| Gravedad | P2 medio |
| Probabilidad | Media (solo en meses sin ninguna cirugía en la app, o antes de la app) |
| Descripción | Con cirugías de la app el nombre se compara exacto (corregido). Si la app no tiene ninguna cirugía en el mes, se usa la agenda de Treelan y la comparación es por palabras sueltas: un no socio puede contar 0 o recibir cirugías de un homónimo. |
| Evidencia concreta | `escenarios.txt` G: "'Dr. Gómez Juan' con agenda {GOMEZ PEREZ ALEJANDRO:3, GOMEZ JUAN:2} → cuenta 0 / 'Dr. Gómez' → 3 / aporte que calcula la pantalla: [[Dr. Gómez Juan,0,0]]". Con la app: "'Dr. Gómez' vs 'Alejandro Gómez Pérez' = false" (correcto). |
| Archivo y ubicación | `public/app.html`:2570-2571 (`dTlCj`), 2808-2809 |
| Pasos para reproducir | P. `node escenarios.js` (bloque G). |
| Resultado esperado | Cuenta 2 para "Dr. Gómez Juan". Si el nombre no coincide exacto con uno de la agenda, la pantalla pide elegir a mano. |
| Resultado observado | Cuenta 0 y aporte $ 0; un apellido solo toma las cirugías de otro médico. |
| Impacto operativo | Aportes de no socios mal contados en los meses que dependen de Treelan. |
| Impacto económico | El aporte por cirugía × las cirugías mal atribuidas, que pasan a cargo de los socios. En la prueba, 2 cirugías sin cobrar. |
| Solución propuesta | Vincular una vez cada no socio con su nombre exacto en Treelan (lista para elegir) y comparar exacto. Mostrar siempre de qué nombre de agenda salió la cuenta. |
| Complejidad (horas) | 4 a 6 |
| Verificación de la corrección | `escenarios.js` G debe dar 2 para "Dr. Gómez Juan" y 0 para "Dr. Gómez" sin vínculo. |
| Estado vs auditoría anterior | Sigue en parte (BI-04: PARCIAL). |

### BI2-07 — Caja: la "diferencia en pesos" suma los aportes de los socios y cuenta cheques sin acreditar

| Campo | Valor |
|---|---|
| Identificador | BI2-07 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Caja › Movimientos del mes y Por categoría |
| Tipo | Error comprobado (de lectura del indicador; la suma es correcta) |
| Gravedad | P2 medio |
| Probabilidad | Alta (hay aportes todos los meses) |
| Descripción | "Entró" incluye los aportes de los socios, que son financiación y no ingreso de la operación. También incluye cheques y e-cheq en la fecha de carga, no en la de acreditación. Los dólares van aparte y no entran en la diferencia. El indicador se lee como "cuánto ganó o perdió la caja" y no lo es. |
| Evidencia concreta | `comparacion.txt`: "Caja 'diferencia en pesos' vs flujo operativo sin aportes $ 887.094 / $ -1.387.906 NO COINCIDE (164 %)" (nov); "$ -92.190 / $ -2.592.190" (oct); "Caja: 'entró en pesos' $ 9.454.694 / $ 10.179.694 NO COINCIDE (-7 %)" (nov, por U$S 500). `verdad.txt`: "de eso, e-cheq sin acreditar al 14/12 … $ 1.207.088". |
| Archivo y ubicación | `public/app.html`:2086-2092 y 2102 |
| Pasos para reproducir | P. `node comparar.js`. A mano: Caja, mes nov-26, mirar "diferencia en pesos". |
| Resultado esperado | Tres renglones separados: flujo de la operación, aportes de socios, y diferencia total. Los cheques sin acreditar, marcados. |
| Resultado observado | +$ 887.094 en un mes en que la operación consumió $ 1.387.906 de caja. |
| Impacto operativo | El número más visible de Caja oculta cuánto depende la clínica de los aportes. |
| Impacto económico | No cambia saldos. Riesgo de leer como superávit un mes deficitario. |
| Solución propuesta | Dar a los aportes (y a préstamos) un tipo propio "financiación" y mostrar "Operación: entró − salió", "Aportes de socios" y "Diferencia total". Aclarar "incluye $ X en cheques sin acreditar". |
| Complejidad (horas) | 4 a 6 |
| Verificación de la corrección | Con el escenario, nov-26 debe mostrar operación −$ 1.387.906 (o −$ 2.112.906 solo en pesos), aportes $ 3.000.000. |
| Estado vs auditoría anterior | Sigue en parte (BI-17: PARCIAL). |

### BI2-08 — Reportes: el "total a facturar por médico" no coincide con la Liquidación

| Campo | Valor |
|---|---|
| Identificador | BI2-08 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Reportes |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta (cada vez que hay tiempo excedido o salto de módulo en plástica) |
| Descripción | Reportes suma el módulo guardado más los insumos fuera del módulo. No suma el tiempo excedido ni el salto al módulo siguiente, y agrupa por cirujano en vez de por quien paga. La Liquidación sí lo hace. Dos pantallas dan dos totales para lo mismo. |
| Evidencia concreta | `comparacion.txt`: "Reportes: 'Total a facturar por médico' vs liquidado $ 18.051.807 / $ 18.451.327 NO COINCIDE (-2 %)". Diferencia: $ 399.520. |
| Archivo y ubicación | `public/app.html`:1393-1394 contra 1069-1082 |
| Pasos para reproducir | P. `node comparar.js`. A mano: sumar los tres meses de Liquidación y comparar con Reportes › Total a facturar por médico. |
| Resultado esperado | El mismo total en las dos pantallas, o un rótulo que diga que Reportes no incluye el tiempo excedido. |
| Resultado observado | Reportes muestra $ 399.520 menos. |
| Impacto operativo | Si administración factura mirando Reportes, factura de menos. |
| Impacto económico | $ 399.520 sobre $ 18.451.327 en el escenario (2,2 %). En la clínica depende de cuánta plástica con tiempo excedido haya. |
| Solución propuesta | Que Reportes calcule con la misma función que la Liquidación (`liqCx`), y que lea los cierres (BI2-05). |
| Complejidad (horas) | 3 a 5 |
| Verificación de la corrección | `comparar.js` debe dar "COINCIDE" en esa fila. |
| Estado vs auditoría anterior | Sigue (BI-07). |

### BI2-09 — Insumos: el "% que absorbe el módulo" mezcla bases y los rótulos dicen "cobrado" donde es "liquidado"

| Campo | Valor |
|---|---|
| Identificador | BI2-09 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección › Insumos |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | El porcentaje divide un costo sin IVA por módulos que en plástica y Devoto llevan IVA, y suma el tiempo excedido al divisor. Los rótulos "se cobró aparte" y "módulos cobrados" muestran lo liquidado: la pantalla no sabe si se cobró. La nota al pie dice "al costo actual de cada producto" y la pestaña Datos dice "con precios actuales": ya no es cierto, ahora usa el costo de la fecha. |
| Evidencia concreta | `extras_retoma.txt` 4): "INSUMOS sep-26, bases del %: {costo:278250, ins:97776, mod:5831000} → (costo−ins)/mod = 3.10 %". `app.txt`: "lo absorbe el módulo (3,1 % de los módulos cobrados)". Sobre módulos netos de IVA da 3,4 %; el peso de los insumos sobre el ingreso neto es 5,1 % (`verdad.txt`). En septiembre se cobró el 39 % de lo liquidado. |
| Archivo y ubicación | `public/app.html`:2821, 2904, 2906 (texto "al costo actual"), 2775 (texto "con precios actuales") |
| Pasos para reproducir | P. `node extras.js` (punto 4) o Dirección › Insumos, sep-26. |
| Resultado esperado | Porcentaje con numerador y denominador en la misma base (sin IVA). Rótulo "liquidado". Textos que digan "al costo de la fecha de la cirugía". |
| Resultado observado | 3,1 % con bases mezcladas; "cobrado" donde es liquidado; textos desactualizados. |
| Impacto operativo | Se subestima el peso de los insumos en plástica y Devoto. Los textos confunden sobre qué costo se usa. |
| Impacto económico | Bajo en el escenario (0,3 puntos). Crece con la proporción de plástica. |
| Solución propuesta | Dividir por los módulos netos de IVA (la función `dIvaF` ya existe). Agregar "insumos ÷ ingreso neto". Cambiar "cobrado" por "liquidado" y corregir las dos notas. |
| Complejidad (horas) | 2 a 4 |
| Verificación de la corrección | Con el escenario, sep-26 debe dar 3,4 % sobre módulos netos y 5,1 % sobre ingreso neto. |
| Estado vs auditoría anterior | Sigue (BI-08). Los textos desactualizados son nuevos. |

### BI2-10 — Dirección acepta cualquier valor: cobranza de 900 %, cantidades negativas, texto en un monto

| Campo | Valor |
|---|---|
| Identificador | BI2-10 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección › Datos e importación; servidor `/api/dir/write` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (error de tipeo o archivo de importación mal armado) |
| Descripción | Ni la pantalla ni el servidor revisan rangos ni tipos de los datos de Dirección. El servidor valida solo el nombre de la clave. Un valor absurdo no se rechaza ni se avisa: cambia el resultado. |
| Evidencia concreta | `extras_retoma.txt` 1): "cobr = 900 → ≈ Gana $ 428.823.684 … cubre el 6.064,2 %"; "cobr = "abc" → ≈ Pierde $ 0 … cubre el NaN %"; "fijo:circ cant:-2 → F = -610000". `extras_retoma.txt` 9): "valor "texto libre" → {s:200, ok:true}", "valor {a:{b:[1,2,3]}} → 200", "valor -1000000000000000 → 200". `escenarios_validez.txt` (primera corrida, script no conservado): un monto cargado como texto "1.950.000" se toma como 0 y F baja a $ 3.290.000. |
| Archivo y ubicación | `server.js`:629-642; `public/app.html`:2581 (`dn`), 2604 |
| Pasos para reproducir | P. `node extras.js` y `node extras.js api`. |
| Resultado esperado | Cobranza entre 0 y 100; montos y cantidades no negativos y numéricos; rechazo con mensaje claro. |
| Resultado observado | Todo se acepta (200) y se calcula. |
| Impacto operativo | Un error de carga pasa inadvertido y contamina todos los indicadores. No hay "deshacer" en pantalla (la historia queda en `dir_log`). |
| Impacto económico | Indirecto. |
| Solución propuesta | Tabla de reglas por clave (tipo, mínimo, máximo) aplicada en la pantalla y en el servidor. Vista previa antes de importar. Botón "volver al valor anterior" usando `dir_log`. |
| Complejidad (horas) | 6 a 8 |
| Verificación de la corrección | `extras.js api` debe recibir 400 para los cuatro valores; la pantalla debe rechazar cobranza 900. |
| Estado vs auditoría anterior | Sigue (BI-12). |

### BI2-11 — El "impuesto parejo sobre lo cobrado" baja el precio mínimo en vez de subirlo, y no toca el margen

| Campo | Valor |
|---|---|
| Identificador | BI2-11 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección: Precio de módulos y Break-even |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (solo si se carga ese porcentaje) |
| Descripción | Un impuesto sobre lo cobrado (por ejemplo, Ingresos Brutos o el impuesto al cheque) reduce lo que queda. Debería bajar el margen y subir el precio mínimo. En la app el margen no cambia y el precio mínimo baja. |
| Evidencia concreta | `extras_retoma.txt` 2): "margen por cirugía sin imp: [583509,669270,662720] … con imp 3 %: margen [583509,669270,662720] / precio mínimo: Plástica · Módulo I … $ 147.929" contra "$ 173.625" sin impuesto. |
| Archivo y ubicación | `public/app.html`:2729-2750 (`vDirMod`), 2617-2633 (`dGrupo`, no usa `imp`) |
| Pasos para reproducir | P. `node extras.js` (punto 2). |
| Resultado esperado | Con 3 %: margen 3 % menor sobre el ingreso; precio mínimo = $ 173.625 ÷ 0,97 = $ 178.995. |
| Resultado observado | Margen igual; precio mínimo $ 147.929 (15 % más bajo). |
| Impacto operativo | Quien use el precio mínimo para negociar un módulo parte de un piso más bajo que el real. |
| Impacto económico | En el ejemplo, $ 31.066 por cirugía de módulo I por debajo del piso correcto. |
| Solución propuesta | Aplicar `(1 − imp)` al ingreso en `dGrupo` y dividir por `(1 − imp)` en el precio mínimo. Una sola función para los dos. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | `extras.js` punto 2: el margen debe bajar y el precio mínimo subir al cargar 3 %. |
| Estado vs auditoría anterior | Sigue (BI-09). |

### BI2-12 — La "parte del cobro que lleva IVA" está en dos lugares con efecto opuesto, y los gastos fijos no dicen si van con o sin IVA

| Campo | Valor |
|---|---|
| Identificador | BI2-12 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Liquidación (IVA de plástica) y Dirección › Datos |
| Tipo | Error comprobado (salida de la primera corrida; el script de esta prueba no se conservó y no la repetimos) |
| Gravedad | P2 medio |
| Probabilidad | Media (cuando se use el IVA parcial) |
| Descripción | En Liquidación, poner 50 % baja el precio que se cobra al médico. En Dirección, un campo con el mismo nombre sube el ingreso neto del modelo. Son dos datos separados que hay que cargar dos veces, y si se cargan los dos, Dirección cuenta como ingreso un importe que la clínica no recibe. Además, la pantalla de gastos fijos no indica si los montos van con o sin IVA, mientras los ingresos se calculan sin IVA. |
| Evidencia concreta | `iva_balance.txt` 2): "Hoy: liquidación módulo I = 598000 / Dirección ingreso neto módulo I = 494215. Juan pone 50 % en Liquidación: se cobra 546107 (neto real para la clínica 598000/1,21 = 494215) / Dirección sigue en 494215; y si además carga 50 en Dirección: ingreso neto módulo I según Dirección = 546107". |
| Archivo y ubicación | `public/app.html`:240-241 (`ivaPl`, `ivaPlPct`), 1213-1214, 2621-2622 (`dIvaF`), 2604 |
| Pasos para reproducir | Por inspección del código y con la salida guardada. En memoria: cambiar el porcentaje de IVA de plástica en Liquidación y la "parte del cobro que lleva IVA" en Dirección › Datos, y leer `liqCx` y `dGrupo("pl").ing`. |
| Resultado esperado | Un solo dato de IVA parcial. El ingreso neto de Dirección igual al neto que realmente queda ($ 494.215 en el ejemplo). |
| Resultado observado | Dirección puede mostrar $ 546.107 de ingreso neto por un módulo que deja $ 494.215. |
| Impacto operativo | Confusión entre precio con IVA, precio cobrado y neto. Es el mismo tema que FIN-06 (decisión pendiente sobre el IVA de plástica). |
| Impacto económico | Hasta $ 51.892 de ingreso inexistente por cirugía de módulo I en el modelo (10,5 %). |
| Solución propuesta | Que Dirección lea el IVA parcial de la Liquidación. Agregar en gastos fijos la marca "monto con IVA / sin IVA" y usar siempre el neto. |
| Complejidad (horas) | 3 a 5 |
| Verificación de la corrección | Con 50 % cargado una sola vez, la liquidación cobra $ 546.107 y Dirección muestra ingreso neto $ 494.215. |
| Estado vs auditoría anterior | Nuevo. |

### BI2-13 — "Stock para el balance" valúa con otro criterio que el costo de la app

| Campo | Valor |
|---|---|
| Identificador | BI2-13 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Stock para el balance; costo de insumos |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (ingresos con precio estimado, o sin orden con IVA distinto de 21 %) |
| Descripción | El costo de la app ignora los precios marcados como estimados y, en los ingresos sin orden, saca el IVA guardado en el ingreso. La valuación para el balance no hace ninguna de las dos cosas: toma el precio estimado como bueno y saca el IVA del catálogo. El mismo producto vale distinto según la pantalla. |
| Evidencia concreta | `extras_retoma.txt` 11): "ingreso con precio ESTIMADO (est:true) de $ 99.999 → costo C.pr[56] = 15500 / balance usa 99999"; "ingreso SIN orden a $ 12.100 con IVA 10,5 % guardado → costo C.pr[56] = 10950.22 / balance usa 10000 (IVA del catálogo: 21 %)". |
| Archivo y ubicación | `public/app.html`:976-984 (`stockAl`) contra 376-399 (`computeRaw`) y 255 (`costoAl`) |
| Pasos para reproducir | P. `node extras_balance.js`. |
| Resultado esperado | Una sola función de precio por fecha para el balance y para el costo. |
| Resultado observado | $ 99.999 contra $ 15.500 por unidad en el primer caso; $ 10.000 contra $ 10.950 en el segundo. |
| Impacto operativo | El valor del stock que se entrega a los contadores puede no coincidir con el costo que usa el resto de la app. |
| Impacto económico | Proporcional al stock de los productos afectados. En el ejemplo, un error de tipeo en un precio estimado multiplica por 6,5 el valor de ese producto en el balance. |
| Solución propuesta | Que `stockAl` use `costoAl(producto, fecha)`. |
| Complejidad (horas) | 2 a 4 |
| Verificación de la corrección | `extras_balance.js` debe mostrar el mismo valor en "costo" y "balance usa" en los tres casos. |
| Estado vs auditoría anterior | Nuevo. Tema compartido con Farmacia y stock. |

### BI2-15 — Faltan las herramientas básicas de análisis: comparación entre períodos, inflación, centros de costo, presupuesto

| Campo | Valor |
|---|---|
| Identificador | BI2-15 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección, Caja, Reportes |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 medio |
| Probabilidad | Alta (afecta todos los meses) |
| Descripción | La app no compara un mes con otro, no ajusta por inflación, no agrupa gastos por sector, no tiene presupuesto de gastos y no guarda la facturación emitida. Caja muestra un mes por vez. La categoría del gasto es texto libre. Con la inflación argentina, comparar pesos de meses distintos sin ajuste lleva a conclusiones falsas. |
| Evidencia concreta | `grep -c -i 'inflaci\|centro de costo\|pesos constantes\|moneda constante' public/app.html` → 0. `extras_retoma.txt` 7): 0 apariciones de "inflaci", "IPC" y "centro de costo". "Presupuesto" aparece solo para compras especiales. En el escenario los sueldos subieron 30 % en dos meses y ninguna pantalla lo señala (sección 6, pregunta 9). |
| Archivo y ubicación | `public/app.html`:2081-2118 (Caja por mes), 2532-2956 (Dirección), 1391-1416 (Reportes) |
| Pasos para reproducir | Buscar en la app una pantalla que muestre dos meses de gastos lado a lado: no existe. |
| Resultado esperado | Serie mensual de ingresos, gastos y resultado; variación contra el mes anterior y contra el mismo mes del año anterior, en pesos corrientes y constantes; gastos por sector. |
| Resultado observado | Nada de eso existe. |
| Impacto operativo | 6 de las 12 preguntas del dueño quedan sin respuesta (sección 6). |
| Impacto económico | No cuantificable. Es la información que falta para decidir dónde recortar o qué precio subir. |
| Solución propuesta | Sección 11 (indicadores N1 a N20) y sección 12 (datos que faltan). Orden sugerido en la sección 14. |
| Complejidad (horas) | 60 a 90 en total, por etapas |
| Verificación de la corrección | Con el escenario, la pantalla debe mostrar "Sueldos: +30 % nominal de sep a nov" y el resultado de los tres meses en una sola tabla. |
| Estado vs auditoría anterior | Sigue (BI-13). |

### BI2-20 — Los datos del tablero no registran quién los cargó, cualquier perfil con la clave de Dirección los puede cambiar y un segundo director no ve el tablero

| Campo | Valor |
|---|---|
| Identificador | BI2-20 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección; servidor `/api/dir`, `/api/dir/write`; tabla `dir_log` |
| Tipo | Riesgo potencial (requiere conocer la clave de Dirección) |
| Gravedad | P2 medio |
| Probabilidad | Baja a media |
| Descripción | Tres cosas. (1) `dir_log` guarda clave, valor y fecha, pero no el usuario: no se puede saber quién cambió un gasto fijo o un porcentaje de socio. (2) El servidor pide solo la clave de Dirección para leer y escribir esos datos; no mira el perfil. Un usuario de solo lectura (`dirv`), administración o una circulante que conozca esa clave puede escribir. (3) En la pantalla, el tablero se muestra solo si el usuario se llama exactamente "Juan": otro director con perfil `dir` no lo ve, y el socio de solo lectura tampoco. Los socios que aportan no pueden ver la cuenta que define su aporte. |
| Evidencia concreta | `extras_retoma.txt` 10): "Socio Prueba Ver / dirv … login Dirección: 200 / lee dir_log: true / escribe dir_log: 200 {ok:true}"; igual para "Circulante Prueba / circ" y "Admin Prueba / adm". `usuarios_direccion.txt` (primera corrida): "[Director Prueba Dos / dir] … Dirección: Más / FARMACIA DEL DÍA…" (no entra al tablero); "[Juan / dir] … Dirección: … Semáforo / Break-even…". Esquema: `dir_log (id, k, v, at)`. |
| Archivo y ubicación | `server.js`:65-66 (tabla sin usuario), 622-642 (sin control de perfil); `public/app.html`:959-960 (`S.user==="Juan"`) |
| Pasos para reproducir | P. `node extras.js api`. |
| Resultado esperado | Cada cambio con su autor. Escritura solo para el perfil `dir`. Lectura para `dir` y `dirv`. Acceso por perfil, no por nombre. |
| Resultado observado | Escritura aceptada (200) para cuatro perfiles; sin autor; tablero atado al nombre "Juan". |
| Impacto operativo | No hay trazabilidad de los datos que definen los aportes. La transparencia hacia los socios depende de una sola persona. |
| Impacto económico | Indirecto: un porcentaje de socio o una pérdida fijada a mano se pueden cambiar sin dejar rastro del autor. |
| Solución propuesta | Agregar la columna `por` a `dir_log` y llenarla en el servidor. Exigir perfil `dir` para escribir y `dir` o `dirv` para leer. Reemplazar `S.user==="Juan"` por el perfil. Mostrar "último cambio: quién y cuándo" junto a cada dato. |
| Complejidad (horas) | 4 a 6 |
| Verificación de la corrección | `extras.js api` debe dar 403 al escribir como `dirv`, `adm` y `circ`, y cada renglón nuevo debe tener autor. |
| Estado vs auditoría anterior | Nuevo (los usuarios personales llegaron con los PR 41 a 53). Para revisión cruzada con Seguridad. |

### BI2-14 — Detalles que quedan del costo con historia: cirugías cargadas tarde, productos sin compras previas

| Campo | Valor |
|---|---|
| Identificador | BI2-14 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Farmacia, Reportes, Liquidación (insumos fuera del módulo), costo con historia |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | (1) Farmacia y Reportes usan el precio guardado en la hoja el día de la carga, no el de la fecha de la cirugía: una cirugía cargada tarde queda más cara, y también lo que se le cobra al médico por insumos. (2) Un producto sin compras anteriores a la cirugía toma el precio del Excel del 26/11/2026, aunque la cirugía sea de meses antes. |
| Evidencia concreta | `escenarios.txt` D: "cirugía cargada tarde (s-cx-05, operada el 28/09, cargada el 05/11): precio guardado en la hoja = 26400 / costo de su fecha (Dirección) = 20600 / insumos cobrados al médico = 6174 vs 4788 de la cirugía cargada en fecha"; "producto SIN compras anteriores (Equipo Devoto): costo de la cirugía del 15/09 = 21950 (precio del Excel del 26/11…)". `comparacion.txt`: "Farmacia: salió de farmacia $ 284.050 / $ 278.250 NO COINCIDE (2 %)". |
| Archivo y ubicación | `public/app.html`:255 (`costoAl`, valor por defecto `p0`), 682 (`cxTotal`), 1377-1390, 1392 |
| Pasos para reproducir | P. `node escenarios.js` (bloque D) y `node comparar.js`. |
| Resultado esperado | Un solo criterio de costo en todas las pantallas (el de la fecha de la cirugía), o un rótulo que explique la diferencia. |
| Resultado observado | La misma cirugía cuesta $ 26.400 en Reportes y $ 20.600 en Dirección. Al médico se le cobraron $ 6.174 en vez de $ 4.788 por los mismos insumos. |
| Impacto operativo | Diferencias chicas entre pantallas, difíciles de explicar. |
| Impacto económico | Bajo por cirugía ($ 1.386 de más al médico en el ejemplo). Con inflación alta y cargas tardías frecuentes, crece. Hay que decidir si es el criterio deseado. |
| Solución propuesta | Decidir el criterio (fecha de la cirugía) y aplicarlo también al guardar la hoja. Para productos sin compras previas, marcar el costo como "estimado". |
| Complejidad (horas) | 3 a 5 |
| Verificación de la corrección | `comparar.js`: la fila de Farmacia de sep-26 debe dar "COINCIDE". |
| Estado vs auditoría anterior | Resto de BI-06 (que quedó CORREGIDO en lo principal). |

### BI2-16 — "Cuándo se llega" proyecta con una recta y el texto de la tendencia está mal redactado

| Campo | Valor |
|---|---|
| Identificador | BI2-16 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección › Break-even |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | El plazo para llegar al equilibrio sale de dividir la brecha por la pendiente de una recta de 12 meses, sin estacionalidad ni margen de error. Da un número exacto de meses. Cuando la tendencia es negativa, el texto dice "-2,8 cirugías más por mes". |
| Evidencia concreta | `extras_retoma.txt` 3): "Por defecto, la tendencia de los últimos 12 meses (-2,8 cirugías más por mes, recta de mínimos cuadrados). / Cuándo se llega / Ya está en equilibrio". `escenarios_validez.txt` (primera corrida): "con crecimiento 1,5/mes: En unos 11 meses". |
| Archivo y ubicación | `public/app.html`:2644-2646, 2709 |
| Pasos para reproducir | P. `node extras.js` (punto 3). |
| Resultado esperado | Un rango ("entre 8 y 16 meses si el crecimiento se mantiene") o escenarios. Texto "2,8 cirugías menos por mes". |
| Resultado observado | "En unos 11 meses"; "-2,8 cirugías más por mes". |
| Impacto operativo | Falsa precisión en un dato de planificación. |
| Impacto económico | Ninguno directo. |
| Solución propuesta | Mostrar tres escenarios (pesimista, base, optimista) y corregir el texto según el signo. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | Con tendencia negativa el texto debe decir "menos por mes". |
| Estado vs auditoría anterior | Sigue (BI-11). |

### BI2-17 — Reportes: serie fija "según el Excel 2026" y rótulo ambiguo "N cirugías · $"

| Campo | Valor |
|---|---|
| Identificador | BI2-17 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Reportes |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | El encabezado "25 cirugías · $ 1.036.850" no dice que el monto es el costo de farmacia de toda la historia. La serie de salidas de 2026 es una constante del código que no se actualiza con lo que registra la app. |
| Evidencia concreta | `app.txt` (Reportes): "25 / cirugías · $ 1.036.850 / $ 534.807 / a facturar por excedentes". Constante `HIST` en el código. |
| Archivo y ubicación | `public/app.html`:186 (`HIST`), 1392, 1415 |
| Pasos para reproducir | P. Más › Reportes. |
| Resultado esperado | Rótulo "costo de farmacia de N cirugías (desde …)". Serie mensual calculada con los datos de la app, con filtro de período. |
| Resultado observado | Rótulo ambiguo y serie fija. |
| Impacto operativo | Se puede leer el costo de farmacia como facturación. |
| Impacto económico | Ninguno directo. |
| Solución propuesta | Cambiar el rótulo, agregar selector de período y reemplazar `HIST` por la serie real cuando haya datos. |
| Complejidad (horas) | 3 a 4 |
| Verificación de la corrección | Inspección de la pantalla con el escenario. |
| Estado vs auditoría anterior | Sigue (BI-14). |

### BI2-18 — La especialidad de una cirugía se decide por el nombre del cirujano

| Campo | Valor |
|---|---|
| Identificador | BI2-18 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección: Tiempos, Insumos, material "según la app" |
| Tipo | Riesgo potencial (por inspección del código; no lo probamos con datos) |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | Para separar oftalmología, Devoto y plástica, Dirección mira el nombre del cirujano y la especialidad de la hoja. Un médico que opere en dos grupos, o un cambio de nombre, mueve cirugías de grupo. |
| Evidencia concreta | Lectura del código: mismo texto que en la auditoría anterior en las dos líneas citadas. |
| Archivo y ubicación | `public/app.html`:2793, 2669 |
| Pasos para reproducir | No reproducido. |
| Resultado esperado | El grupo sale de un dato de la cirugía (especialidad y cuenta que paga). |
| Resultado observado | Sale del nombre. |
| Impacto operativo | Promedios de material y tiempos por grupo levemente corridos. |
| Impacto económico | Bajo. |
| Solución propuesta | Guardar el grupo en la cirugía al crearla. |
| Complejidad (horas) | 2 a 3 |
| Verificación de la corrección | Una cirugía de plástica hecha por el médico de Devoto debe contar en plástica. |
| Estado vs auditoría anterior | Sigue (BI-15). |

### BI2-19 — La regla de reparto de aportes sigue sin confirmar y deja casos sin resolver

| Campo | Valor |
|---|---|
| Identificador | BI2-19 |
| Agente | 6, Rentabilidad y BI |
| Módulo | Dirección › Aportes |
| Tipo | Funcionalidad pendiente (decisión de los directores) |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | Si los porcentajes de los socios no suman 100, el faltante se reparte entre los cargados. Si los no socios aportan más que la pérdida, el sobrante no se asigna. La app calcula cuánto debería poner cada uno, pero no registra cuánto puso: en Caja los aportes son una entrada sin vínculo con el socio. |
| Evidencia concreta | `escenarios.txt` I: "[[Socio Prueba A,50,625000],[Socio Prueba B,30,375000]]" con pérdida de $ 1.000.000; "pérdida $ 100.000 y no socios aportan $ 300.000: {perd:100000, noSocios:300000, socios:0} (el sobrante de $ 200.000 no se asigna)". `extras_retoma.txt` 8): aportes en caja por mes [2.000.000, 2.500.000, 3.000.000] sin lectura desde Dirección. |
| Archivo y ubicación | `public/app.html`:2808-2811 |
| Pasos para reproducir | P. `node escenarios.js` (bloque I). |
| Resultado esperado | Regla escrita y aprobada por los socios, visible en la pantalla. Aviso si los porcentajes no suman 100. Destino del sobrante definido. Aportado real contra calculado, por socio. |
| Resultado observado | Regla implícita; la pantalla avisa que suman 80 %, pero reparte igual. |
| Impacto operativo | Discusiones entre socios sobre un cálculo que nadie firmó. |
| Impacto económico | Depende de la decisión. |
| Solución propuesta | Acta de la regla; campo "socio" en la entrada de caja de tipo aporte; tabla "calculado, aportado, diferencia acumulada" por socio (indicador N14). |
| Complejidad (horas) | 4 a 6 después de la decisión |
| Verificación de la corrección | Con el escenario, la tabla debe mostrar $ 7.500.000 aportados en el trimestre y su reparto por socio. |
| Estado vs auditoría anterior | Sigue (BI-16), pendiente de directores. |

---

## 10. Indicadores que hoy NO deben leerse como exactos

El dueño pidió rigor especial en este punto. Esta es la lista de lo que el tablero muestra con precisión de pesos y los datos no sostienen.

| Indicador (pestaña) | Precisión que aparenta | Por qué los datos no alcanzan | Cómo mostrarlo mientras tanto |
|---|---|---|---|
| "Gana / Pierde $ 27.564.991" y color (Semáforo) | Al peso | Cirugías proyectadas con promedio y estacionalidad; precio y material del código; gastos de hoy; cobranza supuesta (BI2-01, 02, 03) | "Proyección: entre X e Y", en millones, sin color mientras algún dato sea del código |
| "El margen cubre el 483,4 %" | Un decimal | Cociente de dos estimaciones | Sin decimales, o quitar |
| "14 cirugías/mes para no perder" (Break-even) | Entero exacto | Depende del margen modelado y de la mezcla de 12 meses; con gastos sin cargar dice "0" | Rango. "Sin datos" si faltan gastos |
| "$ 38.263.758 resultado por mes con ese promedio" | Al peso | Es el modelo, no un resultado | "Resultado teórico ≈ $ 38 M" |
| "Pérdida de nov-26 $ 1.031.516" y aporte de cada socio "$ 457.198" (Aportes) | Al peso | Gastos de hoy, márgenes del modelo, sin lectura de caja. En nov coincidió 10 % por dos errores que se compensaron (sección 2) | No repartir sobre el modelo. Usar el resultado real cerrado o el monto fijado a mano; redondear a miles |
| "Ganancia de oct-26 … cirugías contadas del mes (120)" | Dice "contadas" | Nadie las contó: salen del código | "Cirugías de la agenda guardada en el programa (no confirmadas)" |
| "Cuesta cada hora usada $ 650.741" (Costo por hora) | Al peso | Horas estimadas (11,7 contra 12,8 reales), gastos de hoy | Usar horas reales de las hojas; redondear a miles |
| "Se cobra por hora usada $ 569.802" | Al peso; dice "se cobra" | Es precio del modelo × cobranza supuesta. No mira cobros | "Ingreso teórico por hora" |
| "Uso del quirófano 0,8 %" | Un decimal | Capacidad fija del código (5 quirófanos, 7 a 21 h) | Capacidad cargada y horas reales |
| "En unos 11 meses" (Break-even) | Meses exactos | Recta de 12 puntos (BI2-16) | Escenarios |
| "Precio mínimo $ 173.625" (Precio de módulos) | Al peso | Reparto de fijos por horas teóricas; impuesto mal aplicado (BI2-11) | "Piso estimado ≈ $ 175.000" |
| "Lo absorbe el módulo 3,1 %" (Insumos) | Un decimal | Bases mezcladas (BI2-09) | Corregir la base |
| "Diferencia en pesos +$ 887.094" (Caja) | Al peso, y es correcta como suma | No es el resultado de la operación (BI2-07) | Separar aportes |
| "Total a facturar por médico" (Reportes) | Al peso | Omite tiempo excedido (BI2-08) | Usar la liquidación |

**Lo que sí se puede leer como exacto** (verificado al peso contra nuestro cálculo): total liquidado por mes; salidas y entradas de caja por mes; saldo que deben los médicos; saldo con proveedores; costo de insumos y "cobrado aparte" de Dirección › Insumos; duración de cirugías en Tiempos; saldos y cheques por acreditar.

---

## 11. Propuesta: indicadores nuevos, gráficos y herramientas de comparación

Criterios de la propuesta:
- **Primero lo real, después el modelo.** Cada indicador dice de qué registro sale.
- **La clínica pierde y los socios aportan.** Los indicadores centrales no son de ganancia sino de **cuánto se pierde, por qué, cuánta caja se consume y cuánto pone cada socio**.
- **Inflación.** Todo monto que se compare entre meses se muestra dos veces: en pesos corrientes y en moneda homogénea. Proponemos tres deflactores, del más fácil al más completo: (a) **el módulo**: dividir por el precio del módulo de oftalmología vigente ese mes (ya está en la app, con historia); (b) **índice propio de insumos**, calculado con la historia de compras (ya está en la app); (c) **IPC del INDEC**, que hay que cargar a mano una vez por mes (dato que falta).
- **No mostrar lo que no se puede sostener.** Cada indicador lleva su cobertura ("con 8 de 10 cirugías cerradas") y no se calcula si falta el dato base.

Notación: `m` es un mes; `cx(m)` las cirugías no anuladas operadas en `m`; `IVAf` = 1,21 donde el cobro lleva IVA y 1 donde no.

### 11.1 Indicadores de resultado y caja

| ID | Indicador | Definición matemática | Fuente | ¿Dato disponible hoy? |
|---|---|---|---|---|
| N1 | Ingreso devengado neto | `I(m) = Σ cx(m) [ (módulo + tiempo excedido) ÷ IVAf + insumos cobrados aparte ]` | Liquidación (`liqData`, cierres) | **Sí.** Coincide al peso con nuestro cálculo |
| N2 | Costo de insumos consumidos | `K(m) = Σ cx(m) Σ productos cantidad que salió × costoAl(producto, fecha)` | Hojas de consumo + historia de compras (`dInsumos`) | **Sí** |
| N3 | Margen de contribución | `MC(m) = I(m) − K(m)`; `MC%(m) = MC(m) ÷ I(m)` | N1, N2 | **Sí** |
| N4 | Gastos operativos del mes | `G(m) = Σ salidas de caja de m que no son pago a proveedores de farmacia, ni deuda, ni retiro` | Caja (salidas con categoría) | **Parcial.** Es lo pagado, no lo devengado. Falta el campo "mes al que corresponde" y una lista cerrada de categorías |
| N5 | **Resultado operativo real** | `R(m) = I(m) − K(m) − G(m)` | N1, N2, N4 | **Sí, con la salvedad de N4.** En el escenario: −$ 392.540, −$ 2.195.264, −$ 1.145.117 |
| N6 | Flujo de caja operativo | `FC(m) = cobros a médicos(m) + otras entradas operativas(m) − pagos a proveedores(m) − otras salidas(m)`, con dólares × cotización del día | Caja | **Sí.** Falta separar aportes y préstamos con un tipo propio (hoy se distinguen por la categoría escrita) |
| N7 | Puente entre resultado y caja | `FC(m) − R(m) = −Δ por cobrar a médicos + Δ por pagar a proveedores − Δ stock − pagos de deuda` | Cuentas de médicos, facturas de proveedores, stock por fecha | **Sí** (los cuatro saldos existen por fecha) |
| N8 | Cobranza real | `Cob(m) = cobrado hasta hoy de lo liquidado en m ÷ liquidado en m`; días de cobro = promedio ponderado de (fecha de cobro − fecha de cierre de la semana) | Cuenta de cada médico (`ctaLineas`) | **Sí.** Reemplaza el "% de cobranza" cargado a mano |
| N9 | Deuda de médicos por antigüedad | Saldo por tramos de 0-30, 31-60, 61-90 y más de 90 días, en pesos y en pesos de hoy | Cuenta de cada médico | **Sí** |
| N10 | Pérdida por inflación de lo que se cobra tarde | `Σ cobros [ monto × (1 − índice(fecha de la cirugía) ÷ índice(fecha del cobro)) ]` | Cuentas + deflactor | **Parcial**: falta el deflactor (c); con (a) se puede hoy |

### 11.2 Indicadores de financiación (la clínica pierde y los socios aportan)

| ID | Indicador | Definición matemática | Fuente | ¿Dato disponible hoy? |
|---|---|---|---|---|
| N11 | Consumo de caja mensual ("quema") | `Q(m) = −FC(m)` si es negativo; promedio móvil de 3 meses | N6 | **Sí** |
| N12 | Meses de autonomía sin aportes | `saldo disponible (caja + banco − cheques por debitar + cheques por acreditar a menos de 30 días) ÷ Q promedio de 3 meses` | Saldos y arqueo + N11 | **Sí** |
| N13 | Dependencia de aportes | `aportes(m) ÷ salidas totales(m)` y `aportes acumulados 12 meses ÷ I acumulado 12 meses` | Caja | **Sí**, con el tipo "aporte" (hoy por categoría) |
| N14 | Aportes por socio: calculado, aportado y saldo | Por socio `s`: `aportado(s) = Σ entradas de tipo aporte de s`; `calculado(s) = Σ meses cerrados R negativo × regla`; `saldo(s) = aportado − calculado`. Todo también en moneda homogénea | Caja + regla aprobada | **Falta** el campo "socio" en la entrada de caja y la regla confirmada (BI2-19) |
| N15 | Capital aportado en moneda homogénea | `Σ aportes(m) × índice(hoy) ÷ índice(m)`; también en dólares a la cotización del día del aporte | Caja + deflactor + cotización | **Parcial**: la cotización se carga solo en movimientos en dólares |
| N16 | Punto de equilibrio observado | `N*(m) = G(m) ÷ (MC(m) ÷ cirugías(m))`; brecha = `N*(m) − cirugías(m)` | N3, N4 | **Sí.** Reemplaza el break-even teórico. En nov del escenario: 7.190.000 ÷ 604.488 = 11,9 cirugías contra 10 hechas |
| N17 | Aporte necesario proyectado a 3 meses | `Σ máx(0, G proyectado − MC por cirugía observado × cirugías agendadas)`, con rango ±1 desvío de los últimos 6 meses | N16 + agenda | **Parcial**: la agenda depende de Treelan |

### 11.3 Indicadores de rentabilidad por cirugía, prestación, médico y sector

| ID | Indicador | Definición matemática | Fuente | ¿Dato disponible hoy? |
|---|---|---|---|---|
| N18 | Margen de contribución por cirugía | `mc(c) = liquidado neto(c) − insumos(c) al costo de su fecha` | Liquidación + hoja de consumo | **Sí** (hoy está en dos pantallas) |
| N19 | Margen por hora de quirófano | `mc(c) ÷ duración real(c)`; por médico y por módulo: `Σ mc ÷ Σ horas` | N18 + horario de la hoja | **Sí** donde hay hora de inicio y fin. Mostrar la cobertura |
| N20 | Resultado completo por cirugía | `mc(c) − costo fijo por hora real(m) × duración(c)`, con `costo fijo por hora real(m) = G(m) ÷ Σ horas reales(m)` | N4, N18, N19 | **Sí**, con la salvedad de N4 |
| N21 | Rentabilidad por prestación | N18 a N20 agrupados por procedimiento y por módulo: cantidad, ingreso, insumos, margen, margen por hora | Ídem | **Parcial**: el procedimiento es texto libre; conviene una lista |
| N22 | Rentabilidad por médico y por especialidad | Ídem, agrupado por quien paga y por grupo | Ídem | **Sí** |
| N23 | Costo por sector | `Σ salidas de caja con sector = s` (quirófano, farmacia, administración, consultorios, cardiología, edificio) | Caja | **Falta** el campo "sector" en cada salida |
| N24 | Peso de los insumos | `K(m) ÷ I(m)` por especialidad. Escenario: 5,1 %, 6,2 %, 6,9 % | N1, N2 | **Sí** |
| N25 | Uso real del quirófano | `Σ duración real ÷ (quirófanos habilitados × horas × días hábiles)`, por día de semana y franja | Hojas + capacidad cargada | **Parcial**: la capacidad es una constante del código |
| N26 | Pérdidas de farmacia | `Σ bajas + roturas + vencidos + diferencias sin explicar`, al costo de la fecha, y como % de K | Ajustes de stock, control de stock | **Sí** |

### 11.4 Inflación y precios

| ID | Indicador | Definición matemática | Fuente | ¿Dato disponible hoy? |
|---|---|---|---|---|
| N27 | Índice propio de insumos | Índice de Laspeyres: `L(m) = Σ p(i,m) × q0(i) ÷ Σ p(i,0) × q0(i)`, con `p(i,m) = costoAl(i, fin de m)` y `q0` = consumo de los últimos 12 meses | Historia de compras + consumos | **Sí.** En el escenario los precios suben 25 % a 32 % en el trimestre |
| N28 | Precio real del módulo | `precio del módulo(m) ÷ L(m)` y `÷ IPC(m)`, base 100 en el mes de la última lista | Historia de precios de módulos + N27 o IPC | **Sí** con N27. Con IPC falta cargar el índice |
| N29 | Atraso del tarifario | `(L(hoy) ÷ L(fecha del último aumento del módulo)) − 1`: cuánto subieron los insumos desde el último aumento | N27 + historia de precios | **Sí** |
| N30 | Variación de gastos nominal y real | Por categoría: `Δnominal = G(m) ÷ G(m−1) − 1`; `Δreal = (1 + Δnominal) ÷ (1 + inflación del mes) − 1`. También contra el mismo mes del año anterior | Caja + IPC | **Parcial**: falta el IPC y normalizar categorías |
| N31 | Resultado en moneda homogénea | `R(m) × índice(hoy) ÷ índice(m)`, y en "módulos": `R(m) ÷ precio del módulo(m)` | N5 + deflactor | **Sí** en módulos; con IPC falta el índice |
| N32 | Exposición en dólares | Deuda con proveedores en dólares × cotización de hoy − la registrada; tenencia en dólares | Facturas en dólares, caja en dólares, cotización | **Parcial**: falta cargar la cotización del día (hoy solo se pide al registrar un movimiento) |

### 11.5 Calidad del dato (condición para confiar en todo lo anterior)

| ID | Indicador | Definición | Fuente | ¿Disponible? |
|---|---|---|---|---|
| N33 | Cobertura del mes | % de cirugías cerradas; % con hora de inicio y fin; % con módulo; % de salidas de caja con categoría de lista y sector; meses con cierre | App | **Sí** (lo de sector, cuando exista) |
| N34 | Diferencia entre modelo y real | `(R modelado(m) − R real(m)) ÷ valor absoluto de R real(m)`, por mes | N5 + modelo actual | **Sí.** Sirve para decidir cuánto confiar en la proyección. En el escenario: −480 %, +3.220 %, +10 % |

### 11.6 Gráficos

| Gráfico | Qué muestra | Indicadores |
|---|---|---|
| **Cascada del mes** (el más importante) | De ingreso neto a resultado: ingreso → − insumos → − personal → − alquiler y servicios → − otros = resultado; al lado, resultado → caja | N1 a N7 |
| Barras del resultado mensual, 13 meses | Resultado real por mes, con conmutador "pesos corrientes / pesos de hoy / módulos" y una línea con el aporte de socios | N5, N31, N13 |
| Barras apiladas de gastos por categoría, 13 meses | Composición y crecimiento, nominal y real | N4, N30 |
| Dos líneas: liquidado y cobrado | Brecha de cobranza y su tendencia | N1, N8 |
| Barras apiladas de deuda por antigüedad | Cuánto se debe y hace cuánto | N9 |
| Línea de saldo disponible con proyección | Caja hacia adelante con el consumo promedio; marca del mes en que se agota sin aportes | N11, N12, N17 |
| Tabla por socio con barra | Calculado, aportado y saldo, acumulado y del año | N14, N15 |
| Dispersión por cirugía | Eje horizontal: duración; eje vertical: margen. Un punto por cirugía, color por especialidad. Muestra las cirugías largas y poco rentables | N18, N19 |
| Ranking horizontal | Margen por hora por módulo, por procedimiento y por médico (con cantidad de casos; ocultar si son menos de 5) | N19, N21, N22 |
| Dos líneas con base 100 | Precio del módulo contra índice de insumos (y contra IPC) | N27 a N29 |
| Mapa de calor | Uso del quirófano por día de semana y franja horaria | N25 |

Reglas para todos los gráficos: eje desde cero en las barras; siempre el período y la cobertura en el título ("nov-26 · 8 de 10 cirugías cerradas"); el mes en curso marcado como incompleto; nunca color verde o rojo si la cobertura es menor al umbral que fije Dirección.

### 11.7 Herramientas de comparación

1. **Selector de período común** a todo el tablero: mes, trimestre, año, 12 meses móviles, y "de fecha a fecha".
2. **Comparador A contra B**: dos períodos lado a lado con diferencia absoluta, nominal y real, por renglón del estado de resultados. Atajos: "contra el mes anterior", "contra el mismo mes del año pasado", "contra el promedio de 12 meses".
3. **Conmutador de moneda**: pesos corrientes, pesos de hoy (con el deflactor elegido), dólares, módulos. Siempre a la vista cuál está activo.
4. **Real contra modelo**: en el Semáforo, al lado de la proyección de cada mes ya pasado, el resultado real y el error (N34).
5. **Real contra presupuesto**: presupuesto mensual por categoría cargado por Dirección (dato que falta); desvío en pesos y en %.
6. **Mes cerrado contra recalculado**: lista de lo que cambió después del cierre, con autor (BI2-05).
7. **Detalle a un toque**: tocar cualquier cifra abre los movimientos que la componen. Es la mejor defensa contra un número que "parece" preciso.
8. **Exportar** cada tabla a planilla, con la fecha, el deflactor y la cobertura escritos en el encabezado, para los contadores.

---

## 12. Datos que faltan registrar

| # | Dato | Para qué | Dónde cargarlo |
|---|---|---|---|
| 1 | **Mes al que corresponde** cada gasto (devengado), distinto de la fecha de pago | N4, N5 | Caja, al cargar la salida (por defecto, el mes del pago) |
| 2 | **Categoría de lista cerrada** y **sector** en cada salida | N4, N23, N30 | Caja |
| 3 | **Tipo "aporte de socio"** y **socio** en las entradas; tipo "préstamo" | N6, N13, N14 | Caja |
| 4 | **Índice de inflación mensual** (IPC del INDEC o el que elijan) | N10, N15, N28, N30, N31 | Una tabla en Dirección; 1 número por mes |
| 5 | **Cotización del dólar del día** (oficial y la que usen) | N15, N32 | Una tabla en Dirección o Caja |
| 6 | **Vigencia por fecha** de porcentajes de socios y del aporte por cirugía | N14 | Dirección (la historia ya queda en `dir_log`; falta usarla) |
| 7 | **Regla de reparto aprobada** | N14 | Decisión de directores |
| 8 | **Presupuesto mensual** por categoría | Comparador 5 | Dirección |
| 9 | **Capacidad real** del quirófano por día (quirófanos habilitados y horario) | N25 | Dirección |
| 10 | **Lista de procedimientos** y **financiador** de cada cirugía | N21 | Hoja de la cirugía |
| 11 | **Facturación emitida** (número, fecha, neto, IVA) | Pregunta 1 del dueño; IVA a pagar | Xubio (fuera de este alcance) |
| 12 | **Otros ingresos** (consultorios, cardiología, alquileres) | Resultado de toda la clínica y no solo del quirófano | Caja, con sector |
| 13 | **Autor** de cada dato de Dirección | Trazabilidad | Servidor (BI2-20) |

---

## 13. Nota del dashboard de Dirección: **4 sobre 10**

(La auditoría anterior dio 38/100 a la dimensión. Para la dimensión Rentabilidad y BI completa proponemos **42/100**: mejoran el costo con historia, los cierres de liquidación, los cheques y la conciliación; el tablero casi no cambió.)

| Criterio | Peso | Nota | Justificación con evidencia |
|---|---:|---:|---|
| ¿Usa datos reales? | 25 % | 2 | Solo Tiempos e Insumos y el conteo de no socios. El resultado, el semáforo, el break-even y los aportes no leen liquidación, cobros ni caja (`extras_retoma.txt` 8) |
| ¿Coincide con un cálculo independiente? | 20 % | 3 | Lo que lee de la app coincide al peso (costo de insumos, cobrado aparte, tiempos). El resultado del mes no: −480 %, +3.220 %, +10 % |
| ¿Es honesto sobre su incertidumbre? | 20 % | 5 | Cartel "Modelo" en 6 de 9 pestañas y semáforo gris con "≈": avance real. Pero verde con valores del código, y cifras al peso sin "≈" en cinco pestañas (BI2-03) |
| ¿Responde las preguntas del dueño? | 15 % | 3 | 0 "Sí", 6 "Parcial", 6 "No" (sección 6) |
| ¿Sirve en el tiempo? (historia, cierres, inflación) | 10 % | 2 | Meses pasados con gastos de hoy; no lee cierres; sin ajuste por inflación (BI2-04, 05, 15) |
| Aritmética interna y trazabilidad | 10 % | 7 | Las fórmulas hacen lo que dicen, salvo el impuesto parejo (BI2-11). `dir_log` guarda toda la historia, pero sin autor (BI2-20) |

Promedio ponderado: 0,25×2 + 0,20×3 + 0,20×5 + 0,15×3 + 0,10×2 + 0,10×7 = **3,45**. Redondeamos a **4** porque el tablero ahora declara que es un modelo y porque la base de datos reales para construir el tablero correcto ya existe y está bien (liquidación, caja, cuentas y costo de insumos coinciden al peso).

**Qué significa un 4:** sirve como simulador para pensar escenarios ("¿y si hacemos 10 cirugías más?"). **No sirve** para afirmar si un mes dio ganancia o pérdida, ni para calcular cuánto aporta cada socio.

**Límite de esta nota:** se probó con un escenario sintético chico (26 cirugías en 3 meses). No dice si los números reales de la clínica están bien o mal: dice qué lee el tablero y cómo calcula.

---

## 14. Recomendaciones, en orden

**Esta semana (bajo esfuerzo, unas 25 a 35 horas):**
1. No repartir aportes sobre la cifra de Aportes sin contrastarla afuera. Usar el campo "pérdida a cubrir, fijada a mano" con el número de los contadores.
2. Unificar el precio de oftalmología con la liquidación, o mostrar los dos (BI2-02).
3. Llevar el gris y el "≈" a todas las pestañas y marcar los valores del código como supuestos (BI2-03).
4. En Caja, separar los aportes de la "diferencia en pesos" (BI2-07).
5. Que Reportes use la liquidación (BI2-08). Corregir bases y textos de Insumos (BI2-09). Corregir el impuesto parejo (BI2-11).
6. Autor y control de perfil en los datos de Dirección; acceso por perfil y no por nombre (BI2-20).

**Próximo mes (unas 40 a 60 horas):**
7. Pestaña "Resultado real" con N1 a N8 y la cascada del mes. Meses cerrados congelados (BI2-01, 04, 05).
8. Aportes sobre el resultado real cerrado, con la regla aprobada y el registro de lo aportado por socio (BI2-19, N14).
9. Tipo "aporte", categoría de lista, sector y mes devengado en Caja (sección 12, datos 1 a 3).
10. Validación de valores en Dirección (BI2-10) y vínculo exacto con Treelan (BI2-06).

**Después (unas 40 a 60 horas):**
11. Deflactores (módulo, índice propio de insumos, IPC) y conmutador de moneda. Comparador de períodos.
12. Rentabilidad por cirugía, prestación, médico y sector (N18 a N26).
13. Presupuesto y desvíos. Autonomía de caja y proyección de aportes (N11, N12, N17).

**Pruebas automáticas sugeridas:** incorporar `sembrar.js`, `verdad.js` y `comparar.js` a la batería como prueba de regresión del tablero: cada fila de `comparacion.txt` que hoy dice "NO COINCIDE" es un criterio de aceptación.

---

## 15. No auditado

- Datos reales de producción y la lectura real de la agenda de Treelan (prohibido). El camino Treelan de Aportes se probó solo con una agenda sintética en memoria.
- Envío a Xubio, mails, PDF de liquidación y portal de médicos.
- Importación de datos de Dirección por archivo desde la pantalla (se probó el mismo camino por la API).
- Módulo de sueldos con sobres y adelantos; historial importado (`mhist`); canastos compartidos; cierre semanal (se probó solo el cierre mensual).
- Rendimiento del tablero con muchos datos (años de cirugías) y uso en celular.
- El tablero con la clave común apagada y usuarios personales en la pantalla: en la retoma se probó solo por la API (qué perfil lee y escribe `dir_log`). La visibilidad en pantalla por perfil viene de la salida guardada de la primera corrida.
- BI2-18 (grupo por nombre del cirujano): solo por inspección del código.
- Volúmenes reales: con 26 cirugías no se puede evaluar si la estacionalidad o la tendencia del modelo son razonables.

**Afirmaciones de las secciones 1 a 8 y su respaldo (revisión hecha en la retoma):**

| Afirmación | Respaldo |
|---|---|
| "El escenario es reproducible" | **Verificado en la retoma**: base nueva, `sembrar.js` → `escenario.json` idéntico byte a byte; `verdad.js` y `comparar.js` → salidas idénticas a las guardadas; `escenarios.js` → idéntica |
| Secciones 1 y 2 (todas las cifras) | `verdad.txt`, `comparacion.txt`, `app.txt` |
| Sección 3, valores del código | `escenarios.txt` B3 y lectura de las líneas citadas |
| Sección 5 a), b), d), h), i) | `escenarios.txt` A, D, E, B, I |
| Sección 5 c) y f) | `verdad.txt`, `app.txt`, `extras_retoma.txt` 8) |
| Sección 5 e) punto 2 (IVA parcial en dos lugares) | Solo `iva_balance.txt` de la primera corrida. **El script no se conservó y no se repitió** |
| Sección 5 e) punto 1 y balance | Repetido: `extras_retoma.txt` 4) y 11) |
| Sección 5 g) (facturas en dólares sin revalúo) | **Por inspección** y por el escenario (una factura en dólares); sin prueba específica guardada |
| Sección 4, fila 13 (medianas y máximos de Tiempos "verificados") | Lectura de `app.txt` contra los minutos sembrados; **no hay comparación automática guardada** |
| Sección 8, BI-11 ("En unos 11 meses") y BI-12 (monto como texto) | `escenarios_validez.txt` de la primera corrida; en la retoma se repitieron los demás renglones de ese archivo (`extras_retoma.txt` 1 a 3), no esos dos |
| Sección 8, BI-15 | **Por inspección** |
| Acceso por perfil en pantalla (sección 3: "lo abre solo el usuario llamado Juan") | `usuarios_direccion.txt` de la primera corrida + código l.959-960; la parte de API se repitió (`extras_retoma.txt` 10) |

---

## 16. Visto al pasar (para la revisión cruzada)

| Para | Qué vimos | Evidencia |
|---|---|---|
| Seguridad y permisos | `/api/dir/write` y `/api/dir` no miran el perfil: `dirv`, `adm` y `circ` leen y escriben los datos de Dirección si conocen la clave de Dirección. `dir_log` no guarda autor. `/api/dir/login` acepta a cualquier perfil | `extras_retoma.txt` 10); `server.js`:622-642 |
| Seguridad y permisos | El tablero y otras funciones se habilitan en pantalla por `S.user==="Juan"` (nombre, no perfil): l.959, 960, 1238, 1239, 1260, 1261, 1956 de `app.html` | Lectura del código |
| Seguridad y permisos | Reportes (costo de farmacia por cirujano, a facturar por médico) se ve con el perfil de administración y con la clave común; un `dirv` cae en Caja | `usuarios_direccion.txt` |
| Integridad de datos | `/api/dir/write` acepta cualquier tipo de valor (texto, objeto, −1e15, nulo) con 200 | `extras_retoma.txt` 9) |
| Integridad de datos | Anular una cirugía de un mes cerrado no se bloquea: genera un ajuste en la liquidación, pero Dirección y Reportes cambian en silencio | `escenarios.txt` E |
| Finanzas y caja | Los aportes de socios son una entrada común distinguida solo por la categoría escrita; el resumen mensual cuenta los cheques en la fecha de carga; las facturas en dólares no se revalúan | `comparacion.txt`, `verdad.txt` |
| Finanzas y caja | El inicio muestra "Banco Galicia $ −2.976.068" con "sin arqueo: arranca en 0": un saldo negativo de banco se muestra sin advertencia cuando nunca se hizo arqueo | `cuentas_proveedores.txt` (INICIO) |
| Farmacia y stock | "Stock para el balance" toma precios estimados y saca el IVA del catálogo, distinto del costo (BI2-13). Un producto sin compras toma el precio del Excel del 26/11 para cualquier fecha | `extras_retoma.txt` 11); `escenarios.txt` D |
| Farmacia y stock / Finanzas | Los insumos cobrados al médico se calculan con el precio del día de carga de la hoja: una cirugía cargada tarde se cobra más cara ($ 6.174 contra $ 4.788) | `escenarios.txt` D |
| Compras | Las 6 facturas del escenario se cargaron por la API (clave común) a nombre de "Proveedor Prueba Uno", que no está en el padrón. La app las aceptó y las suma al saldo con proveedores, pero el padrón no lo lista: factura sin proveedor del padrón, sin aviso | `cuentas_proveedores.txt` (PROVEEDORES), `escenario.json` |
| UX | Textos desactualizados: "al costo actual" y "con precios actuales" (l.2906, 2775); "-2,8 cirugías más por mes"; "cirugías contadas del mes (120)" cuando nadie las contó | `app.txt`, `extras_retoma.txt` 3) y 6) |
| QA | `sembrar.js` + `verdad.js` + `comparar.js` sirven como prueba de regresión numérica del tablero | `AUDITORIA/scripts/rentabilidad/` |

---

### Anexo: archivos de trabajo

**Scripts (`AUDITORIA/scripts/rentabilidad/`):** `lib.js` (utilidades), `sembrar.js` (escenario), `verdad.js` (cálculo independiente), `capturar.js` (lee las pantallas), `comparar.js` (42 comparaciones), `escenarios.js` (10 situaciones en memoria), `extras.js` y `extras_balance.js` (retoma: valores inválidos, impuesto parejo, "≈" por pestaña, mes sin cargar, perfiles, balance).

**Evidencias (`AUDITORIA/evidencias/rentabilidad/`):** `escenario.json`, `verdad.txt`, `verdad.json`, `app.txt`, `comparacion.txt`, `escenarios.txt`, `extras_retoma.txt`; de la primera corrida y sin script conservado: `escenarios_validez.txt`, `iva_balance.txt`, `usuarios_direccion.txt`, `cuentas_proveedores.txt`. Capturas (4): `semaforo_gris_escenario.png`, `semaforo_verde_con_valores_del_codigo.png`, `aportes_nov.png`, `costo_hora_modelo_ajustado.png`.

El servidor local de pruebas (puerto 4106) quedó apagado. No se modificó nada fuera de `AUDITORIA/` y `/tmp`.
