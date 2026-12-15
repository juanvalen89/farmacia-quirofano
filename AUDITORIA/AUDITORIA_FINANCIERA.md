# Auditoría contable y financiera (Agente 4 · finanzas) — segunda auditoría, 2026-12-14

## Resumen para directores

- **La parte de plata mejoró de verdad.** De los 23 hallazgos de la auditoría anterior, 6 quedaron corregidos, 5 corregidos en parte, 8 siguen igual y 4 son decisiones que dependen de los directores y del contador. No encontré ningún error bloqueante (P0).
- **Las cuentas centrales dan bien, al centavo.** Calculé aparte, sin usar el código de la app, la liquidación de tres médicos (plástica con IVA sobre una parte, salto de módulo por tiempo, tiempo excedido, insumos al costo más 26 %, ECG, pagos en pesos y en dólares) y los saldos de caja, banco y dólares. Todo coincidió. El portal del médico muestra el mismo saldo que Administración.
- **Lo nuevo funciona en lo principal:** notas de crédito (la deuda total dio bien en los 12 casos), facturas en dólares con su IVA, cheques y e-cheq que cuentan el día del cobro, cotización obligatoria, costo de insumos con historia, y el cierre de semanas y meses, donde siempre se cumplió que lo cerrado más los ajustes es igual a lo real.
- **El doble toque quedó resuelto.** Con la subida del comprobante demorada a propósito, un doble clic guardó un solo movimiento.
- **Problema principal 1: el cierre no congela la cuenta.** La liquidación cerrada dice $ 608.000, pero la cuenta corriente, el PDF y el portal del médico ya muestran $ 623.000 si después se corrigió una cirugía. El ajuste solo se ve en la pantalla de Liquidación.
- **Problema principal 2: los arqueos y la conciliación.** Lo que se carga tarde con fecha anterior al arqueo no mueve el saldo. Solo la salida de Caja avisa; los pases, los sueldos y los pagos de médicos no. El mes sigue figurando «Conciliado» aunque después cambie.
- **Problema principal 3: permisos de plata por fuera de la pantalla.** Con usuarios personales, una circulante puede cambiar por la API el valor del módulo de una cirugía y a quién se cobra. Queda registrado quién lo hizo, pero el servidor no lo impide.
- **Proveedores:** la deuda total es correcta, pero la diferencia de cambio de una factura en dólares queda como «pago de más», los saldos a favor no se ven, y dos pantallas pueden dar totales distintos.
- **Siguen sin cambios:** sueldos con adelantos, el mismo pago de un médico cargado dos veces sin aviso, la coma como separador de miles, la fecha según el huso del celular y la cirugía que pasa la medianoche.
- **Para el contador:** el Excel de facturas todavía no sirve directo como Libro IVA Compras (notas de crédito en positivo, sin dólares, decimales con punto), y se aceptan un IVA que no corresponde al neto y un CUIT inválido.
- **Nota propuesta: 10 sobre 15** (antes 60/100, que equivale a 9/15).

## Alcance y método

Soy la continuación de un agente que se cortó. Leí sus 13 scripts y 11 salidas, los usé como evidencia y agregué una prueba (`t11_conciliacion.js`) para lo que faltaba: conciliación de fin de mes, Excel de facturas y cierre mensual contra la cuenta corriente.

Método: cada escenario se arma con datos sintéticos («Dr. Prueba A», «Paciente Prueba 001», «Proveedor Prueba 1»), se ejecuta con las funciones y los botones reales de la app, y el resultado se compara con un valor calculado aparte dentro del script (o a mano, indicado en cada caso).

- **App sola** (se abre `public/app.html` en Chromium sin servidor y se le carga un estado sintético): `t01`, `t02`, `t03`, `t04`, `t05`, `t10`, `t11`.
- **De punta a punta contra el servidor local** (puerto 4104, bases `a2_fin`, `a2_fin_med`, `a2_fin_v`), con los botones reales: `t06`, `t07`, `t07b`, `t08`.
- **Con usuarios personales por rol** (jefa, circulante, administración, dirección de solo lectura) y la API: `t09`.

Los scripts están en `AUDITORIA/scripts/finanzas/` (ver su `README.md`) y las salidas en `AUDITORIA/evidencias/finanzas/`. No se tocó producción ni ningún sistema externo. No se modificó código de la app.

## Cobertura real

| Tema | Probado | Cómo |
|---|---|---|
| Lectura de montos (`pm`) y cantidades (`pq`) | Sí, 30 entradas y 8 idas y vueltas | `t01` |
| Costo con historia (`costoAl`), ingresos estimados, IVA guardado | Sí, 8 casos | `t02` |
| Notas de crédito y saldo por proveedor | Sí, 12 casos | `t03` |
| Cheques y e-cheq, por acreditar y por debitar | Sí, 10 casos | `t04` |
| Cierre de semanas y meses, ajustes, reabrir, desorden, duplicado, cambio de médico | Sí, 9 bloques | `t05`, `t11` g |
| Caja, tres cuentas, arqueo con diferencia, pases, cotización obligatoria | Sí, de punta a punta | `t06` |
| Facturas con IVA 21, 10,5 y 27 y percepciones; factura en dólares; pagos; anulación | Sí, de punta a punta | `t06` |
| Liquidación de plástica y oftalmología, cuenta corriente, vencidos, Fusavi, portal | Sí, de punta a punta | `t07`, `t07b` |
| Hallazgos anteriores FIN-01, 02, 07, 09, 10, 13, 17, 18, 20, 21 | Sí | `t08` |
| Quién puede cambiar datos de plata por la API | Sí, 14 operaciones | `t09` |
| IVA incoherente, CUIT, centavos, fecha futura, gasto fijo | Sí | `t10` |
| Conciliación de fin de mes, Excel de facturas | Sí, 6 casos | `t11` |

**No auditado (lo digo para que no se dé por probado):**

