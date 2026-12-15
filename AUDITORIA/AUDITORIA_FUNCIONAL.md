# Auditoría funcional y QA — segunda auditoría

Agente 1 · carpeta `qa` · 14/12/2026 · rama `claude/auditoria-2` (igual a `main` de hoy).
Servidor local `http://127.0.0.1:4101`, bases `a2_qa` y `a2_qa_lock` (Postgres local 5433). Solo datos sintéticos.
Scripts: `AUDITORIA/scripts/qa/` (`lib.js`, `lib2.js`, `t01…t22`). Evidencia: `AUDITORIA/evidencias/qa/` (texto recortado y 4 capturas).

## Resumen para directores

- Probamos la app en un navegador real, tocando los mismos botones que tocaría cada persona, y después miramos qué quedó grabado en la base. Lo hicimos de dos formas: con la clave del equipo y con usuario y clave propios para cada perfil (jefa, circulante de farmacia, otra circulante, administración, dirección y directores de solo lectura).
- **La app mejoró de verdad.** De los 22 hallazgos funcionales de la auditoría anterior, 5 quedaron corregidos, 5 quedaron a medias, 10 siguen igual y 2 no los volvimos a probar. Lo corregido es parte de lo que más dolía: el formulario ya no deja guardar una cirugía sin fecha, no se puede anular una factura que tiene pagos, la factura repetida y el pago mayor que la deuda piden confirmar, y "1.000" ya se lee como mil.
- **Lo nuevo funciona.** Usuarios y claves personales, ingreso por perfil, cierre de semana con ajustes, padrón de proveedores con CUIT, cobro a otra cuenta, unión de cuentas, portal del médico, importaciones y el modo sin conexión hicieron lo que prometen en las pruebas normales. Con usuario propio, el servidor rechazó todo intento de grabar plata desde un perfil que no corresponde, y la persona ve una franja roja "no se pudo guardar".
- **Quedan 2 problemas serios (P1):**
  1. **Una cirugía ya cerrada se puede reabrir y pisar** desde otro celular que tenía la carga abierta. Lo reprodujimos con usuarios personales: la cirugía pasó de "cerrada" a "falta cerrar" y lo usado cambió de 3 a 1. Es el mismo error de la auditoría anterior.
  2. **El botón "Apagar la clave del equipo" deja a todos afuera** si se toca antes de generar las claves personales. Lo probamos: nadie pudo volver a entrar, ni Juan. Solo se arregla tocando la base de datos.
- **Hay 11 problemas medios (P2).** Los que más importan: un doble toque rápido se saltea todas las confirmaciones de "tocá de nuevo" (guardó una factura repetida y un pago de $ 900.000 sobre una factura de $ 250.000); un solo registro incompleto deja sin pantalla a Compras o al Inicio de administración; la importación de Caja cargó una fecha "32/13/2026"; y Reportes muestra un total "a facturar por médico" distinto del de Liquidación.
- No encontramos ningún P0 (pérdida de información, error económico grave o falla de seguridad explotable) dentro de lo funcional.
- **Nota propuesta: 13 sobre 20.** La app sirve para el trabajo diario y los circuitos de plata cierran. No llega a más porque todavía acepta datos que después rompen pantallas, y porque dos de los errores serios dependen de un solo toque equivocado.

## Alcance y método

**Qué se ejecutó (todo comprobado en navegador real, Playwright/Chromium):**

1. Lectura del informe anterior y de las salidas de la primera corrida (que se cortó). Esas salidas están en `evidencias/qa/corrida1_t01…t10.txt` y se usaron tal cual: arranque, cirugías en 3 pasos, canasto compartido, stock, ingresos, ajustes, compras, órdenes, facturas (nota de crédito y dólares), pagos, caja, sueldos y gastos fijos.
2. En esta retoma se probó lo que faltaba, con datos sintéticos, mirando la base después de cada acción:
   - Usuarios y claves personales, ingreso por cada perfil, apagar y volver a encender la clave del equipo (t11, t21).
   - Cuentas de médicos, liquidación, cierre de semana, cambios después del cierre, reabrir y volver a cerrar, cobro a otra cuenta, cargos y pagos (t12, t12b, t12d).
   - Barrido de todas las pantallas con cada perfil, con datos normales y con registros incompletos (t13).
   - Intentos de grabar desde un perfil sin permiso, registros apartados, borrador viejo sobre cirugía cerrada (t14, t14b).
   - Modo sin conexión: cola, recarga sin wifi, vuelta del wifi, sesión cerrada con pendientes, celular compartido (t15, t15b, t15c).
   - Padrón de proveedores, CUIT, botón "Enviar a Xubio" sin claves (t16). No salió ningún pedido fuera de 127.0.0.1.
   - Código de acceso del médico, portal `/medico`, unión de cuentas, las 10 pestañas de Dirección (t17).
   - Importaciones: Caja por CSV y por Excel, historial de cuentas, datos de Dirección, planilla de sueldos inválida (t18).
   - Stock mínimo, kits, plazo de vencidos, reportes, stock para el balance (t19); Caja › Pagar facturas y perfil de solo lectura (t20); doble toque sobre las confirmaciones (t22).
3. El modo sin conexión con recarga se probó en `http://localhost:4101`, porque la app solo instala su copia para trabajar sin wifi en `https` o en `localhost`.

**Aclaración de método.** Para llegar rápido a una pantalla se usó a veces `S.view/S.sub + render()` u `openSheet(...)`. Eso es navegar; no saltea validaciones. Donde se forzó una escritura desde la consola del navegador (t13, t14, t17) está dicho en el hallazgo: sirve para ver qué hace el servidor, no es algo que haga una usuaria normal.

### Lo que NO se pudo auditar (cobertura real)

