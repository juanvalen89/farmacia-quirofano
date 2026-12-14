# Auditoría de ciberseguridad — Farmacia de Quirófano (segunda auditoría, 2026-12-14)

Agente 2 — Auditor de ciberseguridad. Trabajo defensivo, autorizado por el dueño. Todas las pruebas se hicieron contra una copia local (`127.0.0.1:4102`, bases `a2_sec*`) con datos sintéticos. No se tocó producción, ni Xubio, ni Treelan, ni el mail (se usaron simuladores en memoria).

## Resumen para directores

1. La seguridad mejoró mucho desde el 12 de diciembre. Ahora existen usuarios con clave propia, sesiones que se pueden cortar, permisos aplicados por el servidor, archivos que ya no ejecutan código y un historial que guarda quién, desde dónde y cómo estaba el dato antes.
2. **Pero casi todas esas protecciones están apagadas hoy.** La app sale configurada con la "clave del equipo" encendida. Mientras esa clave sirva, cualquier persona que la conozca lee sueldos, caja y cuentas de médicos, cambia montos, anula registros y firma con el nombre de otro. Lo comprobé de nuevo (SEC2-01). El bloqueante C-01 de la auditoría anterior **sigue abierto en la configuración por defecto**.
3. Apagar la clave común es un botón. Sin embargo, si se aprieta antes de que alguien de Dirección tenga su clave personal, **nadie puede volver a entrar** y solo se arregla tocando la base de datos (SEC2-02). Hay que corregir eso antes de pedirle a Juan que la apague.
4. Con la clave común apagada, lo que es plata queda bien protegido: una circulante ya no recibe sueldos, caja ni cuentas de médicos, y no puede escribirlos.
5. Aun así quedan agujeros reales con la clave apagada. "Otra circulante" (que en pantalla solo carga cirugías) puede cambiar por fuera de la pantalla el stock, el libro de psicotrópicos y las cirugías de otras personas, y puede anular lo ajeno con un truco de dos pasos (SEC2-03).
6. La clave de Dirección sigue siendo una sola y compartida. Quien la conozca, aunque su usuario sea de "solo lectura" o una circulante, baja la base completa y genera códigos de acceso de médicos (SEC2-04).
7. Una circulante puede hacer que un médico vea los pacientes y la cuenta de otro médico, cambiando una unión de nombres ya existente (SEC2-05).
8. Cualquier usuario, incluso el de solo lectura, puede mandar facturas a la contabilidad (Xubio) con la firma de otra persona (SEC2-06). Y Jefa o Administración pueden hacer salir un mail de la clínica, con cualquier PDF, a cualquier casilla (SEC2-07).
9. El bloqueante C-02 (un archivo SVG ejecutaba código) está **cerrado**: lo verifiqué subiendo archivos y recorriendo la app con un navegador real.
10. No encontré inyección SQL, ni secretos en el repositorio o en su historial, ni código ejecutado a partir de datos cargados (43 registros con carga maliciosa, 3 perfiles recorridos).
11. En el celular sigue quedando una copia de los datos después de "Salir" (ahora filtrada por perfil). Detalle en SEC2-12.
12. **Nota propuesta: 13 / 25** (antes 28/100, equivalente a 7/25). Con la clave común apagada y SEC2-02 a SEC2-06 corregidos subiría a 18-19.
13. **Bloqueo de salida a producción: SÍ, uno.** SEC2-01 bloquea mientras la clave común siga encendida. No hace falta programar para levantarlo: hay que dar claves personales, corregir SEC2-02 (2-3 horas) y apagar la clave común. Los demás hallazgos son P1 o menores y no bloquean, pero SEC2-03 a SEC2-06 deberían cerrarse en la misma tanda.

## Alcance y método

- Código revisado: `server.js` (822 líneas, completo), `permisos.js`, `validar.js` (por arriba), `public/shim.js`, `public/sw.js`, `public/login.html`, partes de `public/app.html` (pantalla de usuarios, función `esc`, lista de tipos de registro), `render.yaml`, `scripts/backup-mac/`, `package.json` y `package-lock.json`, historial de git (139 commits).
- Pruebas reales: 13 scripts en `AUDITORIA/scripts/seguridad/` con salida guardada en `AUDITORIA/evidencias/seguridad/`. Se probó en los dos modos: clave común encendida (por defecto) y apagada con un usuario por cada perfil (`jefa`, `circ`, `circ2`, `adm`, `dir`, `dirv`), más dos médicos de prueba en el portal.
- Navegador real (Chromium con Playwright) para: ejecución de código en datos cargados (XSS, "cross-site scripting": cuando un texto cargado por alguien se ejecuta como programa en la pantalla de otro), archivos subidos y lo que queda guardado en el celular.
- Mail y Xubio: con simuladores en memoria (`preload_falsos.js`). Nada salió a internet.

### Cobertura real y lo que NO se pudo auditar

| Tema | Estado |
|---|---|
| Autenticación (clave común, usuarios, Dirección, portal médico), freno de intentos, IP | Probado (01, 03, 07) |
| Sesiones y cookies | Probado (01, 03, 04, 07) |
| Permisos por rol en el servidor, tipos fuera de grupos, endpoints fuera del filtro | Probado (02, 05, 06, 11) |
| Acceso de un médico a datos o archivos de otro | Probado (04, 05) |
| XSS almacenado y reflejado, archivos subidos | Probado (04, 09, 10, 11, 03 punto 12). El recorrido automático no cubrió la vista del portal del médico ni pantallas a más de dos clics |
| CSRF (pedido falsificado desde otro sitio) | Probado a nivel servidor (03 punto 13). No se probó en navegadores viejos |
| Inyección SQL | Revisión de todo `server.js` + sondas (11) |
| Cabeceras de seguridad | Probado (03 punto 11, 07) |
| Secretos en repo e historial | Búsqueda por patrones en árbol e historial |
| Dependencias | Solo inventario de versiones. **No** se corrió `npm audit` (necesita internet, prohibido por las reglas) |
| Copia local en el celular | Probado (10) |
| Trazabilidad (`doc_history`) | Probado (05) |
| Backups | `backup.sh` corrido contra la base local y restaurado (08). **No** se verificó que exista un backup real de producción |
| Configuración real de Render (variables, si la clave común está encendida hoy, largo de las claves, backups del proveedor, si el origen acepta tráfico sin pasar por Cloudflare) | **No auditado**: no se accede a producción. Se asume la configuración por defecto del código |
| Treelan (`treelan.js`) y `xubio.js` por dentro | No auditado acá (ver informe de Integraciones) |
| Lectura de facturas con IA | Solo control de acceso; sin clave de IA en local |
| Cumplimiento legal (Ley 25.326 y 26.529) | Revisión técnica; no reemplaza a un asesor legal |

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| **C-01 / SEG-01** Permisos solo en pantalla | **PARCIAL — SIGUE en la configuración por defecto** | Con clave común: lee `sueliq`, firma como otra persona, cambia un cobro de 500000 a 5000, anula un sueldo (`01_clave_comun.txt`). Con clave apagada: `circ2` recibe solo `cx,ing,libro,modpr` y recibe 403 al escribir caja (`02_roles.txt` B y C) |
| **C-02 / SEG-02** SVG ejecuta código | **CORREGIDO** | Subir `image/svg+xml` → 415 en equipo y portal; un SVG viejo se sirve como `application/octet-stream`, `attachment`, `sandbox` (`04_archivos_medico.txt` 1, 2 y 7). Recorrido con 43 cargas maliciosas: ninguna se ejecutó (`09_xss.txt`) |
| SEG-03 Mail a cualquier destino | PARCIAL | Circulantes y solo-lectura → 403; el mail cargado por el propio médico → 409; queda registro. Pero Jefa/Adm todavía mandan PDF libre a un "médico" inventado (`06_mail_xubio.txt` 3 y 4) → SEC2-07 |
| SEG-04 Sesiones no revocables | PARCIAL | Sesión personal: "Salir", clave nueva y desactivar → 401 (`03_sesiones.txt` 3-5). Clave común, Dirección y médico: la cookie copiada sigue sirviendo después de "Salir" y dura 180 días → SEC2-08 |
| SEG-05 Freno salteable con X-Forwarded-For | CORREGIDO (con un resto) | Rotar el primer valor ya no sirve: 429 (`03` punto 8, `07` A-B). Resto: se puede bloquear a una persona por su nombre → SEC2-09 |
| SEG-06 Trazabilidad no confiable | PARCIAL | `doc_history` ahora guarda `usuario`, `ip` y `antes`; no se puede alterar por la API. Huecos: Xubio y códigos de médicos sin usuario, firma `por` falsificable, sin pantalla → SEC2-10, SEC2-11 |
| SEG-07 Base completa en el celular | PARCIAL | Ver SEC2-12 (`10_celular.txt`) |
| SEG-08 Archivos sin cuota | PARCIAL | Hay cuota por persona y día (150 archivos / 300 MB; médico 20 / 40 MB). Un registro de 1,9 MB todavía entra; con 4 usuarios se llena el disco de 1 GB en un día → SEC2-15 |
| SEG-09 Cualquiera une alias de médicos | PARCIAL | Crear alias sin Dirección → 403. Cambiar uno existente → 200 y el médico ve datos ajenos (`05_alias_historial.txt` a) → SEC2-05 |
| SEG-10 Faltan cabeceras | PARCIAL | La app tiene `frame-ancestors`, `X-Frame-Options`, `Referrer-Policy`, HSTS en Render. `/login` y `/medico` no; no hay `script-src` → SEC2-16 |
| SEG-11 IA sin tope de gasto | SIGUE | `/api/factura/leer` no mira el rol ni lleva tope diario (`02` H; `server.js:560-562`) → SEC2-17 |
| SEG-12 Backups | PARCIAL | `/api/backup` pide Dirección (403 sin ella). Sigue incompleto y sin restauración; el `.dump` sale sin cifrar (`08_backup.txt`) → SEC2-14 |
| SEG-13 Ley 25.326 | SIGUE | Mismo alojamiento (Virginia, EE. UU.), sin registro de lecturas → SEC2-18 |
| SEG-14 Clave de Dirección compartida | SIGUE | `dirv` con la clave de Dirección escribe `dir_log`, genera códigos y baja el backup (`02` F y G) → SEC2-04 |
| SEG-15 Mapa de intentos crece sin límite | CORREGIDO | Limpieza cada 15 minutos (`server.js:144`). No se midió memoria |
| SEG-16 CSRF sin validar Origin | SIGUE | POST con `Origin` ajeno y `text/plain` → 200 (`03` punto 13) → SEC2-19 |
| SEG-17 Médico apunta a cualquier archivo | CORREGIDO (con un resto) | M1 apunta su ficha al archivo de M2 → se guarda vacío y lee 404 (`04` punto 7). Resto: lo ignorado sigue devolviendo "hecho" (`04` punto 6) → SEC2-20 |
| SEG-18 TLS a la base sin verificar | SIGUE | `rejectUnauthorized: false` (`server.js:38`) → SEC2-20 |

Resumen: de 18 hallazgos anteriores, 4 quedaron corregidos (C-02/SEG-02, SEG-05, SEG-15, SEG-17), 9 parciales (incluido C-01/SEG-01) y 5 siguen (SEG-11, 13, 14, 16 y 18). Ninguno quedó sin verificar.