- El envío a Xubio de las facturas (cotización, alícuotas): lo cubre el informe de Integraciones. Solo lo menciono en la revisión cruzada.
- El PDF de liquidación como archivo: comparé los números que lo alimentan (`semDatos`, `debeDatos`), no el PDF dibujado.
- El mail de liquidación al médico.
- «Plástica de hoy: para cobrar ahora» (parte de FIN-12): no se volvió a probar.
- El tablero de Dirección y los aportes de socios (los cubre el informe de Rentabilidad).
- Datos reales de producción: no se miró ninguno. Las búsquedas recomendadas al final quedan para hacer con el dueño.
- Volumen: no probé la velocidad de los cálculos de cierre y ajustes con miles de cirugías.
- La reprueba de FIN-22 y FIN-23 fue por lectura de código, no por ejecución.

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| FIN-01 doble toque guarda dos veces | CORREGIDO | `t08`: doble clic con subida demorada 2,5 s → 1 salida y 1 pago |
| FIN-02 carácter nulo traba la cola | CORREGIDO | `t08`: el servidor responde 400 «El registro tiene un carácter inválido.» (la cola que aparta el registro la probó Integridad de datos) |
| FIN-03 factura repetida, pago de más, anular con pagos | CORREGIDO (queda FIN2-06) | `t06`: «Ya hay una factura 00001-00000001…» aun con otro formato de número; «El pago es mayor…»; «Esta factura tiene 1 pago(s)… Primero anulá esos pagos» |
| FIN-04 «Cuenta corriente» como forma de pago | CORREGIDO | La lista de formas ya no la incluye (app.html:1142); los pagos viejos con esa forma ya no cuentan como salida de caja (`t10` e), pero siguen dando la factura por pagada: revisar en producción |
| FIN-05 nombre del médico distinto en Caja | PARCIAL | `t07`: ahora avisa; al segundo toque abre otra cuenta (FIN2-14) |
| FIN-06 IVA de insumos en plástica | PENDIENTE DE DIRECTORES | Sin cambios; funcionalidad pendiente (FIN2-23) |
| FIN-07 arqueo y cargas tardías | PARCIAL | `t08`: la salida de Caja avisa; pase, sueldo y pago de médico no (FIN2-02) |
| FIN-08 e-cheq baja el banco el día de carga | CORREGIDO (quedan FIN2-04 y FIN2-18) | `t04` a, b, c, g: saldo y «por acreditar / por debitar» iguales a lo esperado |
| FIN-09 dólares sin cotización; Excel | PARCIAL | `t06`: «Falta la cotización del dólar de ese día»; el Excel ya trae Dólares y Cotización, pero al importarlo los pierde (FIN2-12) |
| FIN-10 sueldos y adelantos | SIGUE | `t08`: pendiente $ 300.000 (esperado $ 200.000); adelanto guardado pese al aviso (FIN2-10) |
| FIN-11 no hay cierre de período | PARCIAL | Hay cierre y ajustes que suman bien (`t05`), pero la cuenta y el PDF usan lo recalculado (FIN2-01) |
| FIN-12 cobros duplicados | SIGUE | `t07`: el mismo pago dos veces, «Pago registrado.» las dos (FIN2-11). «Plástica de hoy»: NO VERIFICADO |
| FIN-13 costo «rejuvenecido» y costo $ 0 | PARCIAL | La fecha del costo ya solo cambia con ingresos con precio (app.html:389); el costo $ 0 se cobra $ 0 pero queda marcado para revisar (`t08`) (FIN2-15) |
| FIN-14 sin notas de crédito ni facturas en dólares | CORREGIDO (quedan FIN2-05, 06, 07) | `t03` 12 casos con deuda total correcta; `t06` factura en dólares con detalle que suma exacto |
| FIN-15 renglón mensual de IVA y Devoto | PENDIENTE DE DIRECTORES | Funcionalidad pendiente (FIN2-23) |
| FIN-16 coma de miles | SIGUE | `t01`: «1,234.56» → 1,23456; «800,000» → 800 (FIN2-16) |
| FIN-17 fecha según huso del celular | SIGUE | `t08`: hoy = 14/12 con el aparato en otro huso (FIN2-17) |
| FIN-18 cirugía que pasa la medianoche | SIGUE | `t08`: duración nula, tiempo excedido 0 (FIN2-17) |
| FIN-19 «lo más barato primero» | PENDIENTE DE DIRECTORES | Funcionalidad pendiente (FIN2-23) |
| FIN-20 importación: dos iguales como uno | SIGUE | `t08`: 2 renglones iguales → 1 cargado (FIN2-20) |
| FIN-21 pagos del historial en Caja vieja | SIGUE | `t08`: aparece en Caja de junio de 2025, cuenta banco (FIN2-20) |
| FIN-22 sin vista de resultado (devengado) | SIGUE (pendiente) | No existe la vista (búsqueda en el código); va en FIN2-23 |
| FIN-23 Farmacia agrupa por cirujano | SIGUE | Lectura de código: `vFarm` agrupa por `m.cirujano` (FIN2-22) |

Resumen: 6 corregidos (01, 02, 03, 04, 08, 14), 5 parciales (05, 07, 09, 11, 13), 8 siguen (10, 12, 16, 17, 18, 20, 21, 23), 4 pendientes de decisión (06, 15, 19, 22).

## Lo que está bien (comprobado)

- **Liquidación de médicos, al peso:** Dr. Prueba A $ 2.677.626, Dr. Prueba B $ 196.710 y Dr. Prueba D $ 948.000, iguales a lo calculado aparte (`t07`, `coincide: true` en los tres). Incluye módulo I de plástica a $ 546.107 con IVA sobre el 50 %, salto a módulo II y III por tiempo, tiempo excedido de $ 350.000 e insumos al costo más 26 %.
- **Portal del médico:** mismo saldo y misma cantidad de renglones que Administración (`t07b`, `coincide: true`).
- **Caja y cuentas:** pesos $ 809.569,45, banco $ 3.050.000 y U$S 800, iguales a lo esperado; entradas y salidas del mes también (`t06`, `ok: true`). El arqueo con diferencia exige escribir el motivo.
- **Facturas:** los tres IVA y las percepciones se guardan por separado; el detalle que no suma el total se frena; la factura en dólares convierte neto e IVA y la suma da exacta ($ 1.485.046,65 + $ 311.855,43 = $ 1.796.902,08).
- **Notas de crédito:** en los 12 casos la deuda total por proveedor coincide con facturas − notas − pagos, salvo cuando el resultado es a favor (FIN2-06).
- **Cheques:** cuentan el día de cobro; los pendientes van aparte; un cheque anulado no cuenta; un e-cheq a 30 días para pagar varias facturas deja el banco en $ 1.198.160 y $ 130.300 por debitar, como se esperaba.
- **Cierres:** en todos los pasos se cumple «lo cerrado + ajustes absorbidos + ajustes pendientes = lo real» (`t05`, columna `cierra`). Reabrir y volver a cerrar, cerrar en desorden, anular una cirugía cerrada y cargar una tarde dan ajustes correctos. El cambio de médico da −$ 608.000 y +$ 608.000.
- **Conciliación de fin de mes:** lo esperado al último día excluye bien el e-cheq que se debita después ($ 1.199.999,45, igual a lo calculado aparte); un segundo arqueo corregido de la misma fecha reemplaza al primero (`t11` a, b, e).
- **Centavos:** 300 cargos y 300 pagos de $ 1.234,56 dejan saldo $ 0 a la vista y ningún vencido falso; el resto de coma flotante es de 0,00000000004 y no se muestra (`t10` b).
- **Permisos de plata en el servidor (con usuarios personales):** una circulante no puede cargar salidas, cobros ni cierres (403); el usuario de solo lectura no escribe; Administración no cambia el valor del módulo; la jefa no anula un movimiento de caja; el servidor pone el nombre real de quien carga aunque el registro diga otro (`t09`).

## Hallazgos actuales

Total: 23. P0: 0. P1: 3. P2: 10. P3: 10. (FIN2-23 agrupa las funcionalidades pendientes.)

### FIN2-01 — El cierre de semana o mes no congela la plata: la cuenta corriente, el PDF y el portal siguen usando lo recalculado

| Campo | Valor |
|---|---|
| Identificador | FIN2-01 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Liquidación a médicos › Cerrar semana/mes; Cuenta del médico; PDF «Lo que debe»; portal del médico |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta (pasa cada vez que se corrige una cirugía de un período cerrado) |
| Descripción | El cierre (`t:"cierre"`) guarda una foto del total por médico. Pero la cuenta corriente, el PDF de la semana, «Lo que debe», los vencidos y el portal del médico no leen esa foto: recalculan todo desde las cirugías. Entonces, si después del cierre cambia una cirugía, la deuda del médico cambia en el acto, sin aviso, aunque la liquidación cerrada diga otra cosa. El «ajuste» solo aparece en la pantalla de Liquidación. Además, los cargos manuales (ECG y otros, `mcargo`) no entran en el total cerrado, pero sí en la cuenta. Y la pantalla «¿A quién se le cobra?» deja pasar una cirugía de una semana cerrada y ya pagada a otra cuenta sin avisar que estaba cerrada. |
| Evidencia concreta | `t05_cierres.txt` A2c: cerrado $ 608.000, cuenta y PDF de esa semana $ 623.000. `t11_conciliacion.txt` g (cierre mensual): cerrado $ 608.000, cuenta corriente y «Lo que debe» $ 623.000, ajuste de $ 15.000 recién el mes siguiente. `t05` I: cerrado $ 608.000, cuenta de la semana $ 658.000 (ECG de $ 50.000 fuera del cierre). `t07_medicos.txt` cierre: tras cerrar la semana, una cirugía pagada pasó a Fusavi con el cartel «Listo: ahora se le cobra a Fusavi.»; la cuenta del médico quedó en −$ 449.170 (a favor) y el PDF de la semana cerrada bajó de $ 1.341.760 a $ 695.880. |
| Archivo y ubicación | public/app.html:1155 (`ctaLineas` recalcula con `liqCx`), 1308-1310 (`debeDatos`, `semDatos`), 1097-1108 (cierres y ajustes), 1915 (`cobrasave` sin control de cierre), 1970 (`liqcerrar`) |
| Pasos para reproducir | 1) Cargar una cirugía y cerrar la semana. 2) Cambiar el monto de insumos de esa cirugía. 3) Abrir la cuenta del médico y el PDF de esa semana. |
| Resultado esperado | Lo cerrado no cambia. La cuenta muestra lo cerrado y, aparte, un renglón «Ajuste de la semana X» con fecha del día del cambio. |
| Resultado observado | La cuenta y el PDF muestran el número nuevo como si siempre hubiera sido así. El PDF de una semana ya enviada se puede volver a bajar con otro total. |
| Impacto operativo | El médico recibe una liquidación y después ve otro número en su portal. Administración no puede explicar la diferencia sin comparar a mano. |
| Impacto económico | Sin pérdida directa, pero la deuda cambia hacia atrás. En la prueba, $ 15.000 por cirugía corregida y $ 645.880 al cambiar a quién se cobra. |
| Solución propuesta | Que la cuenta corriente y los PDF tomen, para los períodos cerrados, el total guardado en el cierre (campo `c` por cirugía) y muestren los cambios posteriores como renglones de ajuste con fecha propia. Incluir los `mcargo` en el cierre. Avisar (dos toques) al cambiar una cirugía o «a quién se cobra» de un período cerrado. |
| Complejidad (horas) | 12-16 |
| Verificación de la corrección | Repetir `t05_cierres.js` y `t11_conciliacion.js`: `cargosPDF` de la semana cerrada debe ser igual a `cerrado`, y el ajuste debe ser un renglón aparte. |
| Estado vs auditoría anterior | Sigue en parte (FIN-11): hay cierre, pero no congela la cuenta |

