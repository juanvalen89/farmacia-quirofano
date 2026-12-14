# Plan de corrección · Segunda auditoría (13/12/2026)

**Estado: propuesta. No se empezó a corregir nada. Se espera autorización.**

Cuando se autorice, se trabaja como hasta ahora: una rama por bloque, pruebas de regresión antes de integrar (la batería `pruebas/` más las pruebas nuevas de `scripts/testing/nuevas/`), y nada llega a producción sin validación. Las horas son estimaciones de los informes; cada hallazgo tiene en su informe la solución propuesta y cómo verificarla.

## Etapa 0 · Esta semana, sin programar (2 a 4 horas de Juan)

| # | Qué | Para qué | Hallazgos |
|---|---|---|---|
| 0-1 | Restaurar una copia real del backup de la Mac en una base de prueba y anotar fecha, pasos y resultado | Levanta el bloqueante C-04 | DAT2-01 |
| 0-2 | Mirar en Render si la publicación espera a las pruebas ("After CI Checks Pass") y activarlo | Que un cambio con pruebas rotas no llegue a producción | TST2-01, ARQ2-04 |
| 0-3 | Proteger la rama `main` en GitHub (exigir pruebas en verde) | Lo mismo | TST2-01 |
| 0-4 | Activar el aviso de Render por caída y por disco, y un monitor gratuito sobre `/healthz` | Enterarse si se cae | PERF2-05, PERF2-04 |
| 0-5 | **No apagar todavía la clave común** y **no pasar la validación a "rechazar"** | Los dos pasos tienen un error que hay que corregir antes | SEC2-02, STK2-05 |

## Etapa A · Cerrar los bloqueantes y lo que protege la plata (45 a 65 horas)

Objetivo: poder apagar la clave común y encender la validación sin riesgo.

| # | Qué se corrige | Hallazgos | Horas | Depende de | Riesgo de implementarlo |
|---|---|---|---:|---|---|
| A-1 | Apagar la clave común solo si hay un Director con clave personal activa; pantalla que muestra quién queda afuera; salida de emergencia por variable de entorno; usuario con el mismo nombre en otra mayúscula | SEC2-02, QA2-02, UX2-01, QA2-06 | 4-6 | — | Bajo |
| A-2 | Permisos del servidor completos: los 22 permisos, también en `create` y `update`; stock, libro, kits, alias, cierres y padrón; control por campo en cirugías (`modP`, `fac`, `cobra`); la firma `por` no se puede cambiar | SEC2-03, SEC2-05, SEC2-10, STK2-02, FIN2-03, ARQ2-05, DAT2-07 | 16-24 | A-1 | **Medio:** puede rechazar algo que hoy alguien hace legítimamente. Se prueba con cada perfil antes de publicar. |
| A-3 | La clave de Dirección atada al usuario con rol de Dirección; backup, códigos de médicos y tablero solo para ese rol; `dir_log` con autor | SEC2-04, BI2-20 | 4-6 | A-2 | Bajo |
| A-4 | Xubio y mail con control de perfil y firma del servidor; el mail solo a la casilla aprobada | SEC2-06, SEC2-07, INT2-02, INT2-09 | 4-5 | A-2 | Bajo |
| A-5 | Una cirugía cerrada no se reabre: el servidor rechaza volver de `cerrada` a `consumo` | QA2-01, STK2-01 | 3-5 | — | Bajo |
| A-6 | Validación: corregir la regla de ajustes (`delta`), sumar reglas a los tipos que no tienen, validar también `update`, y que una pantalla no se caiga por un registro mal formado | STK2-05, DAT2-06, TST2-04, QA2-04, TST2-07, QA2-05 | 8-12 | — | Medio: al pasar a "rechazar" puede frenar cargas reales. Primero revisar los avisos acumulados. |
| A-7 | Confirmaciones que no se saltean con doble toque y que vencen a los pocos segundos; un registro rechazado deja de verse como guardado; pantalla "Lo que no se guardó" | QA2-03, UX2-02, UX2-03, STK2-21 | 6-8 | — | Bajo |
| A-8 | Fechas y cortes en hora de Argentina | STK2-15 | 2-3 | — | Bajo |
| A-9 | Instructivo de restauración (parar la app, qué hacen los celulares) y backup con segunda copia y aviso si falla | DAT2-02, DAT2-01 | 3-5 | 0-1 | Bajo |
| A-10 | Sumar a la batería las 43 pruebas nuevas (16 hoy fallan por errores reales que corrige esta etapa) | TST2-02, TST2-03 | 3-4 | A-2, A-6 | Bajo |

**Al terminar la etapa A:** Juan reparte las claves, apaga la clave común y, después de una semana de revisar avisos, pasa la validación a "rechazar". Con eso se levanta el P0.

## Etapa B · Plata definitiva, publicación con red y velocidad (65 a 95 horas)

