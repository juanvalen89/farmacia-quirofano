# AUDITORIA · Segunda auditoría integral (13/12/2026)

Auditoría de solo lectura de la versión `0b425e4` de `main` (hasta el PR #53), hecha por 11 auditores especializados y una dirección de auditoría, en copias locales con datos inventados. No se modificó código ni se tocó producción.

**Resultado: Índice de Confiabilidad 54/100** (antes 42). Quedan 2 de los 4 bloqueantes anteriores. 199 hallazgos: 1 P0, 46 P1, 109 P2 y 43 P3.

## Por dónde empezar

1. `INFORME_EJECUTIVO.md`: resultado, índice, los 12 problemas de fondo y qué hacer.
2. `PLAN_DE_CORRECCION.md`: segunda etapa propuesta. **Espera autorización.**
3. `MATRIZ_DE_RIESGOS.md`: los 199 hallazgos en una tabla y agrupados en 18 temas.
4. `ROADMAP_DE_MEJORAS.md`: la vista de una página.

## Informes por especialidad

| Documento | Prefijo de hallazgos |
|---|---|
| `MAPA_DE_LA_APLICACION.md` | — |
| `AUDITORIA_FUNCIONAL.md` | QA2- |
| `AUDITORIA_SEGURIDAD.md` | SEC2- |
| `AUDITORIA_ARQUITECTURA.md` | ARQ2- |
| `AUDITORIA_FINANCIERA.md` | FIN2- |
| `AUDITORIA_FARMACIA_STOCK.md` | STK2- |
| `AUDITORIA_RENTABILIDAD.md` (incluye el dashboard de Dirección) | BI2- |
| `AUDITORIA_UX_UI.md` | UX2- |
| `AUDITORIA_TESTING.md` | TST2- |
| `AUDITORIA_INTEGRIDAD_DATOS.md` | DAT2- |
| `AUDITORIA_INTEGRACIONES.md` | INT2- |
| `AUDITORIA_RENDIMIENTO.md` | PERF2- |

Cada informe trae la tabla "Estado de los hallazgos de la auditoría anterior".

## Carpetas

- `scripts/<área>/`: los programas con que se hizo cada prueba. Se pueden volver a correr contra una copia local. `scripts/testing/nuevas/` tiene 43 pruebas nuevas propuestas (16 fallan hoy por errores reales).
- `evidencias/<área>/`: las salidas reales de esas pruebas y algunas capturas.
- `anterior-2026-12-12/`: la primera auditoría completa, para comparar.