### FIN2-02 — Lo que se carga o se anula con fecha anterior al último arqueo no mueve el saldo; solo una pantalla avisa y el mes sigue «Conciliado»

| Campo | Valor |
|---|---|
| Identificador | FIN2-02 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › Cuentas y arqueos; Conciliación de fin de mes; Pases; Sueldos; Cuenta del médico › Registrar pago |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta (las cargas atrasadas son habituales; Administración es una sola persona) |
| Descripción | El saldo de cada cuenta es «último arqueo + lo cargado con fecha posterior». Lo que se carga tarde con fecha igual o anterior al arqueo queda afuera. La salida de Caja ahora avisa. Pero los pases entre cuentas, el pago de un médico cargado desde su cuenta y los sueldos se guardan sin aviso y no mueven el saldo. Lo mismo pasa al anular un movimiento anterior al arqueo. La «Conciliación de fin de mes» guarda la diferencia del día en que se cargó el arqueo y no se recalcula: el mes sigue «Conciliado» aunque después cambien sus movimientos. |
| Evidencia concreta | `t08_anteriores.txt` FIN07: saldo antes −$ 23.456, después −$ 23.456; debería ser −$ 53.456 (pase −20.000, pago del médico +30.000, sueldo −40.000). Carteles: «Pase guardado.», «Pago registrado.», «Sueldo guardado.». `t11_conciliacion.txt` c: pase de $ 80.000 del día 28 cargado después de conciliar: saldo igual ($ 999.999,45) y estado «Conciliado». d: se anula una salida de $ 100.000,55 del mes conciliado: lo esperado recalculado al fin de mes es $ 1.300.000 contra $ 1.199.999,45 contado, y sigue «Conciliado». |
| Archivo y ubicación | public/app.html:1676 (`avArqueo`, solo lo llaman algunas pantallas), 2260 (`ctaSaldo`), 2265 (`concMeses`), 2427-2431 (`arqueo` guarda `esperado` y `dif` fijos), 2432 (`transf` sin aviso), 1964 (`ctapago`), 2221 (`suesave`) |
| Pasos para reproducir | 1) Cargar un arqueo de caja en pesos del 10/12. 2) Cargar un pase, un sueldo y un pago de médico (desde su cuenta) con fecha 09/12. 3) Mirar el saldo. |
| Resultado esperado | Aviso en todas las pantallas que mueven cuentas. El mes conciliado pasa a «Cambió después de conciliar» con la diferencia nueva. |
| Resultado observado | Tres de cuatro pantallas guardan sin aviso; el saldo no cambia; el mes sigue «Conciliado». |
| Impacto operativo | El saldo de la app deja de coincidir con la plata real y nadie se entera hasta el próximo arqueo, donde aparece como «diferencia» sin explicación. |
| Impacto económico | En la prueba, $ 30.000 de diferencia neta en caja y $ 80.000 en banco sin aviso. En el uso real depende del volumen cargado con atraso. |
| Solución propuesta | Llamar a `avArqueo` desde pases, sueldos, pagos de médicos, pagos de facturas y anulaciones. En la conciliación, recalcular lo esperado al mostrar y marcar el mes si cambió. Mejor aún: usar la hora de carga (`ts`) del arqueo para decidir qué quedó adentro. |
| Complejidad (horas) | 6-8 |
| Verificación de la corrección | Repetir `t08_anteriores.js` (bloque FIN07): las cuatro cargas deben avisar. Repetir `t11` c y d: el estado debe cambiar. |
| Estado vs auditoría anterior | Sigue en parte (FIN-07): se corrigió solo la salida de Caja |

### FIN2-03 — Con usuarios personales, una circulante puede cambiar por fuera de la pantalla lo que se cobra y a quién; cualquier perfil puede cambiar el costo; se aceptan montos inválidos

| Campo | Valor |
|---|---|
| Identificador | FIN2-03 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Servidor (permisos y validación) sobre cirugías, ingresos de mercadería, pagos y arqueos |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto |
| Probabilidad | Baja a media (requiere usar la API directamente, pero con un usuario legítimo) |
| Descripción | Las reglas del servidor controlan por tipo de registro, no por campo. Una circulante puede crear y modificar cirugías, así que también puede cambiar el valor del módulo (`modP`), los insumos a cobrar (`fac`) y a quién se cobra (`cobra`), cosas que en pantalla son solo de Administración. Un ingreso de mercadería con precio lo puede cargar cualquier perfil y ese precio pasa a ser el costo, que define lo que se cobra (costo + 26 %). Además, con la validación en modo «registrar» (el modo por defecto), el servidor guarda un pago negativo y un arqueo con texto en lugar de número. Con la clave común nada de esto tiene restricción. |
| Evidencia concreta | `t09_permisos_plata.txt`: `circ_cambiaLoQueSeCobra: 200` y la cirugía quedó `{modP: 1, fac: 0, cobra: "Fusavi"}`. `circ2_ingresoConPrecio: 200` con precio 9.999.999. `adm_pagoNegativo: 200` (−500.000). `adm_arqueoSinContado: 200` (contado «mucho»). Sí frena: egreso, cobro y cierre cargados por circulante (403), usuario de solo lectura (403), valor de módulo por Administración (403). |
| Archivo y ubicación | permisos.js:22 y grupos de `cx` e `ing`; validar.js (modo `VALIDACION=registrar` por defecto, server.js) |
| Pasos para reproducir | Ver `AUDITORIA/scripts/finanzas/t09_permisos_plata.js` (usa usuarios personales de prueba y la API local). |
| Resultado esperado | El servidor rechaza cambios de `modP`, `fac`, `cobra` en cirugías cerradas si el usuario no es de Administración o Dirección; rechaza montos no numéricos o negativos. |
| Resultado observado | Todo se guarda con respuesta 200. Queda registrado quién lo hizo (historial con el valor anterior). |
| Impacto operativo | Un cambio así no se ve en pantalla salvo que alguien revise la cirugía. Un precio de ingreso disparatado cambia el costo de un producto para todas las cirugías siguientes. |
| Impacto económico | Potencialmente alto: bajar una cirugía de $ 598.000 a $ 1, o pasarla a Fusavi. Hay rastro para detectarlo después. |
| Solución propuesta | Reglas por campo en el servidor para `cx` (campos de plata solo `admin`/`dir` una vez cerrada). Pasar la validación a `rechazar` para montos. Tope de variación de precio en ingresos (por ejemplo, pedir confirmación de Administración si cambia más de 50 %). |
| Complejidad (horas) | 8-12 |
| Verificación de la corrección | Repetir `t09_permisos_plata.js`: las cuatro operaciones deben dar 403 o 400. |
| Estado vs auditoría anterior | Nuevo (la auditoría anterior lo señaló como falta general de permisos, C-01) |

### FIN2-04 — Un cheque o e-cheq cuya fecha de cobro es anterior al último arqueo no baja el banco y no avisa; y hay un aviso que dice lo contrario de lo que pasa