- Envío real de mails y de facturas a Xubio, lectura de facturas con IA o QR, lectura de Treelan: no hay claves y está prohibido salir de 127.0.0.1. Solo se probó el botón de Xubio sin claves.
- "Conteo del día": está apagado en el código (`CONTEO_CIEGO=false`, `public/app.html:1417`). No hay pantalla que probar.
- Importación de la planilla de sueldos con un Excel verdadero del estudio (no hay modelo sintético del formato). Solo se probaron archivos inválidos.
- Celulares reales (iOS/Android), impresión de PDF y uso de varios días. La prueba corrió a las 23 h de Buenos Aires, cerca del cambio de día.
- Búsquedas y listados largos (FUN-19) y el alta de producto (FUN-20) no se volvieron a probar; para FUN-20 ver STK2-14 del informe de farmacia.
- Las reglas de cobro (módulos, IVA de plástica, +26 %) no se juzgan acá: se verificó que los números coincidan entre pantallas.
- No se probó cada formulario con doble toque. La lista de los probados está en "Doble toque" más abajo.

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| FUN-01 cirugía sin fecha traba el Inicio | PARCIAL | El formulario ya dice "Falta la fecha de la cirugía" (corrida1_t02). Pero un registro sin fecha que ya exista sigue tirando el Inicio de Agustina y Juan: "Invalid time value" (t13, captura 03). Ver QA2-04. |
| FUN-02 borrador viejo pisa y reabre una cirugía cerrada | SIGUE | t14: con usuarios personales, `cerrada` → `consumo`, lo usado 3 → 1. Ver QA2-01. |
| FUN-03 anular factura con pagos | CORREGIDO | corrida1_t08: "Esta factura tiene 1 pago(s) por $ 200.000. Primero anulá esos pagos…", no se anuló. |
| FUN-04 caja: mismo día del arqueo y pases sin control | PARCIAL | Salidas y entradas ya avisan (corrida1_t09). El pase del mismo día sigue sumando al banco sin restar de la caja, y un pase de $ 9.000.000 dejó la caja en $ −8.000.000 sin aviso. Ver QA2-10. |
| FUN-05 factura repetida | CORREGIDO con reserva | Pide confirmar (corrida1_t07). Un doble toque la guarda igual (t22) y dos facturas sin número entran sin aviso. Ver QA2-03. |
| FUN-06 permisos solo en pantalla | PARCIAL | Con usuario propio el servidor rechazó salida de caja, pago, factura, precio de módulo y cierre desde circulante, otra circulante y solo lectura (t14: "guardó en base: 0"). Con la clave del equipo no hay restricción, y el stock no se controla por perfil (t15c; ver STK2-02). |
| FUN-07 cantidades "1.000" y "10abc" | CORREGIDO | "1.000" → 1000 en cirugía, ingreso y mínimo; "10abc" rechazado en ingreso (corrida1_t02, t04, t19). |
| FUN-08 pago mayor que la deuda | CORREGIDO con reserva | Proveedor y médico piden confirmar (corrida1_t08, t12d). Un doble toque lo guarda (t22). |
| FUN-09 precio mal confirmado se propaga | SIGUE | corrida1_t04: tras confirmar $ 4,09 el costo del producto pasó a $ 4,09. |
| FUN-10 cantidad 0, negativa o texto en la cirugía | SIGUE | corrida1_t02: "0", "-3", "abc", "10abc" se ignoran en silencio y queda la cantidad anterior. |
| FUN-11 baja mayor que el stock | SIGUE | corrida1_t04: baja de 99.999 → stock −98.980,5, "Registrado". |
| FUN-12 recepción de más, texto ignorado, recibir antes de pedir | SIGUE | corrida1_t06b: 25 de 20 y 1.000 de 5 aceptados; campos de recepción visibles antes de "pedida". |
| FUN-13 vencimiento pasado o sin lote | SIGUE | corrida1_t04: vence 01/01/2020 → "Ingreso guardado". |
| FUN-14 anular OC recibida en parte | SIGUE | corrida1_t06b: los 3 renglones vuelven a "pendiente" y los 2 ingresos siguen vivos. |
| FUN-15 "volvió" mayor que lo entregado | SIGUE | corrida1_t02: volvió 10 de 4 entregados → "Cerrada con 1 diferencia(s)". |
| FUN-16 número de OC renumerado en silencio | CORREGIDO | El número lo pone el servidor: "OC-0001 armada" (corrida1_t06) y una orden enviada como OC-9999 quedó OC-0001 (t13). |
| FUN-17 fechas futuras o raras | SIGUE | Cirugía 2031 (corrida1_t02), factura 2099 y factura sin fecha (corrida1_t07), cargo del médico 01/01/2031 (t12c). |
| FUN-18 mensajes que confunden | PARCIAL | Mejoraron los de montos. Quedan los de QA2-18. |
| FUN-19 búsqueda y listados | NO VERIFICADO | No se volvió a probar. |
| FUN-20 alta de producto | NO VERIFICADO | No se probó acá; STK2-14 lo da como pendiente. |
| FUN-21 médicos con nombre parecido | PARCIAL | Cirugía y Caja piden confirmar (corrida1_t03, t09, t12). No avisan "Cambiar a quién se le cobra" ni las importaciones. Ver QA2-11. |
| FUN-22 generar código del médico anula el anterior sin confirmar | SIGUE | t17: un toque generó un código nuevo y el anterior dio "Código incorrecto". |

Cuenta: 5 corregidos (2 con reserva), 5 parciales, 10 siguen, 2 no verificados.

## Lo que se probó y anduvo bien

| Función | Resultado comprobado | Evidencia |
|---|---|---|
| Ingreso por perfil con usuario propio | Cada perfil ve solo sus pestañas; el usuario queda fijo; clave de otra persona → "Usuario o clave incorrectos" | t11b |
| Apagar la clave del equipo (con claves ya repartidas) | Pide 2 toques; las sesiones con clave del equipo salen a `/login` en segundos; las personales siguen | t11b |
| Permisos de plata en el servidor | 11 intentos forzados desde perfiles sin permiso: 0 guardados, todos anotados como "rechazado" | t14 |
| Registros apartados | Franja roja "1 registro(s) no se pudieron guardar"; al tocar explica el motivo (permiso u "otra persona lo cambió antes") | t14b |
| Sin conexión | 2 cirugías cargadas sin wifi quedaron en cola, sobrevivieron al cierre de la app y se enviaron una sola vez; la recarga sin wifi abre con los 34 registros | t15, t15b |
| Cierre de semana y ajustes | Cierra con 2 toques; el cambio posterior aparece como ajuste en la próxima semana abierta y queda absorbido al cerrarla; reabrir exige motivo | t12c |
| Cuenta del médico | Cargos y pagos validan vacío, texto, negativos y fecha; el doble toque registró un solo pago; el saldo del portal coincide con el de administración ($ 4.953.756,50) | t12d, t17 |
| Portal del médico | Recibe solo sus registros (tipos `cx`, `mcargo`, `mcobro`, un solo médico); un pago forzado desde el portal fue rechazado | t17 |
| Padrón de proveedores | Valida nombre, repetidos, CUIT de 11 dígitos y CUIT ya usado; el proveedor nuevo aparece en Factura e Ingreso | t16 |
| Xubio sin claves | "Falta configurar Xubio en Render…", 0 registros, ningún pedido a direcciones externas | t16 |
| Importar Caja | Marca monto vacío, negativo y dólares sin cotización; doble toque no duplica; reimportar el mismo archivo da "6 ya estaban cargados" | t18 |
| Barrido de pantallas con datos normales | 22 pantallas × 6 perfiles, 9 pestañas de Caja y 10 de Dirección: 0 errores | t13_barrido_limpio |

**Doble toque probado sin duplicar:** cerrar cirugía, ingreso, armar orden, marcar pedida, recepción, pago a proveedor, salida de caja, importar caja, cerrar y reabrir semana, cobro a otra cuenta, pago del médico, guardar proveedor, pagar facturas, guardar kit, unir cuentas, cargar historial, ficha del médico en el portal, generar clave, cirugía sin conexión. **Con problema:** aprobar mínimo (QA2-14) y todas las confirmaciones de "tocá de nuevo" (QA2-03).

**Médico parecido probado:** avisa en cirugía, en canasto compartido y en Caja › Entrada. No avisa en "Cambiar a quién se le cobra", en Importar Caja ni en Cargar historial (QA2-11).

## Hallazgos actuales (ordenados por gravedad)

### QA2-01 — Una cirugía cerrada se reabre y se pisa desde otro celular que tenía la carga abierta

