# Auditoría UX/UI · Farmacia de Quirófano (agente 7 · uxui) · 2026-12-12

## Resumen para directores

- La app se usa **bastante mejor que hace un día**. De los 15 problemas principales de la auditoría del 11/12 (índice 54/100), **9 están corregidos** y comprobados en pantalla, **5 están corregidos a medias** y 1 no lo pude volver a probar. Los montos con punto de miles ya se leen bien. Ahora la pantalla muestra "Se guarda: $ 85.430" mientras se escribe.
- Ejemplos medidos: **entregar un canasto pasó de 13 a 9 toques**. Cargar lo usado ya no obliga a bajar 1.900 px, porque el botón queda fijo abajo. La app abre sin wifi y avisa qué quedó sin enviar.
- Lo nuevo (Caja con cuentas, arqueo, sueldos, pagar facturas, importar Excel, leer facturas con QR, stock para el balance) **funciona, pero se hizo rápido y se nota**:
  1. **Las circulantes y la jefa de quirófano ven los sueldos** de cada empleado, con el neto y el sobre, en "Últimos registros" del Inicio y en Movimientos. También ven los movimientos de Caja. Es lo más urgente.
  2. **Importar Caja desde Excel acepta datos malos sin avisar.** Acepta un 31 de noviembre, un cobro a un médico que no existe (crea una cuenta nueva) y salidas sin concepto ni categoría.
  3. En **Pagar facturas**, el botón de pagar queda 1,5 a 5 pantallas más abajo de lo que se marcó.
  4. Caja pasó de 5 a **9 pestañas**. El selector de mes que manda en Sueldos está al pie de la página.
- **Puntaje UX actualizado: 63/100** (antes 54), calculado con el mismo método que la auditoría anterior.

## Alcance y método

**Entorno:** server propio `start.sh uxui 4007`, base `audit_uxui` y commit 297cc43 (main). No hice ningún request a producción ni modifiqué el repo. Los scripts están en `/home/user/audit/work/uxui/` (`lib.js`, `seed.js`, `seed2.js`, `tour.js`, `f1.js`–`f13.js`).

**Datos sintéticos** (`seed.js`, cargados con las funciones de la propia app `addDoc` y `calcMod` desde el navegador; conteo por `psql`):
- 220 ingresos con lote y vencimiento (algunos vencidos o por vencer) sobre el catálogo de 362 productos.
- 110 cirugías de Oftalmología, Plástica y Oculoplástica, en estados entregada, consumo y cerrada. Cirujanos "Dr. Prueba A…K", pacientes "Paciente Prueba 001…110".
- 57 faltantes: 35 cargados más 22 que generó solo la alerta automática.
- 10 órdenes de compra y 45 facturas de proveedores.
- En Caja: 170 salidas, 30 entradas, 60 cobros a médicos y 25 cargos, 3 arqueos y 1 pase entre cuentas.
- Planilla de sueldos de 16 "Empleado Prueba" y 4 fichas de médico.
- Durante los flujos se sumaron 2 cirugías, 1 factura, 2 pagos, 1 salida, 30 movimientos importados y 1 pago de médico.
- Artefacto mío, excluido de los hallazgos: la primera planilla de sueldos la sembré con un período mal formateado ("11-26"). Por eso en Movimientos aparece "undefined 11". La volví a cargar como "2026-11".

**Capturas:** Playwright y Chromium con `deviceScaleFactor 1`, en celular 390×844 (táctil) y en PC 1366×768. Adicionales a 320×640. Recorrido por los perfiles Paula (jefa), Brenda (circulante), Otra circulante, Agustina (administración), Juan (dirección), Directores (solo ver) y el médico en el portal `/medico`, con un código generado por `/api/dir/medico`. Son **212 capturas** en `/home/user/audit/AUDITORIA/evidencias/ux/` (prefijo `cel-`/`pc-`, perfil y vista; `-full` = página completa).

**Mediciones automáticas por pantalla** (`lib.js › audit`, salida en `work/uxui/metrics-cel.json` y `metrics-pc.json`):
- alto de página y desborde horizontal;
- objetivos de toque de menos de 44 px;
- campos sin etiqueta y campos con letra de menos de 16 px (zoom en iOS);
- botones primarios visibles y tamaños de letra.

**Contraste:** medido con `getComputedStyle` (`f13.js`).

**Cómo cuento los toques:** igual que la auditoría anterior. Tocar = 1. Escribir en un campo = 1. Un `select` = 2. Elegir un archivo = 1. Partimos del Inicio con el usuario ya elegido.

**Lo que comprobé ejecutando y lo que infiero:** cada hallazgo dice si salió de un flujo ejecutado ("Comprobado") o de leer el código ("Inferido").

## Cobertura

**Audité:**
- Inicio de los 6 perfiles; Cirugía (entregar, cargar lo usado, cerrar); Stock y su buscador; Compras (lista, órdenes, facturas con lectura de QR en PDF y foto sin QR).
- Caja completa: salida, pagar facturas, importar Excel, sueldos con planilla, movimientos, saldos y arqueo, categorías y fijos.
- Cuenta del médico en columnas (celular y PC), Liquidación, Stock para el balance, Montos para revisar, Movimientos, Vencimientos, Stock mínimo.
- Dirección (tablero con clave) y Portal del médico (login y cuenta).
- Modo sin conexión (en vivo y al recargar), teclado en la PC (Tab, Escape y Enter) y ancho de 320 px.

**No audité, o lo hice solo por encima:**
- La lectura de facturas con IA: no hay clave en el entorno y no corresponde usarla.
- La lectura de QR desde una **foto**: no pude generar una imagen con QR sin librerías. Sí comprobé el PDF con QR y la foto sin QR.
- El envío de mail de la liquidación y el PDF.
- El flujo completo de "Recibir mercadería" toque por toque: solo abrí la hoja.
- Canasto compartido, Libro, Kits (contenido), Conteo y Reportes en detalle.
- Lector de pantalla real (VoiceOver o TalkBack): solo revisé atributos.
- iOS o Android reales: lo que dice "December 202" es el Chromium en inglés; en un celular argentino diría "diciembre".
- No probé con personal real, así que no hay tiempos de tarea con usuarios.

## Estado de la auditoría previa (2026-12-11) en main

