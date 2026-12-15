# Matriz de riesgos

**Auditoría integral, 12/12/2026. Versión auditada: `main` 297cc43.**

## Cómo leer esta matriz

- Los 11 auditores registraron **192 hallazgos**. Muchos son el mismo problema visto desde especialidades distintas.
- La dirección de auditoría los agrupó en **30 problemas de fondo (C-01 a C-30)**. Esos 30 son los que hay que gestionar. Los hallazgos individuales sirven de evidencia y de lista de verificación.
- Gravedad: **P0** crítico (seguridad, pérdida de información o error económico grave), **P1** alto, **P2** medio, **P3** bajo.
- Probabilidad: con qué facilidad ocurre en el uso normal de la clínica.
- Impacto operativo y económico: Bajo / Medio / Alto / Muy alto, a juicio de la dirección de auditoría y con base en la evidencia de cada informe.
- La gravedad de un problema de fondo es la de su hallazgo más grave. Hay una excepción: **C-05**, que la dirección consolidó como P1 aunque contiene un hallazgo P0 (BI-01). La explicación está en el informe ejecutivo.
- PR abierto: el **#38** (backup diario a la Mac) mitiga en parte **C-04** (DAT-02, DAT-08, SEG-12, RND-12). Ningún otro hallazgo cambia con un PR abierto.

## Mapa de calor de los problemas de fondo

| Probabilidad \ Gravedad | P0 Crítico | P1 Alto | P2 Medio |
|---|---|---|---|
| **Alta** | C-01, C-03 | C-05, C-12, C-15, C-16, C-18, C-19, C-20, C-22, C-25, C-26 | C-29, C-30 |
| **Media** | C-02 | C-08, C-09, C-10, C-13, C-14, C-17, C-21, C-23, C-24 | C-27, C-28 |
| **Baja** | C-04 | C-06, C-07, C-11 | — |

**Prioridad absoluta:** C-01, C-02 y C-03, que son críticos y probables. **C-04** es poco probable, pero su impacto (perder la base) es irreparable.

## Los 30 problemas de fondo

| ID | Problema | Módulos | Gravedad | Probabilidad | Impacto operativo | Impacto económico | Hallazgos que lo prueban |
|---|---|---|---|---|---|---|---|
| C-01 | Acceso sin identidad ni permisos en el servidor | Seguridad, todos los módulos | **P0** | Alta | Alto | Alto | SEG-01, ARQ-02, TST-02, FUN-06, SEG-14, SEG-06, UX-01, TST-11, SEG-09, DAT-16, ARQ-16 |
| C-02 | Archivos SVG que ejecutan código | Portal médico, archivos | **P0** | Media | Alto | Alto | SEG-02, TST-04, SEG-17, SEG-10 |
| C-03 | Copia local llena: la app abre casi vacía y pisa datos | Todos (celulares) | **P0** | Alta | Alto | Alto | DAT-01, ARQ-01, RND-01, RND-02, RND-10, INT-14 |
| C-04 | Backups y restauración | Infraestructura | **P0** | Baja | Muy alto | Muy alto | DAT-02, DAT-07, DAT-08, SEG-12, RND-12, RND-08 |
| C-05 | Dirección: resultado modelado que decide aportes | Dirección | **P1** | Alta | Medio | Alto | BI-01, BI-03, BI-05, BI-10, BI-11, BI-12, BI-16, FIN-22, BI-13 |
| C-06 | Sincronización: registros que un celular nunca recibe | Sincronización | **P1** | Baja | Alto | Medio | INT-01, DAT-03 |
| C-07 | Cola sin conexión que descarta o traba registros | Sincronización, Caja | **P1** | Baja | Alto | Medio | DAT-04, TST-06, INT-04, FIN-02, TST-05, DAT-09, TST-09, TST-10 |
| C-08 | El servidor acepta datos inválidos; uno malo traba la app | Todos | **P1** | Media | Alto | Medio | DAT-05, INT-05, ARQ-03, FUN-01, TST-12, UX-02, DAT-15, FUN-17, ARQ-11 |
| C-09 | Escrituras concurrentes que se pisan; "nada se borra" no protegido | Cirugía, stock | **P1** | Media | Medio | Medio | DAT-06, INT-09, ARQ-12, STK-01, STK-02, FUN-02, TST-07, DAT-10, STK-10, DAT-18 |
| C-10 | Sesiones y login | Acceso | **P1** | Media | Medio | Medio | SEG-04, SEG-05, TST-03, TST-14, SEG-15, SEG-16, SEG-18 |
| C-11 | Mails a cualquier destino desde la cuenta de la clínica | Cuenta de médicos, mail | **P1** | Baja | Medio | Alto | SEG-03, INT-10 |
| C-12 | Datos sensibles en los celulares y Ley 25.326 | Celulares, legal | **P1** | Alta | Medio | Medio | SEG-07, SEG-13, INT-11, SEG-11 |
| C-13 | Facturas y pagos a proveedores | Facturas y pagos | **P1** | Media | Medio | Alto | FIN-03, FIN-04, FUN-03, FUN-05, FUN-08, INT-06, DAT-14, FIN-14 |
| C-14 | Plata registrada dos veces o descartada | Caja, importación | **P1** | Media | Medio | Alto | FIN-01, INT-02, INT-03, FIN-20, FIN-12, FIN-21 |
| C-15 | Médicos y proveedores identificados por nombre escrito | Cuenta de médicos, Dirección | **P1** | Alta | Medio | Alto | FIN-05, FUN-21, DAT-11, BI-04, BI-15, INT-07, FUN-22, FIN-23 |
| C-16 | Caja: arqueos, pases, cheques y dólares | Caja | **P1** | Alta | Medio | Alto | FUN-04, FIN-07, FIN-08, FIN-09, FIN-10, BI-17 |
| C-17 | Cantidades y montos mal leídos o sin control | Stock, compras | **P1** | Media | Medio | Medio | STK-03, FUN-07, FUN-10, FUN-11, FUN-15, STK-07, STK-08, STK-11, FUN-12, FIN-16, TST-13, FUN-14 |
| C-18 | Lotes, vencimientos, trazabilidad ANMAT y libro de psicotrópicos | Farmacia, legal | **P1** | Alta | Alto | Medio | STK-04, STK-06, STK-12, FUN-13, STK-09 |
| C-19 | Costo de los insumos (base del costo + 26 %) | Stock, cobro a médicos | **P1** | Alta | Bajo | Alto | STK-05, FUN-09, FIN-13, BI-06, STK-15, STK-16 |
| C-20 | Precios de módulos y reglas de cobro desalineadas | Liquidación, Dirección | **P1** | Alta | Bajo | Alto | BI-02, FIN-06, FIN-15, FIN-19, BI-07, BI-08, BI-09, BI-14 |
| C-21 | Períodos que no se cierran | Liquidación, Dirección | **P1** | Media | Medio | Alto | ARQ-06, FIN-11 |
| C-22 | Lentitud creciente y descarga completa | Todos | **P1** | Alta | Alto | Bajo | RND-03, RND-06, ARQ-04, ARQ-14, ARQ-15, RND-13, RND-09 |
| C-23 | Caídas del servidor | Servidor | **P1** | Media | Alto | Bajo | RND-04, RND-05, RND-11, SEG-15 |
| C-24 | Disco de 1 GB y archivos dentro de la base | Servidor, archivos | **P1** | Media | Alto | Bajo | RND-07, SEG-08, DAT-13 |
| C-25 | Sin pruebas automáticas; código difícil de mantener | Mantenimiento | **P1** | Alta | Medio | Medio | TST-01, TST-16, ARQ-07, ARQ-08, ARQ-18, ARQ-19, ARQ-05, DAT-17 |
| C-26 | Facturación electrónica, Xubio y QR de ARCA | Facturación | **P1** | Alta | Medio | Alto | INT-08, INT-12, INT-13, ARQ-13 |
| C-27 | Números de orden de compra calculados en el celular | Compras | **P2** | Media | Bajo | Bajo | ARQ-09, DAT-12, FUN-16, TST-08 |
| C-28 | Fechas, husos horarios y medianoche | Caja, liquidación, balance | **P2** | Media | Bajo | Medio | ARQ-17, FIN-17, STK-13, FIN-18, TST-15 |
| C-29 | Catálogo y datos maestros fijos en el código | Catálogo | **P2** | Alta | Medio | Bajo | FUN-20, STK-14, ARQ-10, INT-15 |
| C-30 | Experiencia de uso de los módulos nuevos | Pantallas | **P2** | Alta | Medio | Bajo | UX-03, UX-04, UX-05, UX-06, UX-07, UX-08, UX-09, UX-10, UX-11, UX-12, UX-13, UX-14, FUN-18, FUN-19 |