## Qué protege HOY el servidor y qué cambia al apagar la clave común

"Clave común" es la clave del equipo (`APP_PASSWORD`). Viene **encendida** salvo que alguien la apague en Más › Usuarios y permisos (en la base: sin fila en `ajustes` = encendida, `server.js:154`).

| Control | Clave común ENCENDIDA (hoy, por defecto) | Clave común APAGADA (solo usuarios personales) |
|---|---|---|
| Quién entra | Cualquiera que sepa la clave del equipo, sin usuario. También quien tenga usuario personal puede elegir entrar con la clave común | Solo usuario + clave personal. La cookie común ya emitida deja de servir (401) |
| Lectura (`/api/docs`) | Todo, para todos: sueldos, caja, cuentas de médicos, facturas | Filtrada por perfil: `circ`/`circ2` no reciben caja, sueldos, cuentas de médicos ni facturas; `jefa` no recibe caja ni sueldos |
| Escritura de plata | Sin control | 403 según perfil (tabla C de `02_roles.txt`) |
| Escritura operativa (cirugías, stock, libro, órdenes, kits) | Sin control | **Sin control por perfil** salvo "solo lectura" (SEC2-03) |
| Firma `por` | La escribe el celular: se puede firmar como cualquiera | La pone el servidor solo en `set`; en `create` y `update` sigue libre (SEC2-10) |
| Anular lo de otro | Libre | Controlado, pero se saltea cambiando antes el `por` (SEC2-03) |
| "Solo lectura" (`dirv`) | No existe: es solo de pantalla | `/api/write` → 403. Pero sube archivos, escribe en el historial y envía a Xubio (SEC2-04, SEC2-06) |
| Historial | `usuario` = "clave común" (no se sabe quién fue) | `usuario` = nombre real + IP |
| Sesión | Cookie de 180 días que "Salir" no corta | Sesión de 60 días que "Salir", clave nueva o desactivar cortan |
| Reemplazar entero un registro, quitar una anulación | Bloqueado (409) en los dos modos | Igual |
| `/api/backup` | Pide la clave de Dirección en los dos modos | Igual |
| Mail de liquidación | Cualquiera con la clave común | Solo `jefa`, `adm`, `dir` |
| Enviar a Xubio, leer factura con IA, subir archivos, `/api/rechazo` | Cualquiera | Cualquiera con sesión, incluso solo lectura |
| Portal del médico | No depende de la clave común | Igual |

Conclusión: apagar la clave común es el cambio que más seguridad agrega, y no requiere programar. Pero no cierra SEC2-03 a SEC2-07.

## Hallazgos actuales (ordenados por gravedad)

| ID | Título | Gravedad | Tipo |
|---|---|---|---|
| SEC2-01 | Con la clave común encendida (configuración por defecto) el servidor no restringe nada: todos leen y cambian todo | P0 | Vulnerabilidad confirmada |
| SEC2-02 | Apagar la clave común sin que Dirección tenga clave personal deja a toda la clínica afuera | P1 | Error comprobado |
| SEC2-03 | Con la clave apagada, cualquier perfil cambia stock, libro de psicotrópicos y cirugías ajenas, y anula lo de otro en dos pasos | P1 | Vulnerabilidad confirmada |
| SEC2-04 | La clave de Dirección es una sola: con ella, una circulante o el usuario de solo lectura bajan toda la base y generan códigos de médicos | P1 | Vulnerabilidad confirmada |
| SEC2-05 | Una circulante hace que un médico vea pacientes y cuenta de otro médico | P1 | Vulnerabilidad confirmada |
| SEC2-06 | Cualquier usuario, incluso solo lectura, envía facturas a Xubio con firma ajena y sin rastro | P1 | Vulnerabilidad confirmada |
| SEC2-07 | Jefa o Administración pueden mandar un mail de la clínica con cualquier PDF a cualquier casilla | P1 | Vulnerabilidad confirmada |
| SEC2-08 | Clave común, Dirección y portal médico: "Salir" no corta la sesión y dura 180 días | P2 | Vulnerabilidad confirmada |
| SEC2-09 | Se puede dejar afuera a una persona 15 minutos sabiendo su nombre; el login delata qué usuarios existen | P2 | Vulnerabilidad confirmada |
| SEC2-10 | La firma `por` se puede falsear con `create` y `update`; quien puede escribir plata cambia montos ya guardados sin motivo | P2 | Vulnerabilidad confirmada |
| SEC2-11 | Historial: huecos (accesos, backup, Xubio, códigos), sin pantalla, y cualquiera puede llenarlo | P2 | Vulnerabilidad confirmada |
| SEC2-12 | En el celular queda la copia de datos después de "Salir" | P2 | Vulnerabilidad confirmada |
| SEC2-13 | Los perfiles sin permiso de precios reciben igual precios de módulos y costos | P2 | Vulnerabilidad confirmada |
| SEC2-14 | Backups: el archivo sale sin cifrar con huellas de claves y sesiones; el JSON de la app es incompleto | P2 | Riesgo potencial |
| SEC2-15 | Archivos: no se mira el contenido, cualquier perfil lee cualquier archivo, y la cuota alcanza para llenar el disco | P2 | Riesgo potencial |
| SEC2-16 | Cabeceras: `/login` y `/medico` sin protección de marco; no hay `script-src` | P3 | Riesgo potencial |
| SEC2-17 | Lectura de facturas con IA: cualquier perfil gasta y no hay tope diario | P2 | Riesgo potencial |
| SEC2-18 | Datos personales y de salud (Ley 25.326 / 26.529): brechas que siguen | P2 | Recomendación de mejora |
| SEC2-19 | CSRF: el servidor no valida de dónde viene el pedido; "Salir" es un GET | P3 | Riesgo potencial |
| SEC2-20 | Varios menores: usuarios duplicados por mayúsculas, página de login que se rompe con `$`, errores 500, "hecho" falso en el portal, TLS sin verificar | P3 | Error comprobado |

---

### SEC2-01 — Con la clave común encendida (configuración por defecto) el servidor no restringe nada: todos leen y cambian todo

| Campo | Valor |
|---|---|
| Identificador | SEC2-01 |
| Agente | 2 – Ciberseguridad |
| Módulo | Servidor / API (`/api/docs`, `/api/write`), `permisos.js`, login |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P0 crítico |
| Probabilidad | Alta. Es la configuración con la que arranca la app y la clave la conoce todo el equipo |
| Descripción | Los permisos del servidor solo rigen cuando la persona entró con usuario propio. Si entró con la clave del equipo, el servidor "no sabe quién es" y deja pasar todo (`permisos.js:36` y `:47` devuelven "sin restricción"). La clave común viene encendida. Además, quien ya tiene usuario personal con un perfil limitado puede entrar con la clave común (dejando vacío el usuario) y ver todo. Es decir: mientras la clave común exista, los usuarios personales no protegen nada. |
| Evidencia concreta | `01_clave_comun.txt`: `1) LECTURA con clave común -> 11 registros; tipos: sueliq,egr,mcobro,mcargo,fac,...` · `sueldo visible: {"t":"sueliq",...,"neto":1200000,...,"persona":"Empleada Prueba 1"}` · `2) FIRMA FALSA egreso por 'Agustina Piccoli' -> 200` · `historial: {"op":"set","usuario":"clave común",...}` · `3) CAMBIAR cobro de médico 500000 -> 5000 -> 200` · `4) ANULAR sueldo con por:'Juan' -> 200` · `5) PRECIO de módulo cargado con clave común -> 200` · `8) usuario personal circ2 ve tipos: cx,modpr,ing,libro \| la misma persona con la clave común ve: egr,mcargo,fac,cx,cierre,modpr,ing,libro,mcobro,sueliq` |
| Archivo y ubicación | `permisos.js:36` (`ocultos`: clave común → null), `permisos.js:47` (`puedeEscribir`), `permisos.js:54` (`puedeAnular`); `server.js:154` (encendida por defecto), `server.js:168` (`quien` → `{comun:true}`), `server.js:388-391` (login con clave común), `server.js:440` (firma solo con usuario) |
| Pasos para reproducir | `./srv.sh a2_sec && node 01_clave_comun.js` (en `AUDITORIA/scripts/seguridad/`). A mano: entrar en `/login` con usuario vacío y la clave del equipo; `GET /api/docs?since=0` devuelve sueldos; `POST /api/write` con `{"ops":[{"k":"1","op":"update","col":"mov","id":"<id de un cobro>","data":{"monto":"5000"}}]}` → 200 |
| Resultado esperado | Cada persona entra con su usuario. El servidor entrega y acepta solo lo que su perfil permite |
| Resultado observado | Lectura y escritura totales. El historial dice "clave común": no se puede saber quién fue |
| Impacto operativo | No hay separación de funciones. Cualquiera del equipo (o quien vea la clave) altera caja, cobros a médicos, precios de módulos y sueldos, o los lee |
| Impacto económico | Alto. En la prueba un cobro de $ 500.000,00 pasó a $ 5.000,00 con un solo pedido. Exposición de sueldos y datos de pacientes (Ley 25.326) |
| Solución propuesta | 1) Corregir SEC2-02. 2) Generar la clave personal de cada integrante (ya existe la pantalla). 3) Apagar la clave común. 4) En el código: que la app avise en un cartel fijo "Clave del equipo encendida: los permisos no rigen" y, a futuro, quitar la clave común del todo (o que con ella solo se pueda leer lo operativo). 5) Cambiar `APP_PASSWORD` en Render después de apagarla |
| Complejidad (horas) | 0 h de programación para apagarla (es operativo: 1-2 h de Juan repartiendo claves). 2-3 h para el cartel. Depende de SEC2-02 |
| Verificación de la corrección | `node 02_roles.js`, puntos A y B: la cookie común → 401; `circ2` no recibe `sueliq`, `egr`, `mcobro`, `fac` |
| Estado vs auditoría anterior | Sigue (SEG-01 / C-01), reducido: ya existe el mecanismo para cerrarlo, pero viene apagado |

### SEC2-02 — Apagar la clave común sin que Dirección tenga clave personal deja a toda la clínica afuera