| ID previo | Problema | Estado hoy | Evidencia |
|---|---|---|---|
| P01/O01 | Montos con punto de miles 1000 veces menores | **Corregido** | Salida de caja "85.430" → "Se guarda: $ 85.430" y se guardó 85430 (`f3.js`). Pago a médico "1.250.000" → "Se guarda: $ 1.250.000" (`f9.js`). Pantalla "Montos para revisar" (`cel-montos-revisar.png`). `pm()` en `cajaegr` (app.html:2265) y `ctapago` (l. 1815) |
| P02 | El vacío vale distinto en cierre y recepción | **Corregido en el cierre** (comprobado). Recepción: "Llegó todo lo pedido" según el commit, sin probar | Los `[data-dev]` vienen con `value` = esperado ("1", "0") (`f2.js`) |
| P03 | La Otra circulante ve precios | **Corregido** | Su pantalla de cargar lo usado no tiene "$" (`f12.js`, `cel-otra-cargar-sin-precios-full.png`) |
| P04/P07 | OC repetida y faltantes duplicados | No re-verificado por UX (lógica; ver QA) | `ocSigNro()` (l. 1838) e id `auto-<prod>-i<n>` (l. 434) |
| P05/O11 | Rechazos silenciosos y aviso de conexión | **Corregido** | Sin red: "Sin conexión · 1 registro(s) guardados en este celular…" y al volver "● En línea · todo guardado" (`cel-offline-banner.png`). `shim.js` guarda `rech` |
| P06 | Médicos duplicados | **Corregido en Cirugía** (4 cirujanos frecuentes y unir cuentas). **Reabierto por Importar Excel** (UX-02) | `f1.js`; importación de "Dr. Prueba Inexistente" |
| P08 | "false" visible y KPI que desbordan | **Corregido** | Barrido de todas las vistas y perfiles sin "false/NaN" (`f10.js`). A 320 px `scrollWidth`=320 en Inicio y Caja (`f7.js`) |
| P09 | Modo oscuro automático | **Corregido** | 0 `prefers-color-scheme` en app.html |
| P10 | Buscador por frase exacta | **Corregido** | "bisturi 15" → 1 resultado; "xilocaina"/"lidocaina" → 6 (`f7.js`) |
| P11 | Hojas sin ✕, Escape ni foco | **Corregido** | Título "Devolución del canasto · …", ✕ de 48 px, Escape cierra y el foco vuelve a la fila (`f2.js`) |
| P12 | Acción principal lejos | **Corregido en Cirugía, Caja y Cuenta del médico. Reaparece en lo nuevo**: Pagar facturas, Sueldos y Factura (UX-03, UX-05, UX-07) | Barra fija "Registrar entrega · 3 insumos" (`flujo1-entregar-02-listo.png`) |
| P13 | Errores solo en un toast | **Mayormente corregido** | `bad()` marca el campo; 4 `aria-invalid` (antes 0) |
| P14 | No abre sin red | **Corregido** | Recarga sin conexión: la app abre y muestra el Inicio (`cel-offline-recarga.png`). Detalle: queda en "Conectando…" en vez de "Sin conexión" |
| P15/O04 | Inicio igual para todos | **Parcial** (UX-09) | Hay "Ahora te toca" y "Pendientes", pero Paula y Juan reciben la acción de circulante y Agustina sigue con stock |
| O02/O03 | Botones de 48 px, fondo blanco, un primario | **Corregido** en general | Solo el chip de usuario mide 40 px. En Compras hay 10 primarios ("Armar orden…") (UX-10) |
| O05 | Canasto en menos toques | **Corregido**: 13 → **9 toques** | `f1.js` |
| O07 | Un solo "Recibir mercadería" | **Corregido** | Botón en Inicio y en Compras ("10 órdenes esperando") |
| O08 | Compras › Lista de 11.000 px | **Parcial**: resumen por proveedor arriba, pero "Sin proveedor" sigue desplegado | Brenda 12.211 px; "Sin proveedor" ocupa de y=5.741 a 12.065 |
| O09 | Más sin agrupar; barra de 1 pestaña | **Corregido** | 4 bandas más "Solo vos"; barra oculta con 1 pestaña; "Usuarios" solo Juan/Paula |
| O10 | Cuenta del médico y portal | **Parcial**: buscador y botones arriba. El portal sigue sin "vencido" ni "cómo pagar" (UX-08) | `cel-portal-02-cuenta.png`; 0 apariciones de "Cómo pagar" |
| O12 | Dirección | **Parcial**: abre en el mes en curso (dic-26) con un aviso de 1 renglón, pero sigue con 9 pestañas | `cel-dir-02-tablero.png` |
| O13 | Base del sistema de diseño | **Empeoró en números** (UX-13) | Estilos en línea 93 → 119; `.note` 166 → 204 |
| O14 | PC y listas largas | **Parcial**: ancho 1.100 y hoja lateral OK, pero Vencimientos, Balance y Pagar facturas sin paginar (UX-06, UX-10) | Vencimientos 18.084 px (216 filas, 0 "Ver más") |
| O15 | Otra circulante | **Parcial** (UX-14) | `flujo2-otra-01-inicio.png` |
| B13/B15/B11/K21 | UTC, select 14 px, lang, "Prototipo" | **Corregidos** | 0 " UTC"; 0 campos con letra menor a 16 px en todas las vistas medidas; 0 "Prototipo" |

### Toques por tarea clave (medidos en celular 390×844)

| Tarea (perfil) | Antes (11/12) | Hoy | Comentario |
|---|---|---|---|
| Entregar un canasto con kit y 2 productos (Brenda) | 13 | **9** (2 campos de texto) | Quirófano y cirujano como botones; botón fijo |
| Cargar lo usado (Otra circulante) | 4 + 1.900 px | **3**, sin scroll hasta guardar | Botón fijo; la cabecera sigue editable arriba |
| Cerrar con devolución (Brenda) | 3 | **3** | Esperado precargado y visible |
| Cargar una factura con PDF con QR (Agustina) | 6–8 | **6** | Completa número, fecha y total. El proveedor hay que elegirlo porque `PROVS` no tiene CUIT |
| Salida de caja (Agustina) | 8 | **7** | +1 si Caja reabre en otra pestaña (abre en la última usada) |
| Pago de un médico (Agustina) | — | **7** | Más › Cuenta › buscar › médico › Registrar un pago (salta 6.454 px) › monto › Guardar |
| **Nuevo:** pagar 2 facturas de un proveedor | — | **6** | Botón de pagar a 1.497 px; con "Todos" a 4.857 px |
| **Nuevo:** importar Caja desde Excel | — | **3** | Sin validar fechas, médicos ni concepto (UX-02) |
| **Nuevo:** precio de reposición para el balance | — | **2 por producto** (339 productos = 678 acciones) | UX-06 |