| Campo | Valor |
|---|---|
| Identificador | QA2-01 |
| Agente | qa |
| Módulo | Cirugía › Cargar lo usado |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media. Pasa cuando dos personas abren la misma cirugía y una guarda tarde. |
| Descripción | "Cargar lo usado" queda abierto como borrador en el celular. Si otra persona carga lo usado y farmacia cierra, quien tenía el borrador todavía puede guardar. El guardado cambia el estado a "consumo" y reemplaza lo usado. El control de versión del servidor solo lo frena si ese celular todavía no recibió el cambio; si ya sincronizó (5 segundos), pasa. |
| Evidencia concreta | t14: Paula carga 3 y Johana cierra → `cerrada\|[[68, 3, 800, 0, 1]]\|Paula`. Otra circulante espera 7 s y guarda su borrador (1) → aviso "Consumo guardado. Falta que farmacia cierre con la devolución." → base `consumo\|[[68, 1, 800, 0, 3]]\|Otra circulante`; historial `set:Johana > update:Paula > update:Johana > update:Otra circulante`. Sin esperar, el servidor lo rechazó (409). |
| Archivo y ubicación | public/app.html:1771 (`cxsave` no mira el estado actual del registro) |
| Pasos para reproducir | 1) Johana entrega un canasto. 2) Otra circulante abre "Cargar lo usado" y lo deja. 3) Paula carga lo usado y Johana cierra. 4) Otra circulante espera unos segundos y toca Guardar. |
| Resultado esperado | "Esta cirugía ya fue cerrada por Johana. Si hay que corregir, usá Corregir." No se guarda. |
| Resultado observado | Se guarda. La cirugía vuelve a "falta cerrar", se pierde la devolución contada y cambia lo que se cobra. |
| Impacto operativo | Farmacia tiene que cerrar de nuevo una cirugía que ya había cerrado, sin saber por qué. El stock se recalcula con datos distintos. |
| Impacto económico | Cambia lo usado y, con eso, lo que se cobra fuera del módulo. En el caso probado la diferencia fue chica; con insumos caros puede ser de cientos de miles de pesos por cirugía. |
| Solución propuesta | En `cxsave`, releer el registro antes de guardar: si está `cerrada` o si `cons.ts` cambió desde que se abrió el borrador, no guardar y avisar. En el servidor, rechazar un `update` que cambie `estado` de `cerrada` a `consumo` salvo corrección. |
| Complejidad (horas) | 3-4 |
| Verificación de la corrección | Repetir `t14_roles.js`: en las dos variantes la base debe quedar `cerrada` con lo usado de Paula. |
| Estado vs auditoría anterior | Sigue (FUN-02). Coincide con STK2-01. |

### QA2-02 — "Apagar la clave del equipo" deja a todos afuera si nadie tiene clave personal

| Campo | Valor |
|---|---|
| Identificador | QA2-02 |
| Agente | qa |
| Módulo | Más › Usuarios y permisos |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media. Es un botón rojo a la vista y la pantalla no lo impide. Pasa una sola vez, pero ese día nadie trabaja. |
| Descripción | El botón apaga la clave del equipo sin revisar que exista al menos un usuario de Dirección con clave personal. Si se toca antes de generar las claves, no queda ninguna forma de entrar. No hay pantalla ni variable de entorno para volver atrás: solo cambiar a mano el valor `clave_comun` en la base. |
| Evidencia concreta | t21: "usuarios con clave personal: 0 · Faltan claves para 7 usuario(s)". 2 toques → "Listo." → `clave_comun = false`. Juan queda en `/login`. Intentos: sin usuario + clave del equipo → 401 "Escribí tu usuario y tu clave."; Juan + clave del equipo → 401; Juan + clave de Dirección → 401. Sesiones: 0. |
| Archivo y ubicación | server.js:688-690 (acción `clave-comun` sin control); public/app.html:1712 (solo pide 2 toques) |
| Pasos para reproducir | 1) Entrar con la clave del equipo como Juan. 2) Más › Dirección, poner la clave. 3) Más › Usuarios y permisos › "Apagar la clave del equipo", 2 toques. |
| Resultado esperado | "Primero generá tu clave personal y probala." El servidor no debería apagarla si no hay un usuario de Dirección activo con clave y con una sesión iniciada. |
| Resultado observado | Se apaga. Nadie puede entrar. |
| Impacto operativo | Quirófano, farmacia y administración sin sistema hasta que alguien con acceso técnico a la base lo revierta. |
| Impacto económico | Un día de trabajo en papel y la recarga posterior. Sin pérdida de datos. |
| Solución propuesta | En el servidor: rechazar el apagado si quien lo pide entró con la clave del equipo, o si no hay al menos un perfil `dir` activo con clave. Agregar una salida de emergencia documentada (variable `CLAVE_COMUN=on` en Render). |
| Complejidad (horas) | 2 |
| Verificación de la corrección | Repetir `t21_bloqueo.js`: debe responder con un mensaje y `clave_comun` debe seguir en `true`. |
| Estado vs auditoría anterior | Nuevo (función agregada en el PR 43) |

### QA2-03 — Un doble toque rápido se saltea todas las confirmaciones de "tocá de nuevo"

| Campo | Valor |
|---|---|
| Identificador | QA2-03 |
| Agente | qa |
| Módulo | Facturas, pagos, caja, cierre de semana, usuarios (todas las confirmaciones) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta. El doble toque es justamente el gesto que estas confirmaciones quieren frenar. |
| Descripción | Las confirmaciones nuevas (factura repetida, pago mayor que la deuda, monto chico, precio muy distinto, cerrar semana, apagar la clave) funcionan así: el primer toque muestra el aviso y el segundo guarda. No hay espera mínima entre los dos. Un doble toque hace las dos cosas en un gesto y la persona no llega a leer el aviso. |
| Evidencia concreta | t22: factura 1-1 de Atramat ya cargada; un toque → "Ya hay una factura 00001-00000001… tocá Guardar de nuevo", guardadas 0. Doble toque → guardadas 1 (repetida). Factura de "85,43" con doble toque → "Factura guardada" ($ 85,43). Pago de $ 900.000 sobre factura de $ 250.000 con doble toque → "Pago registrado", pagos guardados 1. |
| Archivo y ubicación | public/app.html:1672 (`dosVeces`), :1679 (`okChico`), :482 (`confirmar`) |
| Pasos para reproducir | Cargar una factura con el mismo proveedor y número que una existente y tocar Guardar dos veces seguidas. |
| Resultado esperado | El segundo toque dentro de 1 segundo no debería contar como confirmación. |
| Resultado observado | Guarda sin que se lea el aviso. |
| Impacto operativo | Las protecciones de FUN-05 y FUN-08 quedan anuladas justo en el caso que querían cubrir. |
| Impacto económico | Factura duplicada: se le "debe" dos veces al proveedor. Pago de más: saldo falso con el proveedor o el médico. |
| Solución propuesta | En `dosVeces`, `okChico` y `confirmar`, guardar la hora del primer toque y aceptar el segundo recién después de 800-1000 ms. Mejor todavía: una hoja de confirmación con botón aparte. |
| Complejidad (horas) | 2 |
| Verificación de la corrección | `t22_doble_confirma.js`: los tres casos con doble toque deben dar 0 guardados. |
| Estado vs auditoría anterior | Nuevo (debilita la corrección de FUN-05 y FUN-08) |

### QA2-04 — Un solo registro incompleto deja sin pantalla a Compras, al Inicio o a Control de stock

