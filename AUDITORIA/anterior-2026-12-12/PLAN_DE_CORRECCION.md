# Plan de corrección (segunda fase)

**Estado: PROPUESTO. No se corrigió nada.** Este plan espera la autorización de Juan.

Una vez autorizado, se trabajará así:
- una rama y un PR por bloque;
- antes de mergear: un backup verificado, la batería de pruebas de `pruebas/` pasando y una prueba manual en una copia local;
- nada llega a producción sin que Juan lo valide.

Las horas son estimaciones de los auditores a partir del código, **no una cotización**. Cuando dos informes estimaron distinto, se tomó el rango que cubre a ambos.

---

## Reglas para corregir sin romper

1. **Primero la red de seguridad.** El backup del PR #38 tiene que estar instalado y con una restauración probada antes de tocar cómo se escriben los datos.
2. **Primero el celular, después el servidor.** Antes de que el servidor empiece a rechazar datos inválidos (etapa 1), la cola de envío del celular (`shim.js`) tiene que manejar bien los rechazos (B-05). Si no, la validación nueva haría que se descarten registros buenos (DAT-04).
3. **Nunca reescribir el historial.** Las correcciones de datos ya cargados (fechas vacías, facturas duplicadas, nombres de médicos) se hacen con registros nuevos de anulación o de alias, con su motivo. Nunca se editan ni se borran registros viejos.
4. **Un cambio de regla de cobro no toca semanas ya liquidadas.** Mientras no existan los cierres de período (etapa 2), cada cambio que afecte la plata se avisa a Juan y a Administración con la lista de semanas que cambiarían.
5. **Cada arreglo suma su prueba.** El hallazgo queda cerrado cuando su prueba, que hoy está marcada `todo` en la batería, pasa a verde.

---

## Etapa 0 · Contención urgente (45-65 h, 2 a 3 semanas)

Son arreglos chicos y de bajo riesgo que cierran lo más peligroso. Van agrupados en 4 PR.