## Hallazgos

### UX-01 — Las circulantes y la jefa ven los sueldos y la Caja en "Últimos registros" y Movimientos
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Inicio, Más › Movimientos (Caja y Sueldos) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Alta (pasa cada vez que administración carga una planilla, un pago o una salida) |
| Descripción | "Últimos registros" del Inicio toma los 5 movimientos más nuevos de **todos** los tipos, sin mirar permisos. Movimientos lista todo e incluso ofrece en el filtro "Tipo" las opciones "Planilla de sueldos del estudio" y "Arqueos". Brenda y Paula (sin permiso `caja` ni `cajaver`) ven el sueldo neto y el sobre de cada empleado, los cobros a médicos con su monto y las salidas de caja. La Otra circulante no los ve, porque no tiene Inicio ni Más. |
| Evidencia | Comprobado (`f11.js`). Brenda en Inicio: "Planilla del estudio · Empleado Prueba 16 · noviembre 2026 · neto $ 1.448.000 · sobre $ 436.000" y "Pago del médico · Dr. Prueba G · $ 1.250.000". En Movimientos hay 32 "neto $". Lo mismo con Paula. Capturas `cel-Brenda-inicio-ve-sueldos.png` y `cel-Brenda-movimientos-ve-sueldos.png` |
| Archivo y ubicación | public/app.html:589 (`const rec=[...S.mov]…slice(0,5)`), :616 (render), :636 (texto de `sueliq` con neto y sobre), :968–971 (`vMov` sin filtro de permisos) |
| Pasos para reproducir | 1) Como Agustina, cargar una planilla de sueldos o un pago de médico. 2) Cambiar a Brenda. 3) Inicio → "Últimos registros", o Más → Movimientos |
| Resultado esperado | Cada perfil ve solo los registros de lo que puede ver: sueldos y Caja solo con `caja`/`cajaver`; cobros y cargos de médicos solo con `fact` |
| Resultado observado | Sueldos individuales, sobres en efectivo y pagos de médicos visibles para las circulantes |
| Impacto operativo | Exposición de información sensible del personal entre compañeros: conflicto laboral y confianza en el sistema |
| Impacto económico | Indirecto (conflictos salariales; posible reclamo por datos personales) |
| Solución propuesta | Una función `movVisible(m)` según `t`: `sueliq`, `egr`, `ingr`, `arqueo`, `transf` → `can("cajaver")`; `mcargo`, `mcobro`, `malias`, `mficha`, `mmail` → `can("fact")`; `fac`, `pago` → `can("admin")`. Usarla en `rec` (l. 589), en `vMov` y en las opciones de `TIPOS` del filtro. No cambia datos ni permisos. **Aclaración:** el servidor igual manda todo a cada celular (`/api/docs`). Esto lo arregla en pantalla, no en seguridad (ver revisión cruzada) |
| Complejidad | Baja (2–3 h) |
| Verificación de la corrección | Repetir `f11.js`: Brenda y Paula sin "Planilla del estudio", "neto $", "Pago del médico" ni "Salida de caja"; Agustina y Juan sin cambios |
| Estado vs auditoría previa / PR abierto | Nuevo (los sueldos llegaron en los PRs #31 y #36) |

### UX-02 — Importar Caja desde Excel guarda fechas imposibles, médicos inexistentes y salidas sin concepto
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Caja › Importar Excel |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (planillas hechas a mano por administración) |
| Descripción | La revisión previa marca solo los errores de fecha vacía, tipo, monto, a quién y cotización. Deja pasar cuatro cosas: **(a)** una fecha imposible ("31/11/2026" se guarda como `2026-11-31`); **(b)** un cobro a médicos con un nombre que no coincide con ninguna cuenta, que **crea una cuenta nueva** y deshace el trabajo de unir cuentas; **(c)** una salida sin concepto ni categoría, aunque el formulario manual las exige; **(d)** un error que dice solo "Revisar: médico", sin decir qué corregir. Las 4 filas malas se cargaron con "Cargar 30 movimiento(s)". |
| Evidencia | Comprobado: `files/caja-prueba.xlsx` con `f4.js`. Revisión: "30 para cargar · 0 con errores". En la base: `egr 2026-11-31 5000 "Fecha imposible"`, `mcobro med="Dr. Prueba Inexistente" 300000` y `egr 2026-11-07 1000` sin concepto ni categoría (psql). Capturas `cel-flujo7-importar-revision(-full).png` |
| Archivo y ubicación | app.html:2166–2168 (`impFecha` arma el texto sin validar día y mes), :2184 (`meds.find(...)\|\|t("quien")`: el nombre crudo vale como médico), :2178 (validaciones) |
| Pasos para reproducir | Caja › Importar Excel › elegir `caja-prueba.xlsx` › Revisar el archivo › Cargar |
| Resultado esperado | Esas filas en rojo con un motivo claro ("La fecha 31/11/2026 no existe", "No hay una cuenta 'Dr. Prueba Inexistente': elegí una de la lista o creala antes", "Falta concepto o categoría"), sin entrar en "Cargar N" |
| Resultado observado | Todas se cargan sin aviso |
| Impacto operativo | Movimientos fuera de todo mes (una fecha inválida no cae en ningún filtro), cuentas de médico fantasma y saldos partidos |
| Impacto económico | Medio: un cobro asignado a una cuenta fantasma deja al médico real con una deuda que ya pagó |
| Solución propuesta | 1) `impFecha` valida con `new Date(y,m-1,d)` y compara día y mes. 2) Si el médico no está en `ctaMeds()`, error con sugerencia del más parecido (`norm` más distancia) y un botón "Es este". 3) En salidas, exigir concepto o categoría como en `cajaegr`. 4) El contador "con errores" debe sumar estas filas |
| Complejidad | Baja (3–4 h) |
| Verificación de la corrección | Reimportar `caja-prueba.xlsx`: "26 para cargar · 4 con errores", con el motivo de cada uno |
| Estado vs auditoría previa / PR abierto | Nuevo (PR #35) |

### UX-03 — Pagar varias facturas: al marcar no pasa nada visible y el botón queda varias pantallas abajo
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Caja › Pagar facturas |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Las 46 facturas pendientes se listan completas y abajo de todo aparecen el total, la fecha, la forma de pago y "Pagar N factura(s)". Al marcar una casilla, la pantalla no cambia en la zona visible. Con "Todos" se pueden mezclar proveedores, y eso queda avisado solo con una pastilla al pie. La pestaña dice "Pagar facturas (45)", así que el número cambia según la pantalla. |
| Evidencia | Comprobado (`f3.js`, `f4b.js`). Con el proveedor Atramat (7 facturas), botón en y=1.497 px. Con "Todos", en y=4.857 px de una página de 5.547 px (390×844). 6 toques. Captura `cel-flujo5-pagar-02-tras-marcar.png` |
| Archivo y ubicación | app.html:1947–1960 (`vCajaPf`) |
| Pasos para reproducir | Caja › Pagar facturas › marcar 1 o 2 facturas |
| Resultado esperado | Una barra fija abajo, igual a la de Cirugía: "2 facturas · $ 3.730.000 · Pagar ›". Proveedor obligatorio antes de listar, o agrupado por proveedor con "marcar todas" |
| Resultado observado | Hay que bajar 2 a 6 pantallas para ver qué se suma y para pagar |
| Impacto operativo | Toques de más, riesgo de pagar facturas de otro proveedor, sensación de "no anda" |
| Impacto económico | Bajo a medio (pagos mal asignados que después se anulan) |
| Solución propuesta | Reusar el CSS de la barra fija de Cirugía (`position:sticky;bottom`) con el total y un botón que abre el formulario de pago en una hoja. Pedir el proveedor primero, o agrupar con "marcar todas". Usar la misma cifra en la pestaña y en el Inicio |
| Complejidad | Baja (3 h) |
| Verificación de la corrección | Marcar 1 factura → barra visible en el viewport sin scroll |
| Estado vs auditoría previa / PR abierto | Nuevo (PR #34). Repite el patrón P12 que ya se había corregido en Cirugía |

### UX-04 — Caja: 9 pestañas en 5 renglones, el resumen del mes repetido abajo y un mes que manda desde el pie
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Caja (todas las subpestañas) |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Antes eran 5 subpestañas; ahora son 9 ("Cargar una salida", "Cargar una entrada", "Pagar facturas (45)", "Importar Excel", "Sueldos y aguinaldos", "Movimientos del mes", "Saldos y arqueo", "Por categoría", "Gastos fijos (8)"). En 390 px ocupan 5 renglones (~250 px) antes del contenido. Debajo de cada formulario se repite el bloque "Mes + 3 indicadores + pastillas". Ese "Mes" decide qué planilla de sueldos se ve, aunque está al pie (y=2.177 de 2.649) y el formulario de arriba tiene su propio "Mes que se paga" (noviembre, cuando el de abajo dice diciembre). En "Saldos y arqueo" el saldo de cada cuenta aparece recién debajo del resumen del mes. Caja reabre en la última subpestaña usada: después de pagar facturas, tocar Caja vuelve a "Pagar facturas". |
| Evidencia | Comprobado: `cel-Agustina-caja-*.png` y `cel-Agustina-caja-sue-full.png`; `f3.js` ("caja abre en tab pfac"); `f4b.js` ("y mes selector principal 2177, alto 2649") |
| Archivo y ubicación | app.html:1927–1941 (`vCaja`: `tabs`, `resumen` después de `form`) |
| Pasos para reproducir | Agustina › Caja en 390×844 › recorrer las pestañas |
| Resultado esperado | 3 grupos: **Cargar** (salida, entrada, sueldo, pagar facturas), **Ver** (movimientos, saldos, por categoría, fijos) y **Herramientas** (importar). Selector de mes único **arriba**, que gobierna todo. En Saldos, los saldos primero |
| Resultado observado | 9 botones parejos, un mes al pie y dos meses distintos en la misma pantalla |
| Impacto operativo | Administración tarda en orientarse; riesgo de cargar la planilla o el pago en el mes equivocado |
| Impacto económico | Bajo directo (pagos de sueldo atribuidos al mes equivocado) |
| Solución propuesta | Un `.seg` de 2–3 grupos con subpestañas dentro, o "Cargar ▾" como menú. Mover `resumen` arriba como una línea compacta ("Diciembre 2026 · entró $ 19,2 M · salió $ 7,5 M") que se expande al tocarla. Abrir siempre en "Cargar una salida" (o en "Movimientos" para Directores) |
| Complejidad | Media (6–8 h) |
| Verificación de la corrección | En 390×844, la primera fila del formulario de cada pestaña se ve sin scroll; un solo selector de mes en la página |
| Estado vs auditoría previa / PR abierto | Ya reportado (K26, Caja 5 subpestañas en 3 renglones) y empeoró con los PRs #31 y #34–36 |

### UX-05 — Sueldos: planilla de 16 personas con un botón por persona (5.743 px) y "Cargar pago" que salta arriba sin foco
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Caja › Sueldos y aguinaldos |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta (todos los meses) |
| Descripción | Con la planilla cargada, la pestaña mide 5.743 px en el celular. Cada empleado tiene su bloque y su "Cargar pago". Al tocarlo, la página vuelve arriba (scrollY de 1.589 a 0) con el formulario precargado, pero el foco queda en `<body>` y no hay vuelta a la persona siguiente. Para 16 personas son unas 48 acciones con ida y vuelta. |
| Evidencia | Comprobado (`f5.js`): "y antes 1589 / y después 0 / focus <body>"; toast "Revisá los montos, la fecha y adjuntá el comprobante." Captura `cel-caja-sueldos-planilla-full.png` |
| Archivo y ubicación | app.html:2134–2160 (planilla y `liqpagar`) |
| Pasos para reproducir | Caja › Sueldos › mes 2026-11 (con planilla) › "Cargar pago" de la 3.ª persona |
| Resultado esperado | El formulario se abre en una hoja al lado de la persona, con el foco en el primer monto, y al guardar se pasa a "Siguiente: Empleado 04". La planilla es una tabla compacta (persona · falta · ✓) |
| Resultado observado | Un salto de página, el usuario pierde dónde estaba y la planilla es muy larga |
| Impacto operativo | El pago mensual de sueldos se vuelve lento y propenso a saltearse a alguien |
| Impacto económico | Bajo (un sobre que queda sin pagar o se paga dos veces, aunque la app muestra "Falta") |
| Solución propuesta | `openSheet` con el formulario existente (ya hay hojas con foco y Escape). Una fila por persona con el monto faltante y un chip "Pagado" o "Falta $". Botón "Siguiente pendiente" en la hoja |
| Complejidad | Media (5–6 h) |
| Verificación de la corrección | Pagar 3 sueldos seguidos sin scroll manual; foco en el campo del monto |
| Estado vs auditoría previa / PR abierto | Nuevo (PRs #31 y #36) |

### UX-06 — Stock para el balance: 339 productos sin paginar y el precio de reposición se carga de a uno
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Más › Stock para el balance |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta (cada cierre de balance) |
| Descripción | La lista muestra los 339 productos con stock, cada uno con su campo "Reposición" y su botón "Guardar". El total "a precio de reposición" queda en $ 0 hasta que se cargan todos ("faltan 339"). No hay "Ver más", ni carga desde Excel, ni la opción "usar la última compra como reposición". |
| Evidencia | Comprobado (`f5.js`, tour): 24.165 px en el celular y 11.742 px en la PC; 1.259 nodos. Capturas `pc-stock-balance.png`, `cel-Agustina-mas-bal-full.png` |
| Archivo y ubicación | app.html, bloque "Stock para el balance" (comentario en l. ~906; `reposave` l. 2249–2251) |
| Pasos para reproducir | Agustina › Más › Stock para el balance |
| Resultado esperado | Lista paginada de a 80 (como Stock y Movimientos); "Bajar planilla → completar en Excel → Subir"; botón "Copiar última compra a los que no tienen" con confirmación |
| Resultado observado | 678 acciones (escribir y guardar) para completar el balance |
| Impacto operativo | Tarea de horas para administración o un balance que queda con reposición incompleta |
| Impacto económico | Medio: valorización del stock incompleta en el balance |
| Solución propuesta | Reusar el lector de xlsx de "Importar Excel" (app.html:2116) para subir los precios (`t:"repo"`), y el patrón "80 + Ver más". Filtro "Sin precio de reposición" |
| Complejidad | Media (6 h) |
| Verificación de la corrección | Subir un xlsx con 339 precios → "faltan 0" en un paso |
| Estado vs auditoría previa / PR abierto | Nuevo (PR #35) |

### UX-07 — Facturas: el formulario quedó debajo del saldo por proveedor y la lectura de QR habla en jerga
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Compras › Facturas y pagos (leer factura) |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | 1) "Cargar una factura" empieza en y=1.123 px (antes y=793), debajo de 9 filas de "Saldo con cada proveedor". 2) "Leer los datos de la factura" es un botón secundario separado del selector de archivo: elegir el archivo no lo lee solo. 3) Sin QR, el mensaje termina en "La lectura completa con IA está apagada: hace falta una clave de API", jerga sin acción posible para Agustina. 4) La confirmación de lectura sale en ámbar (color de advertencia) aunque haya salido bien. 5) El proveedor no se reconoce por CUIT y hay que elegirlo siempre. |
| Evidencia | Comprobado (`f3.js`): con el PDF de QR sintético se completaron CUIT, letra, número "00003-00004567", fecha y total "250000,5". El proveedor quedó vacío ("Ningún proveedor de la lista tiene cargado el CUIT…"). Foto sin QR → mensaje citado. Capturas `cel-flujo4-factura-qr-leida.png`, `cel-flujo4-factura-sin-qr.png` |
| Archivo y ubicación | app.html:870–890 (`vFacturas`), :1858–1868 (`facleer`), :847 (`provDe` por CUIT) |
| Pasos para reproducir | Agustina › Compras › Facturas y pagos › elegir el PDF › Leer |
| Resultado esperado | Formulario arriba (el saldo por proveedor plegado o abajo), lectura automática al elegir el archivo, mensaje sin jerga ("No encontré el código QR. Cargá los datos a mano o sacá otra foto más cerca") y verde cuando sale bien |
| Resultado observado | Lo de arriba |
| Impacto operativo | 1–2 toques y un scroll de más por factura; confusión con el mensaje |
| Impacto económico | Bajo |
| Solución propuesta | Reordenar los bloques; `change` en `#fac-foto` dispara `facleer`; cambiar el texto; `.banner.ok` cuando `hecho.length` y no hay `ojo` crítico; cargar el CUIT de cada proveedor en `PROVS`/`cuitDe` (dato de administración) |
| Complejidad | Baja (2–3 h, más carga de CUIT) |
| Verificación de la corrección | Repetir `f3.js`: 4 toques (Compras, archivo, proveedor autocompletado, Guardar) |
| Estado vs auditoría previa / PR abierto | Nuevo (PR #37). El orden del formulario empeoró respecto del 11/12 |

### UX-08 — Cuenta del médico y portal: el saldo parcial no sigue el orden visual y el portal no dice qué está vencido ni cómo pagar
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Más › Cuenta de cada médico; portal /medico |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Las semanas van de la más nueva a la más vieja, pero dentro de un mismo día las filas quedan en orden ascendente. Ejemplo del 09/12: "Módulo · saldo $ 5.514.645" arriba y "Medicación · saldo $ 5.546.674" abajo, así que el saldo "salta". Los montos negativos se ven como "$ -520.000". El portal muestra el saldo total y el último pago, pero **no** separa lo vencido ni explica cómo pagar (0 apariciones de "Cómo pagar" o "CBU"). El login del portal tiene el campo de código sin etiqueta (solo placeholder). En lo positivo: la vista en columnas en la PC es clara, con buscador y botones arriba. |
| Evidencia | Comprobado: `pc-cuenta-medico-full.png`, recorte del celular (`cel-cuenta-medico-full.png`), `cel-portal-02-cuenta.png`; `audit()` del login del portal: `nolabel:1` |
| Archivo y ubicación | app.html (render de la cuenta, `vCta`); `MLOGIN` en server.js |
| Pasos para reproducir | Agustina › Más › Cuenta de cada médico › Dr. Prueba G; portal con un código de `/api/dir/medico` |
| Resultado esperado | Orden descendente también dentro del día (o saldo calculado en el orden mostrado); "−$ 520.000"; en el portal, un bloque "Vencido para pagar: $ X (semanas hasta el dd/mm)" y "Cómo pagar" (texto que carga administración) |
| Resultado observado | Lo descrito |
| Impacto operativo | Llamadas del médico preguntando "¿cuánto debo ya?" y "¿a dónde transfiero?" |
| Impacto económico | Medio: cobro más lento |
| Solución propuesta | Ordenar por `(fecha desc, ts desc)`; un formateador `money()` con el signo antes del "$"; reusar `vencidos()` en el portal; nueva ficha "cómo pagar" (`mficha` global) |
| Complejidad | Baja a media (4 h) |
| Verificación de la corrección | Los saldos de la columna bajan en forma monótona hacia el pasado; el portal muestra "Vencido" |
| Estado vs auditoría previa / PR abierto | Ya reportado (O10 y Tester: saldo que no sigue el orden, sin "cómo pagar") y sigue, parcialmente mejorado (PR #33) |

### UX-09 — Inicio por perfil incompleto: la jefa y el director abren con "Entregar un canasto" y administración con stock
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Inicio |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | "Ahora te toca" es igual para Paula, Juan y Brenda: el primario es "Entregar un canasto", la tarea de la circulante. Paula (que autoriza y pide) no tiene "Órdenes para autorizar o pedir" arriba. Agustina sigue con "Stock hoy" y "Para reponer primero" (unos 1.000 px de stock), que no son su tarea. Además, en la misma pantalla "Pendientes" dice "Quedaron por debajo del mínimo · 22" y "Stock hoy" dice "7 bajo el mínimo" y "7 sin stock": dos números para lo mismo que no coinciden. Directores (solo ver) abren en "Movimientos del mes" y los saldos de cuentas (lo que más miran) están en otra pestaña. |
| Evidencia | Comprobado: `cel-Brenda-inicio-full.png`, `cel-Paula-inicio.png`, `cel-Juan-inicio.png`, `cel-Agustina-inicio-full.png` (2.664 px), `cel-Directores-inicio.png`; texto de Paula en `f12.js` |
| Archivo y ubicación | app.html ~585–616 (`vInicio`) |
| Pasos para reproducir | Entrar como cada perfil |
| Resultado esperado | Jefa: "Órdenes para autorizar (n)" y "Diferencias para revisar (n)". Juan: saldos y semáforo. Agustina: Caja de hoy, Pagar facturas y vencidos, sin bloque de stock. Directores: saldos de cuentas primero. Un único número de "bajo el mínimo" con su explicación |
| Resultado observado | Lo descrito |
| Impacto operativo | Cada perfil hace scroll sobre lo ajeno; el doble número genera dudas |
| Impacto económico | Bajo |
| Solución propuesta | Mapa `ACCIONES[rol]` en "Ahora te toca"; ocultar "Stock hoy" y "Para reponer" si `!can("ing")`. Rotular "22 alertas en la lista de compras" frente a "14 productos hoy por debajo" |
| Complejidad | Baja (3–4 h) |
| Verificación de la corrección | Capturas por perfil: la primera acción coincide con la tarea principal del rol |
| Estado vs auditoría previa / PR abierto | Ya reportado (P15/O04, K1) y parcialmente corregido (PR #29) |

### UX-10 — Listas que siguen sin paginar o desplegadas: Vencimientos, "Sin proveedor", Stock mínimo y Movimientos
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Más › Vencimientos, Compras › Lista, Más › Stock mínimo, Más › Movimientos |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Con 220 lotes: **Vencimientos** mide 18.084 px (216 filas, sin "Ver más"). **Compras › Lista** de Brenda mide 12.211 px: "Sin proveedor" sigue desplegado al final (de y=5.741 a 12.065), con 10 botones primarios azules ("Armar orden…", uno por proveedor). **Stock mínimo** mide 10.611 px, con 74 objetivos táctiles de 23 px (los nombres son `button` con `all:unset`). **Movimientos** sigue sin buscador de texto y su "Tipo" ahora tiene 24 opciones (antes 20). |
| Evidencia | Comprobado: `metrics-cel.json` (tour) y `f8.js` |
| Archivo y ubicación | app.html: `vVenc`, `vMin` (el único `all:unset`), `vMov` l. 968–976, lista de Compras |
| Pasos para reproducir | Brenda › Más › Vencimientos / Stock mínimo; Compras |
| Resultado esperado | "80 + Ver más" (patrón ya usado en Stock), "Sin proveedor (n) ›" plegado, nombres como fila táctil de 44 px o más, buscador en Movimientos y "Tipo" agrupado (Farmacia / Plata / Configuración) |
| Resultado observado | Páginas de 10 a 18 mil px |
| Impacto operativo | Scroll largo en el celular propio y con wifi inestable (más nodos = más lento) |
| Impacto económico | Bajo |
| Solución propuesta | Reusar la función de paginado existente; `<details>` para "Sin proveedor"; `.row` en lugar de `all:unset` |
| Complejidad | Baja (4 h) |
| Verificación de la corrección | Ninguna de esas vistas supera 4.000 px de entrada; 0 objetivos de menos de 44 px en Stock mínimo |
| Estado vs auditoría previa / PR abierto | Ya reportado (K12, O08, O14, Movimientos) y sigue en parte |

### UX-11 — Las fichas del médico aparecen como "?" en Últimos registros y Movimientos
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Inicio, Movimientos |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Alta (cada vez que se carga mail, matrícula o seguro de mala praxis) |
| Descripción | El describidor de movimientos no tiene caso para `t:"mficha"` y cae en `["?","",""]`. Aparece un renglón con solo "?" y "12/12/26 · Juan". |
| Evidencia | Comprobado: `cel-Brenda-inicio-full.png` (último renglón "?"), después de sembrar 4 `mficha` |
| Archivo y ubicación | app.html:649 (`return ["?","",""]`); falta `mficha` entre las l. 620–648 |
| Pasos para reproducir | Cargar el mail o la mala praxis en la ficha de un médico › Inicio |
| Resultado esperado | "Ficha de Dr. X · Mail para la liquidación actualizado" (visible solo con `fact`, ver UX-01) |
| Resultado observado | "?" |
| Impacto operativo | Desconfianza ("algo se rompió") |
| Impacto económico | Ninguno |
| Solución propuesta | Agregar el caso `mficha` y dejar el fallback como "Registro (tipo)" en vez de "?" |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | Ninguna vista muestra un renglón "?" |
| Estado vs auditoría previa / PR abierto | Nuevo (PR #33) |

### UX-12 — Accesibilidad residual: chip de 40 px, campos sin etiqueta, Enter que no envía y foco que no acompaña los saltos
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Global, Dirección, Portal, Stock |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Media |
| Descripción | 1) El chip de usuario mide 40 px (`.chip min-height:40px`): es el único objetivo chico en casi todas las vistas. 2) El buscador de Stock y el campo de código del portal no tienen etiqueta (solo placeholder). 3) En Dirección, escribir la clave y apretar Enter no entra (no hay `<form>`). 4) "Registrar un pago" (cuenta del médico) salta 6.454 px y "Cargar pago" (sueldos) vuelve arriba, pero en los dos casos el foco no va al campo. 5) Con nombres largos el encabezado crece de 60 a 75 px (Agustina, Otra circulante) y a 89 px en 3 renglones (Directores). 6) Al recargar sin red queda "Conectando…" en vez de "Sin conexión". En lo positivo: contraste de notas y etiquetas 6,2:1, borde de campo 3,24:1, pastilla ámbar 5,07:1, Escape y foco en las hojas, `lang` y 0 campos de menos de 16 px. |
| Evidencia | Comprobado: `metrics-*.json` (`smallTxt`, `nolabel`); `f6.js` ("Enter funciona en clave dir: false"); `f9.js` (scrollY 6454, foco vacío); `f12.js` (alturas del encabezado); `f13.js` (contrastes) |
| Archivo y ubicación | app.html:39 (`.chip`); campo de clave de Dirección (`dirlogin`); `MLOGIN` (server.js) |
| Pasos para reproducir | Ver la evidencia |
| Resultado esperado | Objetivos de 44 px o más, `<label>` o `aria-label`, `<form>` con submit, `focus()` al primer campo después de cada salto, título de 1 renglón con el chip truncado |
| Resultado observado | Lo descrito |
| Impacto operativo | Toques fallidos con guantes o apuro; PC con teclado más lenta |
| Impacto económico | Ninguno |
| Solución propuesta | `.chip{min-height:44px}`; `aria-label` en los 2 campos; envolver la clave en un `<form>`; `$("#cp-monto").focus()` después de `scrollIntoView`; título con `white-space:nowrap;text-overflow:ellipsis` |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Volver a correr `tour.js`: `small` = 0 y `nolabel` = 0 |
| Estado vs auditoría previa / PR abierto | Ya reportado en parte (chip cortado, foco) y sigue en lo residual |

