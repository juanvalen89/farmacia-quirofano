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
12. **Estado de los 17 hallazgos anteriores:** 1 corregido, 4 parciales, 12 siguen. Hallazgos actuales: 19 (0 críticos, 4 altos, 10 medios, 5 bajos).
13. **Nota propuesta para el dashboard de Dirección: 4 sobre 10** (antes, 3,8). Sirve como simulador para pensar escenarios. No sirve todavía para decidir aportes ni para afirmar si un mes dio ganancia o pérdida.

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