| Campo | Valor |
|---|---|
| Identificador | SEC2-02 |
| Agente | 2 – Ciberseguridad |
| Módulo | Usuarios y permisos (`/api/dir/usuario`, acción `clave-comun`) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media. Es exactamente el paso que esta auditoría recomienda dar, y la pantalla solo pide un "¿seguro?" |
| Descripción | El servidor apaga la clave común sin revisar que exista al menos un usuario de Dirección activo, con clave generada. Los 7 usuarios iniciales se crean sin clave. Si Juan aprieta "Apagar la clave del equipo" antes de generarse su propia clave (o si la perdió), nadie puede entrar: ni con la clave común, ni con usuario. Tampoco se puede volver a encender, porque para eso hay que estar adentro. La disponibilidad también es seguridad: un quirófano sin farmacia en pantalla. |
| Evidencia concreta | `07_ip_y_secreto.txt` F: `usuarios con clave antes: 0` · `apagar -> {"ok":true}` · `volver a encender con las mismas cookies -> {"error":"login"} 401` · `login con clave común -> 401 ; login usuario Juan sin clave asignada -> 401` · `resultado: nadie puede entrar ni revertirlo desde la app; solo se arregla tocando la base` |
| Archivo y ubicación | `server.js:688-691` (sin ninguna comprobación); `public/app.html:1711` (solo `confirmar(...)`); `server.js:677` (para revertir hay que tener sesión) |
| Pasos para reproducir | `./07_ip_y_secreto.sh` (parte F). A mano en una base nueva: entrar con la clave común, abrir Dirección, Más › Usuarios y permisos › "Apagar la clave del equipo" |
| Resultado esperado | El servidor se niega (409) si quien lo pide no está usando un usuario personal de perfil `dir`, o si no queda ningún `dir` activo con clave. Debe existir una salida de emergencia documentada |
| Resultado observado | Lo apaga. Todos quedan afuera |
| Impacto operativo | Corte total de la app hasta que alguien con acceso a la base de Render borre una fila. Hoy esa persona no está definida |
| Impacto económico | Medio: horas o un día de quirófano cargando en papel, y recarga posterior |
| Solución propuesta | En `server.js:688`: permitir `activa:false` solo si `yo.rol === "dir"` (sesión personal, no clave común) y existe ese usuario activo con `clave_hash`. Impedir además desactivar o dejar sin sesión al último `dir`. Agregar variable de emergencia `CLAVE_COMUN=1` en Render que la vuelva a encender, y escribirlo en el README |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | Repetir la parte F: `apagar` debe devolver 409 con un mensaje claro; después de crear y usar un usuario `dir`, 200 |
| Estado vs auditoría anterior | Nuevo (introducido por los PR de usuarios personales) |

### SEC2-03 — Con la clave apagada, cualquier perfil cambia stock, libro de psicotrópicos y cirugías ajenas, y anula lo de otro en dos pasos

| Campo | Valor |
|---|---|
| Identificador | SEC2-03 |
| Agente | 2 – Ciberseguridad |
| Módulo | `permisos.js` (escritura por grupo), `/api/write` |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto |
| Probabilidad | Media. Hace falta mandar el pedido por fuera de la pantalla (consola del navegador), pero no requiere ninguna clave extra |
| Descripción | El servidor solo controla la escritura de los tipos "de plata" (caja, médicos, proveedores, precios, vencidos, padrón). Todo lo demás lo puede escribir cualquier perfil que no sea solo lectura: cirugías, ingresos y ajustes de stock, libro de psicotrópicos, órdenes, mínimos, controles, kits, e incluso tipos inventados o registros sin tipo. La tabla de permisos de la pantalla (por ejemplo, "Otra circulante" solo tiene `cx`) no se aplica a esos tipos. Además: (a) con `update` se cambia cualquier campo de un registro ajeno sin anularlo; (b) la regla "no anular lo de otro" se saltea cambiando primero el campo `por` a mi nombre y anulando después. |
| Evidencia concreta | `02_roles.txt` C: fila `ing 200 200 200 ...`, `aj`, `libro`, `oc`, `min`, `kits/col`, `inventado` y `(sin t)` dan 200 para `circ2`. E: `anular directo -> 403 "Tu usuario no puede anular registros de otra persona."` · `cambiar cirujano/paciente/procedimiento sin anular -> 200 {"pac":"Paciente Cambiado","por":"Paula",...,"cirujano":"Dr. Prueba B"}` · `cambiar 'por' a mi nombre y después anular -> 200` · `cambiar cantidad de un ingreso de stock de Brenda (10 -> 1000) -> 200 {"c":"1000"}` · `cambiar renglón del libro de psicotrópicos -> 200 {"t":"libro",...,"pac":"Otro paciente","por":"Brenda","cant":0,...}` |
| Archivo y ubicación | `permisos.js:19-29` (solo 6 grupos), `permisos.js:46-51` (`if (!g ...) return ""`), `permisos.js:54-62` (confía en `antes.por`), `server.js:440` (no protege `por` en `update`), `server.js:465-471` |
| Pasos para reproducir | `node 01_clave_comun.js && node 02_roles.js` (secciones C y E) |
| Resultado esperado | Cada tipo de registro tiene un permiso de escritura (el mismo de la pantalla: `ing`, `aj`, `libro`, `armaoc`, `min`, `ctrl`, `kits`, `cx`). Un tipo desconocido se rechaza. `por`, `ts` y `t` no se cambian con `update`. Corregir un registro ajeno pide el mismo permiso que anularlo |
| Resultado observado | 200 en todos los casos |
| Impacto operativo | Una persona con el perfil más bajo puede alterar existencias (10 → 1000), el libro de psicotrópicos y estupefacientes (que es un registro con valor legal ante ANMAT) y la cirugía de otro (cirujano y paciente, lo que cambia a quién se le cobra). Queda en el historial con su nombre, pero nadie lo mira (SEC2-11). Además, un registro mal formado cargado por cualquier perfil (por ejemplo una cirugía sin fecha) rompe la pantalla de Inicio de todos los usuarios: "No se pudo mostrar esta pantalla … Invalid time value" (`10_celular.txt`, punto 4) |
| Impacto económico | Medio a alto: cambiar el cirujano de una cirugía mueve el cargo a otra cuenta; alterar stock tapa faltantes |
| Solución propuesta | En `permisos.js`: agregar un mapa tipo → permiso para todos los tipos operativos y rechazar tipos desconocidos (lista blanca). En `server.js`: en `update`, borrar de `o.data` los campos `por`, `ts` de creación y `t`; exigir para modificar un registro ajeno lo mismo que `puedeAnular`. Aplicar el mismo control a la colección `kits` (permiso `kits`) |
| Complejidad (horas) | 6-10 (incluye ajustar la batería `pruebas/permisos`) |
| Verificación de la corrección | `node 02_roles.js`: en C, `circ2` debe dar 403 en todo menos `cx`; en E, los cinco casos deben dar 403 |
| Estado vs auditoría anterior | Sigue (resto de SEG-01). Coincide con STK2-02 y DAT2-07 de otros informes |

### SEC2-04 — La clave de Dirección es una sola: con ella, una circulante o el usuario de solo lectura bajan toda la base y generan códigos de médicos

| Campo | Valor |
|---|---|
| Identificador | SEC2-04 |
| Agente | 2 – Ciberseguridad |
| Módulo | Dirección (`/api/dir/*`, `/api/backup`), cookie `fqd` |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto |
| Probabilidad | Media. La clave de Dirección la conocen varios directores y se escribe en celulares compartidos |
| Descripción | La cookie `fqd` (Dirección) no está atada a ningún usuario. El servidor solo mira "¿tiene `fqd` válida?" (`dirOk`). Por eso, cualquier sesión que además conozca la clave de Dirección obtiene: el tablero y su historial (`dir_log`), escribir en él, generar o quitar códigos de médicos, la copia completa `/api/backup` (con sueldos y caja, aunque su perfil no los pueda leer), unir médicos, y Treelan. Solo la administración de usuarios exige además perfil `dir`. El perfil "Directores (solo ver)" con esa clave escribe. La cookie dura 180 días, `/api/dir/salir` no la invalida en el servidor, y `dir_log` no guarda quién escribió. |
| Evidencia concreta | `02_roles.txt` F (usuario `dirv`): `/api/write -> 403 "Tu usuario es de solo lectura."` pero `/api/dir/write con la clave de Dirección -> 200` · `/api/dir/medico (genera código de médico) -> 200` · `/api/backup -> 200`. G (usuario `circ2`): `/api/backup -> 200 tipos: ...egr,...,mcobro,...,sueliq...` · `generar código del Dr. Prueba A -> 200` · `unir médicos (malias) -> 200` · `/api/dir/usuarios -> 403`. `03_sesiones.txt` 7: `/api/dir/salir -> 200 ; la misma cookie fqd después -> 200`. `04_archivos_medico.txt` 10: `dir_log columnas: id,k,v,at` |
| Archivo y ubicación | `server.js:136` (`dirOk`), `:105` y `:110` (firma sin usuario), `:29` (180 días), `:629-643`, `:650-664`, `:715-717`, `:720-727`, `:65-66` (tabla `dir_log` sin usuario) |
| Pasos para reproducir | `node 02_roles.js` (F y G) y `node 03_sesiones.js` (7) |
| Resultado esperado | Con usuarios personales, Dirección es un perfil (`dir`), no una clave aparte. Si se mantiene la clave como segundo paso: solo vale junto a una sesión `dir` (o `dirv` para leer), dura horas, se revoca al salir y cada renglón de `dir_log` guarda el usuario |
| Resultado observado | La clave de Dirección convierte a cualquier sesión en Dirección con escritura |
| Impacto operativo | Un código de médico generado por un tercero le da acceso a la cuenta de ese médico (cirugías con pacientes, cargos, cobros) y además le corta el acceso al médico real. La bajada del backup no queda registrada |
| Impacto económico | Alto si se filtra la base completa (sueldos, márgenes, pacientes) |
| Solución propuesta | 1) `dirOk(req, yo)` = `fqd` válida **y** (`yo.rol` es `dir`; o `dirv` solo para los GET; o clave común mientras exista). 2) `fqd` de 12 horas, guardada en la tabla `sesiones` y borrada en `/api/dir/salir` y `/salir`. 3) Columna `usuario` en `dir_log` y en los registros `medico/nuevo-codigo`. 4) Registrar cada bajada de `/api/backup` en `doc_history` |
| Complejidad (horas) | 4-6 |
| Verificación de la corrección | `node 02_roles.js`: F y G deben dar 403 en `dir/write`, `dir/medico` y `backup` para `dirv` y `circ2`; `03` punto 7: la cookie después de salir → 403 |
| Estado vs auditoría anterior | Sigue (SEG-14), agravado en un punto: ahora existe el usuario de solo lectura y la clave lo anula |

### SEC2-05 — Una circulante hace que un médico vea pacientes y cuenta de otro médico