| Campo | Valor |
|---|---|
| Identificador | QA2-04 |
| Agente | qa |
| Módulo | Inicio, Compras, Control de stock, Farmacia, Reportes, Stock |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja por pantalla normal; media si se suman importaciones, versiones viejas en un celular y la clave del equipo. En esta auditoría apareció por una importación hecha desde la pantalla (QA2-05). |
| Descripción | Ahora, cuando una pantalla falla, la app muestra "No se pudo mostrar esta pantalla… Avisale a Juan con este texto" en vez de quedar en blanco. Es una mejora. Pero la pantalla entera sigue sin poder usarse, para todos, hasta que alguien encuentre el registro. Y el servidor, en su modo por defecto (`VALIDACION=registrar`), guarda esos registros igual. |
| Evidencia concreta | t13_registros_raros: cirugía con fecha vacía → Inicio de Juan y de Agustina: "Invalid time value" (captura 03). Cirugía sin lista de insumos → Control de stock, Farmacia y Reportes: "m.items is not iterable". Orden sin renglones → Compras (Lista y Órdenes) para todos los perfiles: "Cannot read properties of undefined (reading 'map')" (captura 04). Ingreso con cantidad "cinco" → stock del producto "NaN" en Inicio, Stock, Movimientos y Mínimo. El servidor guardó 26 de 27 registros incompletos. |
| Archivo y ubicación | public/app.html:582 (`vencidos`), :825 (`vLista`), :1445 (`anomalos`), :1382 (`vFarm`), :1399 (`vRep`); validar.js (no cubre `oc` ni `items` de `cx`); server.js (modo por defecto "registrar") |
| Pasos para reproducir | `node t13_barrido.js raros` (siembra con la clave del equipo) y después `node t13c_culpables.js`. |
| Resultado esperado | El registro malo se saltea y se lista aparte ("1 registro con datos incompletos"); el resto de la pantalla funciona. El servidor lo rechaza. |
| Resultado observado | Pantalla completa caída para todos los que la usan. |
| Impacto operativo | Farmacia sin Compras, o administración y dirección sin Inicio, hasta que alguien técnico anule el registro. |
| Impacto económico | Indirecto: horas sin poder pedir o recibir mercadería. |
| Solución propuesta | 1) Filtrar al leer: descartar de los cálculos los registros sin los campos mínimos y mostrarlos en una lista "para revisar". 2) Pasar a `VALIDACION=rechazar` y agregar reglas para `oc.lines` y `cx.items`. 3) Proteger cada bloque del Inicio por separado. |
| Complejidad (horas) | 6-8 |
| Verificación de la corrección | `t13_barrido.js raros` debe dar 0 pantallas con "Avisale a Juan" y 0 "NaN". |
| Estado vs auditoría anterior | Sigue en parte (FUN-01). Relacionado con DAT2-03 y STK2-16. |

### QA2-05 — Las importaciones cargan fechas imposibles y montos mal leídos

| Campo | Valor |
|---|---|
| Identificador | QA2-05 |
| Agente | qa |
| Módulo | Caja › Importar Excel; Cuenta de cada médico › Cargar historial |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media. Un error de tipeo en una fecha del Excel alcanza. |
| Descripción | Importar Caja no valida que la fecha exista: "32/13/2026" se muestra en la revisión sin marca de error y se guarda como `2026-13-32`. Ese movimiento no aparece en ningún mes. Cargar historial acepta la fecha como texto libre ("03/11/2026") y lee "598.000" como 598; la fecha mal escrita tiró el Inicio de Juan y de Agustina. |
| Evidencia concreta | t18: revisión "Fila 4 · Salida · X · 32/13/26 · Fecha mala · $ 100" dentro de "6 para cargar"; en base `egr\|X\|100\|2026-13-32`. t18b: aparece en noviembre, diciembre y enero: no, no, no. Historial: `h-qa-2\|mhist\|03/11/2026` y `h-qa-3 … mod 598`; "Inicio de Juan tras el historial: ROTO… Invalid time value". En la cuenta: "undefined/undefined//11/2026". |
| Archivo y ubicación | public/app.html:2351 (`impFecha`), :2355 (`impParse`), :1882 y :1896 (`histimp`: `ok(c)` solo pide que haya fecha; `+c.mod`) |
| Pasos para reproducir | Caja › Importar Excel con `/tmp/audit2/qa/imp/caja.csv` (lo arma `t18_import.js`). Como Juan, Cuenta de cada médico › Cargar historial con `hist.json`. |
| Resultado esperado | Fila marcada "Revisar: fecha" y no se carga. En el historial, registro salteado y contado como error. |
| Resultado observado | Se cargan. Uno queda invisible; el otro rompe el Inicio. |
| Impacto operativo | Un gasto que no figura en ningún mes; Inicio caído hasta borrar el registro. |
| Impacto económico | El movimiento invisible descuadra la caja por su monto. Un módulo de $ 598.000 cargado como $ 598 es deuda que no se cobra. |
| Solución propuesta | Validar la fecha armada con `Date` y rango de años razonable en `impFecha`. En `histimp`, exigir fecha `AAAA-MM-DD` y montos numéricos; informar cuántos se saltearon y por qué. |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | `t18_import.js`: la fila 4 debe figurar en "con errores" y `h-qa-2`/`h-qa-3` no deben guardarse. |
| Estado vs auditoría anterior | Nuevo (las importaciones no se habían auditado) |

### QA2-06 — Crear un usuario con el mismo nombre en otra mayúscula bloquea el ingreso del original

| Campo | Valor |
|---|---|
| Identificador | QA2-06 |
| Agente | qa |
| Módulo | Más › Usuarios y permisos; ingreso |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja a media. Alcanza con escribir "paula" al agregar un usuario. |
| Descripción | El alta rechaza "Paula" si ya existe, pero acepta "paula". El ingreso busca el usuario sin distinguir mayúsculas y toma el primero que encuentra. Si toca el nuevo, que no tiene clave, la persona original no puede entrar con su clave correcta. No hay botón para borrar un usuario: solo desactivarlo. |
| Evidencia concreta | t11: `crear "Paula" circ → Ya existe un usuario con ese nombre.`; `crear "paula" circ → Listo.` Después, Paula con su clave recién generada → 401. En base: `paula\|circ\|activo\|sin clave` y `Paula\|jefa\|activo\|con clave`. Al desactivar "paula", el mismo ingreso → 303 (entra). |
| Archivo y ubicación | server.js:694 (alta con `ON CONFLICT` sobre el nombre exacto); server.js:381 (`WHERE lower(nombre) = lower($1)` y toma `rows[0]`) |
| Pasos para reproducir | Usuarios y permisos › agregar "paula" › intentar entrar como Paula. |
| Resultado esperado | "Ya existe un usuario con ese nombre." |
| Resultado observado | Se crea y Paula queda afuera. |
| Impacto operativo | Una persona sin acceso hasta que Juan descubra el duplicado. |
| Impacto económico | Bajo. |
| Solución propuesta | Índice único sobre `lower(nombre)` y comparar sin mayúsculas ni tildes en el alta. |
| Complejidad (horas) | 1 |
| Verificación de la corrección | Repetir el alta de "paula": debe dar 409. |
| Estado vs auditoría anterior | Nuevo (PR 43) |

### QA2-07 — El cierre de semana no congela lo que ve el médico, y muestra la fecha de cierre un día después