| Campo | Valor |
|---|---|
| Identificador | FIN2-04 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › cheques y e-cheq; arqueos |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Los cheques cuentan en la fecha de cobro (correcto). Pero el aviso de arqueo compara la fecha de carga, no la de cobro. Caso 1: se carga un cheque con fecha de carga posterior al arqueo y fecha de cobro anterior: no avisa y el débito queda fuera del saldo. Caso 2: se carga un e-cheq con fecha de carga anterior al arqueo y cobro futuro: avisa que «no cambia el saldo», y sí lo va a cambiar el día del cobro. |
| Evidencia concreta | `t04_cheques.txt` d: `avisoAntesDeGuardar=false`, saldo de la app $ 950.000; el banco real tendría $ 880.000 (débito de $ 70.000). e: `avisoAntesDeGuardar=true` y el cheque queda «por debitar» $ 30.000. |
| Archivo y ubicación | public/app.html:1676-1677 (`avArqueo` usa `m.fecha`), 2255-2261 (`ctaMovs` usa la fecha de cobro) |
| Pasos para reproducir | Ver `t04_cheques.js`, casos d y e. |
| Resultado esperado | El aviso usa la misma fecha que el saldo (la de cobro). |
| Resultado observado | Aviso ausente en un caso y falso en el otro. |
| Impacto operativo | Diferencias en el arqueo del banco difíciles de rastrear. |
| Impacto económico | En la prueba, $ 70.000 de más en el saldo del banco. |
| Solución propuesta | En `avArqueo`, usar la fecha de cobro del cheque cuando exista. |
| Complejidad (horas) | 2 |
| Verificación de la corrección | Repetir `t04_cheques.js`: d debe avisar; e no. |
| Estado vs auditoría anterior | Nuevo (función nueva de cheques por acreditar) |

### FIN2-05 — Facturas en dólares: el pago no admite moneda ni cotización, y la diferencia de cambio queda como «pago de más» que baja la deuda con el proveedor

| Campo | Valor |
|---|---|
| Identificador | FIN2-05 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Facturas › Registrar pago; Saldo con cada proveedor |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta (con el dólar en movimiento, toda factura en dólares pagada otro día) |
| Descripción | La factura en dólares se guarda en pesos a la cotización del día (correcto, y el detalle de IVA convertido suma exacto). Al pagarla, la pantalla solo acepta pesos. Si el dólar subió, el pago supera el total guardado. La app pide confirmar, y la diferencia queda como saldo negativo de esa factura. En «Saldo con cada proveedor» ese negativo se resta de las otras facturas. Una nota de crédito en dólares a otra cotización tiene el mismo problema. |
| Evidencia concreta | `t06_caja.txt` B2: factura U$S 1.234,56 a 1.455,50 = $ 1.796.902,08; pago a 1.500 = $ 1.851.840; `saldoF2: −54.937,92`; «Saldo con el proveedor» $ 75.362,08 cuando la otra factura pendiente es de $ 130.300. `campos de pago en dólares o cotización del pago: false`. `t03_nc.txt` caso 10: factura U$S 100 a 1.000 y NC U$S 10 a 1.500: la app deja $ 85.000; en dólares quedan U$S 90. |
| Archivo y ubicación | public/app.html:2052-2056 (`pagosave`), 809 (`facPagado`), 930 (saldo por proveedor), 601 (`provPend`) |
| Pasos para reproducir | 1) Cargar una factura en dólares. 2) Pagarla otro día con el dólar más alto. 3) Mirar «Saldo con cada proveedor». |
| Resultado esperado | El pago se registra en dólares con su cotización; la factura queda saldada; la diferencia de cambio va a un renglón propio (decisión del contador: cuenta de diferencia de cambio). |
| Resultado observado | La diferencia de cambio reduce la deuda que se muestra con el proveedor. |
| Impacto operativo | Dos pantallas muestran deudas distintas con el mismo proveedor. |
| Impacto económico | En la prueba, deuda subestimada en $ 54.937,92 por una sola factura. |
| Solución propuesta | Pago con moneda y cotización cuando la factura tiene `usd`; saldo de la factura en dólares; diferencia de cambio como concepto aparte. Criterio contable: decisión del contador. |
| Complejidad (horas) | 8-10 |
| Verificación de la corrección | Repetir `t06_caja.js` bloque B2: saldo de la factura 0 y saldo del proveedor $ 130.300. |
| Estado vs auditoría anterior | Nuevo (las facturas en dólares son función nueva; FIN-14 pedía tenerlas) |

### FIN2-06 — Saldos a favor con proveedores que no se ven, y dos pantallas que dan totales distintos

| Campo | Valor |
|---|---|
| Identificador | FIN2-06 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Facturas › Pagar facturas; Saldo con cada proveedor |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | «Pagar facturas» suma solo las facturas con saldo positivo. «Saldo con cada proveedor» resta también los pagos de más. Ninguna de las dos muestra un saldo a favor: una nota de crédito mayor que la deuda, o de un proveedor sin facturas pendientes, queda en $ 0 a la vista. |
| Evidencia concreta | `t03_nc.txt` caso 9: «Pagar facturas» $ 80.000; «Saldo con cada proveedor» $ 30.000. Caso 2: NC de $ 150.000 sobre deuda de $ 100.000: ambas pantallas $ 0; real: $ 50.000 a favor. Caso 8: NC de $ 30.000 de la empresa B sin facturas: no aparece en ninguna parte. (Caso 2b: cuando llega otra factura, la app sí aplica el sobrante: correcto.) |
| Archivo y ubicación | public/app.html:601 (`provPend`), 803-809 (`ncAplicadas`, `facPagado`), 930 |
| Pasos para reproducir | Ver `t03_nc.js`, casos 2, 8 y 9. |
| Resultado esperado | Un solo número por proveedor, igual en todas las pantallas, que puede ser negativo («a favor $ 50.000»). |
| Resultado observado | Totales distintos y saldo a favor invisible. |
| Impacto operativo | Se puede pagar una factura nueva sin recordar que había crédito pendiente con otro proveedor del mismo grupo, o no reclamar un saldo a favor. |
| Impacto económico | En la prueba, $ 50.000 y $ 30.000 a favor que no se ven. |
| Solución propuesta | Calcular el saldo por proveedor como facturas − notas de crédito − pagos, mostrar los negativos como «a favor» y usar la misma función en las dos pantallas. |
| Complejidad (horas) | 4-6 |
| Verificación de la corrección | Repetir `t03_nc.js`: `saldoConCadaProveedor` debe ser igual a `deudaRealAparte` en los 12 casos. |
| Estado vs auditoría anterior | Sigue en parte (FIN-03: pagos de más) y nuevo (notas de crédito) |

### FIN2-07 — Notas de crédito sin factura asociada, y Excel de facturas que no sirve directo como Libro IVA Compras

| Campo | Valor |
|---|---|
| Identificador | FIN2-07 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Facturas › Nota de crédito; «Bajar facturas a Excel» |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | La nota de crédito no guarda a qué factura corresponde. Se aplica sola a la factura más vieja con saldo del proveedor. Si esa factura se anula, la nota pasa a otra. Con dos facturas de la misma fecha, depende del orden de carga. El total de deuda es correcto en todos los casos; lo que cambia es qué factura figura como pagada. En el Excel de facturas, la nota de crédito va con importes positivos, la columna «Pagado» de la factura incluye la nota, no hay columnas de dólares ni cotización, y los decimales salen con punto (Excel en español los puede leer como texto). |
| Evidencia concreta | `t03_nc.txt` casos 4, 7a y 7b (7a: F1 70.000 y F2 50.000; 7b: F2 20.000 y F1 100.000; mismo total $ 120.000). `t11_conciliacion.txt` f: suma de la columna Total $ 1.987.202,58 contra compras netas $ 1.927.202,58; suma de «IVA 21 %» $ 338.062,04 contra $ 327.648,82 neto de la nota; texto crudo `1796902.08`; `hayColumnaDolares: false`. |
| Archivo y ubicación | public/app.html:803 (`ncAplicadas`), 2013-2016 (`faccsv`) |
| Pasos para reproducir | Ver `t03_nc.js` y `t11_conciliacion.js` bloque f. |
| Resultado esperado | Nota de crédito con factura de origen (opcional), importes en negativo en el Excel, columnas de moneda y cotización, decimales con coma. |
| Resultado observado | Lo descripto arriba. |
| Impacto operativo | El contador tiene que corregir a mano el signo de las notas de crédito antes de usar el Excel. |
| Impacto económico | Si se suma la columna tal cual, el crédito fiscal de IVA queda sobrestimado (en la prueba, $ 10.413,22). |
| Solución propuesta | Agregar «factura asociada» a la nota de crédito; exportar notas en negativo; agregar dólares y cotización; escribir decimales con coma. El formato exacto del Libro IVA Compras es decisión del contador. |
| Complejidad (horas) | 5-7 |
| Verificación de la corrección | Repetir `t11` f: la suma de la columna Total debe dar $ 1.927.202,58. |
| Estado vs auditoría anterior | Nuevo |