## Problemas que cruzan varios módulos

| Causa raíz | Problemas que genera |
|---|---|
| El servidor guarda cualquier cosa que le manden y no sabe quién la manda | C-01, C-08, C-09, C-11, C-13, C-14 y la trazabilidad (SEG-06) |
| Toda la base baja a cada celular y se calcula ahí | C-03, C-06, C-12, C-22 y el portal médico con la app completa (ARQ-16) |
| Médicos, proveedores y productos identificados por texto o fijos en el código | C-15, C-26, C-29 y la rentabilidad por prestación (BI-15) |
| Montos y cuentas que se recalculan siempre con lo de hoy | C-05, C-19, C-20, C-21 |
| Sin pruebas automáticas | Cada arreglo puede romper otra cosa (C-25). Por eso la batería de pruebas se adopta en la etapa 0 |

## Los 192 hallazgos individuales

Ordenados por gravedad. El detalle de cada uno (los 16 campos) está en el informe que se indica.

| ID | Hallazgo | Informe | Tipo | Gravedad | Probabilidad | Grupo |
|---|---|---|---|---|---|---|
| ARQ-01 | Con la base grande, el celular abre la app casi vacía y pisa datos compartidos | AUDITORIA_ARQUITECTURA | Error comprobado | P0 | Alta | C-03 |
| ARQ-02 | El servidor es un almacén genérico: no conoce al usuario, no valida ni aplica permisos | AUDITORIA_ARQUITECTURA | Vulnerabilidad confirmada | P0 | Media | C-01 |
| BI-01 | El resultado ("Gana/Pierde", "pérdida a cubrir") no sale de datos reales y decide los aportes de los socios | AUDITORIA_RENTABILIDAD | Error comprobado | P0 | Alta | C-05 |
| DAT-01 | Cuando la copia local pasa de ~5 MB, la app "olvida" en silencio todo lo anterior al recargar | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P0 | Alta | C-03 |
| DAT-02 | No hay ninguna copia de seguridad automática probada en main; `/api/backup` es incompleto y no tiene cómo restaurarse | AUDITORIA_INTEGRIDAD_DATOS | Riesgo potencial | P0 | Baja | C-04 |
| RND-01 | A los ~7 meses de datos, la copia local no entra en `localStorage`: al reabrir, la app muestra casi todo vacío | AUDITORIA_RENDIMIENTO | Error comprobado | P0 | Alta | C-03 |
| SEG-01 | Roles solo en el navegador: con la clave común se lee todo y se escribe, pisa o anula cualquier registro | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P0 | Alta | C-01 |
| SEG-02 | XSS almacenado con archivos SVG (`/_blob` sin sandbox): un médico roba la base y genera códigos de otros médicos | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P0 | Media | C-02 |
| TST-02 | El servidor no conoce usuarias ni roles ni valida el contenido: cualquiera con la clave común carga, firma como otra, anula o pisa registros de plata | AUDITORIA_TESTING | Vulnerabilidad confirmada | P0 | Media | C-01 |
| TST-04 | Un adjunto SVG ejecuta código con la sesión de quien lo abre (incluso si lo subió un médico) | AUDITORIA_TESTING | Vulnerabilidad confirmada | P0 | Baja | C-02 |
| ARQ-03 | Un solo registro mal formado deja la app trabada para todos | AUDITORIA_ARQUITECTURA | Error comprobado | P1 | Baja | C-08 |
| ARQ-04 | Cada celular baja toda la base y recalcula todo: no escala | AUDITORIA_ARQUITECTURA | Riesgo potencial | P1 | Alta | C-22 |
| ARQ-05 | Modelo de datos sin esquema ni claves: 31 tipos en una tabla y relaciones por nombre | AUDITORIA_ARQUITECTURA | Riesgo potencial | P1 | Alta | C-25 |
| ARQ-06 | Las cuentas de plata no quedan "cerradas": se recalculan en cada celular con el código del día | AUDITORIA_ARQUITECTURA | Riesgo potencial | P1 | Media | C-21 |
| ARQ-07 | Monolito de 430 KB sin módulos, sin pruebas y con nombres crípticos | AUDITORIA_ARQUITECTURA | Riesgo potencial | P1 | Alta | C-25 |
| BI-02 | Precios de los módulos duplicados y desalineados entre Dirección y Liquidación (oftalmología $ 718.000 contra $ 598.000) | AUDITORIA_RENTABILIDAD | Error comprobado | P1 | Alta | C-20 |
| BI-03 | Con datos insuficientes los indicadores se muestran como exactos (valores por defecto escondidos en el código) | AUDITORIA_RENTABILIDAD | Error comprobado | P1 | Alta | C-05 |
| BI-04 | Aportes: la app atribuye a un no socio cirugías de otros médicos (coincidencia parcial de palabras) | AUDITORIA_RENTABILIDAD | Error comprobado | P1 | Media | C-15 |
| BI-05 | Los meses cerrados se recalculan con los gastos y precios de hoy (no hay historia por período) | AUDITORIA_RENTABILIDAD | Error comprobado | P1 | Alta | C-05 |
| BI-06 | El costo de insumos se revaloriza al último precio de compra: Insumos y Reportes muestran costos distintos de las mismas cirugías | AUDITORIA_RENTABILIDAD | Error comprobado | P1 | Alta | C-19 |
| DAT-03 | Lectura incremental por `seq`: un celular puede no recibir nunca un registro si dos escrituras confirman fuera de orden | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P1 | Baja | C-06 |
| DAT-04 | Un rechazo (400) dentro de un lote descarta un registro válido; cerrar el aviso borra los rechazados para siempre | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P1 | Baja | C-07 |
| DAT-05 | El servidor no valida el contenido: acepta registros sin cantidad, con cantidad de texto o fechas imposibles, y eso rompe el stock | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P1 | Media | C-08 |
| DAT-06 | "Nada se borra" no está protegido: `set` reemplaza registros enteros, `update` puede sacar la anulación y el historial no guarda el valor anterior ni quién hizo el cambio | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P1 | Media | C-09 |
| DAT-07 | Restaurar una copia deja a los celulares "ciegos": la secuencia retrocede y no ven lo nuevo | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P1 | Alta | C-04 |
| DAT-08 | Backup a la Mac (PR #38): completo y restaurable, pero una sola copia, sin cifrar, con credencial de escritura y sin prueba de restauración | AUDITORIA_INTEGRIDAD_DATOS | Recomendación de mejora | P1 | Media | C-04 |
| FIN-01 | Doble toque en "Guardar" con comprobante: la plata se registra dos veces | AUDITORIA_FINANCIERA | Error comprobado | P1 | Media | C-14 |
| FIN-02 | Un registro con un carácter nulo bloquea para siempre la cola del celular (incluidos los pagos siguientes) | AUDITORIA_FINANCIERA | Error comprobado | P1 | Baja | C-07 |
| FIN-03 | Facturas de proveedor: se acepta la misma factura dos veces, se paga de más y al anular quedan pagos sueltos | AUDITORIA_FINANCIERA | Error comprobado | P1 | Media | C-13 |
| FIN-04 | Un "pago" con forma "Cuenta corriente" da la factura por pagada y cuenta como salida de caja, sin que salga plata | AUDITORIA_FINANCIERA | Error comprobado | P1 | Media | C-13 |
| FIN-05 | Cobro cargado en Caja con el nombre del médico escrito distinto: se abre otra cuenta y la deuda queda vencida | AUDITORIA_FINANCIERA | Error comprobado | P1 | Media | C-15 |
| FUN-01 | Una cirugía guardada sin fecha traba el Inicio de Administración y Dirección | AUDITORIA_FUNCIONAL | Error comprobado | P1 | Media | C-08 |
| FUN-02 | Un borrador viejo de "Cargar lo usado" pisa el consumo de otra persona y reabre una cirugía cerrada | AUDITORIA_FUNCIONAL | Error comprobado | P1 | Media | C-09 |
| FUN-03 | Al anular una factura ya pagada, el pago sigue vivo: baja el banco pero no figura con el proveedor | AUDITORIA_FUNCIONAL | Error comprobado | P1 | Media | C-13 |
| FUN-04 | Caja: lo cargado con la misma fecha del último arqueo no cuenta en el saldo; los pases no controlan el saldo | AUDITORIA_FUNCIONAL | Error comprobado | P1 | Alta | C-16 |
| FUN-05 | Se puede cargar dos veces la misma factura (mismo proveedor y número) | AUDITORIA_FUNCIONAL | Error comprobado | P1 | Media | C-13 |
| FUN-06 | Los permisos existen solo en la pantalla: el usuario "solo ver" puede grabar en la base | AUDITORIA_FUNCIONAL | Vulnerabilidad confirmada | P1 | Baja | C-01 |
| INT-01 | Un celular puede no recibir nunca un registro guardado (hueco en la sincronización por `seq`) | AUDITORIA_INTEGRACIONES | Error comprobado | P1 | Baja | C-06 |
| INT-02 | Importar el mismo Excel desde dos celulares duplica movimientos (incluye cobros a médicos) | AUDITORIA_INTEGRACIONES | Error comprobado | P1 | Media | C-14 |
| INT-03 | La importación descarta en silencio movimientos legítimos iguales (dos cafés el mismo día) | AUDITORIA_INTEGRACIONES | Error comprobado | P1 | Media | C-14 |
| INT-04 | Un registro rechazado en la cola sin conexión arrastra registros buenos del mismo envío | AUDITORIA_INTEGRACIONES | Error comprobado | P1 | Baja | C-07 |
| INT-05 | API genérica sin contrato: el servidor acepta cualquier dato (montos en texto, tipos inventados, pagos a facturas inexistentes) | AUDITORIA_INTEGRACIONES | Error comprobado | P1 | Media | C-08 |
| INT-06 | Facturas de proveedor duplicadas y pagos sin control contra el saldo | AUDITORIA_INTEGRACIONES | Error comprobado | P1 | Media | C-13 |
| INT-07 | Proveedores y médicos identificados por texto; sin padrón ni CUIT obligatorio | AUDITORIA_INTEGRACIONES | Riesgo potencial | P1 | Alta | C-15 |
| INT-08 | Facturación electrónica (AFIP/ARCA) y exportación a Xubio: inexistentes y sin modelo de datos que las soporte | AUDITORIA_INTEGRACIONES | Funcionalidad pendiente | P1 | Alta | C-26 |
| INT-09 | Escrituras de reemplazo completo sin control de versión: un `set` tardío deshace una anulación | AUDITORIA_INTEGRACIONES | Error comprobado | P1 | Baja | C-09 |
| RND-02 | Con el cache roto, la app reescribe faltantes automáticos ya anulados o pedidos | AUDITORIA_RENDIMIENTO | Error comprobado | P1 | Alta | C-03 |
| RND-03 | Las pantallas tardan cada vez más (curva casi cuadrática) y cada cambio de otra usuaria congela el celular | AUDITORIA_RENDIMIENTO | Error comprobado | P1 | Alta | C-22 |
| RND-04 | El servidor se cae entero si la base corta las conexiones (falta `pool.on('error')`) | AUDITORIA_RENDIMIENTO | Error comprobado | P1 | Media | C-23 |
| RND-05 | Si la base no responde, el pool queda colgado para siempre y `/healthz` sigue diciendo "ok" | AUDITORIA_RENDIMIENTO | Error comprobado | P1 | Baja | C-23 |
| RND-06 | Cada apertura baja todo el historial, sin comprimir (9 MB con 1 año, 45 MB con 5) | AUDITORIA_RENDIMIENTO | Error comprobado | P1 | Alta | C-22 |
| RND-07 | Disco de 1 GB: las fotos y PDF van dentro de Postgres, sin límite ni limpieza | AUDITORIA_RENDIMIENTO | Riesgo potencial | P1 | Media | C-24 |
| SEG-03 | Envío de mails desde la cuenta de la clínica a cualquier destino con PDF y texto arbitrarios | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P1 | Media | C-11 |
| SEG-04 | Sesiones de 180 días no revocables: "Salir" y el cambio de clave no cortan el acceso | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P1 | Alta | C-10 |
| SEG-05 | El freno de fuerza bruta se saltea con X-Forwarded-For y permite bloquear el login de la clínica | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P1 | Alta | C-10 |
| SEG-06 | Trazabilidad no confiable: el "usuario" lo pone el celular, el historial no guarda identidad, IP ni sesión | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P1 | Alta | C-01 |
| SEG-07 | Toda la base (sueldos, caja, pacientes) queda en el localStorage de cada celular y se ve sin red después de "Salir" | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P1 | Alta | C-12 |
| SEG-08 | Archivos de 8 MB sin límite de cantidad (también desde el portal médico): se puede llenar la base de 1 GB en segundos | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P1 | Media | C-24 |
| STK-01 | Dos celulares cierran la misma cirugía: el último pisa la devolución sin aviso | AUDITORIA_FARMACIA_STOCK | Error comprobado | P1 | Media | C-09 |
| STK-02 | Guardar "lo usado" después del cierre reabre la cirugía y descuenta todo lo entregado | AUDITORIA_FARMACIA_STOCK | Error comprobado | P1 | Media | C-09 |
| STK-03 | "1.000" en una cantidad se guarda como 1 (error por mil en ingresos, recepciones y conteos) | AUDITORIA_FARMACIA_STOCK | Error comprobado | P1 | Media | C-17 |
| STK-04 | Lotes y vencimientos: no hay stock por lote, ni FEFO, ni aviso al usar o ingresar algo vencido | AUDITORIA_FARMACIA_STOCK | Error comprobado | P1 | Alta | C-18 |
| STK-05 | El costo de lo comprado con orden de compra queda en el precio estimado de la orden, no en el de la factura | AUDITORIA_FARMACIA_STOCK | Error comprobado | P1 | Alta | C-19 |
| STK-06 | No hay trazabilidad producto → lote → paciente (ANMAT) | AUDITORIA_FARMACIA_STOCK | Funcionalidad pendiente | P1 | Alta | C-18 |
| TST-01 | No existe ninguna prueba automatizada ni integración continua | AUDITORIA_TESTING | Riesgo potencial | P1 | Alta | C-25 |
| TST-03 | El freno de intentos de clave se evade cambiando el encabezado X-Forwarded-For | AUDITORIA_TESTING | Vulnerabilidad confirmada | P1 | Media | C-10 |
| TST-06 | Si un envío de la cola tiene un registro inválido, el celular descarta un registro válido | AUDITORIA_TESTING | Error comprobado | P1 | Baja | C-07 |
| TST-12 | Una cirugía guardada con la fecha borrada deja a Administración y a Dirección sin poder entrar a la app | AUDITORIA_TESTING | Error comprobado | P1 | Media | C-08 |
| UX-01 | Las circulantes y la jefa ven los sueldos y la Caja en "Últimos registros" y Movimientos | AUDITORIA_UX_UI | Error comprobado | P1 | Alta | C-01 |
| UX-02 | Importar Caja desde Excel guarda fechas imposibles, médicos inexistentes y salidas sin concepto | AUDITORIA_UX_UI | Error comprobado | P1 | Media | C-08 |
| ARQ-08 | Función `provDe` duplicada: la sugerencia de último proveedor nunca funciona | AUDITORIA_ARQUITECTURA | Error comprobado | P2 | Alta | C-25 |
| ARQ-09 | Numeración e identificadores se generan en el celular | AUDITORIA_ARQUITECTURA | Riesgo potencial | P2 | Media | C-27 |
| ARQ-10 | Datos maestros escritos en el código | AUDITORIA_ARQUITECTURA | Recomendación de mejora | P2 | Alta | C-29 |
| ARQ-11 | Errores tragados en silencio y sin registro centralizado | AUDITORIA_ARQUITECTURA | Riesgo potencial | P2 | Alta | C-08 |
| ARQ-12 | Escrituras concurrentes: "el último que escribe gana" | AUDITORIA_ARQUITECTURA | Riesgo potencial | P2 | Baja | C-09 |
| ARQ-13 | Funcionalidades clave pendientes sin lugar en la arquitectura | AUDITORIA_ARQUITECTURA | Funcionalidad pendiente | P2 | Alta | C-26 |
| ARQ-14 | Recálculo completo múltiple por cada cambio | AUDITORIA_ARQUITECTURA | Error comprobado | P2 | Alta | C-22 |
| BI-07 | Reportes "Total a facturar por médico" no coincide con la Liquidación (omite el tiempo excedido y agrupa distinto) | AUDITORIA_RENTABILIDAD | Error comprobado | P2 | Alta | C-20 |
| BI-08 | Insumos: "% de los módulos cobrados" y "cirugías a pérdida" mezclan bases (con y sin IVA, tiempo excedido, liquidado contra cobrado) | AUDITORIA_RENTABILIDAD | Error comprobado | P2 | Alta | C-20 |
| BI-09 | "Impuestos sobre lo cobrado" (%) se aplica distinto en Break-even y en Precio de módulos | AUDITORIA_RENTABILIDAD | Error comprobado | P2 | Media | C-20 |
| BI-10 | Dirección no usa la actividad ni la cobranza que la app ya registra | AUDITORIA_RENTABILIDAD | Recomendación de mejora | P2 | Alta | C-05 |
| BI-11 | "Cuándo se llega" y la proyección dan plazos exactos a partir de una recta y una estacionalidad fija | AUDITORIA_RENTABILIDAD | Riesgo potencial | P2 | Media | C-05 |
| BI-12 | La importación de datos de Dirección escribe sin validar ni previsualizar y no tiene deshacer | AUDITORIA_RENTABILIDAD | Riesgo potencial | P2 | Media | C-05 |
| BI-13 | Funcionalidad pendiente: facturación, comparación entre períodos, centros de costo y gasto por categoría en el tiempo | AUDITORIA_RENTABILIDAD | Funcionalidad pendiente | P2 | Alta | C-05 |
| DAT-09 | Si una cola tiene un registro que da error 500 o 413, se traba entera y la app dice "Sin conexión" | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P2 | Baja | C-07 |
| DAT-10 | Los flujos de varias escrituras no son atómicos (armar OC, recibir mercadería, anular OC) | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P2 | Media | C-09 |
| DAT-11 | Relaciones por nombre de texto: un cargo con el nombre del médico mal escrito no le aparece en el portal; alias con reglas distintas en servidor y app | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P2 | Alta | C-15 |
| DAT-12 | Número de OC calculado en el celular; la renumeración depende de que vuelva a entrar quien la creó, aunque la OC ya se haya mandado | AUDITORIA_INTEGRIDAD_DATOS | Riesgo potencial | P2 | Media | C-27 |
| DAT-13 | Fotos y PDF dentro de Postgres en un disco de 1 GB, sin control de huérfanos ni de espacio | AUDITORIA_INTEGRIDAD_DATOS | Riesgo potencial | P2 | Media | C-24 |
| DAT-14 | Registros que quedan colgados: factura anulada con pagos, OC anulada con ingresos, productos y proveedores solo en el código | AUDITORIA_INTEGRIDAD_DATOS | Riesgo potencial | P2 | Media | C-13 |
| FIN-06 | IVA en plástica: insumos y tiempo excedido van dentro de un total "con IVA" sin sumarles IVA (margen real del 4 %, no del 26 %) | AUDITORIA_FINANCIERA | Riesgo potencial | P2 | Alta | C-20 |
| FIN-07 | Arqueo: lo cargado tarde con fecha igual o anterior al último arqueo desaparece del saldo sin aviso | AUDITORIA_FINANCIERA | Error comprobado | P2 | Media | C-16 |
| FIN-08 | E-cheq y cheques diferidos bajan el banco el día que se cargan, no el día que se cobran | AUDITORIA_FINANCIERA | Error comprobado | P2 | Alta | C-16 |
| FIN-09 | Dólares: cobro sin cotización que nunca descuenta, y exportar/importar Excel lo pasa a pesos | AUDITORIA_FINANCIERA | Error comprobado | P2 | Media | C-16 |
| FIN-10 | Sueldos: el descuento de adelanto se pierde si el sueldo va solo en sobre, y un adelanto se guarda aunque el aviso diga que no | AUDITORIA_FINANCIERA | Error comprobado | P2 | Baja | C-16 |
| FIN-11 | Pasar el cobro de una cirugía ya pagada a otra cuenta, o corregirla después, cambia saldos sin aviso (no hay cierre de período) | AUDITORIA_FINANCIERA | Error comprobado | P2 | Media | C-21 |
| FIN-12 | Cobros duplicados entre Caja, cuenta del médico y "Plástica de hoy: para cobrar ahora" | AUDITORIA_FINANCIERA | Riesgo potencial | P2 | Media | C-14 |
| FIN-13 | Costos de insumos: un ingreso sin precio "rejuvenece" el costo, y los productos con costo $ 0 se cobran $ 0 sin aviso | AUDITORIA_FINANCIERA | Error comprobado | P2 | Alta | C-19 |
| FIN-14 | No se pueden cargar notas de crédito ni facturas en dólares | AUDITORIA_FINANCIERA | Funcionalidad pendiente | P2 | Media | C-13 |
| FIN-15 | La app no arma el renglón mensual de IVA (Devoto y socios); Devoto se cobra con IVA incluido | AUDITORIA_FINANCIERA | Funcionalidad pendiente | P2 | Alta | C-20 |
| FIN-16 | Parseo de montos: el bug de miles está corregido, pero el formato con coma de miles da montos 1000 veces menores | AUDITORIA_FINANCIERA | Riesgo potencial | P2 | Baja | C-17 |
| FIN-22 | No hay vista de resultado (devengado): Caja es flujo de fondos y Dirección usa números cargados a mano | AUDITORIA_FINANCIERA | Recomendación de mejora | P2 | Alta | C-05 |
| FUN-07 | Las cantidades con punto de miles se leen como decimales ("1.000" → 1) y se aceptan textos ("10abc" → 10) | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Baja | C-17 |
| FUN-08 | Pagos mayores que la deuda, sin aviso (proveedores y médicos) | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Media | C-13 |
| FUN-09 | Un precio de ingreso mal confirmado se vuelve la referencia y se propaga | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Baja | C-19 |
| FUN-10 | Cantidad de un insumo en la cirugía: 0, negativos o texto se ignoran en silencio | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Media | C-17 |
| FUN-11 | Bajas y roturas mayores que el stock se aceptan y dejan stock negativo | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Baja | C-17 |
| FUN-12 | Recepción de OC: se recibe de más sin aviso, los renglones con texto se ignoran y se puede recibir antes de pedirla | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Media | C-17 |
| FUN-13 | Ingreso con vencimiento ya pasado o sin lote: se acepta sin aviso | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Media | C-18 |
| FUN-14 | Anular una OC recibida en parte devuelve todo a "pendiente", incluido lo que ya llegó | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Baja | C-17 |
| FUN-20 | No existe el alta de producto desde la app | AUDITORIA_FUNCIONAL | Funcionalidad pendiente | P2 | Alta | C-29 |
| FUN-21 | Médicos con nombre parecido: cuentas separadas sin aviso al cargar | AUDITORIA_FUNCIONAL | Error comprobado | P2 | Media | C-15 |
| INT-10 | Mail de liquidaciones: sin registro del lado del servidor, sin idempotencia y con PDF armado por el cliente | AUDITORIA_INTEGRACIONES | Riesgo potencial | P2 | Media | C-11 |
| INT-11 | Lectura de facturas con IA: datos a un tercero, costo y errores sin registro | AUDITORIA_INTEGRACIONES | Riesgo potencial | P2 | Media | C-12 |
| INT-12 | El QR AFIP se acepta sin validar CUIT, receptor, CAE ni tipo de comprobante | AUDITORIA_INTEGRACIONES | Error comprobado | P2 | Media | C-26 |
| INT-13 | Registro de eventos insuficiente para auditoría e integraciones | AUDITORIA_INTEGRACIONES | Riesgo potencial | P2 | Alta | C-26 |
| INT-14 | La copia local crece sin límite y puede impedir guardar la cola sin conexión | AUDITORIA_INTEGRACIONES | Riesgo potencial | P2 | Media | C-03 |
| RND-08 | `/api/backup` arma todo en memoria: con 5 años, dos descargas a la vez matan el proceso | AUDITORIA_RENDIMIENTO | Error comprobado | P2 | Baja | C-04 |
| RND-09 | Portal de médicos: cada consulta de 5 s recorre toda la tabla (sin índices sobre `data->>'t'`) | AUDITORIA_RENDIMIENTO | Riesgo potencial | P2 | Media | C-22 |
| RND-10 | Con cola sin conexión y `localStorage` casi lleno, lo pendiente no queda guardado aunque el aviso diga que sí | AUDITORIA_RENDIMIENTO | Error comprobado | P2 | Baja | C-03 |
| RND-11 | Aperturas en frío simultáneas y blobs de 8 MB: picos de memoria cerca de los 512 MB | AUDITORIA_RENDIMIENTO | Riesgo potencial | P2 | Media | C-23 |
| RND-12 | Disponibilidad: una sola instancia, base sin réplica y respaldo externo todavía pendiente | AUDITORIA_RENDIMIENTO | Recomendación de mejora | P2 | Baja | C-04 |
| SEG-09 | Portal médico: cualquiera del equipo puede unir alias y hacer que un médico vea la cuenta de otro | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P2 | Baja | C-01 |
| SEG-10 | Faltan cabeceras de seguridad (CSP, HSTS, frame-ancestors) y los archivos quedan un año en la caché del celular | AUDITORIA_SEGURIDAD | Riesgo potencial | P2 | Media | C-02 |
| SEG-11 | Lectura de facturas con IA sin tope real de gasto (límite por IP salteable) | AUDITORIA_SEGURIDAD | Riesgo potencial | P2 | Baja | C-12 |
| SEG-12 | Backups: `/api/backup` incompleto y abierto a todo el equipo; el dump del PR #38 sale sin cifrar y usa una credencial con escritura | AUDITORIA_SEGURIDAD | Riesgo potencial | P2 | Media | C-04 |
| SEG-13 | Datos de salud y financieros: brechas frente a la Ley 25.326 (seguridad, registro, transferencia internacional) | AUDITORIA_SEGURIDAD | Recomendación de mejora | P2 | Media | C-12 |
| SEG-14 | Clave de Dirección compartida: "Directores (solo ver)" escribe igual, y `dir_log` no guarda quién | AUDITORIA_SEGURIDAD | Riesgo potencial | P2 | Media | C-01 |
| STK-07 | Se puede consumir más de lo que hay: stock negativo sin aviso y fuera de la valorización | AUDITORIA_FARMACIA_STOCK | Error comprobado | P2 | Alta | C-17 |
| STK-08 | Anular un ingreso ya consumido deja el stock negativo sin aviso | AUDITORIA_FARMACIA_STOCK | Error comprobado | P2 | Media | C-17 |
| STK-09 | No hay unidad de medida ni conversión (caja, unidad, ampolla, frasco) | AUDITORIA_FARMACIA_STOCK | Riesgo potencial | P2 | Media | C-18 |
| STK-10 | Un conteo hecho con datos desactualizados deja el stock mal | AUDITORIA_FARMACIA_STOCK | Error comprobado | P2 | Media | C-09 |
| STK-11 | Se puede recibir más de lo pedido en una OC sin aviso | AUDITORIA_FARMACIA_STOCK | Error comprobado | P2 | Media | C-17 |
| STK-12 | El libro de psicotrópicos y estupefacientes no sirve como registro oficial | AUDITORIA_FARMACIA_STOCK | Recomendación de mejora | P2 | Alta | C-18 |
| STK-13 | "Stock para el balance" corta los ingresos y ajustes por fecha UTC | AUDITORIA_FARMACIA_STOCK | Error comprobado | P2 | Media | C-28 |
| STK-14 | Catálogo y stock inicial fijos en el código | AUDITORIA_FARMACIA_STOCK | Funcionalidad pendiente | P2 | Alta | C-29 |
| TST-05 | Un registro que el server no puede guardar (500, o cuerpo > 2 MB) traba para siempre la cola de ese celular | AUDITORIA_TESTING | Error comprobado | P2 | Baja | C-07 |
| TST-07 | Dos personas que agregan a la misma lista de un registro a la vez: se pierde una | AUDITORIA_TESTING | Error comprobado | P2 | Baja | C-09 |
| TST-08 | Un número de OC repetido solo se corrige si la autora de la más nueva vuelve a abrir la app | AUDITORIA_TESTING | Error comprobado | P2 | Media | C-27 |
| TST-11 | Cualquiera con la clave del equipo puede unir dos médicos y que uno vea los pacientes y la cuenta del otro | AUDITORIA_TESTING | Vulnerabilidad confirmada | P2 | Baja | C-01 |
| TST-14 | Salir no cierra la sesión: una cookie copiada sigue sirviendo 180 días | AUDITORIA_TESTING | Vulnerabilidad confirmada | P2 | Baja | C-10 |
| TST-16 | La lógica de negocio no se puede probar en Node sin un navegador: está en un único script de 408 KB con estado global | AUDITORIA_TESTING | Recomendación de mejora | P2 | Alta | C-25 |
| UX-03 | Pagar varias facturas: al marcar no pasa nada visible y el botón queda varias pantallas abajo | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| UX-04 | Caja: 9 pestañas en 5 renglones, el resumen del mes repetido abajo y un mes que manda desde el pie | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| UX-05 | Sueldos: planilla de 16 personas con un botón por persona (5.743 px) y "Cargar pago" que salta arriba sin foco | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| UX-06 | Stock para el balance: 339 productos sin paginar y el precio de reposición se carga de a uno | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| UX-07 | Facturas: el formulario quedó debajo del saldo por proveedor y la lectura de QR habla en jerga | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| UX-08 | Cuenta del médico y portal: el saldo parcial no sigue el orden visual y el portal no dice qué está vencido ni cómo pagar | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| UX-09 | Inicio por perfil incompleto: la jefa y el director abren con "Entregar un canasto" y administración con stock | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| UX-10 | Listas que siguen sin paginar o desplegadas: Vencimientos, "Sin proveedor", Stock mínimo y Movimientos | AUDITORIA_UX_UI | Recomendación de mejora | P2 | Alta | C-30 |
| ARQ-15 | Sin compresión HTTP y sin caché del HTML | AUDITORIA_ARQUITECTURA | Recomendación de mejora | P3 | Alta | C-22 |
| ARQ-16 | El portal del médico recibe la app entera | AUDITORIA_ARQUITECTURA | Riesgo potencial | P3 | Alta | C-01 |
| ARQ-17 | Fechas locales y horas UTC mezcladas | AUDITORIA_ARQUITECTURA | Riesgo potencial | P3 | Media | C-28 |
| ARQ-18 | Importes en coma flotante con redondeos dispersos | AUDITORIA_ARQUITECTURA | Recomendación de mejora | P3 | Media | C-25 |
| ARQ-19 | Dirección: configuración clave-valor y supuestos financieros escritos en el código | AUDITORIA_ARQUITECTURA | Recomendación de mejora | P3 | Media | C-25 |
| BI-14 | Reportes: serie fija "Salidas según el Excel 2026" y rótulo ambiguo "N cirugías · $X" | AUDITORIA_RENTABILIDAD | Recomendación de mejora | P3 | Alta | C-20 |
| BI-15 | La especialidad (grupo) se decide por el nombre del cirujano | AUDITORIA_RENTABILIDAD | Riesgo potencial | P3 | Baja | C-15 |
| BI-16 | La regla de reparto de aportes está en el código sin confirmación explícita de los socios | AUDITORIA_RENTABILIDAD | Recomendación de mejora | P3 | Media | C-05 |
| BI-17 | Caja: "diferencia en pesos" ignora los dólares y se puede leer como resultado | AUDITORIA_RENTABILIDAD | Recomendación de mejora | P3 | Media | C-16 |
| DAT-15 | Un `update` sobre un id inexistente crea un registro a medias | AUDITORIA_INTEGRIDAD_DATOS | Error comprobado | P3 | Baja | C-08 |
| DAT-16 | Hora y autor los pone el celular; el servidor no expone su propia hora; `/api/backup` lo descarga cualquiera con la clave común | AUDITORIA_INTEGRIDAD_DATOS | Riesgo potencial | P3 | Media | C-01 |
| DAT-17 | Migraciones sin versionar (`CREATE … IF NOT EXISTS`) | AUDITORIA_INTEGRIDAD_DATOS | Recomendación de mejora | P3 | Media | C-25 |
| DAT-18 | Accesos de médicos: `DELETE` físico y sin autor (excepción a "nada se borra") | AUDITORIA_INTEGRIDAD_DATOS | Recomendación de mejora | P3 | Baja | C-09 |
| FIN-17 | La fecha de las cargas depende del huso horario del celular | AUDITORIA_FINANCIERA | Riesgo potencial | P3 | Baja | C-28 |
| FIN-18 | Una cirugía que pasa la medianoche no se puede cargar con horario (no cobra tiempo excedido) | AUDITORIA_FINANCIERA | Error comprobado | P3 | Baja | C-28 |
| FIN-19 | El módulo incluye primero lo más barato (se cobra aparte lo más caro): regla no visible para los médicos | AUDITORIA_FINANCIERA | Recomendación de mejora | P3 | Alta | C-20 |
| FIN-20 | Importación de Caja: dos movimientos iguales del mismo día se toman como uno | AUDITORIA_FINANCIERA | Riesgo potencial | P3 | Baja | C-14 |
| FIN-21 | Pagos del historial importado aparecen como plata que entró en meses pasados y como movimiento de banco | AUDITORIA_FINANCIERA | Error comprobado | P3 | Media | C-14 |
| FIN-23 | "Farmacia: consumo y cobro" agrupa por cirujano y no por la cuenta a la que se cobra | AUDITORIA_FINANCIERA | Error comprobado | P3 | Media | C-15 |
| FUN-15 | Cierre de cirugía: se acepta "volvió" mayor que lo entregado | AUDITORIA_FUNCIONAL | Error comprobado | P3 | Baja | C-17 |
| FUN-16 | Número de OC: se renumera después, en silencio, y el aviso mostró el número viejo | AUDITORIA_FUNCIONAL | Riesgo potencial | P3 | Baja | C-27 |
| FUN-17 | Fechas futuras o raras aceptadas sin aviso; el año se muestra con 2 cifras | AUDITORIA_FUNCIONAL | Error comprobado | P3 | Media | C-08 |
| FUN-18 | Mensajes y confirmaciones que confunden | AUDITORIA_FUNCIONAL | Recomendación de mejora | P3 | Media | C-30 |
| FUN-19 | Búsqueda y listados: casos que todavía no encuentran o se cortan | AUDITORIA_FUNCIONAL | Error comprobado | P3 | Media | C-30 |
| FUN-22 | "Generar código de acceso" anula el código anterior del médico sin pedir confirmación | AUDITORIA_FUNCIONAL | Error comprobado | P3 | Baja | C-15 |
| INT-15 | Treelan: datos cargados a mano en el código e importación JSON sin esquema ni trazabilidad | AUDITORIA_INTEGRACIONES | Funcionalidad pendiente | P3 | Alta | C-29 |
| RND-13 | `app.html` (431 KB) se baja entera, sin comprimir, en cada apertura | AUDITORIA_RENDIMIENTO | Recomendación de mejora | P3 | Alta | C-22 |
| SEG-15 | El mapa del freno por IP crece sin límite (consumo de memoria) | AUDITORIA_SEGURIDAD | Vulnerabilidad confirmada | P3 | Baja | C-10, C-23 |
| SEG-16 | CSRF: hoy lo frena SameSite=Lax, pero el servidor no valida Origin ni Content-Type; "Salir" se dispara desde otro sitio | AUDITORIA_SEGURIDAD | Riesgo potencial | P3 | Baja | C-10 |
| SEG-17 | Portal médico: puede apuntar su ficha a cualquier blob, y lo que se ignora devuelve "hecho" | AUDITORIA_SEGURIDAD | Riesgo potencial | P3 | Baja | C-02 |
| SEG-18 | Conexión a Postgres externo con TLS sin verificar certificado | AUDITORIA_SEGURIDAD | Riesgo potencial | P3 | Baja | C-10 |
| STK-15 | Cambiar el IVA de un producto recalcula el costo de todas sus compras pasadas | AUDITORIA_FARMACIA_STOCK | Riesgo potencial | P3 | Baja | C-19 |
| STK-16 | Valorización solo a "última compra", sin depósitos ni transferencias | AUDITORIA_FARMACIA_STOCK | Recomendación de mejora | P3 | Media | C-19 |
| STK-17 | Lo que está bien (para no romperlo) | AUDITORIA_FARMACIA_STOCK | Recomendación de mejora | P3 | Baja | — |
| TST-09 | Un JSON mal formado devuelve 500 "error del servidor" en vez de 400 | AUDITORIA_TESTING | Error comprobado | P3 | Baja | C-07 |
| TST-10 | El portal del médico guarda parte de un envío aunque responda error | AUDITORIA_TESTING | Error comprobado | P3 | Baja | C-07 |
| TST-13 | `pm()` convierte en silencio formatos ambiguos en otro monto | AUDITORIA_TESTING | Error comprobado | P3 | Baja | C-17 |
| TST-15 | Una cirugía que cruza la medianoche queda "sin horario" y no se cobra el tiempo excedido | AUDITORIA_TESTING | Error comprobado | P3 | Baja | C-28 |
| UX-11 | Las fichas del médico aparecen como "?" en Últimos registros y Movimientos | AUDITORIA_UX_UI | Error comprobado | P3 | Alta | C-30 |
| UX-12 | Accesibilidad residual: chip de 40 px, campos sin etiqueta, Enter que no envía y foco que no acompaña los saltos | AUDITORIA_UX_UI | Recomendación de mejora | P3 | Media | C-30 |
| UX-13 | El sistema de diseño se volvió a desordenar con los módulos nuevos | AUDITORIA_UX_UI | Riesgo potencial | P3 | Alta | C-30 |
| UX-14 | Otra circulante: explicación de 5 renglones, lista mezclada con lo que no le toca y cabecera larga antes de los insumos | AUDITORIA_UX_UI | Recomendación de mejora | P3 | Alta | C-30 |

STK-17 no figura en la tabla porque no es un problema: es la lista de lo que funciona bien en stock.