| Campo | Valor |
|---|---|
| Identificador | QA2-07 |
| Agente | qa |
| Módulo | Liquidación a médicos › Cierre; Cuenta del médico; portal |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta: cada vez que se cambia algo de una semana ya cerrada. |
| Descripción | En Liquidación, lo cerrado queda fijo y los cambios van como ajuste a la semana siguiente. Pero la cuenta del médico, su PDF semanal y el portal se siguen calculando con los datos de hoy. Entonces la misma semana tiene dos totales: el cerrado en Liquidación y otro en el resumen que recibe el médico. Además: (a) la fecha "Semana cerrada el…" sale en hora de Londres, un día después si se cierra de noche; (b) reabrir y volver a cerrar una semana cuyo ajuste ya fue absorbido crea un ajuste contrario en la semana siguiente, que compensa pero confunde. |
| Evidencia concreta | t12c: semana del 30/11 cerrada con Dr. Prueba D en $ 598.000. Se carga otra cirugía en esa semana. Liquidación: "cambió después del cierre: va como ajuste +$ 598.000" y sigue mostrando $ 598.000. Resumen semanal del médico para esa misma semana: `cargos 598000` → `cargos 1196000`. (a) Cierre hecho el 13/12 a las 23:01 h; pantalla: "Semana cerrada el 14/12/26". (b) Tras reabrir y re-cerrar: ajuste "−$ 598.000" en las semanas siguientes; suma de cierres vivos $ 1.196.000 + $ 598.000 absorbidos contra cuenta de $ 1.196.000. |
| Archivo y ubicación | public/app.html:1310 (`semDatos` usa los datos vivos); :1126 (`fdate((CI.ts\|\|"").slice(0,10))`); :1103 (`ajustesCalc`) |
| Pasos para reproducir | `node t12b_cierres.js` |
| Resultado esperado | El resumen de una semana cerrada debería mostrar lo cerrado y, aparte, los ajustes con su semana de origen. |
| Resultado observado | El PDF de una semana ya enviada cambia solo. |
| Impacto operativo | El médico puede recibir dos liquidaciones distintas de la misma semana. Discusiones con administración. |
| Impacto económico | No cambia el saldo total (la cuenta siempre suma todo). Sí cambia qué se reclama en cada liquidación. |
| Solución propuesta | Que `semDatos` use el cierre cuando existe y liste los ajustes como renglones propios. Usar la fecha local al mostrar el cierre. Al re-cerrar, descontar los ajustes ya absorbidos. |
| Complejidad (horas) | 6-8 |
| Verificación de la corrección | En `t12b_cierres.js`, el resumen semanal antes y después del cambio debe ser igual. |
| Estado vs auditoría anterior | Nuevo (PR 52). Ver también DAT2-09. |

### QA2-08 — Reportes muestra un "total a facturar por médico" distinto del de Liquidación

| Campo | Valor |
|---|---|
| Identificador | QA2-08 |
| Agente | qa |
| Módulo | Más › Reportes |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta apenas se use "cobrar a otra cuenta" o se unan dos cuentas. |
| Descripción | Liquidación y Cuenta de cada médico agrupan por quién paga: respetan el cobro a otra cuenta y las cuentas unidas. Reportes › "Total a facturar por médico" agrupa por quién operó y no aplica ninguna de las dos cosas. |
| Evidencia concreta | t19b, mismos datos. Reportes: "Dr. Prueba A 11 cirugías… $ 6.579.257 · Dr Prueva A 2 cirugías $ 1.196.000 · Dr. Prueba D 2 cirugías $ 1.196.000 · Dra. Ejemplo B 1 cirugía $ 598.000". Liquidación del mes: "Dr. Prueba A 12 cirugías $ 7.177.257 · Dra. Ejemplo B 2 cirugías $ 1.196.000 · Dr. Prueba D 1 cirugía $ 598.000". La cuenta "Dr Prueva A" estaba unida a "Dr. Prueba A". |
| Archivo y ubicación | public/app.html:1391-1399 (`vRep` agrupa por `cirujano`, no por `pagaDe`) |
| Pasos para reproducir | Cambiar a quién se le cobra una cirugía y comparar Reportes con Liquidación. |
| Resultado esperado | El mismo total por médico en las dos pantallas, o un título distinto ("por cirujano que operó"). |
| Resultado observado | Dos totales distintos con el mismo nombre. |
| Impacto operativo | Quien mire Reportes para reclamar un saldo usa un número que no es el de la cuenta. |
| Impacto económico | En la prueba, $ 598.000 de diferencia por médico. |
| Solución propuesta | Usar `pagaDe(m)` en `vRep`, o renombrar el cuadro. |
| Complejidad (horas) | 1 |
| Verificación de la corrección | `t19b.js`: los dos cuadros deben coincidir. |
| Estado vs auditoría anterior | Nuevo |

### QA2-09 — En un celular compartido, lo que una persona dejó sin enviar sale con el nombre de la siguiente

| Campo | Valor |
|---|---|
| Identificador | QA2-09 |
| Agente | qa |
| Módulo | Modo sin conexión; usuarios personales |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja a media: celular compartido, sin wifi y cambio de persona. |
| Descripción | La cola de pendientes vive en el celular y no guarda de quién es. Si a una persona se le cierra la sesión con registros sin enviar y en ese celular entra otra, la cola se envía con la sesión nueva y el servidor anota a la segunda persona como autora. |
| Evidencia concreta | t15c: Johana, sin conexión, carga la cirugía "Paciente Offline 5" y un ingreso del lote LOFF5. Se le cierra la sesión. Entra Otra circulante. En base: `cx\|Paciente Offline 5\|Otra circulante` e `ing\|…\|Otra circulante\|LOFF5`; historial `set\|Otra circulante`. El ingreso es de un tipo que ese perfil no puede cargar desde la pantalla. |
| Archivo y ubicación | public/shim.js:112-130 (`flush` envía la cola con la sesión actual); server.js (pone `por` según la sesión) |
| Pasos para reproducir | `node t15c_otro_usuario.js` |
| Resultado esperado | Al entrar otra persona con pendientes ajenos: avisar y no enviarlos con su nombre. |
| Resultado observado | Quedan a nombre de la persona equivocada, sin aviso. |
| Impacto operativo | Se pierde quién hizo qué. Pesa más en medicación controlada (libro de psicotrópicos). |
| Impacto económico | Ninguno directo. |
| Solución propuesta | Guardar el usuario junto a cada pendiente. Si no coincide con la sesión, pedir que entre la persona original o enviar con una marca "cargado por X, enviado por Y". |
| Complejidad (horas) | 3-4 |
| Verificación de la corrección | `t15c_otro_usuario.js`: el autor debe ser Johana, o los registros deben quedar retenidos con aviso. |
| Estado vs auditoría anterior | Nuevo |

### QA2-10 — Caja: los pases entre cuentas no avisan del arqueo del mismo día ni del saldo negativo

| Campo | Valor |
|---|---|
| Identificador | QA2-10 |
| Agente | qa |
| Módulo | Caja › Saldos y arqueo › Pase |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media: el depósito de la recaudación suele hacerse el mismo día del arqueo. |
| Descripción | Las salidas y entradas ya avisan cuando la fecha es igual o anterior al último arqueo. Los pases no. Un pase con la fecha del arqueo de la caja suma en el banco y no resta en la caja. Tampoco se controla que la cuenta de origen tenga saldo. |
| Evidencia concreta | corrida1_t09: arqueo de Caja en pesos el 13/12 por $ 1.000.000. Pase de $ 1.000.000 a Banco Galicia con fecha 13/12 → "Pase guardado."; Caja sigue en $ 1.000.000 y el banco sube a $ 5.749.500. Pase de $ 9.000.000 el 14/12 → "Pase guardado."; Caja en $ −8.000.000. |
| Archivo y ubicación | public/app.html:2432 (`transf`) |
| Pasos para reproducir | Arqueo de una cuenta y, con la misma fecha, un pase desde esa cuenta. |
| Resultado esperado | El mismo aviso que en las salidas, y otro si el pase deja la cuenta en negativo. |
| Resultado observado | Guarda en silencio; aparece plata que no existe. |
| Impacto operativo | El arqueo siguiente da una diferencia que nadie sabe explicar. |
| Impacto económico | En la prueba, $ 1.000.000 contado dos veces. |
| Solución propuesta | Aplicar al pase el aviso de arqueo para las dos cuentas y un aviso de saldo insuficiente. |
| Complejidad (horas) | 1-2 |
| Verificación de la corrección | Repetir los pases de `t09_caja.js`: deben pedir confirmación. |
| Estado vs auditoría anterior | Sigue en parte (FUN-04) |