### UX-13 — El sistema de diseño se volvió a desordenar con los módulos nuevos
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Global (CSS y plantillas) |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Alta |
| Descripción | Desde la auditoría, app.html pasó de 325 KB a 431 KB. Los estilos en línea subieron de 93 a 119 y los textos de ayuda `.note` de 166 a 204. El texto dominante es de 12–13 px (etiquetas, notas, subtítulos de fila). En 390 px los `select` y los formularios de 2 columnas cortan su texto: "Semana (lunes", "semana del 07", "Persona o emp", "Elegir o escrib", "Módulo oftalm". El ámbar se usa también para confirmaciones (banner de lectura de factura). |
| Evidencia | `grep -o` sobre app.html actual y sobre el anterior (`git show a0cbbcc:public/app.html`); capturas `cel-Agustina-caja-egr-full.png` y `cel-Agustina-mas-liq.png` |
| Archivo y ubicación | public/app.html (global) |
| Pasos para reproducir | — |
| Resultado esperado | Formularios de 1 columna por debajo de unos 480 px; estilos en línea migrados a clases; `.banner.ok` y `.banner.warn` |
| Resultado observado | Lo descrito |
| Impacto operativo | Cada módulo nuevo se ve un poco distinto; más ruido de lectura |
| Impacto económico | Ninguno directo; aumenta el costo de cada cambio visual |
| Solución propuesta | `@media(max-width:480px){.form{grid-template-columns:1fr}}`; regla de PR: "0 `style=` nuevos"; auditar las `.note` de más de 2 renglones y pasarlas a "¿Cómo funciona? ›" plegado |
| Complejidad | Media (6–8 h, incremental) |
| Verificación de la corrección | Conteo de `style="` y `.note` descendente; 0 placeholders cortados en 390 px |
| Estado vs auditoría previa / PR abierto | Ya reportado (K17, K27, K28, O13) y empeoró |