| # | Qué se corrige | Hallazgos | Solución | Compl. | Horas | Depende de | Riesgo de implementación |
|---|---|---|---|---|---|---|---|
| B-01 | Backups instalados y probados | C-04: DAT-02, DAT-08, SEG-12, RND-12 | Mergear el PR #38. Juan corre `instalar.command`. Sumar una segunda copia cifrada fuera de la Mac (bucket de bajo costo o disco externo) con una credencial de solo lectura. Activar en Render las copias del plan, si las tiene. Hacer una prueba de restauración mensual con su registro. | Baja | 4-6 | — | Bajo. Hay que cuidar la credencial de la base en la Mac. |
| B-02 | Restaurar sin dejar a los celulares "ciegos" | DAT-07 | Después de una restauración, llevar `doc_seq` por encima del máximo anterior y obligar a los celulares a recargar todo (marca de "época"). | Baja | 2-3 | B-01 | Bajo |
| B-03 | Archivos que no ejecutan código | C-02: SEG-02, TST-04, SEG-17, SEG-10 | En `/_blob`: `Content-Security-Policy: sandbox`, `Content-Disposition: attachment` para lo que no sea imagen, y rechazar `image/svg+xml` al subir. El portal solo puede apuntar a archivos que subió él mismo. Sumar cabeceras CSP básicas a la app. | Baja | 3-4 | — | Bajo. Hay que revisar que las fotos y los PDF se sigan viendo. |
| B-04 | La copia local del celular no se pierde | C-03: DAT-01, ARQ-01, RND-01, RND-02, RND-10, INT-14 | Parche inmediato: si no se pudo guardar la copia, no guardar `seq` y mostrar un aviso. Arreglo: pasar la copia a IndexedDB (cientos de MB). Los faltantes automáticos no deben reescribirse desde una vista incompleta. | Media | 6-10 | — | Medio. Toca cómo arranca la app en todos los celulares. Probar en Android y en iPhone. |
| B-05 | La cola de envío no descarta ni se traba | C-07: DAT-04, TST-06, INT-04, FIN-02, TST-05, DAT-09 | Si el servidor rechaza un lote, reintentar de a uno para aislar el registro malo. Los errores 500/413 no deben trabar la cola. Limpiar caracteres nulos. Los rechazados quedan guardados hasta que Juan los revise y no se borran al tocar el aviso. | Baja | 3-5 | — | Bajo |
| B-06 | Servidor que no se cae ni queda colgado | C-23: RND-04, RND-05 | Agregar `pool.on('error')`, timeouts de conexión y de consulta, y un `/healthz` que consulte la base. | Baja | 2 | — | Muy bajo |
| B-07 | Freno de clave real | SEG-05, TST-03, SEG-15 | Tomar la IP del proxy de Render (último salto), no el primer valor de X-Forwarded-For. Limitar el tamaño del mapa en memoria. | Baja | 2 | — | Bajo. Hay que confirmar el encabezado que usa Render. |
| B-08 | Cerrar sesión de verdad y rotar la clave | SEG-04, TST-14 | Ligar la firma de la cookie a la clave vigente, para que cambiar `APP_PASSWORD` corte todas las sesiones, y bajar la duración. **Cambiar la clave común después del despliegue.** | Baja | 2-3 | — | Medio: todos tienen que volver a entrar. Avisar antes. |
| B-09 | Las circulantes no ven sueldos ni caja | UX-01 (parte visible de C-01) | Filtrar "Últimos registros" y Movimientos según el permiso. | Baja | 2-3 | — | Bajo. **No resuelve C-01**: los datos siguen llegando al celular. |
| B-10 | Cirugía sin fecha y datos que traban la app | C-08 parcial: FUN-01, TST-12, ARQ-03 | Exigir la fecha al guardar. Hacer que un registro malo no trabe las pantallas (se lo saltea y avisa). Corregir en producción las cirugías sin fecha con un registro de corrección. | Baja | 3-4 | — | Bajo |
| B-11 | Doble guardado de plata | FIN-01 | Bloquear el botón desde el primer toque hasta terminar, también mientras sube la foto. | Baja | 2-3 | — | Bajo |
| B-12 | Facturas duplicadas, sobrepago y anulación con pagos | FIN-03, FIN-04, FUN-03, FUN-05, FUN-08 | Avisar si ya existe el mismo proveedor y número. Avisar si se paga más que el saldo. Al anular una factura con pagos, pedir qué hacer con esos pagos. La forma "Cuenta corriente" no cuenta como salida de caja. | Baja | 5-7 | — | Bajo. Revisar con Administración que no se usaba "Cuenta corriente" a propósito. |
| B-13 | Arqueo que se come movimientos | FUN-04, FIN-07 | Mismo día que el arqueo: definir la regla con Administración (sugerido: cuenta lo cargado *después* de la hora del arqueo). Avisar si se carga algo con fecha anterior a un arqueo. | Baja | 2-3 | Decisión de Administración | Medio: cambia saldos mostrados. Comparar antes y después con producción, en solo lectura. |
| B-14 | "1.000" se guarda como 1 en cantidades | STK-03, FUN-07, FIN-16, TST-13 | Usar la misma lectura de montos (`pm`) en las cantidades, mostrar "Se guarda: 1.000" y rechazar textos como "10abc". | Baja | 2-3 | — | Bajo |
| B-15 | Aportes con cirugías ajenas | BI-04 | Comparar por nombre exacto o por alias, no por pedazos de palabras. | Baja | 2 | — | Bajo |
| B-16 | Leyenda en Dirección | C-05 parcial: BI-01, BI-03 | Mostrar "Modelo, no es el resultado contable" y, cuando falten datos, decirlo en lugar de mostrar el semáforo en verde. | Baja | 2 | — | Muy bajo |
| B-17 | Adoptar la batería de pruebas | TST-01 | Pasar `AUDITORIA/pruebas/` al repo y activar GitHub Actions (`ci/pruebas.yml`). | Baja | 3-4 | — | Muy bajo |

**Orden sugerido de los PR:**
1. **PR-A, red de seguridad:** B-01, B-02, B-06, B-17.
2. **PR-B, seguridad urgente:** B-03, B-07, B-08, B-09.
3. **PR-C, celular y cola:** B-04, B-05, B-10.
4. **PR-D, plata y cantidades:** B-11 a B-16.

---

## Etapa 1 · El servidor como guardián (60-90 h, 3 a 5 semanas)