| Campo | Valor |
|---|---|
| Identificador | SEC2-05 |
| Agente | 2 – Ciberseguridad |
| Módulo | Portal del médico (`/m/api/docs`), uniones de nombres (`t:"malias"`), campo `cobra` de la cirugía |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto |
| Probabilidad | Baja a media. Requiere que exista al menos una unión hecha por Dirección y mandar un pedido por fuera de la pantalla. También puede pasar por error de carga |
| Descripción | El control "unir médicos necesita la clave de Dirección" mira solo si el pedido trae `t:"malias"`. Un `update` sobre una unión ya existente, sin mandar el campo `t`, pasa ese control; y como `malias` no está en ningún grupo de permisos, lo puede hacer cualquier perfil. Cambiando el campo `de`, el médico dueño de la unión pasa a recibir en su portal las cirugías (con nombre e historia clínica del paciente), cargos, cobros y ficha del otro médico. Segundo camino, sin unión previa: quien puede escribir cirugías (todos) pone `cobra: <médico>` en una cirugía ajena y ese médico la ve (es el uso previsto del campo, pero sin control de quién lo pone). |
| Evidencia concreta | `05_alias_historial.txt` a: `circ2 crea alias nuevo -> 403` · `circ2 CAMBIA el alias existente (update sin 't': de -> 'Dr. Prueba B') -> 200 {"done":["k0"]}` · `M1 ve después (nk=Dr. Prueba B\|Dr. Prueba M1): s-cx-b:cx[Paciente Prueba 2 HC 90002], s-mcobro:mcobro[$5000], ...`. `04_archivos_medico.txt` 8: `adm puede poner 'cobra: M1' en una cirugía de M2 ... y M1 la ve` |
| Archivo y ubicación | `server.js:442` (mira `o.data.t`, no el tipo guardado), `server.js:457-458` (permiso por tipo guardado, pero `malias` sin grupo), `server.js:753-761` (el portal sigue las uniones y `cobra`); `permisos.js:19-29` |
| Pasos para reproducir | `node 04_archivos_medico.js && node 05_alias_historial.js` |
| Resultado esperado | Las uniones solo se crean, cambian o anulan con perfil de Dirección, sea cual sea la operación |
| Resultado observado | Crear → 403; cambiar → 200 |
| Impacto operativo | Un médico ve datos de pacientes y la cuenta corriente de un colega. Es una fuga de datos de salud entre profesionales (Ley 25.326, Ley 26.529 art. 2 inc. d) |
| Impacto económico | Bajo directo; alto en confianza y exposición legal |
| Solución propuesta | Mover el control de `server.js:442` adentro de la transacción y usar `tipo` (el del registro guardado): `if (tipo === "malias" && !esDireccion) 403`. Agregar `malias` a un grupo con `escribir: ["rol:dir"]`. Para `cobra`: aceptar solo nombres del padrón de médicos y registrar el cambio; evaluar que solo `adm`/`jefa` lo editen |
| Complejidad (horas) | 1-2 (alias); 3-4 con `cobra` |
| Verificación de la corrección | `node 05_alias_historial.js`: el cambio debe dar 403 y M1 debe seguir viendo solo lo suyo |
| Estado vs auditoría anterior | Sigue (SEG-09), parcial: se cerró la creación, no la modificación |

### SEC2-06 — Cualquier usuario, incluso solo lectura, envía facturas a Xubio con firma ajena y sin rastro