### UX-14 — Otra circulante: explicación de 5 renglones, lista mezclada con lo que no le toca y cabecera larga antes de los insumos
| Campo | Valor |
|---|---|
| Agente | uxui (7) |
| Módulo | Cirugía (perfil "Otra circulante") |
| Tipo | Recomendación de mejora |
| Gravedad | P3 Bajo |
| Probabilidad | Alta |
| Descripción | Su única pantalla abre con "Cargar sin entrega previa", un párrafo de 5 renglones sobre el circuito de farmacia y "Abiertas (10)", que incluye las cirugías que solo puede cerrar farmacia ("Falta que farmacia la cierre"). Al cargar lo usado, la cabecera editable (fecha, quirófano, especialidad, módulo, cirujano, procedimiento y paciente) ocupa unos 650 px antes del primer insumo; lo compensa el botón fijo "Guardar lo usado · 3 insumos". La lista "Abiertas" no está ordenada por fecha (12/12, 09/12, 11/12). |
| Evidencia | Comprobado: `flujo2-otra-01-inicio.png`, `flujo2-otra-02-cargar.png`, `cel-Brenda-cx-full.png`; 3 toques para cargar lo usado (`f2.js`) |
| Archivo y ubicación | app.html ~667 (lista Abiertas), formulario de Cirugía (`vEquipo` y cabecera) |
| Pasos para reproducir | Entrar como Otra circulante |
| Resultado esperado | "Para cargar (n)" arriba (solo `estado:"entregada"`), "Esperan cierre de farmacia (n)" plegado, nota de 1 renglón, cabecera en modo lectura ("Dr. Prueba G · Q2 · Faco · Editar") |
| Resultado observado | Lo descrito |
| Impacto operativo | Toques en filas que no hacen nada para ella; scroll |
| Impacto económico | Ninguno |
| Solución propuesta | Filtrar por estado según el rol; ordenar por `fecha desc` y después `qx`; cabecera en modo lectura cuando `paso==="cons"` |
| Complejidad | Baja (3 h) |
| Verificación de la corrección | La primera fila de su pantalla es una cirugía para cargar; el primer insumo a menos de 300 px |
| Estado vs auditoría previa / PR abierto | Ya reportado (O15, tarea 2) y parcialmente corregido |

