# Auditoría de ciberseguridad — Farmacia de Quirófano (2026-12-12)

Agente 2 — Seguridad. Código auditado: `/home/user/farmacia-quirofano`, commit `297cc43` (main, PR #37 mergeado). PR #38 revisado solo en la parte de backup.
Todas las pruebas se hicieron contra un servidor local propio (`http://localhost:4002`, base `audit_seguridad`) con datos sintéticos. Ningún request salió a producción ni a hosts externos.

## Resumen para directores

1. **Hoy la clave del equipo es la llave de todo.** Quien la tenga (cualquier circulante, un ex empleado, alguien que la vio anotada) puede leer desde su celular, sin abrir la app, sueldos, caja, saldos y cobros de cada médico, pacientes y precios, y también **cambiar o anular cualquier registro a nombre de otra persona**. Los perfiles ("circulante", "administración", "Juan") solo esconden botones en la pantalla. El servidor no los controla.
2. **Un médico puede robar toda la base** subiendo un "título" o "seguro" como imagen SVG con código oculto en su portal. Cuando alguien del equipo lo abre, el archivo lee todos los datos, y si Juan tiene abierta la sección Dirección, además genera códigos de acceso de otros médicos. Lo probamos y funcionó.
3. **La app puede mandar mails desde la cuenta de la clínica a cualquier dirección**, con un PDF y un texto que elige quien la usa. Sirve para un fraude tipo "cambiamos el CBU": el mail sale de la cuenta real de la clínica.
4. **Cambiar la clave no echa a nadie.** Una sesión dura 180 días, "Salir" no la anula y cambiar la clave en Render tampoco. En un celular compartido, después de "Salir", sin wifi, la app sigue abriendo con todos los datos.
5. **No se puede saber de verdad quién hizo qué.** El historial guarda el nombre que manda el celular, no una identidad comprobada.
6. Hay controles bien hechos: no encontramos inyección SQL, la pantalla escapa bien los textos (2355 clics sin XSS), las dependencias no tienen vulnerabilidades conocidas y el portal médico impide escribir fichas ajenas.
7. Prioridad: usuarios con clave propia y permisos controlados en el servidor, bloquear los SVG, y atar el envío de mails a destinatarios aprobados. Son entre 3 y 6 semanas de trabajo en total.

## Alcance y método

- Lectura completa de `server.js` (488 líneas), `public/shim.js`, `public/sw.js`, `render.yaml`, `package.json`, y búsqueda dirigida en `public/app.html` (innerHTML, `esc()`, `can()`, `USERS`, `PERM`, `BLOB`, ficha del médico).
- Servidor propio levantado con `/home/user/audit/env/start.sh seguridad 4002`. Para las pruebas de sesión y mail lo reinicié con variables distintas usando `/home/user/audit/work/seguridad/run.sh` (mismo puerto y base).
- Pruebas con `curl`. Todos los comandos y salidas están en este informe. Scripts en `/home/user/audit/work/seguridad/`:
  - `crawl2.js`: Playwright, 2355 clics como "Juan" sobre registros con payloads XSS en 44 campos (`gen_xss.py`, `xss_seed.json`).
  - `xss_check.js`: confirma que los payloads se muestran como texto en el equipo y en el portal médico.
  - `xss_blob.js` y `xss_blob_dir.js`: XSS por SVG subido por un médico.
  - `csrf.js`: CSRF y framing desde un sitio ajeno simulado con `page.route`, sin abrir puertos.
  - `ls_logout.js`: localStorage, "Salir" y uso sin red.
  - `fake_smtp_preload.js`: SMTP simulado en memoria, sin red ni puertos, para ver a quién se mandaría un mail.
- `npm audit` (registro público de npm, sin datos del proyecto).
- PR #38: extraje `backup.sh` a `work/seguridad/pr38/`, lo corrí contra mi base y restauré la copia en una base temporal (`audit_seguridad_restore`, borrada después).

**Preparación común de los PoC** (la usan todos los hallazgos):

```bash
B=http://localhost:4002
curl -s -c /tmp/fq.txt -o /dev/null -X POST $B/login -d clave=prueba
C="fq=$(awk '$6=="fq"{print $7}' /tmp/fq.txt)"
```

## Cobertura

**Auditado y comprobado ejecutando:** autenticación (clave común, fuerza bruta, freno por IP, X-Forwarded-For), autorización (lectura y escritura con la cookie común, pisar y anular registros, falsificar `por`), sesiones (duración, "Salir", rotación de clave, secreto por defecto), CSRF (SameSite, Content-Type, Origin), XSS almacenado (app y archivos), IDOR (`/_blob`, `/m/_blob`, alias del portal), inyección SQL (`since`, `nk`, JSONB), inyección CRLF en SMTP, relay de mails, límites de tamaño (blobs, `/api/write`), memoria del freno por IP, cabeceras, localStorage y service worker, backup `/api/backup` y PR #38 (dump y restauración).

**Revisado solo leyendo código (no ejecutado):** `/api/factura/leer` (no hay `ANTHROPIC_API_KEY` en el entorno local), comportamiento de `X-Forwarded-For` detrás del proxy de Render, cifrado y respaldo nativo de Render Postgres, TLS de producción.

**No auditado:** configuración real de Render (variables, control de acceso a la base, logs), la cuenta de Gmail/SMTP, los celulares reales (bloqueo de pantalla, navegadores), la Mac de Juan, ni pruebas de carga sostenida. No se tocó producción.

---

## Hallazgos (ordenados por gravedad)

| ID | Título | Gravedad | Tipo |
|---|---|---|---|
| SEG-01 | Roles solo en el navegador: con la clave común se lee todo y se escribe, pisa o anula cualquier registro | P0 | Vulnerabilidad confirmada |
| SEG-02 | XSS almacenado con archivos SVG (`/_blob` sin sandbox): un médico roba la base y genera códigos de otros médicos | P0 | Vulnerabilidad confirmada |
| SEG-03 | Envío de mails desde la cuenta de la clínica a cualquier destino con PDF y texto arbitrarios | P1 | Vulnerabilidad confirmada |
| SEG-04 | Sesiones de 180 días no revocables: "Salir" y el cambio de clave no cortan el acceso | P1 | Vulnerabilidad confirmada |
| SEG-05 | El freno de fuerza bruta se saltea con X-Forwarded-For y permite bloquear el login de la clínica | P1 | Vulnerabilidad confirmada |
| SEG-06 | Trazabilidad no confiable: el "usuario" lo pone el celular, el historial no guarda identidad, IP ni sesión | P1 | Vulnerabilidad confirmada |
| SEG-07 | Toda la base (sueldos, caja, pacientes) queda en el localStorage de cada celular y se ve sin red después de "Salir" | P1 | Vulnerabilidad confirmada |
| SEG-08 | Archivos de 8 MB sin límite de cantidad (también desde el portal médico): se puede llenar la base de 1 GB en segundos | P1 | Vulnerabilidad confirmada |
| SEG-09 | Portal médico: cualquiera del equipo puede unir alias y hacer que un médico vea la cuenta de otro | P2 | Vulnerabilidad confirmada |
| SEG-10 | Faltan cabeceras de seguridad (CSP, HSTS, frame-ancestors) y los archivos quedan un año en la caché del celular | P2 | Riesgo potencial |
| SEG-11 | Lectura de facturas con IA sin tope real de gasto (límite por IP salteable) | P2 | Riesgo potencial |
| SEG-12 | Backups: `/api/backup` incompleto y abierto a todo el equipo; el dump del PR #38 sale sin cifrar y usa una credencial con escritura | P2 | Riesgo potencial |
| SEG-13 | Datos de salud y financieros: brechas frente a la Ley 25.326 (seguridad, registro, transferencia internacional) | P2 | Recomendación de mejora |
| SEG-14 | Clave de Dirección compartida: "Directores (solo ver)" escribe igual, y `dir_log` no guarda quién | P2 | Riesgo potencial |
| SEG-15 | El mapa del freno por IP crece sin límite (consumo de memoria) | P3 | Vulnerabilidad confirmada |
| SEG-16 | CSRF: hoy lo frena SameSite=Lax, pero el servidor no valida Origin ni Content-Type; "Salir" se dispara desde otro sitio | P3 | Riesgo potencial |
| SEG-17 | Portal médico: puede apuntar su ficha a cualquier blob, y lo que se ignora devuelve "hecho" | P3 | Riesgo potencial |
| SEG-18 | Conexión a Postgres externo con TLS sin verificar certificado | P3 | Riesgo potencial |

Controles que funcionan bien (comprobado): consultas SQL parametrizadas, escape de HTML en `app.html`, cabeceras SMTP saneadas, médico sin acceso a `/api/*` del equipo ni a fichas ajenas, `/m/_blob` con `CSP: sandbox`, cookies `HttpOnly`, comparación de claves en tiempo constante, códigos de médico de unos 50 bits guardados como hash, `npm audit` sin vulnerabilidades. Detalle en "Recomendaciones".

---

### SEG-01 — Roles solo en el navegador: con la clave común se lee todo y se escribe, pisa o anula cualquier registro
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Servidor / API (`/api/docs`, `/api/write`, `/api/backup`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P0 Crítico |
| Probabilidad | Alta (la clave la conoce todo el equipo y no hay claves individuales) |
| Descripción | El servidor solo verifica que la cookie `fq` sea válida. Esa cookie es la misma para todos y sale de una clave común. No sabe quién es la persona ni su rol. Los permisos (`PERM`, `can()`) y la lista de usuarios (`USERS`) existen solo en `app.html` y se eligen sin clave. Por eso cualquier persona con la clave del equipo puede: (a) leer toda la base, con sueldos, caja, cobros y cargos de cada médico, pacientes con HC, precios y facturas; (b) crear registros de cualquier tipo con cualquier `por` y `ts`; (c) pisar un registro existente con `op:"set"`; (d) "anular" o modificar registros ajenos con `op:"update"`; (e) bajar todo con `/api/backup` sin la clave de Dirección. Se escriben las colecciones `mov` y `kits` sin validar campos. |
| Evidencia | Con la cookie común (sería "Otra circulante", perfil sin caja ni precios): `curl -b "$C" "$B/api/docs?since=0"` devolvió `sueliq {'neto':1200000,'total':1500000,'persona':'Empleada Prueba 1'}`, `mcobro {'med':'Dr. Prueba B','monto':500000}`, `egr {'monto':2000000}` y `cx {'pac':'Paciente Prueba 001 HC 90001'}`. Pisar: `seed-mcobro-b` pasó de 500000 a 5000000 con `por:"Agustina Piccoli"` (`{"done":["x1"]}`). Anular: `update` de `seed-sueliq` → `anul {'por':'Juan','motivo':'duplicado'}`. Forjar: egreso de caja de 750000 con `por:"Agustina Piccoli"` y `ts:"2026-11-15"`. `/api/backup` → `HTTP 200` y `Content-Disposition: attachment; filename="farmacia-backup-2026-12-12.json"` sin cookie `fqd`. |
| Archivo y ubicación | server.js:250-253 (único control), server.js:260-265 (`/api/docs`), server.js:268-292 (`/api/write`, `set`=upsert l.279-280, `update`=merge l.282-283), server.js:405-410 (`/api/backup`); public/app.html:450 (`USERS`), :456 (`PERM`), :462 (`can()` en el cliente), :464-466 ("Por ahora no pide clave"), :335-336 (`por:S.user` lo pone el cliente) |
| Pasos para reproducir | Preparación común, y después: `curl -s -b "$C" "$B/api/docs?since=0"` (lectura total). `curl -s -b "$C" -H 'Content-Type: application/json' -X POST $B/api/write -d '{"ops":[{"k":"x1","op":"set","col":"mov","id":"seed-mcobro-b","data":{"t":"mcobro","med":"Dr. Prueba B","fecha":"2026-12-03","monto":5000000,"medio":"Transferencia","por":"Agustina Piccoli","ts":"2026-12-03T13:00:00Z"}}]}'` (pisar). `curl -s -b "$C" -H 'Content-Type: application/json' -X POST $B/api/write -d '{"ops":[{"k":"x2","op":"update","col":"mov","id":"seed-sueliq","data":{"anul":{"por":"Juan","ts":"2026-12-05T10:00:00Z","motivo":"duplicado"}}}]}'` (anular ajeno). `curl -s -D - -o bk.json -b "$C" $B/api/backup` (backup sin Dirección). |
| Resultado esperado | Cada persona se identifica con su clave. El servidor sabe su rol y solo deja leer lo que el rol permite (por ejemplo, una circulante no ve sueldos ni caja). Solo se agregan registros del tipo que el rol puede crear, `por` y `ts` los pone el servidor, y no se puede pisar ni anular lo ajeno sin permiso. |
| Resultado observado | Todo permitido con `200 {"done":[...]}`. El servidor guarda lo que recibe. |
| Impacto operativo | No hay separación de funciones. Una circulante, o cualquiera que vea la clave, puede ver sueldos y saldos de los socios, o alterar la caja y la cuenta corriente de médicos haciéndose pasar por Agustina o Juan. Un error o un sabotaje no se puede atribuir. |
| Impacto económico | Alto: manipular cobros o cargos de médicos, egresos de caja y pagos a proveedores cambia directamente cuánto se le cobra o paga a cada uno. La filtración de sueldos y márgenes también tiene costo. |
| Solución propuesta | 1) Usuarios con clave propia, o PIN de 6 dígitos por persona más la clave del equipo, y una sesión en el servidor con `user_id` y rol. 2) Copiar `PERM` al servidor: filtrar `/api/docs` por tipo (`t`) según el rol (por ejemplo, `sueliq`, `egr`, `ingr`, `arqueo`, `transf`, `mcargo` y `mcobro` solo para adm, dir y dirv) y validar en `/api/write` el `t` permitido para cada rol. 3) `por` y `ts` los pone el servidor. 4) Prohibir `set` sobre ids existentes. Las anulaciones, con un `op:"anular"` que solo agrega `anul` con `motivo` obligatorio y verifica el permiso `anultodo` o que el registro sea propio. 5) `/api/backup` solo con Dirección. |
| Complejidad | Alta (40-60 h: sesiones y usuarios, tabla de permisos en el servidor, filtros por tipo, adaptar shim y app) |
| Verificación de la corrección | Repetir los 4 curl con la cookie de un usuario "circ2". Esperado: `/api/docs` sin `sueliq`, `egr` ni `mcobro`; `set` sobre id existente → 403/409; `update` ajeno → 403; `por` guardado = usuario real; `/api/backup` → 403. |
| Estado vs auditoría previa / PR abierto | Ya reportado en parte y sigue: la auditoría UX (6-tester.md #16, 1-ux.md) señaló que se cambia de perfil sin clave. Lo nuevo es la demostración de lectura y escritura directa por API. |

### SEG-02 — XSS almacenado con archivos SVG (`/_blob` sin sandbox): un médico roba la base y genera códigos de otros médicos
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Archivos (`/api/blob`, `/m/api/blob`, `/_blob/:id`), ficha del médico |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P0 Crítico |
| Probabilidad | Media (requiere que alguien del equipo abra el archivo, y la app le ofrece "Ver el archivo" en la ficha del médico) |
| Descripción | Los dos endpoints de subida aceptan cualquier `Content-Type` que empiece con `image/`, incluido `image/svg+xml`, y lo guardan tal cual. `/_blob/:id` (equipo) lo devuelve con ese tipo y **sin** `Content-Security-Policy: sandbox`, en el mismo origen que la app. Un SVG con `<script>` se ejecuta con la sesión de quien lo abre. Un médico, que es un actor externo y solo tiene su código, sube el SVG como "Título de médico" desde su portal. En la ficha (app.html:1263) aparece el enlace "Ver el archivo" a `/_blob/<id>`. Cuando Agustina o Juan lo abren, el script lee `/api/docs` (toda la base). Si Juan tiene la cookie de Dirección, también puede llamar a `/api/dir/medico` y generar el código de otro médico, que anula el anterior y le da el acceso al atacante. `/m/_blob` sí tiene `sandbox`, pero esa ruta es la del portal y no la que usa el equipo. Un integrante del equipo puede hacer lo mismo con la "foto de factura" de caja o proveedores. |
| Evidencia | `xss_blob.js` (equipo abre el SVG del médico A): `title = ROBADO:12 docs; ej:{"t":"sueliq",...}`. `xss_blob_dir.js` (Juan con Dirección abierta): `title = dir_ok=true codigoB=E9T7X-79YUK`. Después, el código anterior de B devolvió `401`. Cabeceras: `/_blob/<id>` → `Content-Type: image/svg+xml`, sin CSP; `/m/_blob/<id>` → `Content-Security-Policy: sandbox`. |
| Archivo y ubicación | server.js:331-338 (`/api/blob`, regex `^(image\/\|application\/pdf)`), server.js:339-345 (`/_blob`, sin sandbox), server.js:462-469 (`/m/api/blob`), server.js:455 (el médico guarda `blob`); public/app.html:1263 (enlace "Ver el archivo" en la ficha), :1531 y :2212 (fotos de facturas y caja) |
| Pasos para reproducir | 1) Médico: `curl -s -c m.txt -X POST $B/medico -d codigo=<código>`, `M="fqm=$(awk '$6=="fqm"{print $7}' m.txt)"`. 2) `ID=$(curl -s -b "$M" -H 'Content-Type: image/svg+xml' -X POST $B/m/api/blob --data-binary @evil.svg \| python3 -c "import json,sys;print(json.load(sys.stdin)['id'])")` (evil.svg en work/seguridad: hace `fetch('/api/docs')` y `fetch('/api/dir/medico',{method:'POST',...})`). 3) `curl -s -b "$M" -H 'Content-Type: application/json' -X POST $B/m/api/write -d "{\"ops\":[{\"k\":\"1\",\"op\":\"set\",\"col\":\"mov\",\"id\":\"m-ficha-tmed-a\",\"data\":{\"t\":\"mficha\",\"med\":\"Dr. Prueba A\",\"campo\":\"tmed\",\"blob\":\"$ID\"}}]}"`. 4) Con sesión del equipo abrir `$B/_blob/$ID` (`node xss_blob.js` / `node xss_blob_dir.js`). |
| Resultado esperado | Solo se aceptan JPEG, PNG, WebP y PDF verificados por sus primeros bytes. Lo que se sirve va con `Content-Disposition: attachment` o `CSP: sandbox`, en un origen separado. |
| Resultado observado | El script del SVG corre en el origen de la app y lee y escribe con la sesión del equipo y de Dirección. |
| Impacto operativo | Un médico, o cualquiera que consiga un código de médico, obtiene la base completa y puede tomar el portal de otros médicos. Si el script escribe, también puede alterar registros (SEG-01) sin dejar rastro distinguible. |
| Impacto económico | Alto: filtración de datos de pacientes (Ley 25.326, datos sensibles) y de la información financiera de los socios, además del riesgo de fraude. |
| Solución propuesta | 1) Lista blanca de tipos (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`) verificada por los primeros bytes; rechazar SVG y HTML. 2) En `/_blob` agregar `Content-Security-Policy: sandbox; default-src 'none'`, como ya hace `/m/_blob`, y `Content-Disposition: attachment` para lo que no sea imagen rasterizada. 3) CSP general en la app (SEG-10). 4) Para Dirección, pedir la clave otra vez al generar códigos y no dejar `fqd` abierta 180 días. |
| Complejidad | Baja (2-4 h para 1 y 2) |
| Verificación de la corrección | Repetir el paso 2: esperado `415`. Si ya hay SVG cargados, abrir `/_blob/<id>` y comprobar que no se ejecuta (`document.title` no cambia) y que la respuesta trae `CSP: sandbox`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-03 — Envío de mails desde la cuenta de la clínica a cualquier destino con PDF y texto arbitrarios
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Mail de liquidación (`/api/mail/liq`), ficha del médico (`mficha`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 Alto |
| Probabilidad | Media (requiere la clave del equipo o encadenarlo con SEG-02) |
| Descripción | El servidor manda el PDF y el texto **que le envía el cliente** a la dirección de la ficha (`mficha`, `campo:"mail"`) más reciente por `ts`. Cualquiera con la clave del equipo puede: (a) crear una ficha de un médico real con su propio mail y `ts:"2099-01-01"`, con lo que gana siempre aunque administración la corrija después; o (b) inventar un "médico" con el mail de cualquier víctima. Después llama a `/api/mail/liq` y sale un mail desde la cuenta SMTP real de la clínica, con asunto "Clínica del Golf · Liquidación …", el texto (hasta 1500 caracteres) y el PDF que elija. Sirve para estafas de cambio de CBU a médicos o pacientes. El límite de 60 envíos cada 15 min es por IP y se saltea con X-Forwarded-For. La inyección de cabeceras (CRLF) **no** funciona: el destino se valida con `MAIL_RE`, y el asunto y el adjunto se sanean. |
| Evidencia | SMTP simulado en memoria (`fake_smtp_preload.js`, sin red): con la ficha forjada, `/api/mail/liq {"med":"Dr. Prueba B",...}` → `{"ok":true,"to":"atacante@example.test"}` y en la conversación SMTP `RCPT TO:<atacante@example.test>`. Con un "médico" inventado: tres envíos con XFF distinto → `3 C: RCPT TO:<victima@example.test>`. Prueba de CRLF: `v` con `\r\nRCPT TO:` → `{"error":"sin-mail"}`; `periodo` con `\r\nBcc:` → asunto codificado en base64 y nombre de archivo `liquidacion-xBcc-otroexample-test.pdf`, sin inyección. |
| Archivo y ubicación | server.js:297-312 (en particular l.300-305: `med` y `pdf` del cliente, `ORDER BY data->>'ts' DESC`), server.js:299 (límite por `clientIp`), server.js:176-203 (`smtpSend`); public/app.html:1725 (ficha escrita desde el cliente) |
| Pasos para reproducir | Arrancar el server con `SMTP_HOST=smtp.fake.local SMTP_USER=clinica@example.test SMTP_PASS=x NODE_OPTIONS=--require=/home/user/audit/work/seguridad/fake_smtp_preload.js` (`run.sh`). Después: `curl -s -b "$C" -H 'Content-Type: application/json' -X POST $B/api/write -d '{"ops":[{"k":"r","op":"set","col":"mov","id":"relay-1","data":{"t":"mficha","med":"Contacto Cualquiera","campo":"mail","v":"victima@example.test","ts":"2099-01-01"}}]}'` y `curl -s -H "X-Forwarded-For: 22.0.0.1" -b "$C" -H 'Content-Type: application/json' -X POST $B/api/mail/liq --data @mail2.json`. Ver `smtp_transcript.log`. |
| Resultado esperado | Solo se puede mandar a médicos que existen en la tabla `medicos`, a un mail que aprobó Dirección (o que el médico confirmó). El PDF lo genera el servidor con datos del servidor, o al menos el texto es fijo. Hay un tope global de envíos por día. |
| Resultado observado | Se manda a cualquier dirección con contenido libre desde la cuenta de la clínica. |
| Impacto operativo | Suplantación de la clínica con su propia cuenta de mail. Riesgo de que Gmail suspenda la cuenta por spam. |
| Impacto económico | Alto si prospera una estafa de cambio de CBU (una liquidación semanal de un médico puede ser de millones de pesos). |
| Solución propuesta | 1) `to` = mail de una ficha **aprobada** (registro de Dirección o confirmación con link), y el médico tiene que estar en `medicos`. 2) `ts` y `por` los pone el servidor, y se ordena por `seq`, no por un `ts` del cliente. 3) Texto fijo del lado del servidor. Idealmente el PDF también se arma en el servidor, o se guarda un hash del PDF en el registro `mmail` para auditar. 4) Tope global (por ejemplo, 30 mails por día) y aviso a Dirección cuando cambia un mail. 5) Arreglar el límite por IP (SEG-05). |
| Complejidad | Media (8-12 h) |
| Verificación de la corrección | Repetir el PoC: ficha inventada → `400 sin-mail`. Ficha con `ts` 2099 → no gana sobre la aprobada. 31 envíos en un día → `429`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-04 — Sesiones de 180 días no revocables: "Salir" y el cambio de clave no cortan el acceso
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Sesión (cookies `fq`, `fqd`, `fqm`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 Alto |
| Probabilidad | Alta (rotación de personal, celulares que se pierden) |
| Descripción | La cookie `fq` es `vencimiento.HMAC(vencimiento)`: no tiene usuario ni versión y no se guarda en el servidor. (1) "Salir" (`/salir`) solo borra la cookie de ese navegador. Una copia de la cookie sigue sirviendo. (2) En Render, `SESSION_SECRET` se genera aparte (`generateValue: true`), así que **cambiar `APP_PASSWORD` no invalida las sesiones**: un ex empleado sigue entrando hasta 180 días. (3) Si no se define `SESSION_SECRET`, el secreto es `sha256("fq:"+clave)`: quien conoce la clave puede fabricar una cookie que vence en el año 2100, porque el servidor no limita el vencimiento. (4) `Secure` se agrega solo si existe la variable `RENDER`. En otro hosting la cookie viajaría por HTTP. La cookie `fqd` (Dirección) también dura 180 días. |
| Evidencia | `/salir` → `Set-Cookie: fq=; Max-Age=0`, y con la cookie vieja `/api/docs` → `200`. Reinicio con `APP_PASSWORD=nueva` y el mismo `SESSION_SECRET`: cookie vieja → `200`; login con clave vieja → `401`. Reinicio sin `SESSION_SECRET`: cookie forjada `fq=4102444800000.<hmac>` (año 2100) → `200`. Vencimiento medido de una cookie nueva: `180.0` días. |
| Archivo y ubicación | server.js:18 (secreto por defecto), :19 (`DAYS = 180`), :57-64 (`cookieOk` sin tope de vencimiento ni versión), :65-69 (`Secure` solo con `RENDER`), :257 (`/salir`); render.yaml:25-26 |
| Pasos para reproducir | (a) `curl -s -o /dev/null -b "$C" $B/salir; curl -s -o /dev/null -w "%{http_code}\n" -b "$C" "$B/api/docs?since=0"` → 200. (b) `./run.sh APP_PASSWORD=nueva SESSION_SECRET=secreto-local-auditoria` y repetir el GET con `$C` → 200. (c) `./run.sh APP_PASSWORD=prueba`; `EXP=4102444800000; SIG=$(node -e "const c=require('crypto');const s=c.createHash('sha256').update('fq:prueba').digest('hex');console.log(c.createHmac('sha256',s).update('$EXP').digest('hex'))")`; `curl -s -o /dev/null -w "%{http_code}\n" -b "fq=$EXP.$SIG" "$B/api/docs?since=0"` → 200. |
| Resultado esperado | Sesiones guardadas en el servidor (tabla `sesiones`) que "Salir" borra. Cambiar la clave o dar de baja a un usuario corta todas sus sesiones. Duración razonable (por ejemplo, 30 días con renovación por uso, y Dirección de 12 horas). `Secure` siempre fuera de localhost. |
| Resultado observado | Sesiones imposibles de revocar sin cambiar `SESSION_SECRET`, lo que además echa a todos. |
| Impacto operativo | Una persona desvinculada o un celular perdido conservan el acceso a todo (SEG-01) por hasta 6 meses. |
| Impacto económico | Medio a alto (fuga de datos o manipulación posterior a una baja). |
| Solución propuesta | Tabla `sesiones(id aleatorio, user_id, creada, ultima, revocada)`. La cookie lleva solo el id. "Salir" la revoca. Agregar un botón "cerrar todas las sesiones" en Dirección. Incluir una versión de clave en la firma mientras tanto (`sign(exp+":"+hash(APP_PASSWORD))`, un cambio de 1 línea que hace que rotar la clave sí eche a todos). Exigir `SESSION_SECRET` al arrancar, igual que `APP_PASSWORD`. Rechazar cookies con vencimiento mayor a `now+DAYS`. `Secure` cuando `NODE_ENV=production` o con `x-forwarded-proto=https`. |
| Complejidad | Media (6-10 h; el parche mínimo de la versión de clave, 1 h) |
| Verificación de la corrección | Repetir (a), (b) y (c): esperado `401` en los tres. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-05 — El freno de fuerza bruta se saltea con X-Forwarded-For y permite bloquear el login de la clínica
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Login (`/login`, `/api/dir/login`, `/medico`), límites de mail y facturas |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | `clientIp()` toma el **primer** valor de `X-Forwarded-For`, que lo controla el cliente. Detrás del proxy de Render, el cliente puede mandar su propio XFF y el proxy agrega la IP real al final (inferido por el comportamiento estándar, no probado en Render). Consecuencias: (1) el freno de 10 intentos cada 15 minutos se saltea cambiando el XFF en cada intento; (2) un tercero puede poner como XFF la IP pública de la clínica y **bloquear el ingreso de todo el equipo**, que sale a Internet por la misma IP, por 15 minutos renovables; (3) los tres logins (equipo, Dirección y médicos) comparten contador. La clave común no tiene requisitos de largo y la velocidad medida es de unos 500 intentos por segundo desde una sola máquina. |
| Evidencia | 12 intentos con la misma IP → `401 ×10, 429 ×2`, y la clave correcta desde esa IP → `429`. 30 intentos rotando XFF → todos `401` (ningún 429), y la clave correcta con XFF nuevo → `303` + cookie. Bloqueo de terceros: 10 fallos con `XFF: 200.0.0.1`, y la usuaria legítima con la clave correcta desde `200.0.0.1` → `429`. Dirección con XFF rotativo: 15 intentos sin 429. Velocidad: `500 intentos en 0,99 s (504/s)`. |
| Archivo y ubicación | server.js:204 (`clientIp`), :96-100 (`tooMany`), :235-242, :350-353, :417-422, :299, :322 |
| Pasos para reproducir | `for i in $(seq 1 30); do curl -s -o /dev/null -w "%{http_code} " -H "X-Forwarded-For: 10.0.0.$i" -X POST $B/login -d clave=mala$i; done` (nunca 429). Bloqueo: `for i in $(seq 1 10); do curl -s -o /dev/null -H "X-Forwarded-For: 200.0.0.1" -X POST $B/login -d clave=x; done; curl -s -o /dev/null -w "%{http_code}\n" -H "X-Forwarded-For: 200.0.0.1" -X POST $B/login -d clave=prueba` → 429. |
| Resultado esperado | Usar la IP que agrega el proxy de confianza (el **último** valor de XFF en Render, o `req.socket.remoteAddress` si no hay proxy). Agregar un freno global por cuenta además del de IP, demora progresiva y alerta. No debería poder bloquear a la clínica alguien desde afuera. |
| Resultado observado | Freno inútil contra un atacante y útil para bloquear a la clínica. |
| Impacto operativo | Si la clave es débil, se puede adivinar. Además, un tercero puede dejar al quirófano sin poder entrar a la app. |
| Impacto económico | Medio (acceso total si se adivina la clave; horas de trabajo perdidas por bloqueos). |
| Solución propuesta | `clientIp = (xff.split(",").pop().trim() \|\| remoteAddress)`, con una variable `TRUST_PROXY_HOPS=1`. Contadores separados por endpoint. Freno global (por ejemplo, 100 fallos por hora → aviso a Dirección y demora). Clave común de 12 caracteres o más, o mejor usuarios individuales (SEG-01). Ante un bloqueo, mostrar el horario de desbloqueo. |
| Complejidad | Baja (2-3 h) |
| Verificación de la corrección | Repetir el bucle con XFF rotativo detrás de un proxy (o simulando que el último valor es fijo): esperado 429 a partir del intento 11. Bloqueo con `XFF: <ip clínica>` desde otra IP real → no afecta a la clínica. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-06 — Trazabilidad no confiable: el "usuario" lo pone el celular, el historial no guarda identidad, IP ni sesión
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | `doc_history`, `dir_log`, campo `por` |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | `doc_history` guarda `(col, id, op, body, at)`. El "usuario" es el campo `por` dentro de `body`, que escribe el cliente, y la persona se elige en la app sin clave. No se registra IP, sesión, agente ni usuario autenticado. El valor anterior solo se puede reconstruir buscando la fila previa del mismo `id` (un `set` reemplaza el documento completo en `docs`). El "motivo" existe solo cuando el cliente lo manda. `doc_history` no tiene endpoint de consulta, así que hace falta acceso a la base. `dir_log` guarda `(k, v, at)` sin quién (la clave de Dirección es compartida). Lo positivo: nada se borra por API y `doc_history` conserva todas las versiones, incluida la de los ataques de SEG-01. |
| Evidencia | `\d doc_history` → columnas `hid, col, id, op, body, at`. Para `seed-mcobro-b`: hid 4 (`set`, monto 500000, `por: Agustina Picc…`) y hid 11 (`set`, monto 5000000, `por: Agustina Picc…`): el ataque queda firmado con el nombre de Agustina y no hay forma de saber quién lo hizo. `update` de `seed-sueliq`: `{"anul":{"por":"Juan",...}}` (hid 12). |
| Archivo y ubicación | server.js:41-45 (esquema), :285 (insert sin usuario), :373 (`dir_log` sin usuario); public/app.html:335-336 (`por:S.user`), :464-466 (usuario sin clave) |
| Pasos para reproducir | Ejecutar el PoC de SEG-01 y después `psql -h 127.0.0.1 -p 5433 -U postgres audit_seguridad -c "select hid,id,op,left(body::text,90),at from doc_history where id in ('seed-mcobro-b','seed-sueliq') order by hid"` |
| Resultado esperado | Cada fila de historial con `user_id` autenticado (de la sesión del servidor), IP, `session_id`, valor anterior (o diff), motivo obligatorio para anular o corregir montos, y una vista de auditoría para Dirección. |
| Resultado observado | Atribución falsificable. No sirve como prueba interna ni ante un conflicto con un médico o un empleado. |
| Impacto operativo | No se pueden investigar diferencias de caja ni de stock, en particular de psicotrópicos (el libro de controlados depende de quién registró). |
| Impacto económico | Medio a alto (no se puede atribuir responsabilidad por faltantes). |
| Solución propuesta | Depende de SEG-01. Agregar a `doc_history` las columnas `user_id`, `ip`, `sid` y `prev jsonb` (`SELECT data` antes del upsert, en la misma transacción). Que `por` lo complete el servidor. Exigir `motivo` en `anul` y en correcciones de montos. Hacer `doc_history` solo-inserción (REVOKE UPDATE/DELETE al rol de la app). Agregar `user_id` a `dir_log` y una pantalla "Historial" en Dirección. |
| Complejidad | Media (8-12 h después de SEG-01) |
| Verificación de la corrección | Repetir el PoC con dos usuarios reales: `doc_history.user_id` = quien hizo el request, aunque mande otro `por`. `prev` contiene 500000. |
| Estado vs auditoría previa / PR abierto | Ya reportado en parte y sigue (UX 6-tester #16: "se pierde la trazabilidad"). Nuevo el análisis del esquema. |

### SEG-07 — Toda la base (sueldos, caja, pacientes) queda en el localStorage de cada celular y se ve sin red después de "Salir"
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | shim.js (caché local), sw.js, "Salir" |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 Alto |
| Probabilidad | Alta (celulares compartidos o personales en el quirófano) |
| Descripción | `shim.js` guarda **todos** los documentos en `localStorage["fqs_cache"]`, sin filtrar por rol porque el servidor manda todo (SEG-01). "Salir" no borra `fqs_cache`, `fq_user` ni `fqs_seq`. El service worker guarda la pantalla `/`, así que sin conexión la app abre con el último usuario y los datos, y se puede cambiar a "Juan" sin clave y ver Caja. El portal médico deja `fqm_<nombre>_cache`. Los datos no están cifrados. Además, `/_blob` se sirve con `Cache-Control: private, max-age=31536000, immutable`, así que facturas y títulos quedan un año en la caché del navegador. |
| Evidencia | `ls_logout.js`: SW registrado; `localStorage: fqs_cache (13308 bytes), fq_user, fqs_seq`. El celular de "Otra circulante" contiene `mcargo:Dr. Prueba B:850000`, `egr:…:2000000`, `sueliq:Empleada Prueba 1:1500000`. Después de `/salir` siguen `fqs_cache, fq_user, fqs_seq`. Sin red, abrir `/` muestra "Farmacia de Quirófano / Otra circulante / Cirugías…", y eligiendo "Juan" la pestaña Caja muestra "Caja: lo que entra y lo que sale / Sueldos y aguinaldos / Saldos y arqueo…". |
| Archivo y ubicación | public/shim.js:7-8 (claves), :45-48 (guarda todo), server.js:257 (`/salir` no limpia), public/sw.js:7 y :18-28 (guarda `/`), server.js:343 (caché de `/_blob`) |
| Pasos para reproducir | `node /home/user/audit/work/seguridad/ls_logout.js` (login → elegir "Otra circulante" → recargar → `/salir` → `setOffline(true)` → abrir `/` → elegir Juan → Caja). |
| Resultado esperado | Cada dispositivo recibe solo lo que su rol puede ver. "Salir" responde con `Clear-Site-Data: "cache", "storage"` y la app limpia `fqs_*`. Sin sesión válida, la pantalla guardada no muestra datos. Los blobs van con `Cache-Control: no-store` o `private, max-age` corto. |
| Resultado observado | Los datos sensibles persisten y quedan visibles sin autenticación en el dispositivo. |
| Impacto operativo | Un celular perdido o prestado expone sueldos, cuentas de médicos y pacientes. |
| Impacto económico | Medio (incidente de datos personales, ver SEG-13). |
| Solución propuesta | 1) Filtrar por rol en el servidor (SEG-01). 2) En `/salir` y `/m/salir`, enviar `Clear-Site-Data: "cache","storage"` (no borrar `pend` sin avisar: si hay pendientes, ofrecer enviarlos antes). 3) Guardar en el caché offline solo lo operativo (stock, cirugías del día) y no `sueliq`, `egr`, `ingr`, `arqueo`, `mcobro` ni `mcargo`. 4) Bajar la caché de `/_blob` a `private, no-store` o `max-age=3600`. 5) Pedir bloqueo de pantalla en los celulares (política). |
| Complejidad | Media (6-10 h) |
| Verificación de la corrección | Repetir `ls_logout.js`: después de `/salir`, `localStorage` vacío. Sin red, `/` no muestra datos. El caché de "circ2" no contiene `sueliq`. |
| Estado vs auditoría previa / PR abierto | Nuevo. El service worker vino después de la auditoría UX (6-tester #8 pedía modo sin conexión); la exposición es un efecto colateral. |

### SEG-08 — Archivos de 8 MB sin límite de cantidad (también desde el portal médico): se puede llenar la base de 1 GB en segundos
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | `/api/blob`, `/m/api/blob`, `/api/write` |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | Cada subida acepta hasta 8 MB y no hay cuota por usuario ni por día. Los blobs no se borran nunca (ni siquiera los huérfanos). La base de Render tiene `diskSizeGB: 1`, así que unas 125 subidas la llenan. Un médico (externo) también puede subir desde su portal. `/api/write` acepta registros de hasta 2 MB que después **cada celular** guarda en localStorage (límite de unos 5-10 MB): `put()` falla en silencio y deja de guardarse incluso la cola de pendientes (`fqs_pend`). |
| Evidencia | 10 blobs de 7,9 MB en 0,57 s → la base pasó de `7935 kB` a `86 MB`. Blob de 8 MB por `/m/api/blob` con cookie de médico → `200`. Registro de 1,9 MB por `/api/write` → `{"done":["b"]}`. (Después borré esos datos de mi base.) |
| Archivo y ubicación | server.js:331-338, :462-469 (8e6 sin cuota), :269 (2e6 por request, sin tope por registro); render.yaml:33 (`diskSizeGB: 1`); public/shim.js:11 (`put` traga el error de cuota) |
| Pasos para reproducir | `head -c 7900000 /dev/urandom > big.bin; for i in $(seq 1 10); do curl -s -o /dev/null -w "%{http_code} " -b "$C" -H 'Content-Type: image/png' -X POST $B/api/blob --data-binary @big.bin; done` y `psql ... -c "select pg_size_pretty(pg_database_size('audit_seguridad'))"`. Médico: mismo comando con `-b "$M"` y `$B/m/api/blob`. |
| Resultado esperado | Límite por archivo acorde (por ejemplo, 3 MB y compresión en el cliente), cuota diaria por usuario y para el portal médico (por ejemplo, 10 archivos por día), tope de tamaño por documento JSON (por ejemplo, 50 KB), alerta de disco al 70 %. |
| Resultado observado | Se puede agotar el disco. Cuando la base se llena, Postgres deja de aceptar escrituras y la app no puede registrar cirugías ni caja. |
| Impacto operativo | Caída de la operación del quirófano hasta ampliar el disco o limpiar a mano. |
| Impacto económico | Medio (horas sin sistema, ampliación de plan). |
| Solución propuesta | Cuotas por cookie, rol y día. Tope de 50 KB por registro en `/api/write`. Verificar el tipo por los primeros bytes (SEG-02). Alerta de uso de disco en Render. Limpieza de blobs no referenciados con más de 30 días. En `shim.js`, si `put` falla por cuota, avisar en la franja de estado. |
| Complejidad | Media (4-6 h) |
| Verificación de la corrección | Repetir el bucle: a partir del límite diario → `429`. Registro de 1,9 MB → `413`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-09 — Portal médico: cualquiera del equipo puede unir alias y hacer que un médico vea la cuenta de otro
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Portal médico (`/m/api/docs`), registros `malias` |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 Medio |
| Probabilidad | Baja/Media |
| Descripción | El portal le manda al médico sus registros y los de cada nombre unido por `malias {de, a}`, siguiendo cadenas de hasta 6 saltos. Según el README, los alias "los une Juan", pero `malias` se escribe por `/api/write` con la clave común y sin Dirección. Cualquier integrante del equipo (o un error de carga) puede unir "Dr. Prueba B" a "Dr. Prueba A", y entonces A ve cirugías con pacientes, cargos, cobros y la ficha (mail) de B. El aislamiento entre médicos funciona bien en lo demás: A no puede escribir la ficha de B (`400`), no accede a `/api/docs` (`401`) y no pisa registros existentes (`ON CONFLICT DO NOTHING`). |
| Evidencia | Antes: A ve `['?', 'Dr. Prueba A']`. Después de `set malias {de:"Dr. Prueba B", a:"Dr. Prueba A", por:"Juan"}` con la cookie común: `nk= …\|Dr. Prueba A\|Dr. Prueba B` y aparecen `cx Dr. Prueba B Paciente Prueba 002 HC 90002`, `mcargo … 850000`, `mcobro … 5000000` y `mficha Dr. Prueba B`. |
| Archivo y ubicación | server.js:436-443 (`malias` sin verificar el origen), :268-292 (cualquiera escribe `malias`); public/app.html:1784 |
| Pasos para reproducir | `curl -s -b "$C" -H 'Content-Type: application/json' -X POST $B/api/write -d '{"ops":[{"k":"a","op":"set","col":"mov","id":"alias-poc","data":{"t":"malias","de":"Dr. Prueba B","a":"Dr. Prueba A","motivo":"x","por":"Juan"}}]}'`, y después `curl -s -b "$M" "$B/m/api/docs?since=0"`. |
| Resultado esperado | Los alias solo se crean con la clave de Dirección (endpoint `/api/dir/alias` o tabla aparte) y quedan con quién y cuándo. |
| Resultado observado | Cualquiera con la clave común puede abrir la cuenta de un médico a otro. |
| Impacto operativo | Exposición de datos de pacientes y honorarios entre médicos que compiten entre sí. |
| Impacto económico | Bajo a medio (conflicto con médicos, reclamo por datos). |
| Solución propuesta | Mover los alias a una tabla `med_alias` que solo escribe `/api/dir/*`. Mientras tanto, en `/m/api/docs` tomar solo los `malias` cuyo `doc_history` venga de un request con `fqd` (requiere SEG-06), o directamente pedir `fqd` para escribir `t:"malias"`. |
| Complejidad | Baja (3-4 h) |
| Verificación de la corrección | Repetir el PoC con la cookie común → `403`. Con Dirección → se crea y queda en el historial con usuario. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-10 — Faltan cabeceras de seguridad (CSP, HSTS, frame-ancestors) y los archivos quedan un año en la caché del celular
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Respuestas HTTP |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | Solo se envían `Content-Type`, `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`. No hay `Content-Security-Policy` (que habría limitado el daño de SEG-02 y frenado la exfiltración a un servidor externo), ni `Strict-Transport-Security`, ni `X-Frame-Options`/`frame-ancestors`, ni `Referrer-Policy`, ni `Permissions-Policy`. El clickjacking hoy queda mitigado de hecho por `SameSite=Lax`: en un iframe de otro sitio no viaja la cookie y se ve el login. Esto es una inferencia: la prueba `csrf.js` no pudo leer el iframe. |
| Evidencia | `curl -s -D - -o /dev/null -b "$C" $B/` → `HTTP/1.1 200 OK / Content-Type / Cache-Control: no-store / X-Content-Type-Options: nosniff` y nada más. Igual en `/login`. |
| Archivo y ubicación | server.js:159-162 (`send`), :343 (`/_blob`) |
| Pasos para reproducir | `curl -s -D - -o /dev/null -b "$C" $B/` |
| Resultado esperado | `Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'` (con `'unsafe-inline'` para script y style mientras `app.html` use inline, y quitarlo a medida que se pueda), `Strict-Transport-Security: max-age=31536000`, `Referrer-Policy: same-origin`, `X-Frame-Options: DENY`. |
| Resultado observado | Sin cabeceras de defensa en profundidad. |
| Impacto operativo | Ante cualquier XSS, el atacante puede mandar los datos afuera sin restricción. |
| Impacto económico | Indirecto. |
| Solución propuesta | Agregar las cabeceras en `send()` y en las respuestas de `/` y `/medico`. `connect-src 'self'` corta la exfiltración de SEG-02 aunque el script corra. |
| Complejidad | Baja (2-3 h con pruebas de que la app sigue funcionando) |
| Verificación de la corrección | `curl -D -` muestra las cabeceras. Repetir `xss_blob.js` con un SVG que haga `fetch('https://example.test')` → bloqueado por CSP (violación en la consola). |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-11 — Lectura de facturas con IA sin tope real de gasto (límite por IP salteable)
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | `/api/factura/leer` |
| Tipo | Riesgo potencial (no ejecutado: no hay `ANTHROPIC_API_KEY` local) |
| Gravedad | P2 Medio |
| Probabilidad | Baja/Media |
| Descripción | Con la clave común se pueden enviar archivos de hasta 8 MB al modelo `claude-opus-5-5` (por defecto) con `max_tokens: 8000` y 2 reintentos. El límite de 40 cada 15 min es por IP (XFF, ver SEG-05). No hay tope diario ni de gasto. Cualquiera con la clave, o un script de SEG-02, puede generar un costo alto en la cuenta de Anthropic. La clave de API queda en el servidor y no se expone al cliente (correcto). |
| Evidencia | Lectura de código: server.js:104-106, :140-150, :320-329. `curl -s -b "$C" $B/api/factura/estado` → `{"ia":false}` en el entorno local. |
| Archivo y ubicación | server.js:320-329, :322 (límite por IP), :106 (modelo por defecto) |
| Pasos para reproducir | Con `ANTHROPIC_API_KEY` de prueba: `for i in $(seq 1 100); do curl -s -o /dev/null -w "%{http_code} " -H "X-Forwarded-For: 30.0.0.$i" -b "$C" -H 'Content-Type: application/pdf' -X POST $B/api/factura/leer --data-binary @factura.pdf; done` → nunca 429. No ejecutado. |
| Resultado esperado | Tope global diario (por ejemplo, 50 lecturas por día), límite de páginas y tamaño, permiso de administración en el servidor, y alerta de gasto en la consola de Anthropic. |
| Resultado observado | Solo un límite por IP salteable. |
| Impacto operativo | Bajo. |
| Impacto económico | Medio: gasto no acotado en la API. Recomendación de tope de gasto en la cuenta. |
| Solución propuesta | Contador global en la base, rol `admin` (SEG-01), `FACTURA_MODELO` más barato por defecto si alcanza la calidad, y límite de gasto mensual configurado en la consola de Anthropic. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Con una clave de prueba: la lectura 51 del día → `429`. |
| Estado vs auditoría previa / PR abierto | Nuevo (funcionalidad del PR #37) |

### SEG-12 — Backups: `/api/backup` incompleto y abierto a todo el equipo; el dump del PR #38 sale sin cifrar y usa una credencial con escritura
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Backup y continuidad (`/api/backup`, PR #38 `scripts/backup-mac/*`) |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | (1) `/api/backup` exporta solo `docs` (y `dir_log` si hay Dirección): no incluye `blobs` (fotos de facturas, títulos), `doc_history` ni `medicos`, y no existe un camino de restauración. Cualquiera con la clave común lo baja (SEG-01). (2) PR #38: el script funciona. Lo corrí contra mi base y restauré con `pg_restore`: `docs 62, blobs 2, doc_history 69, medicos 2` (igual que el origen). Riesgos: el `.dump` queda **sin cifrar** con permisos `644` en `~/Backups/Farmacia`. Si `DESTINO` pasa a Dropbox o Drive, datos de salud y finanzas quedan en un tercero. Usa la "External Database URL" (usuario dueño, con escritura) y exige habilitar el acceso externo a la base de Render. `pg_dump` usa `sslmode` por defecto, sin verificar el certificado. La única verificación es `pg_restore --list`, no una restauración periódica. Las copias dependen de que la Mac esté prendida. |
| Evidencia | `curl -s -D - -o bk.json -b "$C" $B/api/backup` → 200, `docs 8`, `dir False`, sin blobs. PR #38: `Backup listo: farmacia_2026-12-12_1108.dump`, archivo `-rw-r--r--`, `file` → `PostgreSQL custom database dump - v1.15-0` (sin cifrar). Conteos restaurados iguales a los del origen (`select count(*) from docs` = 62). |
| Archivo y ubicación | server.js:405-410; PR #38: `scripts/backup-mac/backup.sh` (pg_dump l. "PGDUMP --format=custom", `mv` al destino), `LEEME.md` (External Database URL, `--clean` sobre Render), `config` (`DESTINO`) |
| Pasos para reproducir | `git -C /home/user/farmacia-quirofano show origin/claude/project-thread-8qpbey:scripts/backup-mac/backup.sh > pr38/backup.sh; DATABASE_URL=postgres://postgres@127.0.0.1:5433/audit_seguridad bash pr38/backup.sh --ya; ls -l pr38/*.dump` |
| Resultado esperado | Backup completo, cifrado (por ejemplo `age` o `gpg` con una clave que no esté en la misma Mac), con usuario de solo lectura, conexión `sslmode=verify-full` (o `require` como mínimo), acceso externo a la base restringido por IP (Access Control de Render), prueba de restauración mensual documentada, y una segunda copia fuera de la Mac. |
| Resultado observado | La copia funciona pero queda en claro y con una credencial de alto privilegio. |
| Impacto operativo | Positivo: el PR #38 mejora mucho la continuidad frente a no tener copia. El riesgo es la confidencialidad (robo de la Mac o de la carpeta sincronizada). |
| Impacto económico | Medio (incidente de datos sensibles). |
| Solución propuesta | En el PR #38: `umask 077`; cifrar (`pg_dump ... \| age -r <clave pública> > x.dump.age`); crear el rol `backup_ro` con `GRANT SELECT` y usar su URL; agregar `?sslmode=require` a la URL; en Render, Access Control solo con la IP de la clínica; restauración de prueba mensual automática en una base local (`pg_restore` + conteo). En la app: limitar `/api/backup` a Dirección o eliminarlo y documentar que el backup oficial es el `pg_dump`. Verificar si el plan de Render incluye backups automáticos con recuperación a un punto en el tiempo (no verificado). |
| Complejidad | Baja/Media (4-6 h) |
| Verificación de la corrección | `ls -l` → `-rw-------`, `file` → datos cifrados. `psql` con el rol `backup_ro` → `INSERT` denegado. Registro de la restauración mensual con los conteos. |
| Estado vs auditoría previa / PR abierto | Nuevo. Afecta al PR #38 (recomendación de cambios antes de mergear). |

### SEG-13 — Datos de salud y financieros: brechas frente a la Ley 25.326 (seguridad, registro, transferencia internacional)
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Cumplimiento normativo (nivel recomendación, no es dictamen legal) |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | La app trata datos de salud (paciente con nombre, HC, procedimiento y cirujano), que son "datos sensibles" según los arts. 2 y 7 de la Ley 25.326, y datos personales y económicos (sueldos, cuentas de médicos). La ley exige medidas técnicas y organizativas de seguridad y confidencialidad (arts. 9 y 10). Los hallazgos SEG-01, SEG-02, SEG-04 y SEG-07 son brechas concretas de esas medidas. La base y el servidor están en Render, región `virginia` (EE. UU.), lo que es una **transferencia internacional** (art. 12) a un país sin nivel adecuado reconocido, y requiere consentimiento o cláusulas contractuales tipo de la AAIP. Las bases deben inscribirse en el Registro Nacional de Bases de Datos (art. 21). También aplica la Ley 26.529 de derechos del paciente, en cuanto a la confidencialidad de la información clínica. |
| Evidencia | render.yaml:6 y :31 (`region: virginia`); muestra de registros `cx` con `pac` y HC (SEG-01); README sin política de datos. |
| Archivo y ubicación | render.yaml:6, :31; server.js:260-265 |
| Pasos para reproducir | No aplica (revisión documental). |
| Resultado esperado | Documento de seguridad (medidas de la Res. AAIP 47/2018 como guía), inscripción de la base, cláusulas o consentimiento para la transferencia, minimización (¿hace falta el nombre del paciente o alcanza con la HC?), plazos de conservación y procedimiento ante incidentes. |
| Resultado observado | No hay evidencia de esas medidas en el repositorio. |
| Impacto operativo | Bajo en el día a día. Alto ante un incidente o un reclamo. |
| Impacto económico | Sanciones de la AAIP (apercibimiento, multa, clausura de la base) y reclamos de pacientes. |
| Solución propuesta | Consultar con un asesor legal. Técnicamente: corregir SEG-01, 02, 04 y 07; minimizar `pac` (solo HC en la app de farmacia); evaluar una región o proveedor con un contrato adecuado; registro de accesos (SEG-06); política escrita de celulares compartidos. |
| Complejidad | Media (técnico 8 h más la gestión legal) |
| Verificación de la corrección | Checklist firmado por Dirección y asesor. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-14 — Clave de Dirección compartida: "Directores (solo ver)" escribe igual, y `dir_log` no guarda quién
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Dirección (`/api/dir/*`) |
| Tipo | Riesgo potencial |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | La cookie `fqd` es una sola para todos los que conocen `DIR_PASSWORD` y da escritura completa a `dir_log`, generación y revocación de códigos de médicos, y backup con `dir_log`. El perfil "Directores (solo ver)" (`dirv`) es solo de pantalla: si conoce la clave de Dirección puede escribir. `fqd` dura 180 días en el celular. Junto con SEG-02, alcanza que Juan abra un archivo malicioso para que se generen códigos de médicos. |
| Evidencia | `xss_blob_dir.js` → `dir_ok=true codigoB=E9T7X-79YUK` (la sesión de Dirección se usa sin interacción). server.js:364-378, :385-399. |
| Archivo y ubicación | server.js:65-69 (fqd 180 días), :94, :364-399; public/app.html:450-456 (`dirv` solo en el cliente) |
| Pasos para reproducir | `curl -s -c d.txt -b "$C" -H 'Content-Type: application/json' -X POST $B/api/dir/login -d '{"clave":"dir"}'`, `D="fqd=$(awk '$6=="fqd"{print $7}' d.txt)"`, `curl -s -b "$C; $D" -H 'Content-Type: application/json' -X POST $B/api/dir/medico -d '{"nombre":"Dr. Prueba B"}'` → nuevo código. |
| Resultado esperado | Usuarios de Dirección individuales con roles `dir` y `dirv` controlados en el servidor, re-autenticación para acciones críticas (generar un código, cambiar precios de módulo), `fqd` de 12 horas y `dir_log` con usuario. |
| Resultado observado | Una sola llave, larga y con todos los permisos. |
| Impacto operativo | Cambios en parámetros de negocio (break-even, precios) sin autor identificable. |
| Impacto económico | Medio. |
| Solución propuesta | Se resuelve con SEG-01 y SEG-04. Mientras tanto, bajar `fqd` a 12 h y pedir la clave en cada "generar código". |
| Complejidad | Baja (2 h el parche; el resto entra en SEG-01) |
| Verificación de la corrección | Con un usuario `dirv`: `POST /api/dir/write` → 403. `fqd` con más de 12 h → 401. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-15 — El mapa del freno por IP crece sin límite (consumo de memoria)
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | `tries` (freno de intentos) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | Cada IP o XFF distinta crea una entrada en `tries` que no se borra nunca (solo se filtra cuando vuelve esa misma IP). Con XFF arbitrario, un atacante hace crecer la memoria del proceso hasta tirarlo. El plan `starter` de Render tiene 512 MB (dato de Render, no verificado acá). |
| Evidencia | 40000 POST `/login` con XFF únicos de unos 200 bytes, en 57 s: `VmRSS 95796 kB → 125784 kB` (+30 MB). |
| Archivo y ubicación | server.js:96-100, :241, :299, :322 |
| Pasos para reproducir | `PID=$(cat /tmp/server_seguridad.pid); grep VmRSS /proc/$PID/status; seq 1 40000 \| xargs -P40 -I{} curl -s -o /dev/null -H "X-Forwarded-For: m{}-<relleno de 200 caracteres>" -X POST $B/login -d clave=x; grep VmRSS /proc/$PID/status` |
| Resultado esperado | Barrido periódico de entradas vencidas y un tope de tamaño del mapa (por ejemplo, 10000 entradas). |
| Resultado observado | Crece linealmente. |
| Impacto operativo | Reinicio del servicio por falta de memoria (Render lo levanta solo, pero se cortan las sesiones en curso). |
| Impacto económico | Bajo. |
| Solución propuesta | `setInterval(() => { for (const [k,v] of tries) if (!v.some(t => Date.now()-t < 15*60e3)) tries.delete(k) }, 60e3)`, limitar el largo de la clave a 64 caracteres y aplicar SEG-05. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Repetir: RSS vuelve al nivel base 15 minutos después. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-16 — CSRF: hoy lo frena SameSite=Lax, pero el servidor no valida Origin ni Content-Type; "Salir" se dispara desde otro sitio
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Endpoints POST |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `/api/write`, `/api/mail/liq`, `/api/dir/*` y `/m/api/write` aceptan cualquier `Content-Type` (incluso `text/plain`) y cualquier `Origin`. Hoy los protege `SameSite=Lax`: en un POST desde otro sitio el navegador no manda la cookie (comprobado). Pero un subdominio hermano, un navegador viejo o un cambio a `SameSite=None` lo dejarían expuesto. `/salir` es un GET que cierra la sesión desde cualquier sitio (CSRF de logout, molesto pero sin daño). |
| Evidencia | `csrf.js`: form `text/plain` y `fetch` desde `http://evil.test` → `{"error":"login"}`, `registros CSRF creados: ninguno`; la navegación desde evil2 a `/salir` → la sesión cae (`401`). Con curl y `Origin: https://evil.example`, `Content-Type: text/plain` → `{"done":["o"]} 200`. |
| Archivo y ubicación | server.js:68, :80 (SameSite=Lax), :268-269 (sin chequear Content-Type ni Origin), :257 (`/salir` por GET) |
| Pasos para reproducir | `node /home/user/audit/work/seguridad/csrf.js`; `curl -s -b "$C" -H "Origin: https://evil.example" -H 'Content-Type: text/plain' -X POST $B/api/write -d '{"ops":[{"k":"o","op":"set","col":"mov","id":"csrf-origin","data":{"t":"egr","monto":1}}]}'` |
| Resultado esperado | Rechazar POST sin `Content-Type: application/json` o con un `Origin` distinto al propio. `/salir` por POST. |
| Resultado observado | Se acepta todo. La única defensa es SameSite. |
| Impacto operativo | Bajo hoy. |
| Impacto económico | Bajo. |
| Solución propuesta | En `handle`: `if (req.method==="POST" && req.headers.origin && req.headers.origin !== "https://"+req.headers.host) return send(res,403,...)` y exigir `application/json` en los endpoints JSON. Cambiar "Salir" a POST. |
| Complejidad | Baja (1-2 h) |
| Verificación de la corrección | El curl con `Origin` ajeno → `403`. Con `text/plain` → `415`. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-17 — Portal médico: puede apuntar su ficha a cualquier blob, y lo que se ignora devuelve "hecho"
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | `/m/api/write`, `/m/_blob` |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | El médico puede escribir en su ficha `blob: <cualquier id de 32 hex>`, y `/m/_blob/<id>` se lo devuelve si existe una ficha suya que lo nombre. Si conoce el id de otro archivo (una factura de proveedor o el título de otro médico), lo puede leer. Los ids son aleatorios de 128 bits y el portal no los expone, por lo que el riesgo es bajo. Aparte, `ON CONFLICT DO NOTHING` responde `done` aunque no se haya guardado nada, y el médico cree que su dato quedó cargado. |
| Evidencia | Código: server.js:455 (acepta cualquier hex), :472-473 (solo verifica la ficha propia). PoC: pisar un id existente → `{"done":["1"]}` y el registro original sigue (`seed-mcobro-b sigue: mcobro 5000000`). |
| Archivo y ubicación | server.js:453-459, :470-477 |
| Pasos para reproducir | `curl -s -b "$M" -H 'Content-Type: application/json' -X POST $B/m/api/write -d '{"ops":[{"k":"1","op":"set","col":"mov","id":"seed-mcobro-b","data":{"t":"mficha","med":"Dr. Prueba A","campo":"mail","v":"a@example.test"}}]}'` → `done` sin efecto. |
| Resultado esperado | Guardar en `blobs` quién subió cada archivo (`owner`) y aceptar en la ficha solo blobs propios. Si un id ya existe, devolver 409. |
| Resultado observado | No se verifica el dueño del blob. Hay confirmaciones falsas. |
| Impacto operativo | Bajo. |
| Impacto económico | Bajo. |
| Solución propuesta | Columna `blobs.owner` (`med:<nombre>` o `team`) y validación en `/m/api/write`. Generar los ids de ficha en el servidor. |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | Ficha con un blob ajeno → 400. Id existente → 409. |
| Estado vs auditoría previa / PR abierto | Nuevo |

### SEG-18 — Conexión a Postgres externo con TLS sin verificar certificado
| Campo | Valor |
|---|---|
| Agente | Seguridad |
| Módulo | Conexión a la base |
| Tipo | Riesgo potencial |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | Si `DATABASE_URL` apunta a un host con puntos (externo), se usa `ssl: { rejectUnauthorized: false }`: cifra pero no verifica el certificado, lo que permite un ataque de intermediario. En Render se usa la URL interna sin SSL dentro de su red privada (aceptable). |
| Evidencia | server.js:28 |
| Archivo y ubicación | server.js:25-30 |
| Pasos para reproducir | Lectura de código. |
| Resultado esperado | `rejectUnauthorized: true` con la CA del proveedor cuando se usa un host externo. |
| Resultado observado | Sin verificación. |
| Impacto operativo | Bajo. |
| Impacto económico | Bajo. |
| Solución propuesta | Variable `PGSSLROOTCERT` o `ssl: { ca }`, y `rejectUnauthorized: true` por defecto. |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | Conectar a un host con un certificado inválido → error. |
| Estado vs auditoría previa / PR abierto | Nuevo |

---

## Recomendaciones

**Controles que funcionan (comprobados) y hay que mantener:**
- **Inyección SQL:** todas las consultas usan parámetros (`$1…`). Con `since=0' or 1=1--`, `nk=x')--` y `since=-1 OR 1=1` se devolvieron resultados normales y ningún error SQL.
- **XSS en la app:** `esc()` (app.html:280) se usa con consistencia. Cargué payloads en 44 campos de 20 registros (19 tipos de `mov` más un kit) (`gen_xss.py`) y recorrí la app como Juan con **2355 clics** (`crawl2.js`), más Paula, Agustina, Otra circulante y el portal médico: **ninguno se ejecutó**, y se ven como texto (`cx.cirujano`, `ped.prov`, `mficha.v`, `mcargo.pac`, etc.). Riesgo residual: hay 13 usos de `innerHTML` con plantillas, y cualquier campo nuevo sin `esc()` reabre el problema. Con CSP (SEG-10) se mitiga.
- **SMTP:** no se puede inyectar cabeceras (probado).
- **Portal médico:** solo recibe sus registros, no puede escribir fichas ajenas ni pisar registros, `/m/_blob` tiene sandbox, y el código de 10 caracteres de 31 símbolos (unos 50 bits) se guarda con hash y se rota al regenerarlo.
- **Cookies:** `HttpOnly` y `SameSite=Lax`, comparación en tiempo constante. Los errores de servidor devuelven "error del servidor" sin detalle.
- **Dependencias:** `npm audit` → 0 vulnerabilidades (`@anthropic-ai/sdk 1.20.0`, `jsqr 1.4.0`, `pg 8.23.1`, Node 22). Mantener `package-lock.json` y actualizar mensualmente.
- **Service worker:** guarda solo la pantalla, no `/api` ni `/_blob` (correcto, aunque ver SEG-07).
- **Secretos:** `render.yaml` usa `sync:false` y `generateValue`, sin secretos en el repo. `.gitignore` excluye `.env`.

**Plan sugerido:**
1. **Semana 1 (rápido, sin cambiar la forma de trabajo):** SEG-02 (bloquear SVG y sandbox en `/_blob`), SEG-05 (IP real), SEG-04 parche (versión de clave en la firma y exigir `SESSION_SECRET`), SEG-10 (cabeceras), SEG-15, SEG-16, SEG-03 parche (`ts` del servidor, solo médicos existentes, tope diario), SEG-09 (alias solo con Dirección). Unas 20 h.
2. **Semanas 2 a 5:** SEG-01 + SEG-06 + SEG-14: usuarios individuales con PIN, sesiones en el servidor, permisos y filtrado por rol en el servidor, historial con usuario real y valor anterior. Unas 60-80 h.
3. **En paralelo:** SEG-07 (limpieza al salir y caché mínima), SEG-08 (cuotas), SEG-12 (PR #38 con cifrado y usuario de solo lectura, prueba de restauración), SEG-13 (gestión legal).

## Puntaje propuesto para la dimensión Seguridad

**28 / 100.**
Justificación: la base técnica es correcta (SQL parametrizado, escape de HTML consistente, cookies firmadas y HttpOnly, dependencias sanas, portal médico aislado en lo esencial): eso suma unos 30-35 puntos. Pero hay dos P0 comprobados: no hay control de acceso en el servidor (todo el equipo ve y modifica todo, incluidos sueldos y caja) y un XSS por archivos que un actor externo (médico) puede usar para robar la base y tomar cuentas. A eso se suman sesiones irrevocables, freno de fuerza bruta inútil, trazabilidad falsificable y datos sensibles persistentes en celulares compartidos. Para un sistema con datos de salud y dinero, eso deja la dimensión claramente por debajo del aprobado. Con el plan de la semana 1 subiría a unos 45. Con usuarios y permisos en el servidor (semanas 2 a 5), a 70-75.

## Pedidos de revisión cruzada

- **QA / funcional:** SEG-08 (localStorage lleno → `put()` falla en silencio y se pierden pendientes de `fqs_pend`; conviene probar con un volumen realista de datos). SEG-17 (`done` falso en el portal).
- **Rendimiento:** `/api/docs` y `/m/api/docs` con `LIMIT 5000` sin índice por `data->>'t'` y sondeo cada 5 s por dispositivo; el freno por IP (SEG-15); el tamaño del caché completo por celular (SEG-07 y SEG-08).
- **Negocio / finanzas:** SEG-01 y SEG-03 (posibilidad de alterar cobros y cargos de médicos o mandar liquidaciones falsas). Definir qué tipos de registro debe ver cada rol para el filtrado en el servidor.
- **UX/UI:** el cambio de usuario sin clave (UX 6-tester #16) sigue vigente y es la puerta de SEG-01 y SEG-06. Hay que diseñar la entrada con PIN personal sin frenar a las circulantes con guantes.
- **Datos / backup:** SEG-12 (PR #38): cifrado, rol de solo lectura y prueba de restauración mensual antes de mergear.
- **Legal:** SEG-13 (Ley 25.326, transferencia internacional a EE. UU., inscripción de la base).
