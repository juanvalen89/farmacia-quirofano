# Roadmap de mejoras · Segunda auditoría (13/12/2026)

El detalle de cada bloque, con hallazgos, horas, dependencias y riesgos, está en `PLAN_DE_CORRECCION.md`. Este documento es la vista de una página.

| Cuándo | Etapa | Qué se logra | Horas | Índice estimado al terminar |
|---|---|---|---:|---:|
| Esta semana | 0 · Sin programar | Backup restaurado y anotado; la publicación espera a las pruebas; avisos de caída | 2-4 (Juan) | 55-56 |
| Semanas 1 y 2 | A · Bloqueantes y protección de la plata | Clave común apagada sin riesgo; permisos completos en el servidor; cirugía cerrada que no se reabre; validación encendida; confirmaciones que no se saltean | 45-65 | 63-66 |
| Semanas 3 a 6 | B · Plata definitiva, publicación con red y velocidad | Cierre definitivo; arqueos confiables; Xubio sin duplicados; ambiente de ensayo y versión del cliente; app rápida con años de datos | 65-95 | 68-72 |
| Después, con decisiones | C · Dirección real, farmacia con lotes, facturación | Resultado mensual real; trazabilidad por lote y paciente; base de la factura electrónica | 150-230 | 78-85 |

Los índices estimados son una proyección de la dirección de auditoría, no una medición. Después de cada etapa conviene repetir la auditoría de las dimensiones tocadas.

## Mejoras nuevas propuestas (además de corregir)

**Dirección** (detalle en `AUDITORIA_RENTABILIDAD.md`: 34 indicadores con fórmula y fuente, 11 gráficos y 8 comparaciones):
- Estado de resultados mensual real: lo liquidado menos lo devengado, separado del flujo de caja.
- Caja: cuánto alcanza sin aportes, aportes por socio y por mes, cheques por acreditar.
- Rentabilidad por cirugía y por tipo de cirugía, con el costo de insumos de la fecha.
- Comparación de gastos contra el mes anterior, con tres maneras de descontar la inflación.
- Cada indicador con su definición a la vista y un aviso cuando falta un dato.

**Farmacia** (`AUDITORIA_FARMACIA_STOCK.md`): stock por lote y "primero lo que vence primero", aviso de vencidos, conteo ciego por rutina, alta de productos y unidades, depósitos.

**Uso diario** (`AUDITORIA_UX_UI.md`): pantalla "Lo que no se guardó", pantalla de historial de un registro, 12 px entre botones, aviso claro sin conexión, precio "Se guarda: $ …" al recibir una orden.

**Operación** (`AUDITORIA_ARQUITECTURA.md`, `AUDITORIA_RENDIMIENTO.md`): ambiente de ensayo, aviso de versión nueva, monitoreo y alertas, segunda copia del backup fuera de la Mac.

**Integraciones** (`AUDITORIA_INTEGRACIONES.md`): diseño propuesto de la facturación electrónica (flujo, estados, numeración, conciliación) y un mecanismo único de salida para Xubio, mail y ARCA.