## Recomendaciones (orden sugerido, sin romper funciones)

1. **Esta semana:** UX-01 (filtrar "Últimos registros" y Movimientos por permiso) y UX-02 (validaciones del importador). Son cambios de menos de 1 día y no tocan datos.
2. **Patrón de "barra fija con total"** de Cirugía, llevado a Pagar facturas (UX-03), Sueldos (UX-05) y Recepción.
3. **Caja en 3 grupos con un solo mes arriba** (UX-04). Mostrarle a Agustina dos capturas antes de decidir.
4. **Carga masiva por Excel** para la reposición del balance (UX-06), reusando el lector de xlsx.
5. **Regla de PR de UI:** cada pantalla nueva pasa `tour.js` (sin desborde, `small`=0, `nolabel`=0, alto menor a 4.000 px o paginada, 1 primario) y no agrega `style=` en línea. Los scripts están en `/home/user/audit/work/uxui/`.
6. Inicio por rol, portal con "vencido" y "cómo pagar", y paginar las listas largas (UX-08, UX-09, UX-10).
7. Prueba de 30 minutos con Agustina y Brenda en sus celulares, con las tareas de la tabla de toques, para validar estas mediciones con personas reales.

## Puntaje propuesto para la dimensión UX/UI

**Método:** el mismo de la revisión cruzada del 11/12, para que los números se puedan comparar.
- 7 subíndices con los mismos pesos: Usabilidad 20 %, Eficiencia 20 %, Arquitectura de información 15 %, Consistencia del sistema de diseño 15 %, Diseño visual 10 %, Responsive 10 % y Accesibilidad 10 %.
- Ajuste por integridad sobre el global.
- Cada subíndice parte del valor consensuado previo y se mueve según lo **comprobado** hoy: lo corregido suma, lo nuevo con problemas resta.
- Es un juicio experto con evidencia, no una medición con usuarios.