| Campo | Valor |
|---|---|
| Identificador | SEC2-06 |
| Agente | 2 – Ciberseguridad |
| Módulo | Xubio (`/api/xubio/factura`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto |
| Probabilidad | Media |
| Descripción | El endpoint nuevo no consulta el perfil. Una circulante que no puede ver facturas, o el usuario de solo lectura, pueden mandar una factura a la contabilidad con solo conocer (o adivinar) su identificador. El nombre de quien envía (`por`) lo manda el navegador. El registro `t:"xubio"` se guarda por un camino propio que no pasa por los permisos ni por la firma, y su renglón de historial queda sin usuario ni IP. Es una acción **hacia afuera** y no se puede deshacer desde la app. |
| Evidencia concreta | `06_mail_xubio.txt` 7 (Xubio simulado): `circ2 ve facturas en /api/docs: false` · `POST /api/xubio/factura -> 200 {"ok":true,"tx":12345,...}` · `registro creado: {"t":"xubio",...,"por":"Agustina Piccoli",...}` · `historial de ese registro: {"op":"set","usuario":null,"ip":null}` · `usuario de SOLO LECTURA (dirv) envía otra -> 200` |
| Archivo y ubicación | `server.js:574-593` (sin `PERMS.can`; `por` del cuerpo en `:576`; historial sin usuario en `:591`); `:576` `JSON.parse` sin control (JSON roto → 500) |
| Pasos para reproducir | Levantar con el simulador (`./srv.sh a2_sec XUBIO_... NODE_OPTIONS=--require=.../preload_falsos.js`, ver cabecera de `06_mail_xubio.js`) y correr `node 06_mail_xubio.js` |
| Resultado esperado | Solo quien puede escribir el grupo proveedores (`admin`, `caja`) envía. `por` = usuario de la sesión. Historial con usuario e IP |
| Resultado observado | 200 para `circ2` y `dirv`, con firma falsa |
| Impacto operativo | Asientos en la contabilidad oficial hechos por quien no corresponde, atribuidos a Administración |
| Impacto económico | Medio: comprobantes mal cargados en Xubio afectan IVA crédito y cuentas a pagar; corregirlos es trabajo del estudio contable |
| Solución propuesta | Al entrar al endpoint: `if (yo.rol === "dirv" \|\| (yo.nombre && !PERMS.can(yo.rol,"admin","caja"))) return 403`. `por = yo.nombre \|\| por`. Insertar el historial con `quienTxt(yo)` y `clientIp(req)`. Usar `jsonBody` |
| Complejidad (horas) | 1 |
| Verificación de la corrección | `node 06_mail_xubio.js` punto 7: 403 para `circ2` y `dirv` |
| Estado vs auditoría anterior | Nuevo (PR 46). Coincide con INT2-02 y DAT2-11 |

### SEC2-07 — Jefa o Administración pueden mandar un mail de la clínica con cualquier PDF a cualquier casilla

| Campo | Valor |
|---|---|
| Identificador | SEC2-07 |
| Agente | 2 – Ciberseguridad |
| Módulo | Mail de liquidación (`/api/mail/liq`), ficha del médico (`mficha`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 alto (P2 si se confía plenamente en las dos o tres personas con ese perfil) |
| Probabilidad | Baja. Ahora requiere perfil `jefa`, `adm` o `dir` (o la clave común mientras esté encendida: ahí cualquiera) |
| Descripción | El servidor manda el PDF y el texto que le envía el navegador a la casilla de la ficha más reciente del médico. Sigue sin comprobar que el "médico" exista: alcanza con crear una ficha de un nombre inventado con cualquier casilla. La ficha "más reciente" se decide por una fecha que escribe el navegador: una ficha con fecha del año 2099 gana para siempre, aunque después Administración corrija el mail. Con `create` la ficha puede llevar la firma de otra persona. No hay tope diario global. |
| Evidencia concreta | `06_mail_xubio.txt`: `3) jefa carga una ficha con ts 2099 y firma 'Agustina Piccoli' (op create); después adm corrige el mail; el envío va a -> 200 {"ok":true,"to":"desvio@example.test"}` · `4) 'médico' inventado (no existe en ninguna lista) con texto y PDF libres -> 200 {"ok":true,"to":"victima@example.test"}` · `6) tope de envíos: 60 por IP cada 15 min; no hay tope global por día`. Mejoras comprobadas: `circ -> 403 ; circ2 -> 403 ; dirv -> 403` · `mail cargado por el propio médico -> 409` · registro del envío con usuario, IP y huella del PDF |
| Archivo y ubicación | `server.js:530-552`; `:537` (`ORDER BY data->>'ts' DESC`, fecha del cliente; no cruza con médicos reales); `:533` (tope por IP) |
| Pasos para reproducir | Servidor con SMTP simulado y `node 06_mail_xubio.js` (puntos 3 y 4) |
| Resultado esperado | Solo a médicos conocidos, a la casilla vigente según el orden del servidor (`seq`), con texto fijo y tope diario |
| Resultado observado | Mail de "Clínica del Golf" con adjunto libre a `victima@example.test` |
| Impacto operativo | Suplantación de la clínica desde su propia cuenta (por ejemplo, un falso aviso de cambio de CBU a un médico). Riesgo de que el proveedor de mail suspenda la cuenta |
| Impacto económico | Alto si prospera un engaño; una liquidación semanal puede ser de millones de pesos |
| Solución propuesta | Ordenar por `seq` de la base (no por `ts`). Exigir que `med` figure como cirujano en alguna cirugía o en `medicos`. Tope global diario (por ejemplo 60) guardado en la base. Idealmente, que el PDF lo arme el servidor a partir del cierre (ver INT2-10) |
| Complejidad (horas) | 3-4 (sin generar el PDF en el servidor) |
| Verificación de la corrección | `node 06_mail_xubio.js`: punto 3 → el envío va al mail corregido; punto 4 → 400 |
| Estado vs auditoría anterior | Sigue (SEG-03), parcial. Ver también INT2-09 |

### SEC2-08 — Clave común, Dirección y portal médico: "Salir" no corta la sesión y dura 180 días

| Campo | Valor |
|---|---|
| Identificador | SEC2-08 |
| Agente | 2 – Ciberseguridad |
| Módulo | Sesiones (cookies `fq`, `fqd`, `fqm`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 medio |
| Probabilidad | Media (celulares compartidos o perdidos) |
| Descripción | Las sesiones personales (`fqu`) quedaron bien: 60 días, guardadas en la base como huella, y "Salir", una clave nueva o desactivar al usuario las cortan. Las otras tres cookies siguen siendo firmas sin registro en el servidor: valen 180 días y "Salir" solo las borra de ese navegador. Una copia de la cookie sigue funcionando. La del médico solo cae si Dirección le genera un código nuevo. La común solo cae cambiando `APP_PASSWORD` (o apagándola). La de Dirección, solo cambiando `DIR_PASSWORD`. Sin `SESSION_SECRET` (Render sí lo genera), quien conoce la clave común puede fabricar una cookie válida hasta el año 2100. |
| Evidencia concreta | `01_clave_comun.txt` 9: `/salir -> 303 ... ; cookie fq copiada después de Salir -> 200` · `duración de la cookie fq (días): 180.0`. `04_archivos_medico.txt` 9: `/m/salir -> la cookie copiada del médico después -> 200 (... dura 180 días)` · `código nuevo: la cookie vieja -> 401`. `03_sesiones.txt` 7. `07_ip_y_secreto.txt` D: `cookie fabricada (vence 2100) -> 200` · E: `cookie vieja tras cambiar la clave -> 401` |
| Archivo y ubicación | `server.js:28-29`, `:100-112`, `:120-135`, `:401-405`, `:715-717`, `:745` |
| Pasos para reproducir | `node 01_clave_comun.js` (9), `node 04_archivos_medico.js` (9), `./07_ip_y_secreto.sh` (D) |
| Resultado esperado | Todas las sesiones en la tabla `sesiones`; "Salir" las borra; Dirección dura horas; el portal del médico 30 días |
| Resultado observado | Sesiones que no se pueden cortar una por una |
| Impacto operativo | Un celular perdido de un médico o de un director conserva el acceso hasta 6 meses |
| Impacto económico | Medio (fuga de datos) |
| Solución propuesta | Reusar `nuevaSesion` para `fqd` y `fqm` (columna `tipo`). Tope de vencimiento en `cookieOk`. Hacer obligatorio `SESSION_SECRET` (salir con error si falta en producción) |
| Complejidad (horas) | 4-6 |
| Verificación de la corrección | Repetir los tres scripts: después de "Salir", 401 |
| Estado vs auditoría anterior | Sigue (SEG-04), parcial: corregido para usuarios personales |

### SEC2-09 — Se puede dejar afuera a una persona 15 minutos sabiendo su nombre; el login delata qué usuarios existen

| Campo | Valor |
|---|---|
| Identificador | SEC2-09 |
| Agente | 2 – Ciberseguridad |
| Módulo | Login (`/login`), freno de intentos |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 medio |
| Probabilidad | Baja (hace falta intención de molestar); los nombres iniciales están escritos en el código |
| Descripción | El freno por IP quedó bien (ya no se saltea inventando la cabecera). Se agregó un freno por nombre de usuario: 20 fallos en 15 minutos bloquean ese nombre para todos, también para la dueña con su clave correcta. Cualquiera en internet, sin clave, puede repetirlo cada 15 minutos y dejar a Administración o a Juan sin entrar. Aparte, el servidor tarda unos 31 ms cuando el usuario existe y 2 ms cuando no: se puede saber qué nombres existen. Y si el servidor quedara accesible sin pasar por Cloudflare, la cabecera `cf-connecting-ip` se puede inventar para saltear el freno o para bloquear la IP de la clínica (no verificable sin producción). |
| Evidencia concreta | `03_sesiones.txt`: `8) 12 intentos misma IP -> 401 ×10, 429 429` · `primer valor de XFF inventado, último igual -> 429 ×12` · `9) 21 fallos contra 'prueba ADM' desde 21 IP distintas -> 401 401 429 ; la dueña con su clave CORRECTA desde otra IP -> 429 (bloqueada 15 minutos)` · `10) tiempo medio ... usuario existente = 31.4 ; inexistente = 2.0`. `07_ip_y_secreto.txt` C: `bloquear a la clínica: 10 fallos con cf-connecting-ip=IP de la clínica; después la clave correcta desde esa IP -> 429` |
| Archivo y ubicación | `server.js:377-386` (freno por nombre antes de validar la clave), `:379-380` (sin trabajo de relleno cuando no existe), `:300-309` (`cf-connecting-ip`) |
| Pasos para reproducir | `node 03_sesiones.js` (8-10), `./07_ip_y_secreto.sh` (C) |
| Resultado esperado | El freno por nombre demora (por ejemplo 2-5 segundos por intento) pero no rechaza la clave correcta; mismo tiempo de respuesta exista o no el usuario; aviso a Dirección ante muchos fallos |
| Resultado observado | Bloqueo total de la cuenta por 15 minutos, renovable |
| Impacto operativo | Una persona clave sin poder entrar en horario de quirófano. Con la clave común apagada no tiene camino alternativo |
| Impacto económico | Bajo |
| Solución propuesta | Con clave correcta, dejar entrar aunque el nombre esté frenado (frenar solo los fallos, con demora creciente). Calcular siempre un `scrypt` de relleno. Registrar los fallos en `doc_history`. Confirmar en Render que el origen solo acepta tráfico del proxy |
| Complejidad (horas) | 2-3 |
| Verificación de la corrección | `03_sesiones.js` punto 9: la dueña entra (303); punto 10: tiempos parecidos |
| Estado vs auditoría anterior | Nuevo (resto de SEG-05, que quedó corregido en lo principal) |

### SEC2-10 — La firma `por` se puede falsear con `create` y `update`; quien puede escribir plata cambia montos ya guardados sin motivo

| Campo | Valor |
|---|---|
| Identificador | SEC2-10 |
| Agente | 2 – Ciberseguridad |
| Módulo | `/api/write` (firma y correcciones) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 medio |
| Probabilidad | Media (requiere mandar el pedido por fuera de la pantalla) |
| Descripción | El servidor reemplaza `por` por el usuario real solo en la operación `set`. En `create` (nueva en el PR de la etapa 0) y en `update` queda lo que mande el navegador. Lo que la pantalla muestra como "cargado por" es ese campo. El historial sí guarda el usuario verdadero, pero no tiene pantalla. Además, quien tiene permiso sobre un grupo puede cambiar cualquier campo de un registro ya guardado (monto, fecha, firma) con un `update`, sin anular y sin motivo: la regla "los registros no se pisan, se anulan" rige solo para `set`. |
| Evidencia concreta | `02_roles.txt` D: `set con por:'Juan' -> guardado por: Prueba circ2` (bien) · `create con por:'Juan' -> 200 guardado por: Juan \| historial.usuario: Prueba circ2` · `update (id nuevo) con por:'Paula' -> 200 guardado por: Paula`. E: `adm cambia monto de un egreso existente y la firma a 'Juan' -> 200 {"m":"5","por":"Juan"}` |
| Archivo y ubicación | `server.js:440` (`o.op === "set"`), `:497-506`, `:20` (`META` incluye `por` y `ts`: no cuentan como conflicto) |
| Pasos para reproducir | `node 02_roles.js` (D y E) |
| Resultado esperado | Con usuario personal, `por` siempre es el de la sesión al crear, y no se puede cambiar después. Cambiar un monto guardado exige motivo y deja marca visible ("corregido por…") |
| Resultado observado | Firma libre en `create`/`update`; montos editables en silencio |
| Impacto operativo | En pantalla un egreso puede figurar como cargado por Juan sin que lo haya hecho. Se descubre solo consultando la base |
| Impacto económico | Medio (cambios de montos en caja o cobros atribuidos a otra persona) |
| Solución propuesta | `server.js:440`: aplicar a `create` y a `update` cuando el registro no existe; en `update` sobre existente, quitar `por` y `t` del cuerpo. Para tipos de plata: `update` solo sobre una lista corta de campos (por ejemplo `nota`, adjuntos, conciliación) y lo demás por anulación + registro nuevo. Mostrar en la app el `usuario` del historial |
| Complejidad (horas) | 4-6 |
| Verificación de la corrección | `02_roles.js` D: las tres líneas deben decir `guardado por: Prueba circ2`; E: 403 o 409 al cambiar el monto |
| Estado vs auditoría anterior | Sigue (SEG-06), parcial. Coincide con DAT2-07 |

### SEC2-11 — Historial: huecos (accesos, backup, Xubio, códigos), sin pantalla, y cualquiera puede llenarlo

| Campo | Valor |
|---|---|
| Identificador | SEC2-11 |
| Agente | 2 – Ciberseguridad |
| Módulo | Trazabilidad (`doc_history`, `dir_log`, `/api/rechazo`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 medio |
| Probabilidad | Alta (los huecos existen siempre) |
| Descripción | Lo bueno, comprobado: cada escritura guarda usuario, IP, fecha del servidor, el cambio y cómo estaba antes; no existe ningún camino de la API para leer, cambiar o borrar el historial (GET/DELETE/PUT → 404; escribir en la colección `doc_history` → 400; `delete` → 400). Lo que falta: (1) no se registran los intentos fallidos de entrada, las entradas con clave común, de Dirección o de médicos, la bajada de `/api/backup`, ni ninguna lectura. (2) Los envíos a Xubio y la generación o quita de códigos de médicos quedan sin usuario ni IP. `dir_log` no guarda quién. (3) El "motivo" de un cambio no es obligatorio (solo existe en anulaciones, y lo escribe el celular). (4) No hay pantalla para consultarlo. (5) `/api/rechazo` deja que cualquier sesión, incluso solo lectura, escriba renglones de hasta 100 KB sin tope. (6) La app se conecta a la base como dueña: quien tenga la dirección de la base puede borrar el historial (no es alterable desde la API, sí desde la base). |
| Evidencia concreta | `05_alias_historial.txt` b: `doc_history: columnas = hid,col,id,op,body,at,usuario,ip,antes` · `ejemplo de un cambio: {"op":"update","usuario":"Prueba circ2","ip":"10.226.244.21",...,"body":{"cant":1000},"cant_antes":"10"}` · `medico/nuevo-codigo n=5 usuario=0 ip=0` · `GET /api/history -> 404 ... escribir en col 'doc_history' -> 400 ; op 'delete' -> 400` · `permisos del usuario de la base sobre doc_history: {"del":true,"upd":true,...}` · `accesos registrados: entrada con usuario = 12 ; intentos fallidos = no se guardan; bajada de /api/backup = no se guarda; ...`. c: `30 llamadas a /api/rechazo de 90 KB con usuario de solo lectura -> 30 aceptadas en 125 ms`. `02_roles.txt` F |
| Archivo y ubicación | `server.js:508` (bien), `:518-525` (rechazo sin tope ni rol), `:591`, `:657`, `:662` (sin usuario), `:638` (`dir_log`), `:720-727` (backup sin registro), `:385-393` (fallos sin registro) |
| Pasos para reproducir | `node 05_alias_historial.js` |
| Resultado esperado | Registro de accesos (buenos y fallidos), de bajadas de backup y de toda acción de Dirección con usuario; motivo obligatorio al corregir plata; pantalla "Historial" para Dirección; tope a `/api/rechazo`; el rol de la base de la app sin `UPDATE`/`DELETE` sobre `doc_history` |
| Resultado observado | Ver evidencia |
| Impacto operativo | Ante un incidente no se puede saber quién bajó la base ni quién probó claves. La Ley 26.529 pide poder reconstruir quién registró y modificó; hoy se puede para escrituras, mirando la base a mano |
| Impacto económico | Bajo directo; el historial puede crecer hasta llenar el disco de 1 GB (corte de servicio) |
| Solución propuesta | Agregar los `INSERT` que faltan (5 lugares). `usuario` en `dir_log`. Tope a `/api/rechazo` (por ejemplo 50 por día y por usuario, 20 KB) y negarlo a `dirv`. Crear un rol de base para la app con solo `INSERT`/`SELECT` sobre `doc_history`. Pantalla de consulta en Dirección |
| Complejidad (horas) | 6-8 (sin la pantalla: 3) |
| Verificación de la corrección | `05_alias_historial.js` b y c: todas las operaciones con `usuario`; 31.ª llamada a `/api/rechazo` → 429 |
| Estado vs auditoría anterior | Sigue (SEG-06), parcial y muy mejorado. Coincide con DAT2-13 |

### SEC2-12 — En el celular queda la copia de datos después de "Salir"

| Campo | Valor |
|---|---|
| Identificador | SEC2-12 |
| Agente | 2 – Ciberseguridad |
| Módulo | Copia local (`public/shim.js`, IndexedDB `fq_datos`), service worker (`public/sw.js`), `/salir` |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 medio |
| Probabilidad | Media (celulares compartidos en quirófano; hace falta tener el celular en la mano) |
| Descripción | IndexedDB es el almacén de datos del navegador donde la app guarda su copia para trabajar sin conexión. Mejoró: ahora guarda solo lo que el perfil puede ver (con la clave común apagada), las cookies no son legibles por programas de la página, y al entrar otro perfil la copia se reemplaza después de la primera lectura. Lo que sigue mal, comprobado con un navegador real: (1) **"Salir" no borra nada.** Quedan la copia completa del último usuario (sin cifrar), la cola de pendientes y la pantalla guardada con su nombre y perfil. (2) **Sin sesión y sin red, la app abre igual** como el último usuario y muestra sus datos (modo avión alcanza). (3) **Al entrar otra persona, durante los primeros segundos su app trabaja con la copia del anterior**: con wifi lento (4 s) la app de una circulante tuvo en memoria sueldos, egresos, cobros y facturas de Administración. (4) **La cola de pendientes no tiene dueño.** Lo que una persona dejó sin enviar lo ve y lo envía la siguiente con su propia sesión: si es una circulante, el servidor lo rechaza y queda "apartado" en ese celular (quien lo cargó no se entera); si es Dirección, se guarda firmado por Dirección. Punto a favor: el navegador avisa "¿salir del sitio?" cuando hay pendientes. |
| Evidencia concreta | `10_celular.txt`: `3) "Salir" (hecho; avisos del navegador por pendientes sin enviar: 1): URL .../login \| cookies: (ninguna)` · `IndexedDB sigue teniendo: {"pv":"p1:adm","registros":472,"sensibles":"sueliq:3 egr:8 mcobro:6 mcargo:4 fac:4","pacientes":12}` · `caché del service worker: ... / /shim.js ...` · `4) Sin sesión y sin red, abrir "/" muestra: Farmacia de Quirófano \| Sin conexión · 1 sin enviar \| Prueba adm ...` · `la pantalla guardada trae el usuario: {"nombre":"Prueba adm","rol":"adm"}` · `datos de plata disponibles en esa pantalla (sin sesión): egr:2000000 fac:121000 mcobro:5000 sueliq:1500000` · `5) Entra Prueba circ2 ... datos de plata que la app de la circulante tiene en ese momento: egr:2000000 fac:121000 mcobro:5000 sueliq:1500000` · `después de sincronizar ... "pv":"p1:circ2","registros":133,"sensibles":"sueliq:0 ... mcobro:0 mcargo:0 fac:0" \| plata en la app: egr:123456` (el pendiente ajeno) · `6) ... apartados por rechazo: {"status":403,...,"id":"pend-adm-1-…"}` · `el egreso de adm en el servidor: NO está en docs \| historial: rechazo/rechazado por Prueba circ2` · `7) ... entra Prueba dir (dir) ... en el servidor: GUARDADO con por=Prueba dir`. Captura: `10_sin_sesion_sin_red.png` |
| Archivo y ubicación | `server.js:401-405` (`/salir` no manda `Clear-Site-Data`), `public/shim.js:29-45` (carga la copia sin mirar de quién es), `:58-60` (cola `fqs_pend` sin usuario), `public/sw.js:7,19-30` (guarda `/` con `FQ_YO` adentro), `server.js:336` |
| Pasos para reproducir | `./srv.sh a2_sec && node 01_clave_comun.js && node 02_roles.js && node 04_archivos_medico.js && node 11_extra.js && node 10_celular.js` |
| Resultado esperado | "Salir" borra la copia y la pantalla guardada (o avisa que hay pendientes y los envía antes). La copia y la cola llevan el nombre del usuario; si entra otro, no se muestran ni se envían. La pantalla guardada no se muestra sin una sesión vigente comprobada alguna vez en ese arranque, o pide un PIN |
| Resultado observado | Los datos del último usuario quedan disponibles sin clave en el celular |
| Impacto operativo | En un celular compartido o perdido, quien lo tenga ve lo último que vio Administración o Dirección (sueldos, caja, pacientes). Un registro cargado por una persona puede quedar firmado por otra o descartado sin aviso a quien lo cargó |
| Impacto económico | Medio: exposición de datos; un egreso o cobro cargado sin conexión puede perderse |
| Solución propuesta | 1) En `/salir`: cabecera `Clear-Site-Data: "cache", "storage"`, y que el botón "Salir" de la app primero intente enviar los pendientes y avise si no pudo. 2) Guardar en la copia y en cada pendiente el usuario dueño; al arrancar, si `FQ_YO.nombre` no coincide, no usar la copia (leer de cero) y no enviar pendientes ajenos (mostrarlos como "pendientes de <nombre>"). 3) No guardar `FQ_YO` dentro de la pantalla en caché: pedirlo a un endpoint y, sin red, exigir que la copia pertenezca al mismo usuario. 4) Política escrita: bloqueo de pantalla obligatorio en los celulares |
| Complejidad (horas) | 6-10 |
| Verificación de la corrección | `node 10_celular.js`: en 3, IndexedDB vacío; en 4, pantalla de login o aviso; en 5, "(ninguno)"; en 6 y 7, el pendiente sigue en la cola a nombre de adm |
| Estado vs auditoría anterior | Sigue (SEG-07), parcial. El punto 4 (cola sin dueño) es nuevo desde que existen usuarios personales |