| # | Qué | Hallazgos | Solución | Horas | Depende de |
|---|---|---|---|---|---|
| E1-1 | Usuario y clave (o PIN) por persona, sesiones revocables, cuenta de "solo ver" que no puede escribir | C-01, C-10: SEG-01, SEG-04, SEG-14, FUN-06 | Tabla de usuarios con rol. El servidor conoce quién escribe. La clave de Dirección deja de ser compartida. | 16-24 | Etapa 0 |
| E1-2 | Permisos aplicados en el servidor | C-01: ARQ-02, TST-02, UX-01, SEG-09, TST-11 | Para cada tipo de registro, quién puede leerlo y escribirlo. `/api/docs` filtra por rol (las circulantes no reciben caja, sueldos ni cuentas de médicos). `/api/backup` y los alias solo para Dirección. | 16-24 | E1-1 |
| E1-3 | Historial confiable | SEG-06, DAT-06, DAT-16, DAT-18, INT-13 | `doc_history` guarda el usuario real, la IP, la hora del servidor, el **valor anterior** y el motivo. Se prohíbe el `set` sobre registros existentes y quitar una anulación. | 8-12 | E1-1 |
| E1-4 | Validación de datos por tipo de registro | C-08: DAT-05, INT-05, UX-02, DAT-15 | Un esquema por tipo (cantidades, montos, fechas, referencias existentes). Se activa primero en modo "solo registrar" durante una semana y después en modo "rechazar". | 12-16 | B-05 |
| E1-5 | Escrituras sin pisarse | C-09: INT-09, ARQ-12, STK-01, STK-02, FUN-02, TST-07 | Número de versión por registro: si alguien guardó antes, se avisa en lugar de pisar. Agregar a una lista sin reemplazarla entera. | 8-12 | E1-3 |
| E1-6 | Sincronización sin huecos | C-06: INT-01, DAT-03 | Bloqueo de la secuencia al escribir (`pg_advisory_xact_lock`) o lectura con margen. | 2-4 | — |
| E1-7 | Numeración de órdenes de compra en el servidor | C-27: ARQ-09, DAT-12, FUN-16, TST-08 | Secuencia propia en el servidor. | 3-4 | E1-4 |
| E1-8 | Mails seguros | C-11: SEG-03, INT-10 | Que solo Administración apruebe el mail de un médico. Registro de envíos. El PDF se arma con datos del servidor. | 6-10 | E1-1 |
| E1-9 | Archivos con cuota | C-24: SEG-08 | Límite por usuario y por día. Lo del portal médico, más estricto. | 3-4 | E1-1 |

**Riesgo principal de la etapa:** todas tienen que aprender a entrar con su propio usuario.
- Mitigación: PIN corto y "recordar este celular".
- Hacer el cambio un día de baja actividad, con Juan disponible.

---

## Etapa 2 · Plata confiable (50-70 h)

| # | Qué | Hallazgos | Solución | Horas | Depende de |
|---|---|---|---|---|---|
| E2-1 | Padrón de médicos y proveedores con identificador | C-15, INT-07, DAT-11, FIN-05, FUN-21 | Alta con id fijo, CUIT y alias. Los cargos y cobros apuntan al id. Hay que migrar los registros existentes con alias, sin reescribirlos. | 12-16 | Etapa 1 |
| E2-2 | Un solo precio por módulo y por regla | C-20: BI-02, BI-07, BI-08, BI-09 | Tabla de precios con vigencia desde/hasta, usada por la liquidación, Reportes y Dirección. | 6-10 | — |
| E2-3 | Cálculos de plata en un solo lugar | ARQ-06, TST-16 | Pasar `calc.js` al servidor y al celular, con pruebas unitarias. | 10-14 | B-17 |
| E2-4 | Cierre de semanas y meses | C-21: ARQ-06, BI-05, FIN-11 | Una liquidación cerrada queda congelada. Corregirla genera un ajuste en la semana siguiente. | 8-12 | E2-2, E2-3 |
| E2-5 | Caja: cheques, dólares y conciliación | C-16: FIN-08, FIN-09, FIN-10, BI-17 | Fecha de acreditación de los e-cheq, cotización obligatoria en dólares, conciliación mensual por cuenta. | 6-10 | B-13 |
| E2-6 | Costo de insumos correcto | C-19: STK-05, FUN-09, FIN-13, BI-06, STK-15 | El costo sale de la factura recibida. Historial de costos por fecha. Aviso de costo $ 0. | 6-8 | — |
| E2-7 | Dirección con datos reales | C-05: BI-01, BI-03, BI-10, FIN-22 | Tres vistas separadas: **Caja** (lo que entró y salió), **Resultado devengado** (liquidado y gastos del mes) y **Modelo/proyección** (lo actual). Aportes se calculan sobre el resultado real. | 12-20 | E2-2, E2-4 |
| E2-8 | Notas de crédito y facturas en dólares | FIN-14 | Nuevos tipos de comprobante de proveedor. | 4-6 | E2-1 |

**Decisiones de los directores necesarias antes de esta etapa:**
- IVA de los insumos y del tiempo excedido en plástica (FIN-06).
- Renglón mensual de IVA y módulos de Devoto (FIN-15).
- Regla del módulo "lo más barato primero" (FIN-19).
- Reparto de aportes (BI-16).

---

## Etapa 3 · Farmacia y normativa (40-60 h)

Hay que validarla primero con un farmacéutico.