### QA2-11 — El aviso de "médico parecido" falta en tres lugares que crean cuentas nuevas

| Campo | Valor |
|---|---|
| Identificador | QA2-11 |
| Agente | qa |
| Módulo | Cuenta del médico › Cambiar a quién se le cobra; Caja › Importar; Cargar historial |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media. |
| Descripción | El aviso existe en Cirugía, Canasto compartido y Caja › Entrada. No existe en "Cambiar a quién se le cobra" (campo de texto libre), en la importación de Caja ni en el historial. Un error de tipeo ahí abre una cuenta nueva con deuda o con un pago suelto. |
| Evidencia concreta | t12c: cobrar a "Dr Prueva D" → "Listo: ahora se le cobra a Dr Prueva D."; cuentas: "Dr Prueva D / Dr. Prueba D / Dra Ejenplo B / Dra. Ejemplo B". t18: la fila "Dr Prueba A · $ 90.000" se importó sin marca y creó la cuenta "Dr Prueba A" con un pago que no descuenta de "Dr. Prueba A". |
| Archivo y ubicación | public/app.html:1915 (`cobrasave` no llama a `cirSim`); :2355 (`impParse`); :1879 (`histimp`) |
| Pasos para reproducir | Abrir una cirugía › Cambiar a quién se le cobra › escribir el nombre con una letra cambiada. |
| Resultado esperado | "… no tiene cuenta y se parece a … Si es otro médico, tocá Guardar de nuevo." |
| Resultado observado | Crea la cuenta nueva sin aviso. |
| Impacto operativo | Deuda repartida en dos cuentas; el pago importado no baja la deuda del médico. |
| Impacto económico | En la prueba, un módulo de $ 598.000 y un pago de $ 90.000 en cuentas equivocadas. |
| Solución propuesta | Reusar `cirSim` en `cobrasave`; en la importación, marcar "Revisar: médico parecido a …" en la vista previa. |
| Complejidad (horas) | 2 |
| Verificación de la corrección | Repetir t12b y t18: debe pedir confirmación o marcar la fila. |
| Estado vs auditoría anterior | Sigue en parte (FUN-21) |

### QA2-12 — Cantidades: siguen aceptándose de más, en negativo o ignoradas en silencio

| Campo | Valor |
|---|---|
| Identificador | QA2-12 |
| Agente | qa |
| Módulo | Cirugía, cierre, ajustes de stock, recepción de órdenes |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media. |
| Descripción | Cinco validaciones de la auditoría anterior siguen sin hacerse. En la cirugía, una cantidad 0, negativa o con letras no avisa y deja la anterior. El cierre acepta "volvió" mayor que lo entregado. Una baja mayor que el stock lo deja negativo. La recepción acepta más de lo pedido y se puede cargar antes de marcar la orden como pedida. Anular una orden recibida en parte devuelve todo a "pendiente". |
| Evidencia concreta | corrida1_t02: cantidad "0", "-3", "abc", "10abc" → queda la anterior, aviso "Canasto entregado"; "volvió 10 (entregado 4) → Cerrada con 1 diferencia(s)". corrida1_t04: baja de 99.999 → "Registrado", stock −98.980,5. corrida1_t06b: "recepción 25 de 20 + 1.000 de 5 → 2 producto(s) ingresados al stock"; tras anular la orden: 3 faltantes "pendiente" e "ing siguen vivos: 2". |
| Archivo y ubicación | public/app.html:1771 (`cxsave`), :1766 (`cierreok`), :1823 (`ajsave`), :2005 (`ocrec`), :2058 (`anular`) |
| Pasos para reproducir | `t02_cx.js`, `t04_stock.js`, `t06_compras.js` |
| Resultado esperado | Aviso y confirmación en cada caso. |
| Resultado observado | Se guarda sin aviso. |
| Impacto operativo | Stock que no coincide con el estante; se vuelve a pedir mercadería que ya llegó. |
| Impacto económico | Compras duplicadas y faltantes sin explicar. Un "1.000" por "10" en una recepción sumó 990 unidades que no existen. |
| Solución propuesta | Un validador común de cantidad (mayor que 0, con tope contra lo entregado, lo pedido o el stock) que pida confirmar cuando se pasa. |
| Complejidad (horas) | 6-8 |
| Verificación de la corrección | Repetir los tres scripts: cada caso debe mostrar aviso. |
| Estado vs auditoría anterior | Sigue (FUN-10, FUN-11, FUN-12, FUN-14, FUN-15). Ver STK2-07 y STK2-09. |

### QA2-13 — Fechas: se aceptan futuras, de años imposibles, vencimientos pasados y facturas sin fecha

| Campo | Valor |
|---|---|
| Identificador | QA2-13 |
| Agente | qa |
| Módulo | Cirugía, ingreso, facturas, cargos del médico |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media: el selector de fecha del celular permite cualquier año. |
| Descripción | Solo se valida que la fecha no esté vacía, y no en todos los formularios. No hay aviso para fechas futuras o muy viejas, ni para un vencimiento ya pasado. |
| Evidencia concreta | corrida1_t02: cirugía del 2031 → "Canasto entregado". corrida1_t04: ingreso con vencimiento 01/01/2020 → "Ingreso guardado" y aparece "Vencido" en Vencimientos. corrida1_t07: factura con fecha 01/01/2099 y otra sin fecha → "Factura guardada". t12c: cargo del médico con fecha 01/01/2031 → "Cargo guardado"; la cuenta y el portal muestran "Liquidación de la semana del 30/12/30 al 05/01/31". |
| Archivo y ubicación | public/app.html:1771 (`cxsave`), :1815 (`ingsave`), :2035 (`facsave`), :1961 (`ctacargo`) |
| Pasos para reproducir | Cargar cualquiera de esos formularios con el año 2031. |
| Resultado esperado | "La fecha es de dentro de 5 años. Si está bien, tocá Guardar de nuevo." Vencimiento pasado: "Este lote ya está vencido." |
| Resultado observado | Guarda sin aviso. |
| Impacto operativo | Cirugías que no entran en la liquidación de su semana; facturas fuera de los listados por mes; lotes vencidos que ingresan al stock. |
| Impacto económico | Un módulo de $ 598.000 mal fechado no se liquida en su semana. |
| Solución propuesta | Validador común: avisar si la fecha está a más de 7 días hacia adelante o más de 60 hacia atrás; exigir fecha en la factura; avisar el lote vencido. |
| Complejidad (horas) | 3-4 |
| Verificación de la corrección | Repetir los casos: deben pedir confirmación. |
| Estado vs auditoría anterior | Sigue (FUN-13, FUN-17) |

