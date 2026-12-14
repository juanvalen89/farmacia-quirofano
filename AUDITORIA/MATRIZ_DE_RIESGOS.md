# Matriz de riesgos · Segunda auditoría (13/12/2026)

Los 199 hallazgos de los 11 informes, agrupados en 18 problemas de fondo (D-01 a D-18). La tabla 1 es para decidir; la tabla 2 es el índice completo para buscar cada hallazgo en su informe.

**Gravedad:** P0 crítico (seguridad, pérdida de información o error económico grave) · P1 alto · P2 medio · P3 bajo.

## 1. Problemas de fondo

| # | Problema | Gravedad | Dónde pega | Hallazgos | Etapa del plan |
|---|---|---|---|---|---|
| D-01 | La clave común sigue encendida y apagarla es peligroso | P0 | Seguridad | SEC2-01, SEC2-02, QA2-02, UX2-01 | A |
| D-02 | El servidor aplica menos de la mitad de los permisos y controla por tipo, no por campo | P1 | Seguridad, todos los módulos | SEC2-03, SEC2-04, SEC2-05, SEC2-06, SEC2-07, SEC2-10, STK2-02, FIN2-03, ARQ2-05, INT2-02, DAT2-07, TST2-02 | A |
| D-03 | Validación del servidor apagada e incompleta; un registro malo rompe pantallas | P1 | Todos | DAT2-03, DAT2-06, QA2-04, QA2-05, TST2-07, TST2-04, STK2-05, STK2-16, INT2-17, DAT2-08 | A |
| D-04 | El cierre de semana no congela la plata; el servidor no puede comprobar los cálculos | P1 | Liquidación, cuentas de médicos | FIN2-01, FIN2-09, ARQ2-01, ARQ2-02, DAT2-09, DAT2-17, QA2-07, INT2-10, BI2-05 | B |
| D-05 | Una cirugía cerrada se reabre desde otro celular | P1 | Cirugías, stock | QA2-01, STK2-01 | A |
| D-06 | Arqueos y conciliación no ven lo cargado con fecha anterior | P1 | Caja | FIN2-02, FIN2-04 | B |
| D-07 | Backup sin prueba de restauración en producción; recuperación manual | P1 (bloquea) | Operación | DAT2-01, DAT2-02, DAT2-14, PERF2-05, PERF2-07 | 0 y A |
| D-08 | Dirección muestra un modelo, no el resultado real | P1 | Dirección, Reportes | BI2-01, BI2-02, BI2-03, BI2-04, BI2-07, BI2-08, QA2-08 | C |
| D-09 | Xubio: duplicados, dólares como pesos y sin control de perfil | P1 | Integración contable | INT2-01, INT2-03, INT2-04, INT2-05, DAT2-11 | B |
| D-10 | Publicar no tiene red: sin ensayo, sin freno de las pruebas, sin versión del cliente | P1 | Proceso | ARQ2-03, ARQ2-04, TST2-01, TST2-03 | B |
| D-11 | Lentitud y disco con el paso del tiempo | P1 | Rendimiento | PERF2-01, PERF2-02, PERF2-03, PERF2-04, PERF2-06, PERF2-08 | B |
| D-12 | Confirmaciones que se saltean y rechazos que no se ven | P2 | Pantalla | QA2-03, UX2-02, UX2-03, STK2-21 | A |
| D-13 | Lotes, vencimientos, trazabilidad por paciente y libro de psicotrópicos | P1 | Farmacia | STK2-03, STK2-04, STK2-12 | C |
| D-14 | Cola sin conexión: sin dueño, dos pestañas se pisan, aviso falso de no guardado | P1 | Celular | DAT2-04, DAT2-05, DAT2-18, QA2-09 | B |
| D-15 | Importaciones de Excel que duplican, descartan o aceptan fechas imposibles | P1 | Caja, historial | INT2-13, INT2-14, INT2-15 | B |
| D-16 | Treelan: la clave viaja sin cifrar y se guarda texto libre de la agenda | P1 | Integración clínica | INT2-06, INT2-07 | B |
| D-17 | Médicos y productos sin identificador propio; falta la base para facturar | P1 | Modelo de datos | INT2-18, INT2-20, STK2-14 | C |
| D-18 | Fechas y cortes en hora de Londres (UTC) después de las 21 | P2 | Todos | STK2-15 | A |

## 2. Resumen por gravedad y por informe

| Informe | P0 | P1 | P2 | P3 | Total |
|---|---:|---:|---:|---:|---:|
| AUDITORIA_ARQUITECTURA.md | 0 | 5 | 9 | 3 | 17 |
| AUDITORIA_FARMACIA_STOCK.md | 0 | 4 | 13 | 5 | 22 |
| AUDITORIA_FINANCIERA.md | 0 | 3 | 10 | 10 | 23 |
| AUDITORIA_FUNCIONAL.md | 0 | 2 | 11 | 5 | 18 |
| AUDITORIA_INTEGRACIONES.md | 0 | 8 | 12 | 1 | 21 |
| AUDITORIA_INTEGRIDAD_DATOS.md | 0 | 4 | 13 | 2 | 19 |
| AUDITORIA_RENDIMIENTO.md | 0 | 5 | 5 | 2 | 12 |
| AUDITORIA_RENTABILIDAD.md | 0 | 4 | 11 | 5 | 20 |
| AUDITORIA_SEGURIDAD.md | 1 | 6 | 10 | 3 | 20 |
| AUDITORIA_TESTING.md | 0 | 3 | 7 | 2 | 12 |
| AUDITORIA_UX_UI.md | 0 | 2 | 8 | 5 | 15 |
| **Total** | **1** | **46** | **109** | **43** | **199** |

## 3. Índice completo de hallazgos

Ordenado por gravedad. "Tema" es el problema de fondo de la tabla 1 (vacío = hallazgo suelto, se trata en la etapa que indica su informe).