### FIN2-08 — La factura acepta un detalle de IVA incoherente y un CUIT inválido

| Campo | Valor |
|---|---|
| Identificador | FIN2-08 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Facturas › Cargar factura (detalle de impuestos) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (error de tipeo al copiar la factura) |
| Descripción | La app controla que el detalle sume el total (bien: lo frena). No controla que cada IVA corresponda a su neto, ni que el CUIT tenga el dígito verificador correcto, aunque la función para verificarlo existe. |
| Evidencia concreta | `t10_varios.txt` a: neto 21 % $ 100.000 con IVA 21 % de $ 5.000: «Factura guardada.». a2: CUIT 30-11111111-1 (`cuitOk: false`): «Factura guardada.». En cambio `t06_caja.txt`: «El detalle de impuestos suma $ 72.600 y el total es $ 80.000. Revisalo.» (frena). |
| Archivo y ubicación | public/app.html:2035 (`facsave`), 875 (`cuitOk`) |
| Pasos para reproducir | Cargar una factura A con neto 100.000, IVA 21 % 5.000 y total 105.000. |
| Resultado esperado | Aviso: «El IVA 21 % debería ser $ 21.000» (con tolerancia de centavos) y «El CUIT no es válido». |
| Resultado observado | Se guarda sin aviso. |
| Impacto operativo | Errores de carga que llegan al contador y a Xubio. |
| Impacto económico | Crédito fiscal mal informado; riesgo ante ARCA. Decisión del contador sobre la tolerancia. |
| Solución propuesta | Control IVA = neto × alícuota (± $ 1) con confirmación de dos toques; validar CUIT con `cuitOk`. |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | Repetir `t10_varios.js` a y a2: deben pedir confirmación. |
| Estado vs auditoría anterior | Nuevo (el detalle de impuestos es función nueva) |

### FIN2-09 — Dos cierres de la misma semana duplican el ajuste

| Campo | Valor |
|---|---|
| Identificador | FIN2-09 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Liquidación a médicos › Cerrar |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja (dos personas a la vez, o un cierre hecho sin conexión) |
| Descripción | La pantalla no deja cerrar dos veces, pero el servidor sí acepta dos cierres del mismo período. Si existen dos, cada uno genera su ajuste y el médico ve el doble. |
| Evidencia concreta | `t05_cierres.txt` C: `cierresVivos: 2`, ajustes `+15.000` y `+15.000` (esperado: una sola vez). `t09_permisos_plata.txt` `adm_cierreDuplicado: [200, 200]`. |
| Archivo y ubicación | public/app.html:1103-1108 (`ajustesCalc` recorre todos los cierres), 1970; servidor sin unicidad para `cierre` |
| Pasos para reproducir | Ver `t05_cierres.js` bloque C. |
| Resultado esperado | Un solo cierre vivo por período (el servidor rechaza el segundo) o el cálculo usa solo el último. |
| Resultado observado | Ajuste duplicado. |
| Impacto operativo | Liquidación siguiente con un ajuste de más. |
| Impacto económico | En la prueba, $ 15.000 de más. |
| Solución propuesta | Id fijo para el cierre (`cierre-sem-2026-11-16`) con operación `create`, que el servidor ya rechaza si existe; y en `ajustesCalc` usar `cierreDe`. |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | Repetir `t05` C: un solo ajuste. |
| Estado vs auditoría anterior | Nuevo |

### FIN2-10 — Sueldos: el descuento de adelanto se pierde si el sueldo va solo en sobre, y un adelanto se guarda aunque el aviso diga que no corresponde

| Campo | Valor |
|---|---|
| Identificador | FIN2-10 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › Sueldos y adelantos |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Sin cambios desde la auditoría anterior. |
| Evidencia concreta | `t08_anteriores.txt` FIN10: adelanto de $ 300.000 en 3 cuotas; sueldo solo en sobre con descuento de $ 100.000: `descAdel: 0`, pendiente $ 300.000 (esperado $ 200.000). Adelanto con parte en sobre: aviso «El adelanto va sin sobre.» y aun así quedó guardado un adelanto de $ 100.000. |
| Archivo y ubicación | public/app.html:2221 (`suesave`), 2178 (`adelDe`) |
| Pasos para reproducir | Ver `t08_anteriores.js` bloque FIN10. |
| Resultado esperado | El descuento baja el adelanto pendiente; si hay aviso, no se guarda. |
| Resultado observado | Pendiente sin descontar; adelanto guardado. |
| Impacto operativo | El adelanto se le vuelve a descontar al empleado, o queda como deuda que no existe. |
| Impacto económico | En la prueba, $ 100.000 por empleado y por mes. |
| Solución propuesta | Guardar `descAdel` en cualquiera de las partes; cortar el guardado cuando hay aviso. |
| Complejidad (horas) | 3 |
| Verificación de la corrección | Repetir el bloque FIN10: pendiente $ 200.000. |
| Estado vs auditoría anterior | Sigue (FIN-10) |

### FIN2-11 — El mismo pago de un médico se puede cargar dos veces sin aviso

| Campo | Valor |
|---|---|
| Identificador | FIN2-11 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Cuenta del médico › Registrar pago; Caja › Entrada de médico |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | El doble toque está bloqueado (corregido). Pero cargar a propósito dos veces el mismo pago (mismo médico, fecha, monto y forma), o una vez en Caja y otra en la cuenta, no da ningún aviso. Las facturas de proveedor sí tienen ese control. |
| Evidencia concreta | `t07_medicos.txt`: «pago 500.000: Pago registrado.» y «MISMO pago otra vez (duplicado): Pago registrado.». La cuenta quedó con los dos. |
| Archivo y ubicación | public/app.html:1964 (`ctapago`), 2456 (`cajaing`) |
| Pasos para reproducir | Cargar dos veces el mismo pago en la cuenta de un médico. |
| Resultado esperado | Aviso de dos toques: «Ya hay un pago igual de este médico ese día». |
| Resultado observado | Se guarda sin aviso. |
| Impacto operativo | La deuda del médico queda más baja que la real y la caja más alta. |
| Impacto económico | En la prueba, $ 500.000. |
| Solución propuesta | Mismo control `dosVeces` que usan las facturas. |
| Complejidad (horas) | 2 |
| Verificación de la corrección | Repetir `t07_medicos.js`: el segundo pago debe pedir confirmación. |
| Estado vs auditoría anterior | Sigue (FIN-12) |

### FIN2-12 — El Excel de Caja pierde centavos, suma lo anulado y, si se vuelve a importar, duplica todo y pasa los dólares a pesos

