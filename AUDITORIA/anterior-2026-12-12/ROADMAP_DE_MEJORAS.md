# Hoja de ruta de mejoras

**Auditoría integral, 12/12/2026.** Esta hoja de ruta ordena en el tiempo las correcciones del [PLAN_DE_CORRECCION.md](PLAN_DE_CORRECCION.md) y las mejoras que proponen los auditores. El detalle de cada paso (hallazgos, solución, dependencias y riesgo) está en el plan.

## Principios

- **Sin reescribir la app de golpe.** Se mantienen el mismo servidor, la misma base y Render. El cambio es gradual y cada etapa deja la app funcionando.
- **Bajo costo.** Ninguna etapa exige pagar servicios nuevos, salvo dos opcionales: una copia externa de backup (menos de US$ 1 por mes) y, quizás, más disco en Render.
- **Primero que no se pierda ni se filtre nada; después que los números sean confiables; recién entonces, crecer.**
- **Se valida cada etapa con quienes la usan** (Paula, Brenda, Johana, Agustina y Juan) antes de pasar a la siguiente.

## Calendario orientativo

El calendario supone una dedicación de unas 15-20 h por semana. Las fechas son referencias, no compromisos.

| Período | Etapa | Resultado visible para la clínica |
|---|---|---|
| Diciembre, semanas 3-4 | **0 · Contención** | Backups diarios con copia externa. Las circulantes ya no ven sueldos. Desaparecen las facturas duplicadas y los montos repetidos por doble toque. La app no se traba ni abre vacía. |
| Enero | **1 · Servidor guardián** | Cada persona entra con su usuario. Queda registrado quién hizo cada cosa, con el valor anterior. Lo que no corresponde a un rol no llega a su celular. |
| Febrero | **2 · Plata confiable** | Semanas liquidadas que no cambian solas. Un solo precio por módulo. Dirección muestra por separado caja, resultado real y proyección. |
| Marzo | **3 · Farmacia y normativa** | Alta de productos, lotes con vencimiento primero (FEFO) y trazabilidad a paciente. Libro de psicotrópicos inalterable. |
| Abril | **4 · Escala** | La app sigue rápida con años de datos. Las fotos ya no ocupan la base. |
| Desde mayo | **5 · Integraciones** | Exportación a Xubio y, después, facturación electrónica con ARCA. |
| Todo el período | **UX y pruebas** | Mejoras de pantallas y pruebas automáticas en cada cambio. |

## Mejoras propuestas por especialidad

Esto es lo que va **más allá de corregir errores**.

### Dirección e inteligencia de negocio

El informe de Rentabilidad, sección "Indicadores nuevos", propone 13 indicadores, cada uno con su fórmula, la fuente de datos y el gráfico sugerido. Los más útiles:

| Indicador | Fórmula resumida | Necesita |
|---|---|---|
| Resultado devengado del mes | Liquidado a médicos + otros ingresos − gastos del mes por categoría | Categorías cerradas de gastos (etapa 2) |
| Cobranza real contra liquidado | Cobrado en el mes ÷ liquidado en el mes, y antigüedad de la deuda | Padrón de médicos (E2-1) |
| Margen por cirugía | Módulo + extras − insumos a costo de ese día − costo por hora de quirófano × duración | Costos con fecha (E2-6) y horarios cargados |
| Margen por especialidad y financiador | Suma del margen por cirugía, agrupada | Registrar el financiador en cada cirugía |
| Gasto por categoría contra mes anterior y mismo mes del año anterior | Variación en % y en pesos constantes | Categorías y un índice de inflación cargado a mano |
| Peso de los insumos | Costo de los insumos ÷ ingresos netos de IVA | Bases homogéneas (C-20) |
| Desperdicio y diferencias de stock valorizados | Faltantes y roturas × costo | Ya existe en parte (Control de stock) |
| Proyección con intervalo | Rango "pesimista / probable / optimista" en lugar de una cifra exacta | Corregir C-05 |

Hay **9 datos que hoy no se registran** y que harían falta para estos indicadores. Están listados en el informe de Rentabilidad. Los principales son el financiador por cirugía, las categorías de gasto cerradas, los horarios reales y el costo de personal por hora.

### Arquitectura

Arquitectura objetivo, descrita en AUDITORIA_ARQUITECTURA.md: un servidor que conoce usuarios y valida, vistas SQL sobre los mismos datos, cálculos de plata en un módulo compartido (`calc.js`) y la app dividida en módulos. Se llega por las etapas 1 a 4, sin reescritura total.

### Pruebas

La batería que dejó la auditoría (`pruebas/`, 78 pruebas) se adopta en la etapa 0. Cada corrección convierte en verde la prueba de su hallazgo. Meta: ninguna fusión a `main` con pruebas en rojo.

### Experiencia de uso

Las 14 mejoras del informe UX (UX-03 a UX-14) se pueden intercalar en cualquier etapa. Las prioritarias son:
- Pagar facturas: que se vea lo marcado y que el botón esté siempre visible.
- Caja con menos pestañas.
- Sueldos en formato de planilla editable.
- Stock para el balance con carga por planilla.
- Portal del médico con lo vencido y cómo pagar.

### Continuidad operativa

- Backups 3-2-1: Render + Mac con Time Machine + bucket externo cifrado.
- Prueba de restauración mensual, con su registro.
- Procedimiento escrito de "qué hacer si la app no anda", con un Excel de contingencia para cirugías del día.
- Monitoreo simple: un aviso a Juan si `/healthz` falla o si el backup no se hizo.