| # | Qué | Hallazgos | Horas | Depende de |
|---|---|---|---|---|
| E3-1 | Alta y edición de productos desde la app; catálogo fuera del código | C-29: FUN-20, STK-14, ARQ-10 | 8-12 | Etapa 1 |
| E3-2 | Unidades de compra y de uso (caja → ampolla) | STK-09 | 6-8 | E3-1 |
| E3-3 | Stock por lote, FEFO y bloqueo o aviso de vencidos | STK-04, FUN-13 | 12-16 | E3-1 |
| E3-4 | Trazabilidad producto → lote → paciente | STK-06 | 8-12 | E3-3 |
| E3-5 | Libro de psicotrópicos inalterable (solo agregar, con firma de quien carga) | STK-12 | 6-10 | E1-3 |
| E3-6 | Controles de cantidad: no recibir más de lo pedido sin confirmar, stock negativo con aviso | C-17: STK-07, STK-08, STK-11, FUN-11, FUN-12, FUN-15 | 4-6 | E1-4 |

## Etapa 4 · Escala (30-50 h)

| # | Qué | Hallazgos | Horas |
|---|---|---|---|
| E4-1 | Compresión, ETag y caché del HTML | RND-06, RND-13, ARQ-15 | 2-4 |
| E4-2 | Un solo recálculo por cambio; arreglar `facPagado`, `ocById` y `anomalos` | RND-03, ARQ-14 | 8-12 |
| E4-3 | Cada celular baja solo lo que su rol necesita y por período | ARQ-04, RND-06, SEG-07 | 12-20 |
| E4-4 | Fotos fuera de Postgres (almacenamiento de objetos) o disco más grande; índices | RND-07, DAT-13, RND-09 | 6-10 |
| E4-5 | Fechas en hora argentina en todos los cortes | C-28: STK-13, FIN-17, FIN-18, TST-15 | 4-6 |

## Etapa 5 · Integraciones (80-120 h, después de las etapas 1 y 2)

| # | Qué | Hallazgos |
|---|---|---|
| E5-1 | Exportar facturas de compra, pagos y caja en el formato de importación de Xubio (lo revisan los contadores) | INT-08, memoria del proyecto |
| E5-2 | Validar el QR de ARCA (CUIT del emisor y del receptor, CAE, tipo) | INT-12 |
| E5-3 | Facturación electrónica a médicos: comprobante, punto de venta, CAE, cola de salida con clave de idempotencia | INT-08 (diseño en AUDITORIA_INTEGRACIONES.md) |
| E5-4 | Treelan: cirugías automáticas | INT-15 |

## Experiencia de uso (en paralelo, P2/P3)

Son 14 mejoras de UX-03 a UX-14 (Pagar facturas, pestañas de Caja, Sueldos, Stock para el balance, portal médico, accesibilidad), unas 25-35 h. Se pueden intercalar con cualquier etapa, porque no tocan datos.

---

## Dependencias en una mirada

```mermaid
flowchart LR
  B01[B-01 Backups] --> PRB[PR-B Seguridad urgente]
  B05[B-05 Cola del celular] --> E14[E1-4 Validación en servidor]
  B04[B-04 Copia local IndexedDB] --> E43[E4-3 Bajar solo lo necesario]
  B17[B-17 Pruebas en CI] --> E23[E2-3 calc.js]
  E11[E1-1 Usuarios] --> E12[E1-2 Permisos] --> E43
  E11 --> E13[E1-3 Historial] --> E15[E1-5 Versiones] --> E35[E3-5 Libro psicotrópicos]
  E11 --> E18[E1-8 Mails]
  E14 --> E17[E1-7 Numeración OC]
  E12 --> E21[E2-1 Padrón médicos/proveedores] --> E51[E5 Xubio / ARCA]
  E22[E2-2 Precios únicos] --> E24[E2-4 Cierres] --> E27[E2-7 Dirección real]
  E23 --> E24
  E31[E3-1 Catálogo] --> E33[E3-3 Lotes/FEFO] --> E34[E3-4 Trazabilidad]
```

## Resumen de esfuerzo

| Etapa | Horas | Mejora esperada del índice (proyección) |
|---|---|---|
| 0 Contención | 45-65 | 42 → ~55, y sin P0 abiertos salvo C-01 de fondo |
| 1 Servidor guardián | 60-90 | → ~68-72 |
| 2 Plata confiable | 50-70 | → ~75-78 |
| 3 Farmacia y normativa | 40-60 | → ~78-80 |
| 4 Escala | 30-50 | → ~80-82 |
| 5 Integraciones | 80-120 | Habilita facturación y Xubio |
| UX en paralelo | 25-35 | Experiencia de uso |
| **Total** | **~330-490 h** | |

**Próximo paso:** que Juan autorice la etapa 0, toda o por PR. Hasta entonces no se modifica nada.