### SEC2-13 — Los perfiles sin permiso de precios reciben igual precios de módulos y costos

| Campo | Valor |
|---|---|
| Identificador | SEC2-13 |
| Agente | 2 – Ciberseguridad |
| Módulo | `permisos.js` (lectura), `/api/docs` |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 medio |
| Probabilidad | Alta (viaja siempre al celular; verlo requiere abrir las herramientas del navegador) |
| Descripción | El filtro de lectura oculta solo caja, cuentas de médicos y proveedores. Los grupos `precios` (lo que la clínica cobra por módulo), `vencidos` y `padrón` tienen `leer: null`, o sea, los reciben todos. Los ingresos de stock (`ing`) llevan el costo de compra. El perfil "Otra circulante" no tiene el permiso `precios` en la pantalla, pero su celular recibe y guarda esos datos. También recibe todas las cirugías de todos los médicos con nombre de paciente (necesario para operar, pero conviene saberlo), las uniones de médicos y cualquier tipo no listado. |
| Evidencia concreta | `02_roles.txt` B: `circ2  cx,ing,libro,modpr` (recibe `modpr` = precios de módulos, e `ing` con costos) |
| Archivo y ubicación | `permisos.js:24-28` (`leer: null`), `permisos.js:35-40`; `server.js:420-427` |
| Pasos para reproducir | `node 02_roles.js` (B) |
| Resultado esperado | Lo que la pantalla no muestra a un perfil, el servidor no se lo manda (lista blanca de tipos por perfil) |
| Resultado observado | Precios y costos en el celular de un perfil sin ese permiso |
| Impacto operativo | Información comercial (precios y costos) al alcance de todo el personal |
| Impacto económico | Bajo a medio |
| Solución propuesta | `precios: leer: ["precios","fact","admin","cajaver"]`; quitar el costo de `ing` para quien no tenga `precios` (o guardarlo en un registro aparte). Pasar el filtro de lista negra a lista blanca |
| Complejidad (horas) | 3-5 |
| Verificación de la corrección | `02_roles.js` B: `circ2` sin `modpr` |
| Estado vs auditoría anterior | Sigue (resto de SEG-01) |

### SEC2-14 — Backups: el archivo sale sin cifrar con huellas de claves y sesiones; el JSON de la app es incompleto

| Campo | Valor |
|---|---|
| Identificador | SEC2-14 |
| Agente | 2 – Ciberseguridad |
| Módulo | `scripts/backup-mac/`, `/api/backup` |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Media (depende de dónde termine la carpeta de copias) |
| Descripción | Lo bueno: `/api/backup` ahora pide la clave de Dirección, y el script de la Mac funciona: lo corrí contra mi base, restauré en otra y todas las tablas coincidieron. La dirección de la base se guarda en el Llavero, no en un archivo. Lo que falta: (1) el `.dump` queda sin cifrar; contiene pacientes, sueldos, las huellas de las claves personales y las sesiones vigentes. Si la carpeta se sincroniza con Dropbox o Drive (el `config` lo sugiere), todo eso queda en un tercero. (2) Usa la credencial dueña de la base, con escritura, y obliga a abrir la base de Render a internet. (3) `/api/backup` trae solo `docs` y `dir_log`: no trae archivos, historial, usuarios ni médicos, y no hay forma de restaurarlo. Su bajada no queda registrada. (4) No pude verificar que el backup de producción exista y se haya probado (ver DAT2-01). |
| Evidencia concreta | `08_backup.txt`: `primeros bytes del archivo: PGDMP (formato pg_dump sin cifrar)` · `pg_restore exit 0` · `docs: origen 150 restaurada 150 ; doc_history: 233/233 ; blobs: 6/6 ; usuarios: 16/16 ; sesiones: 7/7` · `el dump incluye huellas de claves (usuarios.clave_hash) y sesiones vigentes ... 7 sesiones` · `/api/backup (JSON): ... NO incluye blobs, doc_history, usuarios, medicos, ajustes ni treelan_*`. `01_clave_comun.txt` 7: `/api/backup sin Dirección -> 403` |
| Archivo y ubicación | `scripts/backup-mac/backup.sh:57-58` (`pg_dump` sin cifrar), `:66` (destino), `scripts/backup-mac/config:4-6`; `server.js:720-727` |
| Pasos para reproducir | Ver `08_backup.txt` (copia del script en `/tmp`, `DATABASE_URL` local) |
| Resultado esperado | Copia cifrada, con un usuario de base de solo lectura, sin la tabla `sesiones`, con prueba de restauración periódica y alerta si falla |
| Resultado observado | Copia en claro con sesiones vigentes |
| Impacto operativo | Quien obtenga un `.dump` tiene toda la base. Las sesiones guardadas son huellas (no sirven para entrar directamente), y las claves están con `scrypt`, lo que limita el daño |
| Impacto económico | Alto si se filtra (datos de salud: sanciones de la AAIP y daño reputacional) |
| Solución propuesta | `umask 077`; cifrar con `age` o `gpg` antes de mover; `--exclude-table-data=sesiones`; rol `backup_ro`; restringir por IP el acceso externo en Render; registrar la bajada de `/api/backup` y rotular ese botón como "exportación parcial" |
| Complejidad (horas) | 3-4 |
| Verificación de la corrección | `file farmacia_*.dump.age` no debe decir "PostgreSQL custom database dump"; restauración de prueba mensual documentada |
| Estado vs auditoría anterior | Sigue (SEG-12), parcial |

### SEC2-15 — Archivos: no se mira el contenido, cualquier perfil lee cualquier archivo, y la cuota alcanza para llenar el disco

| Campo | Valor |
|---|---|
| Identificador | SEC2-15 |
| Agente | 2 – Ciberseguridad |
| Módulo | Archivos (`/api/blob`, `/_blob/:id`, `/m/api/blob`) |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Baja |
| Descripción | El arreglo de C-02 es sólido: lista corta de tipos, SVG rechazado, fotos servidas con `sandbox`, `nosniff`, y lo viejo se descarga en vez de abrirse. Restos: (1) El servidor cree el tipo que declara quien sube; no mira los primeros bytes. Un HTML subido como `application/pdf` se guarda y se sirve como PDF **sin** `sandbox` (Chrome no muestra PDF con sandbox). En la prueba con navegador no se ejecutó (ver evidencia), porque `nosniff` hace que el navegador lo trate como PDF roto. (2) `/_blob/<id>` no mira el perfil: cualquier sesión del equipo lee cualquier archivo si conoce su identificador (128 bits al azar: no se adivina, pero los identificadores viajan dentro de registros). (3) El usuario de solo lectura puede subir archivos. (4) Cuota: 150 archivos o 300 MB por persona y por día, y el triple (900 MB) para "clave común" como si fuera una sola persona. El disco de la base es de 1 GB: alcanza para llenarlo en un día. Un registro común de 1,9 MB también entra y lo bajan todos los celulares. (5) Los archivos nunca se borran. |
| Evidencia concreta | `04_archivos_medico.txt` 1: `image/svg+xml 415` ... `application/pdf 200 (contenido HTML/SVG aceptado sin mirar los primeros bytes) -> se sirve como application/pdf \| CSP: null \| nosniff: nosniff` · 2: `SVG viejo ya guardado -> 200 application/octet-stream \| attachment \| sandbox` · 3: `con usuario circ2 (cualquier rol lee cualquier archivo si conoce el id) -> 200` · `cuota configurada: equipo 150 archivos / 300 MB ...; disco ... 1 GB`. `02_roles.txt` F: `dirv /api/blob (sube archivo) -> 200`. `05_alias_historial.txt` c: `circ2 guarda un registro de 1,9 MB -> 200`. Navegador: ver `10_celular.txt` punto 8 |
| Archivo y ubicación | `server.js:321-331`, `:595-610`, `:252-257`, `:599`, `:433` (2 MB por pedido) |
| Pasos para reproducir | `node 04_archivos_medico.js`; `node 10_celular.js` (8) |
| Resultado esperado | Tipo verificado por los primeros bytes (`%PDF-`, `FF D8`, `89 50 4E 47`...). Cuota global diaria y alerta de disco. Tope de 100-200 KB por registro |
| Resultado observado | Ver evidencia |
| Impacto operativo | Llenar el disco deja la app sin poder guardar nada (corte de servicio) |
| Impacto económico | Bajo a medio |
| Solución propuesta | Verificar firma de bytes; `Content-Disposition: attachment` para PDF cuya firma no coincida; cuota global; negar subida a `dirv`; tope por registro; limpieza de archivos sin referencia |
| Complejidad (horas) | 3-5 |
| Verificación de la corrección | `04_archivos_medico.js` 1: HTML declarado como PDF → 415 |
| Estado vs auditoría anterior | Sigue (SEG-08), parcial. C-02 corregido. Coincide con DAT2-16 |