| # | Qué se corrige | Hallazgos | Horas | Depende de | Riesgo |
|---|---|---|---:|---|---|
| B-1 | Cierre de semana y mes definitivo: un solo cierre por período, no se modifica, guarda con qué reglas y precios se cerró; cuenta corriente, PDF, portal, Reportes y Dirección leen lo cerrado; los cargos manuales entran al cierre | FIN2-01, FIN2-09, DAT2-09, ARQ2-01, ARQ2-02, QA2-07, INT2-10, BI2-05 | 20-30 | A-2 | **Alto:** toca la plata de los médicos. Se compara semana por semana contra el cálculo actual antes de publicar. |
| B-2 | Arqueo y conciliación: lo cargado o anulado con fecha anterior al arqueo avisa y reabre el mes; cheques con fecha de cobro vieja | FIN2-02, FIN2-04 | 6-8 | — | Medio. Falta la regla del mismo día (Administración). |
| B-3 | Facturas en dólares: pago con cotización y diferencia de cambio; saldos a favor visibles; un solo total de deuda | FIN2-05, FIN2-06 | 6-8 | — | Bajo |
| B-4 | Xubio: no duplicar ante reintentos, dólares como dólares, validar datos fiscales, estado de cada envío | INT2-01, INT2-03, INT2-04, INT2-05, DAT2-11 | 10-14 | A-4 | Medio: necesita prueba con el Xubio real de prueba. |
| B-5 | Publicación con red: ambiente de ensayo, versión del cliente (el celular avisa y recarga), migraciones con versión, apagado ordenado | ARQ2-03, ARQ2-04 | 10-14 | 0-2 | Medio |
| B-6 | Velocidad: un solo sondeo a la vez, compresión, caché de la página, cálculos pesados de Inicio/Caja/Control, copia local por partes | PERF2-01, PERF2-02, PERF2-03, PERF2-08, PERF2-06 | 12-18 | — | Medio: toca la sincronización. |
| B-7 | Cola sin conexión con dueño, dos pestañas, y aviso falso de "no se guardó" | DAT2-04, DAT2-05, QA2-09 | 6-9 | — | Medio |
| B-8 | Importaciones de Excel: sin duplicados entre celulares, sin descartar movimientos legítimos, fechas válidas | INT2-13, INT2-14, INT2-15 | 5-8 | A-6 | Bajo |
| B-9 | Treelan por conexión cifrada y sin guardar texto libre de pacientes | INT2-06, INT2-07 | 2-4 | — | Bajo. Si Treelan no ofrece https, es decisión de Juan seguir o no. |
| B-10 | Disco: fotos fuera de la base o limpieza con aviso; backup que no agote la memoria | PERF2-04, PERF2-07, DAT2-16 | 8-12 | — | Medio |

## Etapa C · Lo que necesita decisiones o es funcionalidad nueva (150 a 230 horas)

| # | Qué | Hallazgos | Horas | Espera |
|---|---|---|---:|---|
| C-1 | Dirección con resultado real: leer lo liquidado, lo cobrado y la caja; guardar cada mes al cerrarlo; un solo tarifario; avisar cuando falta un dato en todas las pestañas | BI2-01 a BI2-05, BI2-07, BI2-08 | 50-75 | Las 8 preguntas a los directores |
| C-2 | Farmacia: stock por lote, vencimientos, qué lote recibió cada paciente, libro de psicotrópicos, alta de productos, unidades | STK2-03, STK2-04, STK2-12, STK2-13, STK2-14 | 60-90 | Revisión legal (ANMAT) y relevamiento con Paula |
| C-3 | Identificador propio de médicos y productos, y base de la facturación electrónica (ARCA o por Xubio) | INT2-18, INT2-20 | 45-65 | B-1 y decisión del contador |
| C-4 | IVA de plástica, renglón mensual de IVA y Devoto, regla del módulo, reparto de aportes | FIN2-23, BI2-02 | 10-16 | Directores |

## Orden y dependencias

```
Etapa 0 (Juan) ──► A-1 ──► A-2 ──► A-3, A-4 ──► apagar la clave común
                   A-5, A-6, A-7, A-8, A-9 en paralelo ──► validación en "rechazar"
                   A-10 al final de A
Etapa A ──► B-1 (cierre definitivo) ──► C-1 (Dirección real), C-3 (facturación)
            B-2 … B-10 en paralelo, en este orden de valor: B-5, B-6, B-4, B-2, B-7, B-3, B-8, B-9, B-10
```

## Riesgos generales de la implementación

- **Tocar permisos y validación con la clínica trabajando.** Mitigación: cada bloque se prueba con los 6 perfiles en la copia local, y el modo "registrar" queda una semana antes de "rechazar".
- **El cierre definitivo cambia números que los médicos ya vieron.** Mitigación: comparar semana por semana antes de publicar y avisar a Administración.
- **Sin ambiente de ensayo, todo cambio va directo a producción.** Por eso B-5 conviene hacerlo primero dentro de la etapa B.
- **Backup antes de cada publicación** de las etapas A y B: bajar una copia y verificar que abre.

## Qué no se propone

- Reescribir la aplicación. La arquitectura actual alcanza para la clínica si se mueven al servidor el cierre y los permisos.
- Sumar facturación electrónica antes de B-1 y C-3.
