# Informe ejecutivo · Segunda auditoría integral de la aplicación de la clínica

**Fecha:** 13 de diciembre de 2026 · **Versión auditada:** rama `main`, commit `0b425e4` (incluye hasta el PR #53)
**Equipo:** 11 auditores especializados más la dirección de auditoría, que consolidó los resultados y revisó la evidencia · **Entorno:** copias locales aisladas con datos inventados. Producción no se tocó y no se cambió una sola línea del código.
**Auditoría anterior:** 12 de diciembre de 2026, índice 42/100, 4 bloqueantes. Está guardada en `anterior-2026-12-12/`.

---

## 1. La respuesta corta

**Índice de Confiabilidad: 54 sobre 100** (antes 42). Según la escala acordada sigue siendo **"No recomendable para producción"** (menos de 60), pero quedó a 6 puntos del escalón siguiente y la distancia se cubre con trabajo ya identificado.

**Bloqueantes: quedan 2 de los 4** (y ninguno necesita programar para levantarse):

| Bloqueante anterior | Estado hoy | Qué falta |
|---|---|---|
| C-01 Permisos solo en la pantalla | **Sigue mientras la clave común esté encendida** (SEC2-01, P0) | Repartir las claves personales y apagar la clave común. **Antes** hay que corregir SEC2-02: hoy, si se apaga sin que Dirección tenga clave propia, toda la clínica queda afuera. |
| C-02 Un archivo SVG ejecutaba código | **Cerrado** | 43 cargas maliciosas con 3 perfiles no ejecutaron nada. |
| C-03 La copia local de más de 5 MB abría vacía | **Cerrado** | Probado con 30.058 registros. |
| C-04 Sin backup probado | **Sigue como condición de proceso** (DAT2-01) | El backup diario a la Mac existe. Falta restaurar una copia real una vez y dejarlo escrito (1 a 2 horas). En la copia local la restauración completa funcionó. |

La recomendación es la misma que la vez anterior, con mejor base: **seguir como piloto bajo control**, mantener el Excel paralelo de Administración, y no usar "Aportes" de Dirección para decidir cuánto pone cada socio.

**Lo que mejoró, comprobado con pruebas:**
- **Las cuentas dan exactas.** Liquidación de 3 médicos, 3 cuentas corrientes, factura en dólares, 12 casos de notas de crédito, cheques por fecha de cobro y cierres con ajustes coincidieron al centavo con el cálculo hecho aparte. El stock coincidió en 60 de 60 valores del flujo normal.
- **El servidor es mucho más sólido.** Lotes "todo o nada", resiste un corte brusco, no pierde cambios entre celulares, y aguantó 50 usuarios a la vez sin errores.
- **Hay identidad real.** Usuarios con clave propia, sesiones que se pueden cortar e historial que guarda quién, cuándo, desde dónde y cómo estaba antes. El historial no se puede alterar desde la aplicación.
- **Con usuarios personales, la plata está protegida por tipo de registro.** 11 intentos de escribir caja, cobros y facturas sin permiso fueron rechazados. Las circulantes ya no reciben sueldos ni caja.
- **Existe una red de pruebas.** 119 pruebas automáticas, estables en 3 corridas (antes no había ninguna).
- **No se encontró inyección SQL, ni secretos en el repositorio (139 commits revisados), ni código que se ejecute desde archivos subidos.**

**Lo que todavía impide confiar del todo** (detalle en la sección 4):
1. **La clave común sigue encendida**, y con ella nada de lo anterior protege.
2. **Aun con la clave apagada, el servidor aplica menos de la mitad de los permisos.** Una circulante sin permiso puede cambiar stock, el libro de psicotrópicos y lo que se le cobra a un médico, salteando la pantalla.
3. **El cierre de semana no congela la plata.** La cuenta del médico, el PDF y el portal siguen mostrando lo recalculado.
4. **Una cirugía cerrada se puede reabrir** desde otro celular que tenía la carga abierta.
5. **La validación del servidor viene apagada**, y un solo registro mal formado deja sin Inicio a Administración y Dirección.
6. **Dirección sigue mostrando un modelo, no el resultado real.** En la simulación, un mes con pérdida real apareció como ganancia.
7. **Publicar no tiene red.** Cada cambio va directo a producción, las pruebas no lo frenan, y los celulares abiertos siguen con la versión vieja.

---

## 2. Índice de Confiabilidad

Se usó el mismo método que en la auditoría anterior para que los números se puedan comparar.

| Dimensión | Peso | Antes | Ahora (0-100) | Puntos | Cobertura | De dónde sale la nota |
|---|---:|---:|---:|---:|---|---|
| Seguridad | 25 | 28 | 52 | 13,0 | Alta | Seguridad propuso 13/25. Sube a 15-16 con solo apagar la clave común. |
| Funcionamiento y QA | 20 | 55 | 62 | 12,4 | Alta | QA propuso 65. Se ajustó con Farmacia y stock (55) y Testing (50). |
| Integridad de datos | 15 | 38 | 53 | 8,0 | Alta | Integridad propuso 8/15. |
| Lógica financiera y contable | 15 | 50 | 55 | 8,2 | Alta | Promedio de Finanzas (67) y Rentabilidad (42), igual que la vez anterior. |
| Arquitectura y calidad técnica | 10 | 34 | 45 | 4,5 | Alta | Arquitectura propuso 4,5/10. |
| Rendimiento y disponibilidad | 5 | 38 | 50 | 2,5 | Media | Rendimiento propuso 2,5/5. Medido en una copia local, no en Render. |
| UX/UI y operatividad | 5 | 63 | 64 | 3,2 | Alta | UX propuso 3,2/5. |
| Preparación para integraciones | 5 | 38 | 44 | 2,2 | Media | Integraciones propuso 2,2/5. Contra servicios simulados. |
| **Total** | **100** | **42** | | **54,0** | | **No recomendable para producción + 2 bloqueantes** |

**Cómo se llega a 70 ("aceptable con mejoras necesarias"):** con las etapas A y B del plan de corrección (unas 110 a 160 horas) la estimación es 68 a 72 puntos. Es una proyección, no una medición: hay que volver a auditar.

**Hallazgos:** 199 en total. 1 crítico (P0), 46 altos (P1), 109 medios (P2) y 43 bajos (P3). Por tipo: 112 errores comprobados, 18 vulnerabilidades confirmadas, 38 riesgos potenciales, 22 recomendaciones y 9 funcionalidades pendientes. 112 vienen de la auditoría anterior (siguen total o parcialmente), 84 son nuevos y 2 son regresiones.

**Qué pasó con los 192 hallazgos anteriores** (según la tabla de estado de cada informe):

| Área | Corregidos | Parciales | Siguen | Sin verificar o pendientes de directores |
|---|---:|---:|---:|---:|
| Funcional | 5 | 5 | 10 | 2 |
| Seguridad | 4 | 9 | 5 | 0 |
| Arquitectura | 3 | 7 | 9 | 0 |
| Financiera | 6 | 5 | 8 | 4 |
| Farmacia y stock | 2 | 3 | 11 | 0 |
| Rentabilidad | 1 | 4 | 12 | 0 |
| UX/UI | 2 | 2 | 9 | 1 |
| Testing | 8 | 5 | 3 | 0 |
| Integridad de datos | 4 | 8 | 6 | 0 |
| Integraciones | 4 | 7 | 4 | 0 |
| Rendimiento | 3 | 5 | 4 | 1 |
| **Total** | **42** | **60** | **81** | **8** |

En dos días se corrigió por completo el 22 % y en parte otro 31 %. Lo corregido fue lo más grave: la auditoría anterior tenía 10 hallazgos críticos (P0) y ahora queda 1.

**Qué quedó sin auditar:**
- Producción en Render: su configuración real (si la clave común está encendida hoy, si la publicación espera a las pruebas), su volumen y sus backups.
- La Mac de Juan y si el backup diario se está haciendo.
- Celulares reales, en particular iPhone y Safari. Todo se midió en Chromium.
- Xubio, Treelan, el mail y la lectura de facturas con IA reales: se probaron contra simulados locales o por lectura del código.
- Dependencias vulnerables (`npm audit` necesita internet). La app usa una sola librería externa.
- Los aspectos legales (ANMAT, Ley 25.326, Ley 26.529, psicotrópicos): quedan marcados para un asesor.
- La cobertura de pruebas de `app.html` no se pudo medir. La del servidor sí: 70,8 % de líneas.

---

## 3. Revisión cruzada y control de la dirección

- **Hallazgos confirmados por dos o más equipos de forma independiente:** el bloqueo al apagar la clave común (Seguridad, QA y UX); permisos incompletos en el servidor (Seguridad, Stock, Finanzas, Arquitectura y Testing); cirugía cerrada que se reabre (QA y Stock); cierre que no congela (Finanzas, QA, Arquitectura, Integraciones y Rentabilidad); Xubio duplicado y sin control de perfil (Integraciones, Datos y Seguridad); registro mal formado que rompe pantallas (QA, Testing, Seguridad y Datos); dos cierres vivos de la misma semana (Datos, Finanzas y Arquitectura); fechas tomadas en hora de Londres (Stock, QA, Finanzas y UX).
- **Verificación propia de la dirección:** se revisó en el código el bloqueo al apagar la clave común (`server.js:689`, no controla que exista un Director con clave) y el sondeo que se superpone (`public/shim.js:208`, cada 5 segundos sin esperar al anterior). Ambos son reales.
- **Ajustes de gravedad:**
  - SEC2-01 queda como P0 aunque es una decisión de configuración conocida: mientras siga encendida, cualquiera con la clave del equipo lee sueldos y cambia montos. Se levanta sin programar.
  - BI-01 (resultado del mes modelado) bajó de P0 a P1 con acuerdo de la dirección: ahora hay un cartel "Modelo" y la pérdida se puede fijar a mano. Sigue siendo el problema principal de Dirección.
  - ARQ2-01 (cierre con totales absurdos aceptado por el servidor) necesita un usuario con permiso de Administración o la clave común. No es un ataque externo; es falta de control del servidor.
  - INT2-20 (facturación electrónica) es funcionalidad pendiente, no un error.
- **Contradicciones resueltas:** Seguridad informó "historial inalterable" y Datos informó que con `update` se puede reescribir el autor de un registro (DAT2-07). Las dos cosas son ciertas: el historial no se puede tocar y guarda el cambio, pero el registro vigente sí queda con la firma cambiada. Se cuenta como un solo problema dentro del tema D-02.
- **Posible falso positivo descartado:** el "ajuste de $ 1.003.468.999" de Arquitectura es real, pero viene de un cierre fabricado por la API; no aparece usando la pantalla.
- **Error de la auditoría anterior que se arrastró:** ninguno detectado.
- **Error introducido por las correcciones:** la regla de validación de ajustes pide el campo `cant` y la app guarda `delta` (STK2-05). Con la validación en "rechazar" se rechazarían todas las roturas, bajas y conteos. **No encender "rechazar" hasta corregirlo.**

---

## 4. Los 12 problemas de fondo

Los 199 hallazgos se agrupan en 18 temas (ver `MATRIZ_DE_RIESGOS.md`). Estos son los 12 que más pesan.

| # | Problema | Gravedad | Ejemplo comprobado | Hallazgos |
|---|---|---|---|---|
| D-01 | La clave común sigue encendida y apagarla es peligroso | **P0** | Con la clave común un cobro pasó de $ 500.000 a $ 5.000 a nombre de otra persona. Al apagarla sin claves personales, Juan quedó afuera en 2 segundos. | SEC2-01, SEC2-02, QA2-02, UX2-01 |
| D-02 | El servidor aplica 9 de 22 permisos y controla por tipo, no por campo | P1 | "Otra circulante" llevó un stock de 10 a 1.000 y bajó un módulo cerrado de $ 598.000 a $ 1. Con la clave de Dirección, cualquiera baja la base entera. | SEC2-03 a 07, SEC2-10, STK2-02, FIN2-03, ARQ2-05, INT2-02, DAT2-07 |
| D-03 | La validación viene apagada y un registro malo rompe pantallas | P1 | El servidor guardó 62 de 62 registros inválidos. Un pago con fecha "15/11/2026" dejó sin Inicio a Administración y Dirección. | DAT2-03, DAT2-06, QA2-04, QA2-05, TST2-07, STK2-05, STK2-16, INT2-17 |
| D-04 | El cierre de semana no congela la plata | P1 | Cerrado $ 608.000; cuenta, PDF y portal mostraron $ 623.000. Quedaron 3 cierres vivos de la misma semana. Cambiar una constante del código generó un ajuste sobre una semana cerrada. | FIN2-01, FIN2-09, ARQ2-01, ARQ2-02, DAT2-09, QA2-07, INT2-10, BI2-05 |
| D-05 | Una cirugía cerrada se reabre | P1 | Desde otro celular: de `cerrada` a `consumo`, usado de 3 a 1, y se descuenta de nuevo todo el canasto. | QA2-01, STK2-01 |
| D-06 | Arqueos y conciliación no ven lo cargado con fecha vieja | P1 | Saldo mostrado −$ 23.456 contra −$ 53.456 real; el mes siguió "Conciliado". | FIN2-02, FIN2-04 |
| D-07 | Backup sin prueba de restauración en producción | P1 (bloquea) | Una sola copia, sin cifrar y sin alerta. El instructivo no dice que hay que parar la app al restaurar. El "backup completo en JSON" no trae fotos, historial ni usuarios. | DAT2-01, DAT2-02, DAT2-14, PERF2-05 |
| D-08 | Dirección muestra un modelo, no el resultado | P1 | Octubre, con pérdida real de $ 2.195.264, apareció como ganancia. Subir un sueldo hoy cambió septiembre en $ 1.100.000. Módulo de oftalmología: $ 718.000 en Dirección y $ 598.000 en la liquidación. | BI2-01 a 05, BI2-07, BI2-08 |
| D-09 | Xubio puede recibir dos veces la misma factura | P1 | Reintento después de un corte: dos comprobantes. Una factura en dólares se mandó como pesos. La puede enviar hasta el usuario de solo lectura. | INT2-01 a 05, DAT2-11, SEC2-06 |
| D-10 | Publicar no tiene red | P1 | `main` no está protegida; los PR 50 a 52 se integraron en 45 segundos. Un celular abierto siguió con reglas viejas, con 0 recargas automáticas. | ARQ2-03, ARQ2-04, TST2-01 a 03 |
| D-11 | Se va a poner lenta con el tiempo | P1 | Con 2 años de datos, un celular nuevo bajó 74 MB para traer 14 MB y tardó 164 segundos. Inicio, Caja y Control tardan 14 a 21 segundos con 5 años. El disco de 1 GB se llena en 6 a 30 meses. | PERF2-01 a 04, PERF2-08, ARQ2-06 |
| D-12 | Las confirmaciones nuevas se saltean y los rechazos no se ven | P2 | Un doble toque guardó una factura repetida y un pago de $ 900.000 sobre una factura de $ 250.000. Un registro rechazado se sigue viendo como guardado. | QA2-03, UX2-02, UX2-03, STK2-21 |

Otros temas importantes: lotes, vencimientos y libro de psicotrópicos sin control real (D-13); la cola sin conexión no tiene dueño y dos pestañas se pisan (D-14); importaciones de Excel que duplican o descartan (D-15); la clave de Treelan viaja sin cifrar (D-16); médicos y productos sin identificador propio, base de la futura facturación (D-17); fechas en hora de Londres después de las 21 (D-18).

---

## 5. Respuestas a las preguntas del pedido

**¿La aplicación funciona correctamente?** En el uso normal, sí: 22 pantallas por 6 perfiles sin errores, y las cuentas dan exactas. Los errores están en los bordes: dos personas sobre lo mismo, cargas con fecha vieja, datos mal formados y funciones nuevas hechas rápido.

**¿Es segura?** Todavía no. Lo será razonablemente cuando se apague la clave común y se completen los permisos del servidor (temas D-01 y D-02, unas 40 a 60 horas).

**¿Sus datos son confiables?** Lo que se guarda no se pierde y queda con historial. Lo que falta es que el servidor rechace lo inválido y que los cierres sean definitivos.

**¿Está bien diseñada?** Para una clínica chica el diseño es razonable y barato, con un límite claro: toda la lógica de la plata vive en cada celular y el servidor no puede comprobarla. Antes de sumar facturación hay que mover al servidor el cálculo del cierre.

**¿Qué mejorar antes de la implementación definitiva?** Las etapas A y B del plan.

**Dashboard de Dirección (auditoría especial).** Nota 4 sobre 10. De las 12 preguntas del pedido, la app no responde del todo ninguna: responde en parte 6 (cuánto liquida, cuánto cobra, cuánto paga, cuánto representan los insumos, dónde hay pérdidas y, apenas, la evolución mensual) y no responde 6 (resultado operativo, costo de cada sector, rentabilidad por cirugía y por prestación, qué gastos crecieron y oportunidades de mejora por sector). Sirve como simulador; no sirve todavía para afirmar si un mes dio ganancia o pérdida. El informe propone 34 indicadores con su fórmula y su fuente, 11 gráficos y 8 comparaciones.

**Seguridad y trazabilidad (auditoría especial).** El historial registra usuario, fecha y hora, operación, valor anterior, valor nuevo e identificador. El motivo se pide solo en anulaciones y algunas correcciones. Faltan: una pantalla para consultarlo, la firma en los envíos a Xubio y en el tablero de Dirección (`dir_log` no guarda autor), y que la hora la ponga el servidor y no el celular.

---

## 6. Qué hacer ahora

1. **Esta semana, sin programar:** restaurar una copia real del backup y anotarlo; confirmar en Render si la publicación espera a las pruebas; revisar que la Mac haga el backup diario.
2. **Autorizar la etapa A del plan** (unas 45 a 65 horas): hace seguro apagar la clave común, cierra los permisos que faltan, corrige la cirugía que se reabre y arregla la validación para poder encenderla.
3. **Después de la etapa A:** repartir las claves, apagar la clave común y pasar la validación a "rechazar".
4. **Etapa B** (unas 65 a 95 horas): cierre calculado y guardado por el servidor, arqueos, red de publicación, velocidad y Xubio.
5. **Decisiones de los directores que siguen pendientes:** las 8 preguntas ya enviadas (módulo de oftalmología, IVA de Devoto y de plástica, reparto de aportes).

El detalle, el orden y las dependencias están en `PLAN_DE_CORRECCION.md`. **No se empezó a corregir nada: se espera autorización.**