| Subíndice | Antes | Hoy | Por qué |
|---|---|---|---|
| Usabilidad | 54 | **66** | +: montos con lectura en vivo, cierre con lo esperado visible, errores en el campo, hojas con ✕ y Escape, sin "false" y "Montos para revisar". −: el importador acepta datos inválidos (UX-02), "?" en registros, jerga de "clave de API" |
| Eficiencia de los flujos | 56 | **66** | +: canasto 13 → 9 toques, cargar lo usado sin scroll, Recibir mercadería, pagar varias facturas y QR. −: botón de pagar a 1,5–5 pantallas, 678 acciones para el balance, sueldos con saltos |
| Arquitectura de información | 52 | **60** | +: Más en bandas, barra oculta con 1 pestaña, Inicio con "Ahora te toca". −: Caja con 9 subpestañas y mes al pie, el formulario de factura bajó, Inicio por rol incompleto, sueldos visibles a quien no corresponde |
| Consistencia del DS | 55 | **58** | +: botones de 48 px, secundarios blancos, `.seg` con salto. −: estilos en línea 93 → 119, notas 166 → 204, ámbar para éxitos |
| Diseño visual | 62 | **70** | Fondo blanco, sin modo oscuro, KPI enteros, jerarquía primario/secundario clara en las pantallas principales |
| Responsive | 62 | **66** | +: sin desborde a 320 px, PC a 1.100 px con hoja lateral, barra fija. −: páginas de 5–24 mil px en lo nuevo y selects cortados |
| Accesibilidad | 56 | **66** | +: `lang`, foco y Escape, `aria-invalid`, contraste de campos 3,24:1, 0 campos de menos de 16 px. −: chip de 40 px, 2 campos sin etiqueta, Enter en la clave de Dirección, foco que no acompaña los saltos |