| Campo | Valor |
|---|---|
| Identificador | FIN2-12 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › Bajar a Excel; Caja › Importar |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja a media |
| Descripción | El Excel del mes redondea a pesos enteros. Incluye los anulados (con una columna «Anulado»), así que sumar la columna no da lo de la pantalla. Si ese mismo archivo se importa, la app no reconoce los movimientos como ya cargados, toma el anulado como salida válida y carga el cobro en dólares como pesos. |
| Evidencia concreta | `t08_anteriores.txt` Excel: en pantalla salidas $ 85.430,55; suma de la columna Pesos de las salidas $ 135.431. Fila exportada «85431». Al reimportar: los tres renglones con `dup: false` y `errs: []`; el cobro de U$S 100 queda `monto: 145050, usd: 0, cuenta: ARS`. |
| Archivo y ubicación | public/app.html:2474-2476 (`cajacsv`, `Math.round`), 2355 (`impParse`), 2413 (`impok`) |
| Pasos para reproducir | Ver `t08_anteriores.js` bloque Excel. |
| Resultado esperado | Centavos con coma; anulados fuera del total o con monto 0; al importar, reconocer lo ya cargado y respetar la moneda. |
| Resultado observado | Lo descripto. |
| Impacto operativo | El Excel no coincide con la pantalla; riesgo de duplicar un mes entero si alguien importa un archivo exportado. |
| Impacto económico | En la prueba, $ 50.000,45 de diferencia entre pantalla y Excel. |
| Solución propuesta | Exportar con dos decimales y coma; separar anulados; en la importación, leer «Dólares» y «Cotización», saltear filas con «Anulado» y comparar contra lo existente con tolerancia de $ 1. |
| Complejidad (horas) | 4-5 |
| Verificación de la corrección | Repetir el bloque Excel: suma de la columna = pantalla; `dup: true` al reimportar. |
| Estado vs auditoría anterior | Sigue en parte (FIN-09: el Excel ahora tiene Dólares y Cotización, pero la importación no los lee) |

### FIN2-13 — Ajustes que confunden: el mismo ajuste sale en la liquidación semanal y en la mensual, y unir dos nombres genera ajustes por todo lo cerrado

| Campo | Valor |
|---|---|
| Identificador | FIN2-13 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Liquidación a médicos › ajustes |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | Si se cierran la semana y el mes, un cambio posterior aparece como ajuste en las dos series. Si después del cierre se unen dos nombres del mismo médico (alias), aparecen un ajuste negativo y otro positivo por todo lo cerrado. Un ajuste pendiente se muestra a la vez en todas las semanas abiertas posteriores (se absorbe en la primera que se cierre). Los ajustes menores a $ 0,50 se ignoran. En todos los casos la suma cierra: lo cerrado + ajustes = lo real. |
| Evidencia concreta | `t05_cierres.txt` D: +15.000 en la próxima semana y +15.000 en el próximo mes. E2: −608.000 a «Dr. Prueba A» y +608.000 a «Prueba A». A2b: el mismo +15.000 en tres semanas abiertas. H: cambio de $ 0,49 sin ajuste. Columna `cierra: true` en los pasos A1 a G (salvo B1, que es el estado intermedio con la semana reabierta). |
| Archivo y ubicación | public/app.html:1103-1108 |
| Pasos para reproducir | Ver `t05_cierres.js` bloques D y E2. |
| Resultado esperado | Definir una sola serie de cierre por médico (semanal o mensual) y aplicar los alias antes de comparar. |
| Resultado observado | Lo descripto. |
| Impacto operativo | Liquidaciones con renglones de ajuste que se anulan entre sí y hay que explicar. |
| Impacto económico | Ninguno si se usa una sola serie; cobro doble del ajuste si alguien suma las dos. |
| Solución propuesta | Guardar en la ficha del médico si liquida por semana o por mes; resolver alias al comparar cierres; mostrar el ajuste solo en la primera liquidación abierta. |
| Complejidad (horas) | 4-6 |
| Verificación de la corrección | Repetir `t05` D y E2. |
| Estado vs auditoría anterior | Nuevo |

### FIN2-14 — Cobro en Caja con el nombre del médico escrito distinto: ahora avisa, pero al segundo toque abre otra cuenta

| Campo | Valor |
|---|---|
| Identificador | FIN2-14 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › Entrada de médico |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | Mejoró: la app detecta el nombre parecido y pide confirmar. Si se confirma, se crea una cuenta nueva con saldo a favor y la deuda real sigue vencida. |
| Evidencia concreta | `t07_medicos.txt`: «“dr prueba b” no tiene cuenta y se parece a Dr. Prueba A o Dr. Prueba B. Si es otro médico, tocá Guardar de nuevo.»; al segundo toque «Entrada guardada.» y `cuentaMinuscula: −100.000`. |
| Archivo y ubicación | public/app.html:2456 (`cajaing`) |
| Pasos para reproducir | Cargar en Caja un cobro a «dr prueba b» y tocar Guardar dos veces. |
| Resultado esperado | Cuando la única diferencia son mayúsculas o acentos, usar la cuenta existente sin preguntar. |
| Resultado observado | Cuenta nueva «dr prueba b». |
| Impacto operativo | Hay que unir las cuentas después (existe la función de alias). |
| Impacto económico | En la prueba, $ 100.000 mal imputados hasta que se unan. |
| Solución propuesta | Igualar por nombre normalizado (sin mayúsculas ni acentos) antes de ofrecer cuenta nueva. |
| Complejidad (horas) | 1-2 |
| Verificación de la corrección | Repetir `t07`: no debe existir la cuenta en minúscula. |
| Estado vs auditoría anterior | Sigue en parte (FIN-05) |

### FIN2-15 — Costos de insumos: detalles que mueven el costo sin que nadie lo decida

| Campo | Valor |
|---|---|
| Identificador | FIN2-15 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Farmacia › Ingresos con precio; costo con historia (`costoAl`); órdenes de compra |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | La historia de costos funciona: cada ingreso con precio deja fecha y costo, los ingresos «estimados» no lo cambian, y el IVA queda guardado en cada ingreso nuevo. Quedan cinco detalles. (1) La fecha del costo se toma en hora UTC: un ingreso cargado a las 21:30 queda con fecha del día siguiente. (2) Los ingresos viejos, sin IVA guardado, cambian de costo si hoy se cambia el IVA del producto. (3) En un ingreso por orden de compra el precio se toma sin IVA: si se carga con IVA por error, el costo queda 21 % arriba, sin tope ni aviso. (4) El costo es el del último ingreso, no un promedio (decisión del contador). (5) Un producto con costo $ 0 se cobra $ 0; queda marcado «para revisar», pero no frena. Además, el total «con IVA» de una orden de compra vieja usa el IVA de hoy. |
| Evidencia concreta | `t02_costos.txt`: A `al1015: 1000`, `al1201: 1500`, estimado ignorado (correcto). D: ingreso del 10/12 a las 21:30: `prF: 2026-12-11`, `costoAl_10dic: 418,5`. C: costo 1.000 pasa a 1.095,02 al cambiar el IVA. F: costo 1.210 en lugar de 1.000; cobro 1.524,60. E: costo de la app 2.000; promedio ponderado 1.009,90. `t08_anteriores.txt` FIN13: costo 0, cobro 0, `marcaRevisar: true`. `t10_varios.txt` f: orden de $ 12.100 pasa a $ 11.050. |
| Archivo y ubicación | public/app.html:389 (cálculo de `pr`, `prF`, `prH`), 255 (`costoAl`), 771 (`ocTotal`) |
| Pasos para reproducir | Ver `t02_costos.js`. |
| Resultado esperado | Fecha local; IVA congelado también en los registros viejos (migración de datos); aviso si el precio nuevo difiere mucho del anterior. |
| Resultado observado | Lo descripto. |
| Impacto operativo | Reportes de costo por fecha con un día de corrimiento; costos que cambian hacia atrás. |
| Impacto económico | Con inflación alta, «último precio» sube lo cobrado apenas entra una compra cara aunque quede stock barato: a favor de la clínica, pero es una decisión. |
| Solución propuesta | Usar la fecha local del ingreso; grabar el IVA vigente en los ingresos viejos (una sola vez, con respaldo); aviso de variación mayor al 30 %; guardar el IVA en cada renglón de la orden. |
| Complejidad (horas) | 5-6 |
| Verificación de la corrección | Repetir `t02_costos.js`: D con `prF: 2026-12-10`; C sin cambio. |
| Estado vs auditoría anterior | Sigue en parte (FIN-13) y nuevo |

### FIN2-16 — Lectura de montos: la coma como separador de miles da un monto mil veces menor