### SEC2-16 — Cabeceras: `/login` y `/medico` sin protección de marco; no hay `script-src`

| Campo | Valor |
|---|---|
| Identificador | SEC2-16 |
| Agente | 2 – Ciberseguridad |
| Módulo | Cabeceras HTTP |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | La pantalla principal ahora lleva `Content-Security-Policy: frame-ancestors 'none'; base-uri 'none'; object-src 'none'`, `X-Frame-Options: DENY`, `Referrer-Policy` y, en Render, HSTS (obliga a usar https). Faltan: (1) esas mismas cabeceras en `/login` y en `/medico` (incluida la app del portal del médico), que se pueden meter en un marco de otro sitio; (2) una regla `script-src`/`connect-src`: si mañana aparece un XSS, nada limita lo que el código inyectado puede hacer ni adónde manda datos. La app usa scripts en línea, así que haría falta un `nonce`. (3) HSTS solo sale en la página de la app, no en las demás respuestas. |
| Evidencia concreta | `03_sesiones.txt` 11: `/ (app) 200 content-security-policy: frame-ancestors 'none'; base-uri 'none'; object-src 'none' \| x-frame-options: DENY \| ...` · `/login 200 x-content-type-options: nosniff \| cache-control: no-store` · `/medico 200 x-content-type-options: nosniff \| cache-control: no-store`. `07_ip_y_secreto.txt` C: `Strict-Transport-Security: max-age=15552000` y cookie con `Secure` cuando `RENDER=1` |
| Archivo y ubicación | `server.js:333-334` (`PAGE_HDR`), `:412` (solo `/`), `:395`, `:744` (sin `PAGE_HDR`) |
| Pasos para reproducir | `node 03_sesiones.js` (11) |
| Resultado esperado | Las mismas cabeceras en todas las páginas HTML; CSP con `script-src 'nonce-…'` y `connect-src 'self'` |
| Resultado observado | Ver evidencia |
| Impacto operativo | Bajo hoy (no hay XSS conocido). Es una segunda barrera que falta |
| Impacto económico | Bajo |
| Solución propuesta | Pasar `PAGE_HDR` en `:395` y `:744`; mover HSTS a `send()`; plan para `nonce` en los `<script>` |
| Complejidad (horas) | 1 (sin `script-src`); 6-8 con `nonce` |
| Verificación de la corrección | `03_sesiones.js` 11: las tres páginas con las mismas cabeceras |
| Estado vs auditoría anterior | Sigue (SEG-10), parcial |

### SEC2-17 — Lectura de facturas con IA: cualquier perfil gasta y no hay tope diario

| Campo | Valor |
|---|---|
| Identificador | SEC2-17 |
| Agente | 2 – Ciberseguridad |
| Módulo | `/api/factura/leer` |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Baja |
| Descripción | El endpoint no consulta el perfil (en pantalla es de Administración). El único freno es 40 lecturas cada 15 minutos por IP: hasta 3.840 por día desde una sola conexión, con archivos de hasta 8 MB y el modelo más caro por defecto. No queda registro de uso. La foto de la factura sale a un tercero (Anthropic, EE. UU.). No se pudo probar el gasto real (sin clave de IA en local). |
| Evidencia concreta | `02_roles.txt` H: `factura/leer (IA) -> 503 {"error":"sin-configurar"} (503 = sin clave de IA en local; no hay control de rol antes)` con usuario `circ2`. Código: `server.js:560-562` |
| Archivo y ubicación | `server.js:559-569`, `:177` (modelo por defecto) |
| Pasos para reproducir | `node 02_roles.js` (H) y lectura del código |
| Resultado esperado | Solo `admin`; tope diario global en la base; registro de cada lectura; límite de gasto en la consola del proveedor |
| Resultado observado | Sin control de perfil ni tope diario |
| Impacto operativo | Bajo |
| Impacto económico | Medio: gasto en dólares sin techo propio de la app |
| Solución propuesta | `if (yo.nombre && !PERMS.can(yo.rol,"admin")) 403`; contador diario en `ajustes`; registrar en `doc_history`; fijar límite mensual en la consola |
| Complejidad (horas) | 1-2 |
| Verificación de la corrección | `02_roles.js` H: 403 para `circ2` |
| Estado vs auditoría anterior | Sigue (SEG-11). Coincide con INT2-11 |

### SEC2-18 — Datos personales y de salud (Ley 25.326 / 26.529): brechas que siguen

| Campo | Valor |
|---|---|
| Identificador | SEC2-18 |
| Agente | 2 – Ciberseguridad |
| Módulo | Todo el sistema |
| Tipo | Recomendación de mejora |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | La app guarda nombre del paciente, historia clínica, procedimiento y cirujano: son datos sensibles de salud (Ley 25.326, arts. 2 y 7). También sueldos y cuentas de médicos. La ley exige medidas de seguridad y confidencialidad (arts. 9 y 10); la Ley 26.529 exige confidencialidad y poder saber quién registró y modificó. Estado: (1) SEC2-01 es una brecha directa mientras la clave común siga encendida. (2) Servidor y base en Render, región Virginia (EE. UU.): es una transferencia internacional (art. 12) que pide consentimiento o cláusulas contractuales; lo mismo para las fotos de facturas enviadas a la IA y el mail. (3) No hay registro de lecturas ni de bajadas de la base. (4) Los datos quedan en celulares (SEC2-12) y en copias sin cifrar (SEC2-14). (5) No hay plazo de conservación ni forma de suprimir o disociar datos de un paciente (los registros nunca se borran). (6) `server.js:49` y `public/app.html:292` llevan nombres reales del personal dentro del código. (7) El portal del médico recibe el registro interno completo de cada cirugía (ver INT2-19). No verifiqué la inscripción de la base ante la AAIP ni los contratos. |
| Evidencia concreta | `render.yaml:6` y `:33` (`region: virginia`); `01_clave_comun.txt` 1; `05_alias_historial.txt` b (`lecturas = no se guardan`); `08_backup.txt`; `server.js:49` |
| Archivo y ubicación | `render.yaml:6,33`; `server.js:49`, `:416-429`; `scripts/backup-mac/backup.sh` |
| Pasos para reproducir | Lectura de configuración y evidencias citadas |
| Resultado esperado | Medidas del art. 9 documentadas; minimización (en farmacia alcanza con HC e iniciales); contrato de transferencia; registro de accesos; política de conservación |
| Resultado observado | Ver descripción |
| Impacto operativo | Exposición ante un reclamo de un paciente o una inspección |
| Impacto económico | Sanciones de la AAIP y costo reputacional; no cuantificable acá |
| Solución propuesta | Consultar a un asesor legal. Técnicamente: cerrar SEC2-01 a SEC2-05, SEC2-12 y SEC2-14; guardar en `cx` solo HC e iniciales si la operación lo permite; registrar lecturas de cuentas y backups; escribir una política de celulares |
| Complejidad (horas) | 8-16 de trabajo técnico, más el asesoramiento |
| Verificación de la corrección | Lista de control del art. 9 firmada por Dirección |
| Estado vs auditoría anterior | Sigue (SEG-13) |

### SEC2-19 — CSRF: el servidor no valida de dónde viene el pedido; "Salir" es un GET

| Campo | Valor |
|---|---|
| Identificador | SEC2-19 |
| Agente | 2 – Ciberseguridad |
| Módulo | Todos los POST |
| Tipo | Riesgo potencial |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | CSRF es cuando otra página web hace que el navegador de una persona con sesión abierta mande un pedido a la app sin que ella lo sepa. Hoy lo frena una sola cosa: las cookies tienen `SameSite=Lax`, y los navegadores actuales no las mandan en un POST desde otro sitio. El servidor no hace ninguna comprobación propia: acepta cualquier `Origin` y cualquier `Content-Type`. `/salir` y `/m/salir` son GET: cualquier página puede cerrarle la sesión a alguien (molesto, y con SEC2-12 puede dejar un pendiente sin enviar). |
| Evidencia concreta | `03_sesiones.txt` 13: `POST /api/write con Origin ajeno y Content-Type text/plain -> 200 {"done":["c"]} (solo lo frena SameSite=Lax del navegador)`. Cookies: `fqu=...; HttpOnly; SameSite=Lax` |
| Archivo y ubicación | `server.js:352-355` (sin control de `Origin`), `:246-249`, `:401` |
| Pasos para reproducir | `node 03_sesiones.js` (13) |
| Resultado esperado | POST con `Origin` distinto del propio → 403; los endpoints JSON exigen `application/json`; "Salir" por POST |
| Resultado observado | 200 |
| Impacto operativo | Bajo mientras los navegadores respeten `SameSite` |
| Impacto económico | Bajo |
| Solución propuesta | 4 líneas al inicio de `handle()`: si es POST y trae `Origin` cuyo host no es `req.headers.host` → 403 |
| Complejidad (horas) | 1 |
| Verificación de la corrección | `03_sesiones.js` 13 → 403 |
| Estado vs auditoría anterior | Sigue (SEG-16) |

### SEC2-20 — Varios menores: usuarios duplicados por mayúsculas, página de login que se rompe con `$`, errores 500, "hecho" falso en el portal, TLS sin verificar

