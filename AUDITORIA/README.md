# AUDITORIA · Auditoría integral de la aplicación (12/12/2026)

**Empezar por [INFORME_EJECUTIVO.md](INFORME_EJECUTIVO.md).**

- Resultado: **Índice de Confiabilidad 42/100**. En la escala acordada eso es "No recomendable para producción". Además hay **4 problemas críticos que bloquean la aprobación**. La app ya está en uso: se recomienda seguir como piloto controlado y hacer las correcciones urgentes de la etapa 0.
- Versión auditada: `main` 297cc43. Esta carpeta **no modifica el código** de la aplicación.
- Todas las pruebas se hicieron en copias locales con datos inventados. Producción no se tocó.

| Archivo | Para quién |
|---|---|
| INFORME_EJECUTIVO.md | Directores |
| MATRIZ_DE_RIESGOS.md | Directores y desarrollo |
| PLAN_DE_CORRECCION.md | Juan (requiere su autorización) |
| ROADMAP_DE_MEJORAS.md | Directores |
| MAPA_DE_LA_APLICACION.md | Cualquiera que necesite entender la app |
| AUDITORIA_*.md (11 informes) | Detalle técnico con evidencia |
| evidencias/ | Capturas citadas en los informes |
| pruebas/ | Batería de pruebas automáticas (ver pruebas/README.md) |

**Scripts de las pruebas:** los informes citan rutas como `/home/user/audit/work/<agente>/...`. Esas rutas eran la copia de trabajo de cada auditor. Los scripts de esas carpetas (sin los datos generados ni las capturas pesadas) están en `scripts/<agente>/`. Todos apuntan a `localhost` y a bases locales `audit_*`, nunca a producción. La clave `prueba`/`dir` que aparece en ellos es la de la copia local de prueba, no la real.