| Campo | Valor |
|---|---|
| Identificador | FIN2-16 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Todos los campos de plata (`pm`) y de cantidad (`pq`) |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Baja (formato no argentino; la lectura «Se guarda: $ …» bajo el campo lo deja ver) |
| Descripción | El formato argentino se lee bien en todos los casos probados. El formato con coma de miles (típico de un resumen bancario en inglés o de un copiar y pegar) se lee mal. Un número con tres decimales escrito con punto se toma como miles. |
| Evidencia concreta | `t01_pm.txt`: «85.430» → 85430; «1.234.567,89» → 1234567,89; « $ 150.000,50 » → 150000,5 (correctos). «1,234.56» → 1,23456; «800,000» → 800; «0.500» → 500; ida y vuelta `0.125` → 125. Rechaza (bien): «1.200.50», «1e3», «1'000». |
| Archivo y ubicación | public/app.html:1658-1661 (`pm`), 1664 (`pq`) |
| Pasos para reproducir | Escribir «800,000» en un monto. |
| Resultado esperado | «No se entiende el número» cuando hay coma seguida de exactamente tres cifras y ningún punto, o pedir confirmación. |
| Resultado observado | Se guarda $ 800. |
| Impacto operativo | Un monto pegado desde otro sistema queda mil veces menor. |
| Impacto económico | Depende del monto; el aviso de «monto chico» (`okChico`) lo ataja en algunos campos. |
| Solución propuesta | Tratar «d,ddd» y «d,ddd.dd» como ambiguos y pedir confirmación. |
| Complejidad (horas) | 1-2 |
| Verificación de la corrección | Repetir `t01_pm.js`. |
| Estado vs auditoría anterior | Sigue (FIN-16) |

### FIN2-17 — La fecha de carga depende del huso horario del aparato, y una cirugía que pasa la medianoche no cobra tiempo excedido

| Campo | Valor |
|---|---|
| Identificador | FIN2-17 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Fechas por defecto; liquidación de plástica |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | Sin cambios. La fecha «de hoy» sale del reloj del celular. Una cirugía de 23:00 a 01:30 queda «sin horario» y no calcula tiempo excedido. |
| Evidencia concreta | `t08_anteriores.txt` FIN17: con el aparato en otro huso, hoy = 2026-12-14 cuando en Buenos Aires era 13/12 a las 21:38. FIN18: `dur_23a01: null`, `tiempoExcedido: 0`, alerta «sin horario». |
| Archivo y ubicación | public/app.html:286 (`today`), 1068 (`cxDur`) |
| Pasos para reproducir | Ver `t08_anteriores.js`. |
| Resultado esperado | Fecha siempre en hora de Buenos Aires; duración que cruza la medianoche. |
| Resultado observado | Lo descripto. |
| Impacto operativo | Movimientos con fecha corrida si un aparato tiene mal el huso; cirugías nocturnas sin tiempo excedido. |
| Impacto económico | $ 350.000 por hora no cobrada en una cirugía que cruce la medianoche (caso raro). |
| Solución propuesta | `today()` con `timeZone: America/Argentina/Buenos_Aires`; si fin < inicio, sumar 24 horas. |
| Complejidad (horas) | 2 |
| Verificación de la corrección | Repetir FIN17 y FIN18. |
| Estado vs auditoría anterior | Sigue (FIN-17 y FIN-18) |

### FIN2-18 — Cheques: tres detalles de criterio (mes de la salida, cheques de terceros en mano, fechas futuras)

| Campo | Valor |
|---|---|
| Identificador | FIN2-18 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › cheques, «Movimientos del mes» |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | (1) Un e-cheq cargado este mes que se debita el mes que viene figura como salida de este mes en «Movimientos del mes», mientras el saldo del banco lo cuenta el mes que viene. Las dos cosas son defendibles, pero el mes no cierra contra el saldo. (2) Un cheque de tercero recibido se acredita solo en el banco el día de cobro, aunque nadie lo haya depositado: no hay «cheques en cartera» ni endoso. (3) Un movimiento común con fecha futura por error de tipeo queda «por debitar», mezclado con los cheques. |
| Evidencia concreta | `t04_cheques.txt` h: `salioEsteMesSegunCaja: 300.000`, `salioMesQueVieneSegunCaja: 0`, `porDebitar: 300.000`. i: saldo del banco $ 1.100.000 con el cheque de $ 100.000. `t10_varios.txt` d: transferencia con fecha 2027: `porDebitar: 50.000`. |
| Archivo y ubicación | public/app.html:2086 (`cajaMes`), 2248-2256 (`ctaDe`, `ctaMovs`) |
| Pasos para reproducir | Ver `t04_cheques.js` h, i y `t10_varios.js` d. |
| Resultado esperado | Criterio único, escrito en pantalla, definido con el contador. |
| Resultado observado | Lo descripto. |
| Impacto operativo | El resumen del mes no coincide con la variación del saldo cuando hay cheques diferidos. |
| Impacto económico | Ninguno directo. |
| Solución propuesta | Mostrar en «Movimientos del mes» el total «cheques emitidos que se debitan después»; agregar «depositado el…» a los cheques recibidos; avisar las fechas futuras en movimientos que no son cheques. Decisión del contador. |
| Complejidad (horas) | 4-6 |
| Verificación de la corrección | Revisión con el contador y repetir `t04`. |
| Estado vs auditoría anterior | Nuevo (FIN-08 quedó corregido en lo principal) |

### FIN2-19 — Pagos con forma «Otro» y cobros en dólares por transferencia: figuran en una cuenta que no es

| Campo | Valor |
|---|---|
| Identificador | FIN2-19 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › cuentas |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | Un pago con forma «Otro» da la factura por pagada y figura como salida del mes, pero no baja ninguna cuenta. Un cobro en dólares por transferencia va a la caja de dólares en efectivo. |
| Evidencia concreta | `t03_nc.txt` caso 12: `movimientosEnCuentas: 0` y «Pago a proveedor de farmacia $ 100.000» en las salidas del mes. `t10_varios.txt` c: `USD`. |
| Archivo y ubicación | public/app.html:2248 (`ctaDe`) |
| Pasos para reproducir | Pagar una factura con forma «Otro». |
| Resultado esperado | Pedir la cuenta de la que salió la plata, o no contar el pago como salida de caja. |
| Resultado observado | Salida del mes sin cuenta. |
| Impacto operativo | El arqueo siguiente muestra una diferencia. |
| Impacto económico | El del monto pagado. |
| Solución propuesta | Hacer obligatoria la cuenta cuando la forma es «Otro»; permitir elegir cuenta en cobros en dólares. |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | Repetir `t03` caso 12. |
| Estado vs auditoría anterior | Nuevo |

### FIN2-20 — Importaciones: dos movimientos iguales del mismo día se cargan como uno, y los pagos del historial aparecen en la Caja de meses viejos

| Campo | Valor |
|---|---|
| Identificador | FIN2-20 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Caja › Importar; historial de médicos |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | Sin cambios desde la auditoría anterior. |
| Evidencia concreta | `t08_anteriores.txt`: `dosCafesIgualesCargados: 1` (el archivo tenía 2). FIN21: el pago de historial del 10/06/2025 aparece en la Caja de junio de 2025 y con cuenta `GAL`. |
| Archivo y ubicación | public/app.html:2355 y 2413 (importación), 2086 (`cajaMes`), 2248 (`ctaDe`) |
| Pasos para reproducir | Ver `t08_anteriores.js`. |
| Resultado esperado | Cargar los dos renglones (o preguntar); excluir de Caja y de cuentas los pagos con `origen` de planilla histórica. |
| Resultado observado | Lo descripto. |
| Impacto operativo | Falta un movimiento; meses viejos con entradas que nunca pasaron por la Caja de la app. |
| Impacto económico | Bajo. |
| Solución propuesta | Contar repeticiones dentro del mismo archivo; filtrar por `origen` en Caja y cuentas. |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | Repetir los bloques Excel y FIN21. |
| Estado vs auditoría anterior | Sigue (FIN-20 y FIN-21) |

### FIN2-21 — El valor de la hora de tiempo excedido no queda guardado en cada cirugía