Cálculo: 66×0,20 + 66×0,20 + 60×0,15 + 58×0,15 + 70×0,10 + 66×0,10 + 66×0,10 = 13,2 + 13,2 + 9,0 + 8,7 + 7,0 + 6,6 + 6,6 = **64,3**.

Ajuste por integridad: **−1**. El bug de los montos (que costaba −2) está corregido, pero aparecen la exposición de sueldos (UX-01) y el importador que guarda datos inválidos (UX-02).

## **Puntaje UX/UI propuesto: 63/100** (antes 54; rango razonable 61–65)

Lectura: la mejora de +9 viene casi toda de corregir lo que señaló la auditoría anterior. Los módulos nuevos de Caja y administración entraron con menos cuidado de UX que los flujos de quirófano y le restan unos 3–4 puntos al resultado. Si se corrigen UX-01 a UX-05, el índice queda cerca de 70.

## Pedidos de revisión cruzada

- **Seguridad:** UX-01. Aunque se oculte en pantalla, `/api/docs` entrega todos los documentos (sueldos, caja, cuentas de médicos) a cualquier celular con la clave común. Los permisos son solo del cliente (`can()`, app.html:462). Evaluar si se filtra por perfil en el servidor.
- **Finanzas / QA:** UX-02 (fecha 2026-11-31 en la base, `mcobro` a un médico inexistente). Revisar en producción, en solo lectura, si hay `egr`, `ingr` o `mcobro` con fechas inválidas o médicos fuera de `ctaMeds()`. También UX-06 (valorización del balance con la reposición incompleta).
- **Stock:** UX-09, la diferencia entre "22 alertas bajo el mínimo" y "7 bajo el mínimo / 7 sin stock" en el mismo Inicio. Confirmar si alguna alerta debería cerrarse sola cuando el producto vuelve a estar por encima del mínimo.
- **Arquitectura:** UX-13, el crecimiento de app.html (+33 % en 1 día, 431 KB que se bajan con wifi inestable) y los estilos en línea.
- **QA:** P04/P07 (OC repetida, faltantes duplicados) no los re-verifiqué desde UX.