### QA2-14 — Stock mínimo: el doble toque en "Aprobar" aprueba también el producto de abajo

| Campo | Valor |
|---|---|
| Identificador | QA2-14 |
| Agente | qa |
| Módulo | Más › Stock mínimo |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Alta con doble toque. |
| Descripción | Al aprobar un mínimo, la fila sale de "Sin aprobar" y la siguiente sube a su lugar. El segundo toque cae sobre el botón de la fila nueva y aprueba el valor sugerido de otro producto. |
| Evidencia concreta | t19: `mínimo de 56 "0" (doble toque) → nuevos 2`. En base: `{"56": 0} Cargado a mano 02:24:01.986` y `{"341": 54} Sugerido aprobado 02:24:02.002` (16 milisegundos después). Se repitió con los productos 312→254 y 54→272. |
| Archivo y ubicación | public/app.html:1836 (`minok`) |
| Pasos para reproducir | Stock mínimo › escribir un valor › doble toque en "Aprobar". |
| Resultado esperado | Un solo registro. |
| Resultado observado | Dos: el pedido y el del producto siguiente. |
| Impacto operativo | Mínimos aprobados sin que nadie los mire. Como es el valor sugerido, el daño es bajo. |
| Impacto económico | Bajo. |
| Solución propuesta | Ignorar toques durante 600 ms después de guardar. |
| Complejidad (horas) | 1 |
| Verificación de la corrección | `t19_stock.js`: "nuevos 1" en cada doble toque. |
| Estado vs auditoría anterior | Nuevo |

### QA2-15 — Padrón de proveedores: CUIT inválidos aceptados y nombres casi iguales duplicados

| Campo | Valor |
|---|---|
| Identificador | QA2-15 |
| Agente | qa |
| Módulo | Más › Proveedores; Facturas |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Media. |
| Descripción | (a) El control del CUIT acepta un caso que ARCA no emite: cuando el cálculo del dígito verificador da 10, la app lo cambia por 9. (b) El formulario de factura no valida el CUIT escrito a mano. (c) "Proveedor Prueba SA", "Proveedor  Prueba  SA" (con dos espacios) y "Proveedor Prueba S.A." se guardan como tres proveedores; dos se ven idénticos en la lista. |
| Evidencia concreta | t16: `CUIT 30710000099 → Proveedor guardado` (resto 10). `FACTURA con CUIT inválido 30-11111111-1 → Factura guardada`. Selector de la factura: "Proveedor  Prueba  SA \| Proveedor Prueba S.A. \| Proveedor Prueba SA". |
| Archivo y ubicación | public/app.html:875 (`cuitOk`: `if(r===10)r=9`), :2035 (`facsave`), :1866 (comparación de nombres) |
| Pasos para reproducir | `node t16_prov.js` |
| Resultado esperado | CUIT con resto 10: inválido. Factura: mismo control que el padrón. Nombres: comparar sin espacios dobles ni puntos, o pedir confirmar. |
| Resultado observado | Se aceptan. |
| Impacto operativo | Facturas a nombre de variantes del mismo proveedor; saldo repartido; rechazo al enviar a Xubio. |
| Impacto económico | Bajo. |
| Solución propuesta | Corregir `cuitOk`, reusarla en `facsave` y normalizar el nombre antes de comparar. |
| Complejidad (horas) | 1-2 |
| Verificación de la corrección | `t16_prov.js`: los tres casos deben rechazarse. |
| Estado vs auditoría anterior | Nuevo (PR 53) |

### QA2-16 — Un registro rechazado se sigue viendo como guardado y el encabezado dice "todo guardado"

| Campo | Valor |
|---|---|
| Identificador | QA2-16 |
| Agente | qa |
| Módulo | Registros apartados (franja de estado) |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Baja (solo cuando el servidor rechaza algo). |
| Descripción | La franja roja aparece bien. Pero al mismo tiempo: el aviso de la acción dice "Consumo guardado", el encabezado dice "● En línea · todo guardado", y un registro nuevo rechazado queda en las listas hasta recargar. Para una cirugía el aviso dice "un registro del 13/12/2026", sin decir de qué. |
| Evidencia concreta | t14b: "403 · franja: 1 registro(s) no se pudieron guardar · tocá para ver \|\| encabezado: ● En línea · todo guardado \| en base: 0 \| ¿sigue en la memoria de la pantalla como si estuviera guardado? true"; tras recargar: false. Caso 409: aviso "Consumo guardado. Falta que farmacia cierre…", detalle "No se guardó: un registro del 13/12/2026 (otra persona lo cambió antes: revisalo)". |
| Archivo y ubicación | public/shim.js:104-108 (`apartar` no saca el registro de la memoria), :187 y :195 (textos) |
| Pasos para reproducir | `node t14b_apartados.js` |
| Resultado esperado | Un solo mensaje coherente y el registro fuera de la lista (o marcado "no guardado"). |
| Resultado observado | Tres mensajes que se contradicen. |
| Impacto operativo | La persona puede creer que su carga quedó. |
| Impacto económico | Bajo. |
| Solución propuesta | Al apartar: quitarlo de la memoria y redibujar, poner en el encabezado "hay registros sin guardar" y completar los nombres de tipo. |
| Complejidad (horas) | 2 |
| Verificación de la corrección | `t14b_apartados.js`: "¿sigue en memoria?" debe dar false sin recargar. |
| Estado vs auditoría anterior | Nuevo. Coincide con STK2-21. |

### QA2-17 — Acciones de Dirección de un solo toque y sin vuelta atrás

| Campo | Valor |
|---|---|
| Identificador | QA2-17 |
| Agente | qa |
| Módulo | Cuenta del médico (solo Juan) |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Media. |
| Descripción | "Generar código de acceso" anula el código anterior del médico con un solo toque; con doble toque genera dos y solo sirve el último. "Quitar el acceso" y "Separar" cuentas unidas también actúan con un toque. En cambio "Clave nueva" de un usuario sí pide confirmar. |
| Evidencia concreta | t17: "generar de nuevo (1 toque, ya tenía código): aviso (sin aviso) · ¿cambió el código? true"; "PORTAL con el código viejo → Código incorrecto."; "Quitar el acceso (1 toque) → Acceso quitado."; "separar (1 toque, sin confirmar) → Dr Prueva A vuelve a tener su propia cuenta." |
| Archivo y ubicación | public/app.html:1909 (`medcod`), :1934 (`aliasoff`) |
| Pasos para reproducir | Cuenta de un médico con código › tocar "Generar código de acceso". |
| Resultado esperado | "Este médico ya tiene un código. Si generás otro, el anterior deja de servir. ¿Seguro?" |
| Resultado observado | Cambia el código sin preguntar. |
| Impacto operativo | Un médico se queda sin acceso por un toque de más. |
| Impacto económico | Ninguno. |
| Solución propuesta | La misma confirmación que ya tiene "Clave nueva". |
| Complejidad (horas) | 1 |
| Verificación de la corrección | `t17_portal_dir.js`: el segundo "generar" debe pedir confirmación. |
| Estado vs auditoría anterior | Sigue (FUN-22) |

### QA2-18 — Mensajes y detalles que confunden