| Campo | Valor |
|---|---|
| Identificador | FIN2-21 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Liquidación de plástica |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Media (con inflación, el valor se va a actualizar) |
| Descripción | El valor del módulo y el porcentaje de IVA quedan guardados en cada cirugía (bien). El valor del tiempo excedido ($ 350.000 por hora) es un número fijo del programa. El día que se actualice, todas las cirugías anteriores con tiempo excedido se recalculan con el valor nuevo, incluidas las de semanas cerradas (que mostrarán ajustes). |
| Evidencia concreta | `t10_varios.txt` g: «no: constante T_EXC=350000». |
| Archivo y ubicación | public/app.html:1056, 1069 (`liqCx`) |
| Pasos para reproducir | Lectura de código y `t10_varios.js` g. |
| Resultado esperado | Guardar el valor de la hora en la cirugía al cargarla, igual que `modP`. |
| Resultado observado | Constante global. |
| Impacto operativo | Deudas pasadas que cambian el día de la actualización. |
| Impacto económico | La diferencia de valor por cada hora excedida ya liquidada. |
| Solución propuesta | Guardar `tExcP` en la cirugía y pasar el valor a un parámetro con historia. |
| Complejidad (horas) | 3 |
| Verificación de la corrección | Cambiar el parámetro en pruebas y comprobar que las cirugías viejas no cambian. |
| Estado vs auditoría anterior | Nuevo |

### FIN2-22 — «Farmacia: consumo y cobro» agrupa por cirujano y no por la cuenta a la que se cobra

| Campo | Valor |
|---|---|
| Identificador | FIN2-22 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | Más › Farmacia: consumo y cobro |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | Sin cambios (lectura de código). Una cirugía que se cobra a Fusavi o a otro médico sigue sumando en el cirujano. |
| Evidencia concreta | `vFarm` agrupa con `g[m.cirujano]` (no usa `pagaDe`). |
| Archivo y ubicación | public/app.html:1377-1379 (`vFarm`) |
| Pasos para reproducir | Cambiar «a quién se cobra» de una cirugía y abrir el reporte. |
| Resultado esperado | Agrupar por la cuenta que paga, o aclararlo en el título. |
| Resultado observado | Agrupa por cirujano. |
| Impacto operativo | El «se cobra aparte» por médico no coincide con su cuenta. |
| Impacto económico | Ninguno (es un reporte). |
| Solución propuesta | Usar `pagaDe(m)` o agregar un selector. |
| Complejidad (horas) | 1 |
| Verificación de la corrección | Revisar el reporte con una cirugía reasignada. |
| Estado vs auditoría anterior | Sigue (FIN-23) |

### FIN2-23 — Definiciones pendientes de directores y contador (no son errores de la app)

| Campo | Valor |
|---|---|
| Identificador | FIN2-23 |
| Agente | 4 · Auditor contable y financiero |
| Módulo | IVA de plástica; renglón mensual de IVA y Devoto; orden de inclusión en el módulo; resultado mensual |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 medio |
| Probabilidad | — |
| Descripción | Siguen pendientes de decisión: IVA de insumos y tiempo excedido en plástica (FIN-06), renglón mensual de IVA de Devoto y socios (FIN-15), regla «lo más barato primero» (FIN-19). Tampoco hay una vista de resultado por devengado (FIN-22): Caja es flujo de fondos. |
| Evidencia concreta | No hay cambios de código en estos puntos. La nota de «Farmacia: consumo y cobro» dice: «en plástica y oculoplástica, provisorio hasta definirlo con los directores». |
| Archivo y ubicación | public/app.html:1389 (nota), 1069 (`liqCx`) |
| Pasos para reproducir | — |
| Resultado esperado | Decisión tomada y cargada como parámetro. |
| Resultado observado | Pendiente. |
| Impacto operativo | Mientras tanto, el renglón de IVA de Devoto se carga a mano. |
| Impacto económico | El calculado en la auditoría anterior (por ejemplo, $ 125.580 por módulo de Devoto si no se carga a mano). |
| Solución propuesta | Reunión de directores con el contador; después, implementar. |
| Complejidad (horas) | Según la decisión |
| Verificación de la corrección | Pruebas nuevas con los valores acordados. |
| Estado vs auditoría anterior | Sigue (FIN-06, FIN-15, FIN-19, FIN-22): funcionalidad pendiente |

## Nota propuesta para la dimensión «lógica contable y financiera»: **10 / 15**

- **A favor:** las fórmulas centrales dan exactas contra un cálculo independiente (liquidación, IVA parcial, salto de módulo, costo más 26 %, tres cuentas, factura en dólares, notas de crédito, cheques por fecha de cobro). El doble guardado, la factura repetida, el pago de más, la anulación con pagos y la cotización faltante ahora tienen control. Existen el cierre de períodos, la conciliación y el costo con historia, y sus sumas cierran. Con usuarios personales, el servidor frena a quien no maneja plata y registra quién hizo cada cambio, con el valor anterior.
- **En contra:** el cierre todavía no congela la cuenta ni el PDF (FIN2-01). Los arqueos dejan cargas tardías fuera del saldo sin aviso en tres pantallas, y la conciliación no se entera (FIN2-02). Los campos de plata de una cirugía se pueden cambiar por la API con un usuario de circulante (FIN2-03). En proveedores hay saldos a favor invisibles y diferencia de cambio mal ubicada. Ocho hallazgos anteriores siguen igual. Las definiciones de IVA siguen pendientes.
- **Por qué no más:** los tres P1 afectan justo a las funciones nuevas que debían dar firmeza a los números (cierre, conciliación, permisos).
- **Por qué no menos:** ningún error probado calcula mal un monto; los problemas son de avisos que faltan, de plata que cambia hacia atrás y de presentación. No hay pérdida de datos ni P0.
- Mientras siga activa la clave común, las protecciones del servidor no rigen: eso lo pondera la dimensión de seguridad.

## Recomendaciones (orden sugerido)

1. **Primero (1 a 2 semanas):** que la cuenta corriente y el PDF usen lo cerrado más renglones de ajuste (FIN2-01). Aviso de arqueo en todas las pantallas y conciliación que se recalcula (FIN2-02, FIN2-04). Reglas por campo en el servidor y validación en modo `rechazar` para montos (FIN2-03).
2. **Después:** un solo saldo por proveedor que muestre los saldos a favor (FIN2-06). Pago de facturas en dólares con cotización (FIN2-05). Control de pago repetido de médicos (FIN2-11). Sueldos (FIN2-10). Cierre único por período (FIN2-09).
3. **Con el contador:** formato del Excel de facturas para el Libro IVA Compras, signo de las notas de crédito, control de IVA contra neto y CUIT (FIN2-07, FIN2-08); criterio de costo (último precio o promedio, FIN2-15); mes de imputación de los cheques diferidos (FIN2-18); diferencia de cambio (FIN2-05).
4. **Con los directores:** FIN-06, FIN-15, FIN-19 y la vista de resultado (FIN2-23).
5. **En producción, solo lectura, con el dueño:** buscar pagos viejos con forma «Cuenta corriente»; cobros de médicos repetidos (mismo médico, fecha y monto); cuentas de médicos con saldo a favor y nombre parecido a otra; facturas con saldo negativo; ingresos sin IVA guardado; más de un cierre vivo del mismo período.
6. **Pruebas automáticas:** sumar `t03`, `t05` y `t11` a la batería `pruebas/` como controles de regresión (no toqué esa carpeta).

## Para la revisión cruzada (visto al pasar, de otras especialidades)

- **Seguridad / backend:** FIN2-03 (permisos por tipo y no por campo; `VALIDACION=registrar` deja pasar un pago negativo y un arqueo con texto). El servidor acepta dos cierres del mismo período.
- **Integraciones:** el informe de Integridad de datos anota que `xubio.js:107` manda `cotizacion: 1` siempre. Con las facturas en dólares de este informe (guardadas en pesos con `usd` y `tc`), conviene que Integraciones confirme qué importe y qué moneda llegan a Xubio. No lo probé.
- **UX:** los avisos de «tocá Guardar de nuevo» son la única barrera en varios controles de plata (pago mayor, nombre de médico, arqueo). No hay pantalla que liste lo confirmado «igual».
- **Farmacia / stock:** cualquier perfil puede cargar un ingreso con precio, y ese precio pasa a ser el costo sin tope (FIN2-15, FIN2-03). El total con IVA de una orden de compra vieja cambia si cambia el IVA del producto.
- **Rentabilidad:** el costo usado es el del último ingreso, no un promedio; si los reportes de margen usan `costoAl`, la fecha del costo puede estar corrida un día (FIN2-15).
- **Testing:** `pruebas/` no tiene casos de cierre con ajustes ni de conciliación.