| Campo | Valor |
|---|---|
| Identificador | SEC2-20 |
| Agente | 2 – Ciberseguridad |
| Módulo | Login, usuarios, `/api/write`, portal del médico, conexión a la base |
| Tipo | Error comprobado |
| Gravedad | P3 bajo |
| Probabilidad | Baja |
| Descripción | (a) Se pueden crear dos usuarios que solo difieren en mayúsculas ("Dup x" y "DUP X"). El login busca sin distinguir mayúsculas y toma el primero: el segundo usuario **no puede entrar nunca** con su clave. (b) Si el usuario escrito en el login contiene `$` seguido de un acento grave, la página de error sale duplicada y rota (el servidor usa ese texto como patrón de reemplazo). No se puede inyectar código (se quitan `< > " ' &`), es un defecto visual. (c) Tres pedidos mal formados devuelven error 500 en vez de 400: tipo `__proto__` o `constructor`, `ops:[null]`, y JSON roto en Xubio. (d) Un tipo escrito distinto (`"egr "` con espacio, `"EGR"`) o guardado en la colección `kits` esquiva el control de grupo; la app no lo cuenta como egreso, pero ensucia la base. (e) En el portal, si el médico manda un identificador que ya existe, el servidor contesta "hecho" sin guardar nada. (f) Un médico puede cargar 300 renglones de ficha por pedido, sin tope diario. (g) `/_blob/<id>` contesta igual a cualquier método (un DELETE devuelve el archivo; no borra nada). (h) La conexión a una base externa no verifica el certificado. (i) `/api/mail/estado` muestra a cualquier sesión la casilla desde la que salen los mails. |
| Evidencia concreta | `11_extra.txt`: `4) crear 'Dup …' (circ2) -> 200 ; crear 'DUP …' (dir) -> 200` · `entra el director con su clave -> 401` · `7) login con usuario "$\`" -> 401, largo de la página 33359 (normal: ~16800), etiquetas <script> en la respuesta: 0, <form>: 2` · `2) t:'__proto__' -> 500 ; t:'constructor' -> 500 ; ops:[null] -> 500 ; t:'egr ' (con espacio) -> 200 ; t:'EGR' -> 200 ; col:'kits' con t:'egr' -> 200` · `5) Portal: un médico manda 300 renglones ... -> 200 guardados: 300 en 68 ms` · `3) DELETE /_blob/<id real> -> 200 \| el archivo sigue en la base: true`. `04_archivos_medico.txt` 6: `M1 intenta pisar un id existente de M2 -> 200 {"done":["1"]}` (sin cambios). `02_roles.txt` H: `xubio con JSON roto -> 500` |
| Archivo y ubicación | (a) `server.js:379` y `:695` (clave primaria sensible a mayúsculas); (b) `server.js:374` (`.replace(..., texto)`); (c) `permisos.js:48-49`, `server.js:451`, `:576`; (d) `permisos.js:46-51`; (e) `server.js:785-787`; (f) `:766-768`; (g) `:604-610`; (h) `server.js:38`; (i) `:529` |
| Pasos para reproducir | `node 11_extra.js` (después de 01, 02 y 04) |
| Resultado esperado | Nombre de usuario único sin distinguir mayúsculas; reemplazos con función (`() => texto`); 400 ante datos mal formados; tipos solo de una lista conocida; el portal informa qué no guardó; tope diario al portal; certificado verificado |
| Resultado observado | Ver evidencia |
| Impacto operativo | Bajo. El caso (a) puede dejar afuera a un director recién creado sin explicación |
| Impacto económico | Bajo |
| Solución propuesta | (a) índice único sobre `lower(nombre)` y 409 al crear; (b) `replace(x, () => valor)`; (c) `Object.create(null)` u `Object.hasOwn` en `GRUPO_DE`, validar `o` antes de usarlo, `jsonBody` en Xubio; (d) lista blanca de tipos (ver SEC2-03); (e) devolver `ignorados`; (f) tope por día; (g) exigir GET; (h) `ssl: { rejectUnauthorized: true }` con la CA de Render, o usar siempre la red interna |
| Complejidad (horas) | 3-4 en total |
| Verificación de la corrección | `node 11_extra.js`: puntos 2, 4 y 7 con 400/409 y página de largo normal |
| Estado vs auditoría anterior | (a), (b), (c), (d) Nuevos (PR 41-53). (e) Sigue (SEG-17, resto). (h) Sigue (SEG-18) |

## Controles que SÍ funcionan (verificados)

- **Inyección SQL:** no encontrada. Todas las consultas de `server.js` usan parámetros; la única concatenación es una constante (`UDAYS`, `server.js:157`). Sondas en `11_extra.txt`.
- **XSS almacenado:** 43 registros con carga maliciosa en cada campo de texto, incluidos tipos nuevos (cierres, padrón de proveedores, registros de Xubio) y el tablero de Dirección; recorrido automático con tres perfiles (617, 760 y 710 clics): ninguna se ejecutó, y el detector se comprobó con un control positivo (`09_xss.txt`). Límite: el recorrido llega a dos niveles de clics y no cubrió la pantalla del portal del médico; no es una prueba exhaustiva. La función `esc` escapa `& < > " '`.
- **Archivos:** SVG, HTML y XML rechazados (415) en equipo y portal; SVG viejos se descargan con `sandbox`.
- **Claves personales:** generadas por el servidor (10 caracteres de un alfabeto de 31, unos 49 bits), guardadas con `scrypt` y sal; la lista de usuarios no devuelve huellas; la sesión se guarda como huella SHA-256; el token se renueva al entrar (sin fijación de sesión).
- **Cookies:** `HttpOnly`, `SameSite=Lax` y, en Render, `Secure`. JavaScript no las puede leer.
- **Portal del médico:** M1 no lee `/api/docs`, `/api/backup`, `/_blob` (401); no escribe la ficha de M2 (400); no lee el archivo de M2 (404); los parámetros `nk`, `med`, `since` no amplían lo que ve.
- **Reglas de escritura:** reemplazar un registro entero → 409; quitar una anulación → 409; solo lectura → 403 en `/api/write`.
- **Administración de usuarios:** exige clave de Dirección **y** perfil `dir`; nombres con `<script>` → 400.
- **Secretos:** ninguno en el árbol ni en los 139 commits (solo la clave de la base efímera de CI, `postgres:postgres@127.0.0.1`). `.env` está en `.gitignore`. `render.yaml` no trae valores.
- **Dependencias:** 3 directas (`pg` 8.23.1, `@anthropic-ai/sdk` 1.20.0, `jsqr` 1.4.0) y 20 indirectas, con `package-lock.json`. No se pudo consultar la base de vulnerabilidades conocidas.

## Nota propuesta para la dimensión Seguridad: 13 / 25

**13 sobre 25** (la auditoría anterior dio 28/100 en esta dimensión, equivalente a 7/25).

Cómo se llega:

| Bloque | Máximo | Nota | Motivo |
|---|---|---|---|
| Autenticación y sesiones | 5 | 3 | Usuarios con `scrypt` y sesiones revocables bien hechos. Restan: clave común encendida por defecto, clave de Dirección compartida de 180 días, riesgo de dejar a todos afuera (SEC2-02), bloqueo por nombre (SEC2-09) |
| Autorización en el servidor | 7 | 2,5 | El mecanismo existe y protege la plata cuando rige. Pero hoy no rige (SEC2-01) y, cuando rige, deja libre todo lo operativo, las uniones de médicos, Xubio y la firma (SEC2-03 a 06, 10, 13) |
| Inyección, XSS, archivos, CSRF, cabeceras | 5 | 4 | Sin inyección SQL ni XSS; C-02 cerrado y verificado. Restan `script-src`, control de `Origin`, verificación de contenido |
| Datos en el celular, backups, datos personales | 4 | 1,5 | Copia filtrada por perfil y backup con Dirección. Restan: nada se borra al salir, copias sin cifrar, alojamiento en EE. UU. sin revisar, sin registro de lecturas |
| Trazabilidad | 4 | 2 | Historial con usuario, IP y "antes", inalterable por API. Restan huecos, firma falsificable y falta de pantalla |
| **Total** | **25** | **13** | |

Con la clave común apagada (y SEC2-02 corregido antes) la nota sube a 15-16 sin programar nada más. Con SEC2-03 a SEC2-06 y SEC2-10 corregidos (unas 20-25 horas), a 18-19. Con SEC2-08, 11, 12 y 14, a 21-22.

**¿Algún hallazgo bloquea la salida a producción?** Sí: **SEC2-01**, mientras la clave común siga encendida. Es un riesgo explotable, reproducido, sobre plata y datos de salud, y es la configuración por defecto. Se levanta con una acción operativa (repartir claves y apagar la clave común) precedida por el arreglo de SEC2-02, que evita que esa misma acción deje a la clínica sin sistema. Ningún otro hallazgo es P0. C-02 queda cerrado.

## Recomendaciones (en orden)

**Esta semana (antes de considerar el sistema "en producción con permisos")**
1. Corregir SEC2-02 (2-3 h): el servidor no deja apagar la clave común si no hay un Director con clave personal en uso.
2. Generar la clave personal de cada integrante y **apagar la clave común** (SEC2-01). Después, cambiar `APP_PASSWORD` y `DIR_PASSWORD` en Render.
3. Cerrar los cuatro agujeros que quedan con la clave apagada: SEC2-05 (alias, 1-2 h), SEC2-06 (Xubio, 1 h), SEC2-04 (atar Dirección al perfil, 4-6 h), SEC2-03 (permiso por cada tipo y lista blanca, 6-10 h).

**Próximas dos semanas**
4. Firma y correcciones (SEC2-10) y mail (SEC2-07).
5. "Salir" que borra la copia del celular y cola de pendientes con dueño (SEC2-12).
6. Historial completo y con pantalla para Dirección (SEC2-11). Rol de base sin permiso de borrar el historial.
7. Backup cifrado, con usuario de solo lectura y prueba de restauración mensual (SEC2-14, junto con DAT2-01).

**Después**
8. Sesiones de Dirección y de médicos revocables y más cortas (SEC2-08); freno de intentos que no bloquee al dueño (SEC2-09).
9. Cabeceras, control de `Origin`, verificación del contenido de archivos, topes de IA y de cuota (SEC2-15, 16, 17, 19, 20).
10. Revisión legal de datos personales (SEC2-18) con un asesor: alojamiento fuera del país, inscripción de la base, política de celulares y de conservación.
11. Sumar a `pruebas/` los scripts `02_roles.js`, `05_alias_historial.js` y `10_celular.js` de esta carpeta como pruebas de regresión de seguridad, y correr `npm audit` en el CI (acá no se pudo).

## Para la revisión cruzada (visto al pasar, de otras especialidades)

- **Datos / QA:** con la validación en modo "registrar" (por defecto), un registro mal formado guardado por cualquier perfil rompe la pantalla de Inicio de todos: "No se pudo mostrar esta pantalla … Invalid time value" (`10_celular.txt`, punto 4; el registro era una cirugía de prueba sin fecha cargada por `circ2`). Relacionado con DAT2-03.
- **Datos:** la cola sin conexión no tiene dueño: lo cargado por una persona sale con la sesión de la siguiente, o se descarta en ese celular (SEC2-12, puntos 6 y 7).
- **Integraciones:** `render.yaml` no declara las variables de Xubio; `/api/xubio/factura` con JSON roto da 500.
- **UX:** la pantalla de usuarios no advierte que apagar la clave común sin tener clave propia deja a todos afuera (SEC2-02). No existe pantalla para ver el historial ni los registros "apartados".
- **Rendimiento:** cada intento de login con usuario existente ocupa al servidor unos 30 ms de cálculo en el hilo único (`scryptSync`); muchos intentos simultáneos frenan a todos.
- **Testing:** `pruebas/permisos` no cubre los casos de SEC2-03 (tipos operativos, `update` sobre ajeno), SEC2-05 (`update` de alias sin `t`) ni Xubio por perfil.

## Scripts y evidencias

Carpeta `AUDITORIA/scripts/seguridad/` (orden de corrida: `./srv.sh a2_sec`, luego 01, 02, 03, 04, 05; 06 necesita el servidor con `preload_falsos.js`; 07 y 08 levantan sus propias bases; 09 usa la base `a2_sec_xss`; 11 y 10 al final). Salidas en `AUDITORIA/evidencias/seguridad/` (`01` a `11`, más una captura). Los scripts 01, 02 y 04 se corrieron en dos corridas separadas, sobre bases nuevas, con la misma salida.