| Campo | Valor |
|---|---|
| Identificador | QA2-18 |
| Agente | qa |
| Módulo | Varios |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta (se ven a diario). |
| Descripción | Lista de detalles: (1) un "Saldo anterior" negativo cargado a favor se muestra como "último pago"; (2) un kit guardado con el mismo nombre en otra mayúscula no reemplaza, duplica, aunque la pantalla dice "lo reemplaza"; (3) un pago con cheque sin banco, número ni fecha de cobro se acepta y cuenta como debitado ese día; (4) dos facturas sin número, iguales, entran sin aviso; (5) el precio de ingreso confirmado por error pasa a ser el costo de referencia (FUN-09); (6) "Dr. Prueba C" y "Dr. Prueba D" disparan el aviso de parecido con "Dr. Prueba A" (con apellidos cortos puede cansar); (7) el botón "Enviar a Xubio" aparece aunque el servidor no tenga claves, si la hoja se abre antes de consultar el estado. |
| Evidencia concreta | (1) t12d: "Después del último pago (13/12/26, $ 100.000) el saldo quedó en $ -501.743" (era un saldo anterior de −$ 100.000). (2) t19: `KIT "kit qa retoma" → Kit guardado · kits nuevos en base: 1`, "botones del kit al cargar cirugía: 2". (3) t20: "pagar 2 facturas con CHEQUE SIN DATOS → Pago registrado en 2 factura(s) … sin datos de cheque". (4) corrida1_t07: dos facturas de Atramat de $ 10.000 sin número, guardadas. (5) corrida1_t04: costo $ 4,09. (6) t12c. (7) t16: "botón Enviar: 1 · estado: {"listo":false}". |
| Archivo y ubicación | public/app.html:1806 (`kitok`), :2445 (`cajapf`), :2035 (`facsave`), :1815 (`ingsave`), :563 (`parecidos`), :865 (`vXubio`) |
| Pasos para reproducir | Los indicados en cada evidencia. |
| Resultado esperado | Textos exactos y avisos donde falta un dato importante. |
| Resultado observado | Lo descripto. |
| Impacto operativo | Dudas y consultas a Juan. |
| Impacto económico | Bajo, salvo (5): un costo mal cargado baja lo que se cobra fuera del módulo hasta el próximo ingreso. |
| Solución propuesta | Corregir cada punto. Para (3), pedir al menos la fecha de cobro. Para (5), no actualizar el costo de referencia si la diferencia supera un porcentaje sin una segunda confirmación de administración. |
| Complejidad (horas) | 4-6 en total |
| Verificación de la corrección | Repetir cada caso. |
| Estado vs auditoría anterior | Sigue en parte (FUN-09, FUN-18) |

## Resumen de hallazgos

| Gravedad | Cantidad | IDs |
|---|---|---|
| P0 crítico | 0 | — |
| P1 alto | 2 | QA2-01, QA2-02 |
| P2 medio | 11 | QA2-03 a QA2-13 |
| P3 bajo | 5 | QA2-14 a QA2-18 |

## Nota propuesta para la dimensión funcional / QA

**13 sobre 20.**

A favor:
- Todos los circuitos probados cierran de punta a punta y dejan el dato correcto en la base: cirugía, compras, facturas, pagos, caja, cuentas de médicos, liquidación con cierre y ajustes, portal y trabajo sin conexión.
- 5 de los 22 hallazgos anteriores están corregidos, entre ellos 2 de los 5 P1 de aquella vez (anular factura con pagos y factura repetida). Otros 2 P1 quedaron a medias (cirugía sin fecha y caja del día del arqueo).
- Las funciones nuevas llegaron con cuidado: servidor que rechaza lo que no corresponde, franja de "no se guardó", pantalla de error con texto para avisar, cola que sobrevive al cierre de la app.
- El barrido de 22 pantallas por 6 perfiles con datos normales no dio ningún error.

En contra:
- Un P1 anterior sigue igual (cirugía cerrada que se reabre) y hay un P1 nuevo que deja a toda la clínica sin sistema con dos toques.
- Las confirmaciones nuevas se saltean con un doble toque, así que dos correcciones valen menos de lo que parece.
- 7 hallazgos anteriores de validación de cantidades y fechas no se tocaron (FUN-10 a FUN-15 y FUN-17).
- Las importaciones, que no se habían auditado, dejaron entrar una fecha imposible y rompieron el Inicio.
- Dos pantallas dan totales distintos para "lo que se le factura al médico".

La auditoría anterior puso 63 sobre 100 (12,6 sobre 20). La mejora es real pero corta en esta dimensión: lo corregido se compensa en parte con los errores que trajo el código nuevo.

## Recomendaciones

1. **Antes de apagar la clave del equipo en producción (1 día):** corregir QA2-02 (no dejar apagarla sin una clave de Dirección probada) y QA2-06 (nombres repetidos). Mientras tanto: generar y probar primero la clave de Juan.
2. **Esta semana (2 días):** QA2-01 (no reabrir cirugías cerradas), QA2-03 (espera mínima en las confirmaciones) y QA2-05 (fechas en las importaciones).
3. **Siguiente tanda (3-4 días):** QA2-04 (que un registro malo no tire la pantalla, y pasar la validación del servidor a "rechazar" cuando DAT2-03 y STK2-05 estén resueltos), QA2-07 y QA2-08 (un solo número por médico en todas las pantallas), QA2-10 y QA2-11.
4. **Regla general:** un validador común de fecha, cantidad y monto, usado por todos los formularios y por las importaciones. Resolvería QA2-12, QA2-13 y parte de QA2-05.
5. **Pruebas automáticas:** sumar a `pruebas/` los guiones `t14_roles.js`, `t21_bloqueo.js`, `t22_doble_confirma.js` y `t13_barrido.js` de esta carpeta. Son rápidos y cubren los errores más caros.

## Visto al pasar (para la revisión cruzada)

- **Seguridad / stock:** con usuario propio, el servidor aceptó un ingreso de mercadería a nombre de "Otra circulante", perfil que no puede cargarlo desde la pantalla (t15c). Confirma STK2-02: el control por perfil del servidor cubre la plata, no el stock.
- **Seguridad:** el portal del médico descarga el catálogo completo de 362 productos (t17). En memoria no encontré el costo con los nombres de campo que probé; conviene que seguridad lo confirme mirando `PROD_RAW`.
- **Integridad de datos:** en modo "registrar" el servidor guardó 26 de 27 registros incompletos (t13); confirma DAT2-03. Los cierres de semana se pueden repetir para el mismo período si se fuerza (ver DAT2-09).
- **Finanzas / rentabilidad:** Dirección › Break-even usa "Ingreso neto $ 718.000" para oftalmología y la liquidación cobra el módulo a $ 598.000 (t17, t12). Es la decisión pendiente BI-02, pero hoy las dos pantallas muestran valores distintos.
- **Stock:** "Stock para el balance" dio $ 42.729.328 y la suma propia de stock × costo dio $ 42.727.728 (t19). La diferencia es chica; STK2-06 explica la causa.
- **UX:** el encabezado "● En línea · todo guardado" convive con la franja roja de registros no guardados (QA2-16).

---
*Datos de prueba: quedaron en las bases locales `a2_qa` y `a2_qa_lock`, que son descartables. Médicos "Dr. Prueba A/C/D", "Dra. Ejemplo B", "Dr. Historial Prueba"; pacientes "Paciente Prueba NN" y "Paciente Offline N"; proveedores "Proveedor Prueba SA". No se usó ningún dato real ni se hizo ningún pedido fuera de 127.0.0.1. El servidor de pruebas quedó apagado.*