| ID | Hallazgo | Tipo | Gravedad | Estado vs auditoría anterior | Tema | Informe |
|---|---|---|---|---|---|---|
| SEC2-01 | Con la clave común encendida (configuración por defecto) el servidor no restringe nada: todos leen y cambian todo | Vulnerabilidad confirmada | P0 | Sigue (SEG-01 / C-01), reducido: ya exis | D-01 | SEGURIDAD |
| ARQ2-01 | Las cuentas de plata se siguen haciendo en cada celular: el servidor guarda el cierre sin poder comprobarlo | Error comprobado | P1 | Sigue (ARQ-02 y ARQ-06), con evidencia n | D-04 | ARQUITECTURA |
| ARQ2-02 | Un cambio en el código cambia plata de semanas cerradas, y no queda dicho con qué reglas se cerró | Riesgo potencial | P1 | Nuevo (mecanismo del PR 52); es la forma | D-04 | ARQUITECTURA |
| ARQ2-03 | Los celulares no saben que hay una versión nueva: siguen trabajando con reglas viejas | Error comprobado | P1 | Nuevo (la auditoría anterior lo menciona | D-10 | ARQUITECTURA |
| ARQ2-04 | Publicar no tiene red: `main` es producción, sin ensayo, sin freno de las pruebas y con migraciones al arrancar | Riesgo potencial | P1 | Nuevo en este informe (el anterior no cu | D-10 | ARQUITECTURA |
| ARQ2-05 | Los permisos están escritos dos veces y el servidor aplica menos de la mitad; la identidad sigue atada al nombre "Juan" | Error comprobado | P1 | Sigue (ARQ-02), parcialmente corregido.  | D-02 | ARQUITECTURA |
| BI2-01 | El "resultado del mes" y la "pérdida a cubrir" siguen saliendo de un modelo que no lee lo liquidado, lo cobrado ni la caja | Error comprobado | P1 | Sigue (BI-01 y BI-10). Mejoró el aviso,  | D-08 | RENTABILIDAD |
| BI2-02 | Dirección calcula con un módulo de oftalmología de $ 718.000 y la liquidación cobra $ 598.000; el tarifario de plástica está duplicado | Error comprobado | P1 | Sigue (BI-02). | D-08 | RENTABILIDAD |
| BI2-03 | El semáforo se pone verde y las demás pestañas muestran cifras exactas con valores que salen del código | Error comprobado | P1 | Sigue en parte (BI-03: PARCIAL). | D-08 | RENTABILIDAD |
| BI2-04 | Los meses pasados se recalculan con los gastos y márgenes de hoy | Error comprobado | P1 | Sigue (BI-05). | D-08 | RENTABILIDAD |
| DAT2-01 | El backup de producción sigue sin evidencia: una sola copia, sin cifrar, sin alerta y sin prueba de restauración | Riesgo potencial | P1 | Sigue (DAT-02 y DAT-08; bloqueante C-04) | D-07 | INTEGRIDAD_DATOS |
| DAT2-02 | Restaurar una copia: el instructivo no dice que hay que parar la app, y los celulares que vuelven tarde quedan con datos mezclados | Error comprobado | P1 | Sigue (DAT-07, parcial). La parte (a) es | D-07 | INTEGRIDAD_DATOS |
| DAT2-03 | La validación del servidor viene apagada: guardó los 62 registros inválidos y el stock sigue quedando en "NaN" | Error comprobado | P1 | Sigue (DAT-05, parcial). | D-03 | INTEGRIDAD_DATOS |
| DAT2-04 | Con dos pestañas abiertas sin conexión, una pisa la cola de la otra y un registro se pierde sin aviso | Error comprobado | P1 | Nuevo (el defecto existía; no se había p | D-14 | INTEGRIDAD_DATOS |
| FIN2-01 | El cierre de semana o mes no congela la plata: la cuenta corriente, el PDF y el portal siguen usando lo recalculado | Error comprobado | P1 | Sigue en parte (FIN-11): hay cierre, per | D-04 | FINANCIERA |
| FIN2-02 | Lo que se carga o se anula con fecha anterior al último arqueo no mueve el saldo; solo una pantalla avisa y el mes sigue «Conciliado» | Error comprobado | P1 | Sigue en parte (FIN-07): se corrigió sol | D-06 | FINANCIERA |
| FIN2-03 | Con usuarios personales, una circulante puede cambiar por fuera de la pantalla lo que se cobra y a quién; cualquier perfil puede cambiar el costo; se aceptan montos inválidos | Vulnerabilidad confirmada | P1 | Nuevo (la auditoría anterior lo señaló c | D-02 | FINANCIERA |
| INT2-01 | Xubio puede recibir dos veces la misma factura de compra | Error comprobado | P1 | Nuevo (PR 46) | D-09 | INTEGRACIONES |
| INT2-02 | Cualquier usuario envía a Xubio, incluso "solo lectura"; el autor se puede falsear y el historial queda sin firma | Vulnerabilidad confirmada | P1 | Nuevo | D-02 | INTEGRACIONES |
| INT2-06 | Treelan: usuario y clave viajan sin cifrar por Internet | Vulnerabilidad confirmada | P1 | Nuevo (PR posterior a la auditoría) | D-16 | INTEGRACIONES |
| INT2-13 | Importar el mismo Excel de caja desde dos celulares duplica los movimientos | Error comprobado | P1 | Sigue (INT-02) | D-15 | INTEGRACIONES |
| INT2-14 | La importación descarta en silencio un movimiento legítimo igual a otro, y acepta médicos que no existen | Error comprobado | P1 | Sigue (INT-03) | D-15 | INTEGRACIONES |
| INT2-17 | API propia: sin versión ni contrato; el servidor todavía acepta datos sin sentido y referencias rotas | Error comprobado | P1 | Sigue (INT-05, INT-06; parcial) | D-03 | INTEGRACIONES |
| INT2-18 | Identificadores: médicos y productos siguen sin id propio; el padrón de proveedores quedó a mitad de camino | Riesgo potencial | P1 | Sigue (INT-07, parcial) | D-17 | INTEGRACIONES |
| INT2-20 | Facturación electrónica (ARCA): falta la estructura; el "cierre" no alcanza como base de una factura | Funcionalidad pendiente | P1 | Sigue (INT-08, parcial) | D-17 | INTEGRACIONES |
| PERF2-01 | Al abrir en un celular nuevo, la app baja los mismos datos varias veces a la vez | Error comprobado | P1 | Nuevo (el código ya existía; no se había | D-11 | RENDIMIENTO |
| PERF2-02 | Inicio, Caja y Control de stock se vuelven inutilizables con el paso del tiempo; cada cambio ajeno congela la pantalla | Error comprobado | P1 | Sigue (RND-03). Solo se sacó `anomalos`  | D-11 | RENDIMIENTO |
| PERF2-03 | La página y los datos viajan sin comprimir, y la página no se guarda en el celular | Error comprobado | P1 | Sigue (RND-06 y RND-13). La página creci | D-11 | RENDIMIENTO |
| PERF2-04 | El disco de 1 GB se puede llenar en meses: fotos e historial dentro de la base, sin limpieza ni alarma | Riesgo potencial | P1 | Sigue (RND-07), parcial: se agregó la cu | D-11 | RENDIMIENTO |
| PERF2-05 | Disponibilidad: un solo servidor, una sola base, sin monitoreo ni alertas, y recuperación manual | Riesgo potencial | P1 | Sigue (RND-12), parcial: ahora existe el | D-07 | RENDIMIENTO |
| QA2-01 | Una cirugía cerrada se reabre y se pisa desde otro celular que tenía la carga abierta | Error comprobado | P1 | Sigue (FUN-02). Coincide con STK2-01. | D-05 | FUNCIONAL |
| QA2-02 | "Apagar la clave del equipo" deja a todos afuera si nadie tiene clave personal | Error comprobado | P1 | Nuevo (función agregada en el PR 43) | D-01 | FUNCIONAL |
| SEC2-02 | Apagar la clave común sin que Dirección tenga clave personal deja a toda la clínica afuera | Error comprobado | P1 | Nuevo (introducido por los PR de usuario | D-01 | SEGURIDAD |
| SEC2-03 | Con la clave apagada, cualquier perfil cambia stock, libro de psicotrópicos y cirugías ajenas, y anula lo de otro en dos pasos | Vulnerabilidad confirmada | P1 | Sigue (resto de SEG-01). Coincide con ST | D-02 | SEGURIDAD |
| SEC2-04 | La clave de Dirección es una sola: con ella, una circulante o el usuario de solo lectura bajan toda la base y generan códigos de médicos | Vulnerabilidad confirmada | P1 | Sigue (SEG-14), agravado en un punto: ah | D-02 | SEGURIDAD |
| SEC2-05 | Una circulante hace que un médico vea pacientes y cuenta de otro médico | Vulnerabilidad confirmada | P1 | Sigue (SEG-09), parcial: se cerró la cre | D-02 | SEGURIDAD |
| SEC2-06 | Cualquier usuario, incluso solo lectura, envía facturas a Xubio con firma ajena y sin rastro | Vulnerabilidad confirmada | P1 | Nuevo (PR 46). Coincide con INT2-02 y DA | D-02 | SEGURIDAD |
| SEC2-07 | Jefa o Administración pueden mandar un mail de la clínica con cualquier PDF a cualquier casilla | Vulnerabilidad confirmada | P1 | Sigue (SEG-03), parcial. Ver también INT | D-02 | SEGURIDAD |
| STK2-01 | Guardar "lo usado" después del cierre reabre la cirugía y descuenta todo el canasto | Error comprobado | P1 | Sigue (STK-02), corregido solo cuando el | D-05 | FARMACIA_STOCK |
| STK2-02 | Con la clave común apagada, un perfil sin permiso puede cambiar el stock salteando la pantalla | Vulnerabilidad confirmada | P1 | Sigue en parte (C-01: los permisos del s | D-02 | FARMACIA_STOCK |
| STK2-03 | Lotes y vencimientos: no hay stock por lote, ni "primero lo que vence primero", ni aviso de vencido | Error comprobado | P1 | Sigue (STK-04) | D-13 | FARMACIA_STOCK |
| STK2-04 | No se puede saber qué lote recibió cada paciente (trazabilidad) | Funcionalidad pendiente | P1 | Sigue (STK-06) | D-13 | FARMACIA_STOCK |
| TST2-01 | Las pruebas no frenan nada: la rama principal no está protegida y Render publica aunque fallen | Riesgo potencial | P1 | Sigue (TST-01, la parte de "bloquear el  | D-10 | TESTING |
| TST2-02 | La batería da por bueno "permisos en el servidor" mirando 7 de 20 tipos y una sola forma de escribir | Error comprobado | P1 | Sigue (TST-02, parcial) | D-02 | TESTING |
| TST2-03 | Reglas rotas a propósito que la batería no detecta (mutaciones que sobreviven) | Error comprobado | P1 | Nuevo | D-10 | TESTING |
| UX2-01 | Apagar la clave del equipo no avisa quién queda afuera, y un doble toque la apaga | Error comprobado | P1 | Nuevo (pantalla de los PR 41–53) | D-01 | UX_UI |
| UX2-02 | Un registro rechazado se sigue viendo como guardado y no hay dónde ver "lo que no se guardó" | Error comprobado | P1 | Nuevo (la cola que aparta registros es d | D-12 | UX_UI |
| ARQ2-06 | Toda la base viaja a cada celular y todo se recalcula; con red lenta la app pide lo mismo varias veces | Error comprobado | P2 | Sigue (ARQ-04, ARQ-14, ARQ-15). Lo de lo |  | ARQUITECTURA |
| ARQ2-07 | Un registro mal formado ya no traba todo, pero apaga 6 pantallas y deja el stock viejo sin decir cuál es | Error comprobado | P2 | Sigue (ARQ-03), parcialmente corregido.  |  | ARQUITECTURA |
| ARQ2-08 | La validación del servidor es una segunda copia de las reglas, cubre 13 de 36 tipos, viene apagada y ya no coincide con la página | Error comprobado | P2 | Nuevo (código del PR 48). Relacionado: S |  | ARQUITECTURA |
| ARQ2-09 | El archivo único sigue creciendo: 469 KB, 365 funciones, nombres de 1 a 3 letras y un servidor con una función de 380 líneas | Riesgo potencial | P2 | Sigue (ARQ-07), parcialmente corregido ( |  | ARQUITECTURA |
| ARQ2-10 | Modelo de datos: 36 tipos en una tabla, cero claves y vínculos por nombre; historial y fotos crecen dentro de la misma base de 1 GB | Riesgo potencial | P2 | Sigue (ARQ-05). Relacionado: DAT2-08, DA |  | ARQUITECTURA |
| ARQ2-11 | Catálogo, precios y reglas siguen escritos dentro del programa | Riesgo potencial | P2 | Sigue (ARQ-10, ARQ-19). |  | ARQUITECTURA |
| ARQ2-12 | Los errores siguen sin llegar a nadie: sin registro central, sin alertas, con fallas calladas | Riesgo potencial | P2 | Sigue (ARQ-11), parcialmente corregido.  |  | ARQUITECTURA |
| ARQ2-13 | Deuda nueva de los PR 41 a 53: dos modos de funcionamiento y funciones nuevas por fuera del camino común | Riesgo potencial | P2 | Nuevo. Relacionado: INT2-01, INT2-02, SE |  | ARQUITECTURA |
| ARQ2-17 | La facturación electrónica todavía no tiene dónde apoyarse | Funcionalidad pendiente | P2 | Sigue (ARQ-13), parcialmente avanzado. R |  | ARQUITECTURA |
| BI2-05 | Dirección y Reportes no leen los meses cerrados: cambian después del cierre | Error comprobado | P2 | Nuevo (los cierres llegaron con los PR 4 | D-04 | RENTABILIDAD |
| BI2-06 | Aportes: cuando la cuenta de cirugías sale de la agenda de Treelan, compara pedazos de palabras | Error comprobado | P2 | Sigue en parte (BI-04: PARCIAL). |  | RENTABILIDAD |
| BI2-07 | Caja: la "diferencia en pesos" suma los aportes de los socios y cuenta cheques sin acreditar | Error comprobado | P2 | Sigue en parte (BI-17: PARCIAL). | D-08 | RENTABILIDAD |
| BI2-08 | Reportes: el "total a facturar por médico" no coincide con la Liquidación | Error comprobado | P2 | Sigue (BI-07). | D-08 | RENTABILIDAD |
| BI2-09 | Insumos: el "% que absorbe el módulo" mezcla bases y los rótulos dicen "cobrado" donde es "liquidado" | Error comprobado | P2 | Sigue (BI-08). Los textos desactualizado |  | RENTABILIDAD |
| BI2-10 | Dirección acepta cualquier valor: cobranza de 900 %, cantidades negativas, texto en un monto | Error comprobado | P2 | Sigue (BI-12). |  | RENTABILIDAD |
| BI2-11 | El "impuesto parejo sobre lo cobrado" baja el precio mínimo en vez de subirlo, y no toca el margen | Error comprobado | P2 | Sigue (BI-09). |  | RENTABILIDAD |
| BI2-12 | La "parte del cobro que lleva IVA" está en dos lugares con efecto opuesto, y los gastos fijos no dicen si van con o sin IVA | Error comprobado | P2 | Nuevo. |  | RENTABILIDAD |
| BI2-13 | "Stock para el balance" valúa con otro criterio que el costo de la app | Error comprobado | P2 | Nuevo. Tema compartido con Farmacia y st |  | RENTABILIDAD |
| BI2-15 | Faltan las herramientas básicas de análisis: comparación entre períodos, inflación, centros de costo, presupuesto | Funcionalidad pendiente | P2 | Sigue (BI-13). |  | RENTABILIDAD |
| BI2-20 | Los datos del tablero no registran quién los cargó, cualquier perfil con la clave de Dirección los puede cambiar y un segundo director no ve el tablero | Riesgo potencial | P2 | Nuevo (los usuarios personales llegaron  |  | RENTABILIDAD |
| DAT2-05 | Si se pierde una respuesta del servidor, el celular dice "No se guardó" de una cirugía que sí se guardó | Error comprobado | P2 | Regresión (aparece con la regla "set sob | D-14 | INTEGRIDAD_DATOS |
| DAT2-06 | Aun con la validación en "rechazar", pasan 44 de 62 registros inválidos | Error comprobado | P2 | Sigue (DAT-05 y DAT-15). | D-03 | INTEGRIDAD_DATOS |
| DAT2-07 | Con `update` se puede reescribir cualquier campo de cualquier registro, incluso el autor, la hora y los registros anulados | Error comprobado | P2 | Sigue (DAT-06, parcial). | D-02 | INTEGRIDAD_DATOS |
| DAT2-08 | El servidor acepta registros huérfanos y duplicados de negocio; las relaciones siguen siendo por nombre | Error comprobado | P2 | Sigue (DAT-11 y DAT-14). | D-03 | INTEGRIDAD_DATOS |
| DAT2-09 | Cierres de semana: pueden quedar dos cierres vivos del mismo período y un cierre guardado se puede modificar | Error comprobado | P2 | Nuevo (función del PR 52). | D-04 | INTEGRIDAD_DATOS |
| DAT2-10 | El control de escrituras simultáneas depende de lo que declare el celular; y dos cargas distintas de una lista vacía se suman | Error comprobado | P2 | Nuevo (mecanismo del PR 48). El pisado s |  | INTEGRIDAD_DATOS |
| DAT2-11 | "Enviar a Xubio" puede mandar dos veces la misma factura, lo puede usar cualquier perfil y no deja registro de quién fue | Error comprobado | P2 | Nuevo (función del PR 46). | D-09 | INTEGRIDAD_DATOS |
| DAT2-12 | Los flujos de varias escrituras no viajan juntos: un corte deja la operación a medias | Error comprobado | P2 | Sigue (DAT-10). |  | INTEGRIDAD_DATOS |
| DAT2-13 | Historial de cambios: mejoró mucho, pero tiene huecos, no tiene pantalla, crece sin límite y cualquiera puede llenarlo | Error comprobado | P2 | Sigue (DAT-06 y DAT-18, parciales). `/ap |  | INTEGRIDAD_DATOS |
| DAT2-14 | La "copia de seguridad completa en JSON" no es completa y no tiene cómo restaurarse | Error comprobado | P2 | Sigue (DAT-02, la parte del JSON). El ac | D-07 | INTEGRIDAD_DATOS |
| DAT2-15 | La fecha y la hora de cada registro las pone el celular; el servidor no las controla ni muestra la suya | Error comprobado | P2 | Sigue (DAT-16, parcial). |  | INTEGRIDAD_DATOS |
| DAT2-16 | Archivos (fotos y PDF): quedan huérfanos, los registros pueden apuntar a archivos que no existen y todo vive en un disco de 1 GB | Error comprobado | P2 | Sigue (DAT-13, parcial: se agregó la cuo |  | INTEGRIDAD_DATOS |
| DAT2-17 | Todos los saldos se calculan en cada navegador y no hay control de versión de la app | Riesgo potencial | P2 | Nuevo en este informe. | D-04 | INTEGRIDAD_DATOS |
| FIN2-04 | Un cheque o e-cheq cuya fecha de cobro es anterior al último arqueo no baja el banco y no avisa; y hay un aviso que dice lo contrario de lo que pasa | Error comprobado | P2 | Nuevo (función nueva de cheques por acre | D-06 | FINANCIERA |
| FIN2-05 | Facturas en dólares: el pago no admite moneda ni cotización, y la diferencia de cambio queda como «pago de más» que baja la deuda con el proveedor | Error comprobado | P2 | Nuevo (las facturas en dólares son funci |  | FINANCIERA |
| FIN2-06 | Saldos a favor con proveedores que no se ven, y dos pantallas que dan totales distintos | Error comprobado | P2 | Sigue en parte (FIN-03: pagos de más) y  |  | FINANCIERA |
| FIN2-07 | Notas de crédito sin factura asociada, y Excel de facturas que no sirve directo como Libro IVA Compras | Riesgo potencial | P2 | Nuevo |  | FINANCIERA |
| FIN2-08 | La factura acepta un detalle de IVA incoherente y un CUIT inválido | Error comprobado | P2 | Nuevo (el detalle de impuestos es funció |  | FINANCIERA |
| FIN2-09 | Dos cierres de la misma semana duplican el ajuste | Error comprobado | P2 | Nuevo | D-04 | FINANCIERA |
| FIN2-10 | Sueldos: el descuento de adelanto se pierde si el sueldo va solo en sobre, y un adelanto se guarda aunque el aviso diga que no corresponde | Error comprobado | P2 | Sigue (FIN-10) |  | FINANCIERA |
| FIN2-11 | El mismo pago de un médico se puede cargar dos veces sin aviso | Error comprobado | P2 | Sigue (FIN-12) |  | FINANCIERA |
| FIN2-12 | El Excel de Caja pierde centavos, suma lo anulado y, si se vuelve a importar, duplica todo y pasa los dólares a pesos | Error comprobado | P2 | Sigue en parte (FIN-09: el Excel ahora t |  | FINANCIERA |
| FIN2-23 | Definiciones pendientes de directores y contador (no son errores de la app) | Funcionalidad pendiente | P2 | Sigue (FIN-06, FIN-15, FIN-19, FIN-22):  |  | FINANCIERA |
| INT2-03 | Una factura en dólares se manda a Xubio como factura en pesos | Error comprobado | P2 | Nuevo | D-09 | INTEGRACIONES |
| INT2-04 | Lo que cambia después de enviar no llega a Xubio y nadie lo concilia | Error comprobado | P2 | Nuevo | D-09 | INTEGRACIONES |
| INT2-05 | Xubio: se envía sin validar los datos fiscales y con supuestos fijos | Error comprobado | P2 | Nuevo | D-09 | INTEGRACIONES |
| INT2-07 | Treelan: se guarda el texto libre de la agenda, fuera del backup, y un cambio de formato borra días en silencio | Riesgo potencial | P2 | Nuevo (reemplaza a INT-15) | D-16 | INTEGRACIONES |
| INT2-08 | Mail de liquidación: duplicados, envíos sin registro y fallos que no quedan anotados | Error comprobado | P2 | Sigue (INT-10, parcial) |  | INTEGRACIONES |
| INT2-09 | El mail puede salir a una casilla distinta de la que muestra la pantalla | Error comprobado | P2 | Nuevo |  | INTEGRACIONES |
| INT2-10 | La liquidación que se envía la arma el navegador y no queda atada al cierre | Riesgo potencial | P2 | Sigue (INT-10 d) | D-04 | INTEGRACIONES |
| INT2-11 | Lectura de facturas con IA: cualquier perfil gasta, no hay registro de uso ni aviso de que la foto sale a un tercero | Vulnerabilidad confirmada | P2 | Sigue (INT-11) |  | INTEGRACIONES |
| INT2-12 | El QR de ARCA se acepta sin validar emisor, receptor, CAE ni tipo | Error comprobado | P2 | Sigue (INT-12) |  | INTEGRACIONES |
| INT2-15 | La planilla que exporta Caja no vuelve a entrar igual: pierde centavos, convierte dólares en pesos y se duplica | Error comprobado | P2 | Nuevo | D-15 | INTEGRACIONES |
| INT2-16 | Los CSV que exporta la app no neutralizan fórmulas y Facturas sale con punto decimal | Vulnerabilidad confirmada | P2 | Nuevo |  | INTEGRACIONES |
| INT2-19 | Portal del médico: recibe el registro interno completo y puede cargar un CUIT inválido sin aprobación | Riesgo potencial | P2 | Nuevo |  | INTEGRACIONES |
| PERF2-06 | Una escritura lenta frena a todos: el candado global más un pool de 5 conexiones bloquea también las lecturas y hace fallar `/healthz` | Error comprobado | P2 | Nuevo (el candado es de la etapa 1). | D-11 | RENDIMIENTO |
| PERF2-07 | `/api/backup` arma toda la base en memoria: varias descargas juntas matan el servidor | Error comprobado | P2 | Sigue (RND-08), parcial: ahora pide Dire | D-07 | RENDIMIENTO |
| PERF2-08 | La copia local se reescribe entera en cada cambio | Error comprobado | P2 | Nuevo (viene del arreglo de RND-01; lo s | D-11 | RENDIMIENTO |
| PERF2-09 | El portal de médicos recorre toda la tabla en cada consulta de 5 segundos | Error comprobado | P2 | Sigue (RND-09). |  | RENDIMIENTO |
| PERF2-10 | Si la base de datos está caída, la app ni siquiera abre, aunque el celular tenga todo guardado | Error comprobado | P2 | Nuevo. |  | RENDIMIENTO |
| QA2-03 | Un doble toque rápido se saltea todas las confirmaciones de "tocá de nuevo" | Error comprobado | P2 | Nuevo (debilita la corrección de FUN-05  | D-12 | FUNCIONAL |
| QA2-04 | Un solo registro incompleto deja sin pantalla a Compras, al Inicio o a Control de stock | Error comprobado | P2 | Sigue en parte (FUN-01). Relacionado con | D-03 | FUNCIONAL |
| QA2-05 | Las importaciones cargan fechas imposibles y montos mal leídos | Error comprobado | P2 | Nuevo (las importaciones no se habían au | D-03 | FUNCIONAL |
| QA2-06 | Crear un usuario con el mismo nombre en otra mayúscula bloquea el ingreso del original | Error comprobado | P2 | Nuevo (PR 43) |  | FUNCIONAL |
| QA2-07 | El cierre de semana no congela lo que ve el médico, y muestra la fecha de cierre un día después | Error comprobado | P2 | Nuevo (PR 52). Ver también DAT2-09. | D-04 | FUNCIONAL |
| QA2-08 | Reportes muestra un "total a facturar por médico" distinto del de Liquidación | Error comprobado | P2 | Nuevo | D-08 | FUNCIONAL |
| QA2-09 | En un celular compartido, lo que una persona dejó sin enviar sale con el nombre de la siguiente | Error comprobado | P2 | Nuevo | D-14 | FUNCIONAL |
| QA2-10 | Caja: los pases entre cuentas no avisan del arqueo del mismo día ni del saldo negativo | Error comprobado | P2 | Sigue en parte (FUN-04) |  | FUNCIONAL |
| QA2-11 | El aviso de "médico parecido" falta en tres lugares que crean cuentas nuevas | Error comprobado | P2 | Sigue en parte (FUN-21) |  | FUNCIONAL |
| QA2-12 | Cantidades: siguen aceptándose de más, en negativo o ignoradas en silencio | Error comprobado | P2 | Sigue (FUN-10, FUN-11, FUN-12, FUN-14, F |  | FUNCIONAL |
| QA2-13 | Fechas: se aceptan futuras, de años imposibles, vencimientos pasados y facturas sin fecha | Error comprobado | P2 | Sigue (FUN-13, FUN-17) |  | FUNCIONAL |
| SEC2-08 | Clave común, Dirección y portal médico: "Salir" no corta la sesión y dura 180 días | Vulnerabilidad confirmada | P2 | Sigue (SEG-04), parcial: corregido para  |  | SEGURIDAD |
| SEC2-09 | Se puede dejar afuera a una persona 15 minutos sabiendo su nombre; el login delata qué usuarios existen | Vulnerabilidad confirmada | P2 | Nuevo (resto de SEG-05, que quedó correg |  | SEGURIDAD |
| SEC2-10 | La firma `por` se puede falsear con `create` y `update`; quien puede escribir plata cambia montos ya guardados sin motivo | Vulnerabilidad confirmada | P2 | Sigue (SEG-06), parcial. Coincide con DA | D-02 | SEGURIDAD |
| SEC2-11 | Historial: huecos (accesos, backup, Xubio, códigos), sin pantalla, y cualquiera puede llenarlo | Vulnerabilidad confirmada | P2 | Sigue (SEG-06), parcial y muy mejorado.  |  | SEGURIDAD |
| SEC2-12 | En el celular queda la copia de datos después de "Salir" | Vulnerabilidad confirmada | P2 | Sigue (SEG-07), parcial. El punto 4 (col |  | SEGURIDAD |
| SEC2-13 | Los perfiles sin permiso de precios reciben igual precios de módulos y costos | Vulnerabilidad confirmada | P2 | Sigue (resto de SEG-01) |  | SEGURIDAD |
| SEC2-14 | Backups: el archivo sale sin cifrar con huellas de claves y sesiones; el JSON de la app es incompleto | Riesgo potencial | P2 | Sigue (SEG-12), parcial |  | SEGURIDAD |
| SEC2-15 | Archivos: no se mira el contenido, cualquier perfil lee cualquier archivo, y la cuota alcanza para llenar el disco | Riesgo potencial | P2 | Sigue (SEG-08), parcial. C-02 corregido. |  | SEGURIDAD |
| SEC2-17 | Lectura de facturas con IA: cualquier perfil gasta y no hay tope diario | Riesgo potencial | P2 | Sigue (SEG-11). Coincide con INT2-11 |  | SEGURIDAD |
| SEC2-18 | Datos personales y de salud (Ley 25.326 / 26.529): brechas que siguen | Recomendación de mejora | P2 | Sigue (SEG-13) |  | SEGURIDAD |
| STK2-05 | La validación del servidor está mal armada para los ajustes: en modo estricto rechaza todas las roturas, bajas y conteos | Error comprobado | P2 | Nuevo (código de la etapa 1) | D-03 | FARMACIA_STOCK |
| STK2-06 | "Stock para el balance" no coincide con Stock: toma precios estimados y el IVA de hoy | Error comprobado | P2 | Regresión (aparece con el cambio de cost |  | FARMACIA_STOCK |
| STK2-07 | Se puede consumir más de lo que hay: stock negativo sin aviso | Error comprobado | P2 | Sigue (STK-07) |  | FARMACIA_STOCK |
| STK2-08 | Anular un ingreso ya consumido deja el stock negativo sin aviso | Error comprobado | P2 | Sigue (STK-08) |  | FARMACIA_STOCK |
| STK2-09 | Recepción de órdenes: de más, dos veces y sobre órdenes anuladas | Error comprobado | P2 | Sigue (STK-11) para (a); Nuevo para (b), |  | FARMACIA_STOCK |
| STK2-10 | Costo de lo comprado por orden: quedó a medias | Error comprobado | P2 | Sigue en parte (STK-05) |  | FARMACIA_STOCK |
| STK2-11 | Un conteo hecho con datos viejos deja el stock mal | Error comprobado | P2 | Sigue (STK-10) |  | FARMACIA_STOCK |
| STK2-12 | El libro de psicotrópicos y estupefacientes no sirve como registro oficial | Riesgo potencial | P2 | Sigue (STK-12); (b) y el reparto 0,33 so | D-13 | FARMACIA_STOCK |
| STK2-13 | No hay unidad de medida ni presentaciones (caja, ampolla, frasco) | Riesgo potencial | P2 | Sigue (STK-09) |  | FARMACIA_STOCK |
| STK2-14 | El catálogo sigue fijo en el código: no se puede dar de alta un producto | Funcionalidad pendiente | P2 | Sigue (STK-14) | D-17 | FARMACIA_STOCK |
| STK2-15 | Los cortes por fecha usan la hora de Londres (UTC), no la de Argentina | Error comprobado | P2 | Sigue (STK-13) | D-18 | FARMACIA_STOCK |
| STK2-16 | En el modo por defecto el servidor acepta cantidades inválidas y el stock se rompe en pantalla | Riesgo potencial | P2 | Nuevo (relacionado con C-08, validación) | D-03 | FARMACIA_STOCK |
| STK2-17 | No hay conteo ciego ni rutina de conteo: el "Conteo del día" está apagado | Funcionalidad pendiente | P2 | Nuevo (antes solo se había leído el códi |  | FARMACIA_STOCK |
| TST2-04 | La batería nunca corre en modo "rechazar": al activarlo fallan 3 pruebas oficiales y los huecos de la validación no se ven | Error comprobado | P2 | Nuevo (la validación es de la etapa 1) | D-03 | TESTING |
| TST2-05 | Todas las pruebas por pantalla entran con la clave común: el modo con usuario personal no se prueba de punta a punta | Riesgo potencial | P2 | Nuevo |  | TESTING |
| TST2-06 | Una prueba oficial pasa con la pantalla rota (falso verde en TST-12) | Error comprobado | P2 | Nuevo (sobre la prueba de TST-12) |  | TESTING |
| TST2-07 | Un solo registro de cirugía incompleto, que el servidor acepta sin aviso, deja sin Control, Farmacia y Reportes a jefa, Administración y Dirección | Error comprobado | P2 | Sigue (TST-12, mismo patrón en otras pan | D-03 | TESTING |
| TST2-08 | Caja y cierres: las reglas nuevas de la etapa 2 tienen prueba del caso feliz y no de los casos donde hoy fallan | Error comprobado | P2 | Nuevo (funciones de la etapa 2) |  | TESTING |
| TST2-09 | Integraciones, backup y carga: ninguna prueba | Riesgo potencial | P2 | Nuevo (Xubio y Treelan son posteriores); |  | TESTING |
| TST2-10 | La lógica de negocio sigue sin poder probarse ni medirse fuera de un navegador | Recomendación de mejora | P2 | Sigue (TST-16) |  | TESTING |
| UX2-03 | Las confirmaciones son un cartel de 2,6 segundos que corta el texto, y el botón queda armado sin límite | Error comprobado | P2 | Nuevo en esta forma. Relacionado con P13 | D-12 | UX_UI |
| UX2-04 | Recibir una orden: el precio por renglón no se confirma, mezcla "con IVA" y "sin IVA" y acepta cualquier valor | Error comprobado | P2 | Nuevo (precio por renglón de los PR 41–5 |  | UX_UI |
| UX2-05 | Sin wifi, al reabrir la app queda "Conectando…" para siempre | Error comprobado | P2 | Sigue (UX-12 punto 6 y nota de P14) |  | UX_UI |
| UX2-06 | Usuarios y permisos e ingreso: desvío de 9 toques, clave sin "copiar", lista repetida y campos sin etiqueta | Recomendación de mejora | P2 | Nuevo (PR 41–53). El Enter en la clave d |  | UX_UI |
| UX2-07 | Nota de crédito y factura en dólares: la nota de crédito está escondida y en la lista parece una factura pagada | Recomendación de mejora | P2 | Nuevo (PR 41–53); el formulario lejos si |  | UX_UI |
| UX2-08 | Entrada de caja con médico parecido: sugiere otros nombres y crea la cuenta nueva al segundo toque | Error comprobado | P2 | Nuevo en esta forma (el aviso es de los  |  | UX_UI |
| UX2-09 | Saldos y arqueo: los saldos quedan debajo de 830 px de pestañas y resumen, y la conciliación no tiene un botón propio | Recomendación de mejora | P2 | Sigue (UX-04) en la estructura; nuevo en |  | UX_UI |
| UX2-10 | Listas muy largas sin paginar y acción principal lejos (Pagar facturas, balance, vencimientos, compras) | Recomendación de mejora | P2 | Sigue (UX-03, UX-06, UX-10) |  | UX_UI |
| ARQ2-14 | Tres memorias dependen de que la lista de registros se reemplace entera: funciona hoy, pero es un contrato que nadie escribió | Recomendación de mejora | P3 | Nuevo (PR 50, 52, 53). |  | ARQUITECTURA |
| ARQ2-15 | Código y textos que quedaron viejos: avisos que ya no son ciertos, piezas sin uso y documentación desfasada | Recomendación de mejora | P3 | Nuevo en parte; `mesTxt` y el conteo apa |  | ARQUITECTURA |
| ARQ2-16 | Deuda heredada sin cambios: portal médico con la app entera, hora del celular y redondeos dispersos | Recomendación de mejora | P3 | Sigue (ARQ-16, ARQ-17, ARQ-18). Relacion |  | ARQUITECTURA |
| BI2-14 | Detalles que quedan del costo con historia: cirugías cargadas tarde, productos sin compras previas | Error comprobado | P3 | Resto de BI-06 (que quedó CORREGIDO en l |  | RENTABILIDAD |
| BI2-16 | "Cuándo se llega" proyecta con una recta y el texto de la tendencia está mal redactado | Recomendación de mejora | P3 | Sigue (BI-11). |  | RENTABILIDAD |
| BI2-17 | Reportes: serie fija "según el Excel 2026" y rótulo ambiguo "N cirugías · $" | Recomendación de mejora | P3 | Sigue (BI-14). |  | RENTABILIDAD |
| BI2-18 | La especialidad de una cirugía se decide por el nombre del cirujano | Riesgo potencial | P3 | Sigue (BI-15). |  | RENTABILIDAD |
| BI2-19 | La regla de reparto de aportes sigue sin confirmar y deja casos sin resolver | Funcionalidad pendiente | P3 | Sigue (BI-16), pendiente de directores. |  | RENTABILIDAD |
| DAT2-18 | Si el almacenamiento chico del celular está lleno, la cola sin conexión no se guarda y la app dice que sí | Error comprobado | P3 | Sigue (resto de DAT-01). | D-14 | INTEGRIDAD_DATOS |
| DAT2-19 | La base no tiene ninguna restricción propia, las migraciones no llevan versión y volver a una versión vieja del servidor desarma las protecciones | Recomendación de mejora | P3 | Sigue (DAT-17 y DAT-18). |  | INTEGRIDAD_DATOS |
| FIN2-13 | Ajustes que confunden: el mismo ajuste sale en la liquidación semanal y en la mensual, y unir dos nombres genera ajustes por todo lo cerrado | Riesgo potencial | P3 | Nuevo |  | FINANCIERA |
| FIN2-14 | Cobro en Caja con el nombre del médico escrito distinto: ahora avisa, pero al segundo toque abre otra cuenta | Riesgo potencial | P3 | Sigue en parte (FIN-05) |  | FINANCIERA |
| FIN2-15 | Costos de insumos: detalles que mueven el costo sin que nadie lo decida | Riesgo potencial | P3 | Sigue en parte (FIN-13) y nuevo |  | FINANCIERA |
| FIN2-16 | Lectura de montos: la coma como separador de miles da un monto mil veces menor | Riesgo potencial | P3 | Sigue (FIN-16) |  | FINANCIERA |
| FIN2-17 | La fecha de carga depende del huso horario del aparato, y una cirugía que pasa la medianoche no cobra tiempo excedido | Error comprobado | P3 | Sigue (FIN-17 y FIN-18) |  | FINANCIERA |
| FIN2-18 | Cheques: tres detalles de criterio (mes de la salida, cheques de terceros en mano, fechas futuras) | Recomendación de mejora | P3 | Nuevo (FIN-08 quedó corregido en lo prin |  | FINANCIERA |
| FIN2-19 | Pagos con forma «Otro» y cobros en dólares por transferencia: figuran en una cuenta que no es | Riesgo potencial | P3 | Nuevo |  | FINANCIERA |
| FIN2-20 | Importaciones: dos movimientos iguales del mismo día se cargan como uno, y los pagos del historial aparecen en la Caja de meses viejos | Error comprobado | P3 | Sigue (FIN-20 y FIN-21) |  | FINANCIERA |
| FIN2-21 | El valor de la hora de tiempo excedido no queda guardado en cada cirugía | Riesgo potencial | P3 | Nuevo |  | FINANCIERA |
| FIN2-22 | «Farmacia: consumo y cobro» agrupa por cirujano y no por la cuenta a la que se cobra | Error comprobado | P3 | Sigue (FIN-23) |  | FINANCIERA |
| INT2-21 | Las integraciones no tienen pruebas automáticas ni un mecanismo común de salida | Recomendación de mejora | P3 | Nuevo |  | INTEGRACIONES |
| PERF2-11 | El login con clave personal frena a todo el servidor mientras calcula | Error comprobado | P3 | Nuevo (los usuarios personales son de la |  | RENDIMIENTO |
| PERF2-12 | Sin apagado ordenado y sin limpieza de sesiones | Recomendación de mejora | P3 | Nuevo. |  | RENDIMIENTO |
| QA2-14 | Stock mínimo: el doble toque en "Aprobar" aprueba también el producto de abajo | Error comprobado | P3 | Nuevo |  | FUNCIONAL |
| QA2-15 | Padrón de proveedores: CUIT inválidos aceptados y nombres casi iguales duplicados | Error comprobado | P3 | Nuevo (PR 53) |  | FUNCIONAL |
| QA2-16 | Un registro rechazado se sigue viendo como guardado y el encabezado dice "todo guardado" | Error comprobado | P3 | Nuevo. Coincide con STK2-21. |  | FUNCIONAL |
| QA2-17 | Acciones de Dirección de un solo toque y sin vuelta atrás | Error comprobado | P3 | Sigue (FUN-22) |  | FUNCIONAL |
| QA2-18 | Mensajes y detalles que confunden | Recomendación de mejora | P3 | Sigue en parte (FUN-09, FUN-18) |  | FUNCIONAL |
| SEC2-16 | Cabeceras: `/login` y `/medico` sin protección de marco; no hay `script-src` | Riesgo potencial | P3 | Sigue (SEG-10), parcial |  | SEGURIDAD |
| SEC2-19 | CSRF: el servidor no valida de dónde viene el pedido; "Salir" es un GET | Riesgo potencial | P3 | Sigue (SEG-16) |  | SEGURIDAD |
| SEC2-20 | Varios menores: usuarios duplicados por mayúsculas, página de login que se rompe con `$`, errores 500, "hecho" falso en el portal, TLS sin verificar | Error comprobado | P3 | (a), (b), (c), (d) Nuevos (PR 41-53). (e |  | SEGURIDAD |
| STK2-18 | "0.500" en una cantidad se guarda como 500 | Riesgo potencial | P3 | Nuevo (efecto secundario del arreglo de  |  | FARMACIA_STOCK |
| STK2-19 | Cargas repetidas a mano que la app no detecta | Riesgo potencial | P3 | Nuevo para (a) y (c); Sigue (STK-16) par |  | FARMACIA_STOCK |
| STK2-20 | No hay depósitos ni transferencias de mercadería | Funcionalidad pendiente | P3 | Sigue (STK-16) |  | FARMACIA_STOCK |
| STK2-21 | Un registro rechazado por el servidor se sigue viendo en pantalla y el aviso no dice cuál fue | Error comprobado | P3 | Nuevo (código de la etapa 0) | D-12 | FARMACIA_STOCK |
| STK2-22 | Productos con costo $ 0: la app los lista, pero deja cargar la cirugía sin aviso | Recomendación de mejora | P3 | Nuevo (la tarjeta "Costos para revisar"  |  | FARMACIA_STOCK |
| TST2-11 | Fragilidades de la propia batería | Riesgo potencial | P3 | Nuevo |  | TESTING |
| TST2-12 | Los 3 pendientes conocidos siguen abiertos y no bloquean nada | Error comprobado | P3 | Sigue (TST-13, TST-14 parcial, TST-15) |  | TESTING |
| UX2-11 | Inicio por perfil: Paula y Juan siguen con la pantalla de una circulante; los directores de solo lectura no tienen resumen | Recomendación de mejora | P3 | Sigue (UX-09), con mejora para administr |  | UX_UI |
| UX2-12 | Accesibilidad y zonas táctiles: chip de 40 px, 4 a 8 px entre botones, campos sin etiqueta, Enter que no entra | Recomendación de mejora | P3 | Sigue (UX-12) |  | UX_UI |
| UX2-13 | Proveedores y "Costos para revisar": informan, pero no llevan a la acción | Recomendación de mejora | P3 | Nuevo (PR 41–53) |  | UX_UI |
| UX2-14 | Cierre de semana: "6 para revisar" sin enlace, botón poco visible y fecha de cierre corrida un día | Recomendación de mejora | P3 | Nuevo (cierre de semana de los PR 41–53) |  | UX_UI |
| UX2-15 | Portal del médico: sigue sin "vencido" ni "cómo pagar" | Recomendación de mejora | P3 | Sigue (UX-08) |  | UX_UI |
