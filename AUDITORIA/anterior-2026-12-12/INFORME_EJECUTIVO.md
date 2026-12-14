# Informe ejecutivo · Auditoría integral de la aplicación de la clínica

**Fecha:** 12 de diciembre de 2026 · **Versión auditada:** rama `main`, commit `297cc43` (incluye hasta el PR #37) · **PR abierto considerado:** #38 (backup diario a la Mac)
**Equipo:** 11 auditores especializados más la dirección de auditoría, que consolidó los resultados · **Entorno:** copia local aislada con datos inventados. Producción no se tocó.

---

## 1. La respuesta corta

**Índice de Confiabilidad: 42 sobre 100.** Según la escala acordada, eso es **"No recomendable para producción"**.

Además hay **4 problemas críticos (P0)** que bloquean la aprobación, sea cual sea el puntaje.

La aplicación **ya se usa todos los días**. Por eso no recomendamos apagarla, sino tratarla como **piloto bajo control**. Eso significa tres cosas:
- corregir esta semana lo urgente;
- no usar la pestaña "Aportes" de Dirección para decidir cuánto pone cada socio;
- mantener el control paralelo de Administración (su Excel de caja y cuenta corriente) hasta terminar la etapa 2 del plan.

**Lo bueno, comprobado con pruebas:**
- **Los circuitos centrales graban bien y las cuentas dan.** En una secuencia completa de farmacia (ingreso, orden de compra, cirugía, devolución, cierre, corrección, rotura y conteo), los 36 valores de stock y costo coincidieron con el cálculo esperado.
- **Las fórmulas de cobro a médicos están bien programadas.** Incluyen el módulo de plástica con IVA parcial, el tiempo excedido, el salto de módulo y la semana de lunes a domingo.
- **El tablero de Dirección calcula bien lo que se propone calcular.** Se recalculó por separado y coincidió al peso en 14 indicadores.
- **El error de los montos con punto de miles de la auditoría anterior está corregido.** Antes "85.430" se guardaba como 85,43.
- **No se encontró inyección SQL ni ataques de código dentro de la pantalla.** Se hicieron 2.355 pruebas sobre 44 campos.
- **El portal de médicos no deja escribir fichas ajenas.**
- **La experiencia de uso mejoró.** Pasó de 54 a 63 puntos desde la auditoría del 11/12.

**Lo que impide confiar en ella todavía:**
1. **Cualquiera que sepa la clave común puede ver y cambiar todo.** Eso incluye sueldos, caja, cuentas de médicos y pacientes. Puede hacerlo además a nombre de otra persona. Los permisos existen solo en la pantalla, no en el servidor.
2. **Un médico podría robar la base entera o quedarse con la cuenta de otro médico.** Le alcanza con subir un archivo preparado como "título" desde su portal.
3. **Cuando la base crezca, los celulares van a abrir la app casi vacía, sin aviso.** Esto pasa entre unos 5.000 y 23.000 registros, según cuánto pese cada uno; en una simulación realista son unos 7 meses de uso. Desde esa vista vacía, además, pueden pisar datos compartidos.
4. **En `main` no hay ninguna copia de seguridad automática probada.** El PR #38 la resuelve en buena parte, pero todavía no está mergeado ni instalado.

---

## 2. Índice de Confiabilidad

El puntaje de cada dimensión sale de los informes especializados. Cada informe propone su nota y explica cómo la calculó. La dirección de auditoría revisó esas notas y las ajustó donde había dos informes sobre el mismo tema.

| Dimensión | Peso | Nota (0-100) | Puntos | Cobertura de la auditoría | De dónde sale la nota |
|---|---:|---:|---:|---|---|
| Seguridad | 25 | 28 | 7,0 | Alta | Seguridad propuso 28: dos P0 comprobados y ninguna identidad real |
| Funcionamiento y QA | 20 | 55 | 11,0 | Alta | QA propuso 63. Se bajó porque no hay ninguna prueba automática (Testing propuso 18) |
| Integridad de datos | 15 | 38 | 5,7 | Alta | Integridad propuso 38 |
| Lógica financiera y contable | 15 | 50 | 7,5 | Alta | Promedio de Finanzas (60) y Rentabilidad (38): fórmulas buenas, resultados de Dirección no confiables |
| Arquitectura y calidad técnica | 10 | 34 | 3,4 | Alta | Arquitectura propuso 34 |
| Rendimiento y disponibilidad | 5 | 38 | 1,9 | Media | Rendimiento propuso 38. Se midió en una copia que imita a Render, no en Render |
| UX/UI y operatividad | 5 | 63 | 3,2 | Alta | UX propuso 63, con el mismo método que el 54 anterior |
| Preparación para integraciones | 5 | 38 | 1,9 | Media | Integraciones propuso 38. Sin servicios externos reales |
| **Total** | **100** | | **41,6 ≈ 42** | | **No recomendable para producción + 4 P0 bloqueantes** |

**Qué quedó sin auditar:**
- Producción en Render (ni su configuración ni sus backups).
- El volumen real de datos.
- Celulares reales, en particular iPhone/Safari.
- El envío real de mails.
- La lectura de facturas con IA (no hay clave en la copia local).
- Xubio y Treelan (no tienen código de integración).
- La Mac de Juan.

Ninguna de estas áreas recibió puntaje inventado. Los puntajes reflejan solo lo que se pudo probar.

**Cuánto podría subir:** los arreglos de la etapa 0 (unas 45-65 h, sección 6) llevarían el índice a unos **55**. Con la etapa 1 (usuarios y permisos en el servidor) llegaría a unos **68-72**. Son proyecciones de los auditores, no mediciones.

---

## 3. Los hallazgos en números

Los 11 auditores registraron **192 hallazgos**, cada uno con su evidencia.

| Gravedad | Cantidad |
|---|---|
| P0 crítico | 10 |
| P1 alto | 60 |
| P2 medio | 80 |
| P3 bajo | 42 |

| Tipo | Cantidad |
|---|---|
| Errores comprobados (se reprodujeron) | 93 |
| Vulnerabilidades confirmadas | 17 |
| Riesgos potenciales | 42 |
| Recomendaciones de mejora | 31 |
| Funcionalidades pendientes | 9 |

Muchos son el mismo problema visto desde distintas especialidades. La dirección los agrupó en **30 problemas de fondo (C-01 a C-30)**: 4 son P0, 22 son P1 y 4 son P2. El detalle completo está en [MATRIZ_DE_RIESGOS.md](MATRIZ_DE_RIESGOS.md).

### Los 4 bloqueantes (P0)

| # | Problema | Qué puede pasar | Arreglo urgente | Horas |
|---|---|---|---|---|
| C-01 | **Sin identidad ni permisos en el servidor.** Hallazgos SEG-01, ARQ-02, TST-02, FUN-06 y UX-01. | Una circulante, o alguien que vio la clave, puede leer los sueldos y la caja. También puede cargar o anular pagos firmando como "Juan". Hoy las circulantes ya ven sueldos y pagos en "Últimos registros". | Inmediato: ocultar sueldos y caja de las pantallas que no corresponden y cambiar la clave común. De fondo: un usuario con clave propia por persona y permisos controlados en el servidor (etapa 1). | 3 h + 40-60 h |
| C-02 | **Archivos SVG que ejecutan código.** Hallazgos SEG-02 y TST-04. | Un médico sube un "título" falso desde su portal. Cuando alguien del equipo lo abre, el archivo lee toda la base. Si Juan tiene abierta la sesión de Dirección, además genera el código de acceso de otro médico. | Servir los archivos aislados (cabecera *sandbox* y descarga) y rechazar SVG. | 2-4 h |
| C-03 | **La copia local del celular se llena y la app abre vacía, sin aviso.** Hallazgos DAT-01, ARQ-01 y RND-01/02. | Se vio stock, caja y cuentas en cero, y la próxima orden numerada "OC-0001". Desde ese estado se pisaron faltantes ya pedidos. | Parche: no avanzar la lectura si la copia no se guardó y avisar en pantalla. Arreglo de fondo: guardar en IndexedDB, que tiene mucho más espacio. | 3-10 h |
| C-04 | **Backups.** Hallazgos DAT-02/07/08, SEG-12 y RND-12. | Si se pierde la base de Render, no hay una copia completa probada. Lo que baja `/api/backup` no trae fotos, historial ni accesos de médicos. Restaurar una copia deja a los celulares sin ver lo nuevo. | Mergear e instalar el PR #38. Sumar una segunda copia fuera de la Mac, cifrada, y probar una restauración por mes. Corregir la secuencia al restaurar. | 6-10 h |

> **Contradicción resuelta: BI-01.** El auditor de Rentabilidad lo calificó P0. La dirección lo consolidó como **P1 (C-05)** porque las fórmulas están bien: el problema es que un *modelo* se presenta como *resultado real*. No hay pérdida de datos ni vulnerabilidad. Pero mientras no se corrija, **la pestaña Aportes no debe usarse para decidir montos**. En la prueba, la caja del mes daba −$ 1,8 millones y el semáforo decía "Gana $ 19,6 millones".

### Los problemas altos (P1) que más pesan en la plata y en la operación

- **C-05 · Dirección no mide la realidad.** El resultado sale de promedios y de gastos cargados a mano, no de lo liquidado ni de lo cobrado. Los meses cerrados se recalculan con los precios de hoy. Con datos incompletos, el semáforo muestra cifras que parecen exactas.
- **C-20 · El precio del módulo de oftalmología figura en dos lugares con dos valores.** Dirección usa $ 718.000 y la liquidación cobra $ 598.000. Cada cirugía aparece en Dirección con unos $ 108.000 más de margen.
- **C-13 / C-14 · Facturas y pagos de proveedores.**
  - Se puede cargar dos veces la misma factura y pagar de más.
  - Al anular una factura ya pagada, el pago queda suelto y sigue bajando el banco.
  - Un "pago" con forma "cuenta corriente" la da por pagada.
  - Un doble toque en "Guardar" mientras sube la foto registra dos veces la misma plata.
  - Importar el mismo Excel desde dos celulares duplica todo.
- **C-16 · Caja.** Lo que se carga con la misma fecha del último arqueo no cuenta en el saldo. En la prueba, un pase de $ 1.000.000 sumó al banco y no restó de la caja. Los e-cheq bajan el banco el día que se cargan, no el día que se cobran.
- **C-15 · Médicos identificados por nombre escrito.**
  - Un cobro cargado como "Dr Prueba A" (sin punto) abre otra cuenta, y la deuda real sigue figurando como vencida.
  - En Aportes, a un no socio se le contaron 4 cirugías cuando tenía 1.
- **C-17 · "1.000" en una cantidad se guarda como 1.** Pasa en ingresos, recepciones, conteos y stock mínimo. Además se aceptan roturas y consumos que dejan el stock negativo.
- **C-19 · Costo de insumos.** Al recibir una orden de compra, el costo queda en el precio estimado de la orden y no en el de la factura. Ese costo es la base del cobro "costo + 26 %" a los médicos.
- **C-18 · Lotes y trazabilidad.**
  - Los lotes nunca se descuentan.
  - No hay vencimiento primero (FEFO).
  - No hay forma de seguir producto → lote → paciente, como pide ANMAT.
  - El libro de psicotrópicos no sirve como registro oficial: anular una cirugía borra su línea.
- **C-07 / C-08 / C-06 · Registros perdidos o trabados.**
  - Un registro con un dato raro puede trabar para siempre los envíos de un celular, y el aviso dice falsamente "Sin conexión".
  - Un registro inválido puede hacer descartar a otro que estaba bien.
  - Una cirugía guardada sin fecha deja a Administración y Dirección sin poder entrar a la app.
  - En casos de escrituras simultáneas, un celular puede no recibir nunca un registro.
- **C-09 · Dos personas trabajando sobre la misma cirugía se pisan.** La última que guarda gana. Guardar "lo usado" después del cierre reabre la cirugía y descuenta todo lo entregado.
- **C-10 / C-11 · Acceso.**
  - Las sesiones duran 180 días y "Salir" no las corta.
  - El freno contra adivinar la clave se saltea cambiando un encabezado.
  - La app puede mandar mails con PDF desde la cuenta de la clínica a cualquier dirección cargada en una ficha. Es la vía típica del fraude de "cambio de CBU".
- **C-22 / C-23 / C-24 · Velocidad y estabilidad.**
  - Con 1 año de datos, Inicio tarda 1,3 s en un celular de gama media; con 3 años, 7,7 s.
  - Cada apertura baja todo el historial sin comprimir: 9 MB por año.
  - El servidor se cae si la base corta las conexiones, y queda colgado si la base no responde.
  - Las fotos van dentro de una base de 1 GB.
- **C-25 · No existe ni una prueba automática.** Hay 0 pruebas en 99 versiones. La auditoría deja preparada una batería de 78 pruebas: 53 pasan y 25 marcan errores reales.

---

## 4. Las 12 preguntas de los directores

| # | Pregunta | ¿La app lo responde hoy? | Por qué |
|---|---|---|---|
| 1 | Cuánto factura | **No** | No existe la facturación. Solo hay lo liquidado a médicos, y el campo A/B de caja dice si se facturó o no, pero no hay comprobante. |
| 2 | Cuánto cobra efectivamente | **Parcial** | Están los cobros en Caja y en la cuenta de cada médico. Pero hay riesgo de duplicados y nombres mal escritos (C-14, C-15), y Dirección no los usa. |
| 3 | Cuánto gasta | **Parcial** | Las salidas de Caja existen. No hay categorías cerradas ni centros de costo, y los pagos "en cuenta corriente" se cuentan como salida (C-13). |
| 4 | Resultado operativo | **No** | Lo que se muestra es un modelo con promedios, no un resultado contable. Caja es flujo de fondos, no resultado. |
| 5 | Costo de cada sector | **No** | No hay centros de costo. |
| 6 | Rentabilidad por cirugía | **No** | Hay un costo de insumos por cirugía, pero se revaloriza con el último precio de compra, y no hay ingreso real por cirugía. |
| 7 | Rentabilidad por prestación | **No** | La especialidad se deduce por el nombre del cirujano, y no se registra el financiador. |
| 8 | Peso de los insumos | **Parcial** | Mezcla bases con y sin IVA, y lo liquidado con lo cobrado. |
| 9 | Gastos que crecieron | **No** | No hay comparación entre períodos por categoría. |
| 10 | Dónde se pierde | **Parcial** | Hay una lista de "cirugías a pérdida" con bases mezcladas, y el Control de stock muestra diferencias. |
| 11 | Oportunidades por sector | **No** | |
| 12 | Evolución mensual | **Parcial** | Existe el gráfico, pero recalcula los meses viejos con los datos de hoy. |

La propuesta de 13 indicadores nuevos está en [AUDITORIA_RENTABILIDAD.md](AUDITORIA_RENTABILIDAD.md), cada uno con su fórmula, la fuente de datos y el gráfico sugerido. También está la lista de los 9 datos que hoy no se registran y hacen falta. Recomendamos que hasta corregir C-05 Dirección muestre una leyenda **"Modelo: no es el resultado contable"**.

---

## 5. Normativa y contexto argentino

La clínica opera en CABA, Argentina. Estos puntos son de cumplimiento y deben **validarse con el contador, un farmacéutico y un abogado** antes de la salida definitiva. La auditoría señala dónde la app hoy no da soporte, pero no emite opinión legal.

| Tema | Marco | Situación en la app | Hallazgos |
|---|---|---|---|
| Datos personales y de salud | Ley 25.326 de Protección de Datos Personales (los datos de salud son sensibles) y Ley 26.529 de Derechos del Paciente (confidencialidad e historia clínica) | Nombres de pacientes, sueldos y cuentas de médicos quedan en cada celular y los ve cualquiera con la clave común. No hay registro de quién accedió. Las facturas se envían a un proveedor de IA del exterior. | C-01, C-12; SEG-07, SEG-13, INT-11 |
| Trazabilidad de medicamentos | Sistema Nacional de Trazabilidad de ANMAT | No hay seguimiento producto → lote → paciente ni descuento por lote. Hay que confirmar con un farmacéutico qué productos del catálogo están alcanzados. | C-18; STK-04, STK-06 |
| Estupefacientes y psicotrópicos | Leyes 17.818 y 19.303 (libros oficiales) | La lista de la app sirve como ayuda para pasar al libro oficial, **no como registro oficial**: se modifica sola al anular una cirugía y acepta fracciones de ampolla. Las memorias del proyecto ya dejaban el tema legal para antes de producción. | STK-12 |
| Facturación electrónica | ARCA (ex AFIP): comprobantes A/B/C con CAE y código QR | No existe. Además, la lectura de QR de facturas de proveedores no valida el CUIT, el receptor ni el CAE. | C-26; INT-08, INT-12 |
| IVA y percepciones | Alícuotas 21 / 10,5 / 27 %, percepciones de IVA e Ingresos Brutos | Las facturas de compra ya guardan neto, IVA y percepciones (PR 34/37). Falta un CUIT obligatorio y notas de crédito. El tratamiento del IVA en los insumos de plástica y el renglón mensual de IVA están pendientes de definición de los directores. | C-13, C-20; FIN-06, FIN-14, FIN-15 |
| Inflación y moneda | Pesos con inflación; dólares; cheques y e-cheq | Los costos se revalorizan al último precio, lo que sirve para reponer pero distorsiona los meses pasados. La caja en dólares sin cotización no descuenta. Los e-cheq bajan el banco al cargarse y no al acreditarse. | C-16, C-19, C-21 |

---

## 6. Qué recomendamos hacer (resumen del plan)

El plan detallado, con sus dependencias, riesgos y horas, está en [PLAN_DE_CORRECCION.md](PLAN_DE_CORRECCION.md) y [ROADMAP_DE_MEJORAS.md](ROADMAP_DE_MEJORAS.md). **Nada de esto se empezó a corregir: espera la autorización de Juan.**

| Etapa | Qué resuelve | Horas aprox. |
|---|---|---|
| **0 · Contención (2 a 3 semanas, lo más grave primero)** | SVG aislado, copia local que no se pierde, backups instalados y probados, servidor que no se cae, freno de clave, cirugía sin fecha, doble guardado, arqueo, facturas duplicadas, "1.000" → 1, sueldos ocultos para las circulantes, leyenda en Dirección | 45-65 |
| **1 · El servidor como guardián** | Un usuario y clave por persona, permisos en el servidor, historial con quién y valor anterior, validación de datos, numeración en el servidor, mails solo a direcciones aprobadas | 60-90 |
| **2 · Plata confiable** | Padrón de médicos y proveedores con identificador y CUIT, un solo precio por módulo, cierre de semanas y meses, facturas y pagos con controles, resultado real contra caja en Dirección | 50-70 |
| **3 · Farmacia y normativa** | Alta de productos, unidades, stock por lote y FEFO, trazabilidad a paciente, libro de psicotrópicos inalterable (con farmacéutico) | 40-60 |
| **4 · Escala** | Lectura por partes, compresión, fotos fuera de la base, pantallas más rápidas | 30-50 |
| **5 · Integraciones** | Exportación a Xubio, después facturación electrónica ARCA | 80-120 |
| **Transversal** | Adoptar en GitHub la batería de pruebas que dejó la auditoría y correrla en cada cambio | 4 + 10 % de cada etapa |

Las horas son estimaciones de los auditores a partir del código, no una cotización.

### Decisiones que necesitan a los directores

1. **Autorizar la etapa 0.** Está lista para empezar.
2. **Revisar cuánto pesa hoy la base.** Sirve para saber cuán cerca está C-03. Juan puede descargar `/api/backup`, con su sesión, sin modificar nada:
   - más de 3 MB: alerta;
   - cerca de 5 MB: ya puede estar pasando.
3. **Hasta corregir C-05, no decidir los aportes de los socios con la pestaña Aportes.**
4. **Definir el IVA de los insumos y del tiempo excedido en plástica** (FIN-06). Hoy el margen real de esos insumos sería del 4 %, no del 26 %.
5. **Confirmar con un farmacéutico qué productos requieren trazabilidad ANMAT** y cómo se lleva el libro oficial.

---

## 7. Cómo se hizo

- **Fase 1, reconocimiento.** Se leyó todo el repositorio y se armó el [MAPA_DE_LA_APLICACION.md](MAPA_DE_LA_APLICACION.md): 31 tipos de registro, 23 endpoints, 7 usuarios × 22 permisos y 5 flujos.
- **Fases 2 y 3, auditorías independientes y pruebas reales.**
  - Cada auditor levantó su propia copia de la app con una base Postgres propia y datos inventados.
  - Recorrió la app con un navegador automatizado y verificó en la base lo que quedaba grabado.
  - Se simularon operaciones simultáneas, cortes de conexión, caídas de la base, volúmenes de 1, 3 y 5 años, y entradas maliciosas.
- **Fase 4, revisión cruzada.**
  - Los hallazgos que se repetían entre especialidades se confirmaron por separado; por ejemplo, la copia local llena la detectaron tres auditores con tres métodos.
  - La dirección volvió a reproducir los críticos: SVG servido sin aislamiento, escritura "firmada como Juan" aceptada con un usuario de solo lectura, freno de clave salteado con X-Forwarded-For y backup sin clave de Dirección.
  - Se resolvieron las diferencias de umbral y de gravedad (BI-01).
  - No se encontraron falsos positivos entre los P0. Dos sospechas se descartaron con pruebas: XSS dentro de la app e inyección SQL.
- **Seguridad del proceso.**
  - No se tocó producción, el código ni la base real.
  - Las pruebas que escriben datos corrieron solo en bases locales.
  - Los informes no incluyen credenciales reales ni datos de pacientes.
  - Los montos reales de la clínica se omitieron.

## 8. Índice de documentos

| Documento | Contenido |
|---|---|
| [MAPA_DE_LA_APLICACION.md](MAPA_DE_LA_APLICACION.md) | Qué es y cómo está hecha la app |
| [AUDITORIA_FUNCIONAL.md](AUDITORIA_FUNCIONAL.md) | QA: 22 hallazgos, tabla de ~75 funciones probadas |
| [AUDITORIA_SEGURIDAD.md](AUDITORIA_SEGURIDAD.md) | 18 hallazgos con prueba de concepto |
| [AUDITORIA_ARQUITECTURA.md](AUDITORIA_ARQUITECTURA.md) | 19 hallazgos y arquitectura objetivo por etapas |
| [AUDITORIA_FINANCIERA.md](AUDITORIA_FINANCIERA.md) | 23 hallazgos y tabla de 35 fórmulas |
| [AUDITORIA_FARMACIA_STOCK.md](AUDITORIA_FARMACIA_STOCK.md) | 16 hallazgos y simulación de stock paso a paso |
| [AUDITORIA_RENTABILIDAD.md](AUDITORIA_RENTABILIDAD.md) | Auditoría especial de Dirección: 17 hallazgos y 13 indicadores nuevos |
| [AUDITORIA_UX_UI.md](AUDITORIA_UX_UI.md) | 14 hallazgos y comparación con el 54/100 anterior |
| [AUDITORIA_TESTING.md](AUDITORIA_TESTING.md) | 16 hallazgos, estrategia y batería en `pruebas/` |
| [AUDITORIA_INTEGRIDAD_DATOS.md](AUDITORIA_INTEGRIDAD_DATOS.md) | 18 hallazgos y prueba real de backup y restauración |
| [AUDITORIA_INTEGRACIONES.md](AUDITORIA_INTEGRACIONES.md) | 15 hallazgos y diseño de facturación ARCA/Xubio |
| [AUDITORIA_RENDIMIENTO.md](AUDITORIA_RENDIMIENTO.md) | 13 hallazgos con mediciones |
| [MATRIZ_DE_RIESGOS.md](MATRIZ_DE_RIESGOS.md) | 30 problemas de fondo y los 192 hallazgos |
| [ROADMAP_DE_MEJORAS.md](ROADMAP_DE_MEJORAS.md) | Hoja de ruta por etapas |
| [PLAN_DE_CORRECCION.md](PLAN_DE_CORRECCION.md) | Segunda fase: errores, soluciones, dependencias, riesgos y orden |
| `evidencias/` | Capturas (datos inventados) |
| `pruebas/` | Batería de pruebas automáticas y sus resultados |
