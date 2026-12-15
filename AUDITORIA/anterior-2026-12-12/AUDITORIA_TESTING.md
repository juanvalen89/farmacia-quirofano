# Auditoría de testing automatizado · Farmacia de Quirófano

Agente 8 – Ingeniero de testing automatizado · 2026-12-12 · código auditado: commit `297cc43` (= `origin/main`, PR #37 mergeado).

## Resumen para directores

- Hoy la app **no tiene ninguna prueba automática**: cada cambio se publica en Render sin que nada verifique que cirugías, stock o cuentas de médicos sigan calculando bien.
- Armamos y dejamos funcionando (fuera del sistema, sin tocarlo) una **batería inicial de 78 pruebas** que corre sola en ~1 minuto: **53 confirman que algo funciona bien** y **25 encontraron errores reales**.
- Lo que anda bien, y ahora está comprobado: cargar una cirugía completa, recibir mercadería y registrar el pago de un médico. También el stock, el valor de los módulos, el cobro de tiempo excedido y el portal de cada médico, que no ve datos de otro.
- Lo más grave: **(1)** una foto/archivo "trucho" (un SVG), subido incluso por un médico desde su portal, puede leer toda la base cuando alguien del equipo lo abre. **(2)** El servidor no sabe quién es cada usuaria: cualquiera con la clave común puede cargar o anular pagos, o cambiar el valor del módulo (lo probamos: quedó en $ 1).
- **(3)** Si una circulante **borra la fecha** al cargar una cirugía, Agustina y Juan **no pueden entrar más a la app** (queda en "¿Quién sos?") hasta que alguien anule ese registro. Lo reprodujimos por la pantalla.
- La cola "sin conexión" tiene dos fallas: un registro malo puede **trabar todo lo que se carga después en ese celular** o **descartar un registro bueno**.
- Recomendación: sumar estas pruebas al repositorio y correrlas en cada cambio con GitHub Actions (gratis), y corregir primero los 2 P0 y los 4 P1.

## Alcance y método

**Qué ejecuté (comprobado):**

1. Relevamiento del repo: `find` de archivos de prueba/CI (`*test*`, `*spec*`, `.github`, `*.yml`), historial de git (`git log --all --name-only`), `npm test`, `node --check` de `server.js`, `shim.js` y `sw.js`.
2. Server propio aislado: `/home/user/audit/env/start.sh testing 4008` para la exploración; después `pruebas/run.sh`, que borra y crea la base `audit_testing`, levanta `server.js` en `127.0.0.1:4008` y lo apaga al final. Ningún request salió de `127.0.0.1`. No modifiqué `/home/user/farmacia-quirofano` (verificado con `git status --short`: vacío).
3. Batería nueva en `/home/user/audit/AUDITORIA/pruebas/` (README con instrucciones): `node:test` + Playwright/Chromium, sin dependencias nuevas. Corrida final: `./run.sh` → `salida/resultado-20261212-110620.txt`.
4. Exploración de la interfaz con Playwright (celular 420×900) para mapear los selectores reales (`data-a=...`) de los flujos E2E. Scripts en `/home/user/audit/work/testing/`.

**Qué infiero leyendo código (no ejecutado en producción):** el comportamiento de `X-Forwarded-For` detrás del proxy de Render (TST-03) y la probabilidad de que lleguen fechas mal formadas por las importaciones (TST-12).

### Resultado real de la corrida final

```
$ ./run.sh
ℹ tests 78
ℹ pass 53
ℹ fail 0
ℹ todo 25        ← pruebas que afirman el comportamiento correcto y HOY FALLAN (hallazgos)
ℹ duration_ms 59087
```

| Archivo | Pruebas | Pasan | Hallazgos (todo que falla) |
|---|---|---|---|
| `unit/calculos.test.js` | 13 | 11 | 2 (TST-13, TST-15) |
| `api/auth.test.js` | 9 | 7 | 2 (TST-03, TST-14) |
| `api/write.test.js` | 10 | 6 | 4 (TST-05 ×2, TST-09, TST-02) |
| `api/dir.test.js` | 5 | 5 | 0 |
| `api/blob.test.js` | 5 | 4 | 1 (TST-04) |
| `api/medico.test.js` | 9 | 7 | 2 (TST-10, TST-11) |
| `permisos/servidor.test.js` | 7 | 2 | 5 (TST-02 a–e) |
| `permisos/ui.test.js` | 3 | 2 | 1 (TST-02f) |
| `concurrencia/servidor.test.js` | 5 | 4 | 1 (TST-07) |
| `concurrencia/navegador.test.js` | 5 | 2 | 3 (TST-08, TST-06, TST-05) |
| `e2e/flujos.test.js` | 3 | 3 | 0 |
| `e2e/blob-svg.test.js` | 2 | 0 | 2 (TST-04, TST-04b) |
| `e2e/robustez.test.js` | 2 | 0 | 2 (TST-12 ×2) |
| **Total** | **78** | **53** | **25** |

Las 25 `todo` fallaron todas (ninguna "pasó por casualidad"). Se marcaron `todo` para que la batería pueda entrar ya a CI sin quedar en rojo: cuando se corrija cada error, la prueba pasa a verde y hay que sacarle el `todo`.

Líneas de diagnóstico de la corrida (textuales):

```
# aviso sin conexión: Sin conexión · 1 sin enviar
# número calculado en cada celular: OC-0001 OC-0001
# después de sincronizar: OC-0001 OC-0002 renum={"ts":"2026-12-12T11:06:23.625Z","antes":"OC-0001"}
# rechazados en el celular: ["okA-mxkb7xf0-842ee9","id con espacios"] | A en servidor: false | C en servidor: true
# a los 15 s: pendientes 2 | encabezado: Sin conexión · 2 sin enviar | la cirugía llegó: false
# items finales: [[89,1,418.5],[56,1,16000]]
# registros leídos por el script del SVG: 42
# SVG del médico abierto por el equipo; registros leídos: 43
# aviso al guardar sin fecha: Cirugía guardada. El stock ya se descontó.
# cirugía guardada: true fecha: "" estado: undefined | Agustina: Invalid time value | ¿Quién sos?Elegí tu usuario...
# Agustina después de anular el registro: sin errores |  SaldosCaja en pesos (efectivo)...
# pm('1,234.56') = 1.23456 | pm('0.500') = 500
# 22:00 a 01:00 → duración null | extra 0 | avisos sin horario
```

## 1. Qué pruebas existen hoy (relevamiento)

| Qué busqué | Resultado |
|---|---|
| Script `test` en `package.json` | No existe. `npm test` → `npm error Missing script: "test"` |
| Archivos de prueba (`*test*`, `*spec*`) fuera de `node_modules` | Ninguno |
| CI (`.github/workflows`, otros `*.yml`) | No hay `.github`. El único YAML es `render.yaml` (deploy) |
| Historial (99 commits, todas las ramas) | Ningún archivo de prueba o CI en toda la historia |
| Linter, tipos, chequeos | Ninguno. Lo único ejecutable: `node --check` de `server.js`, `shim.js`, `sw.js` → OK |
| Render | `buildCommand: npm install`, sin paso de prueba; `healthCheckPath: /healthz` (solo verifica que el proceso responde) |
| Pruebas manuales previas | La auditoría UX del 2026-12-11 (agente 6) probó a mano con Playwright, sin dejar pruebas repetibles |

Conclusión: **cobertura automatizada = 0** (ver TST-01).

## 2. Estrategia de pruebas propuesta

**Herramientas (costo $0):** `node:test` y `node:assert` (vienen con Node 22), Playwright + Chromium (Apache 2.0), Postgres de servicio en GitHub Actions, `pg` (ya es dependencia). Nada de SaaS.

**Pirámide adaptada a esta app** (la lógica de negocio está en el navegador, por eso la base de la pirámide hoy necesita un navegador):

| Nivel | Qué | Cuántas (meta 3 meses) | Tiempo | Dónde |
|---|---|---|---|---|
| Unitarias de cálculo | `pm`, `calcMod`, `modPrecio`, `compute` (stock), `cxSale/cxDif`, `liqCx`, `ctaLineas`, `vencidos`, Dirección (break-even) | 80–120 | < 2 s | Hoy: Chromium `file://` (sin server). Tras el refactor TST-16: Node puro |
| API / integración | Cada endpoint de `server.js`: auth, `/api/write`, `/api/dir*`, `/m/*`, blobs, backup, mail (503 sin SMTP), factura (503 sin clave) | 40–60 | ~5 s | Server + Postgres de servicio |
| Permisos / seguridad | Matriz rol × acción en servidor (cuando exista), aislamiento del portal, adjuntos | 20–30 | ~5 s | Ídem |
| Concurrencia / sin conexión | `update` simultáneos, numeración, cola `shim.js` (offline, 400, 500, 413), reintentos | 10–15 | ~45 s | Playwright con 2 contextos |
| E2E de flujos críticos | Cirugía completa, canasto compartido, ingreso, OC → recepción → factura → pago, cobro a médico, liquidación semanal, portal médico | 8–12 | ~30 s | Playwright, celular 420×900 |
| Humo de despliegue | `/healthz` + login + `/api/docs` contra el entorno nuevo de Render (no producción) | 3 | 5 s | Después del deploy |

**Qué corre en cada PR** (propuesta lista en `pruebas/ci/pruebas.yml`): `npm ci` → `node --check` → unitarias → levantar `server.js` contra Postgres 16 de servicio → API + permisos + concurrencia → E2E. Si algo falla se suben `server.log` y capturas como artefacto. Tiempo estimado: 3–4 min por PR, dentro de los 2.000 min/mes gratis de un repo privado. Regla: **ningún merge a `main` con pruebas en rojo** (protección de rama en GitHub).

**Reglas de la batería:** datos sintéticos con ids únicos por prueba; base descartable por corrida; nunca un host que no sea local (`run.sh` lo verifica); cada error corregido deja una prueba de regresión; cada hallazgo nuevo entra primero como `todo` y pasa a prueba normal al corregirse.

## 3. Batería implementada

Ubicación: `/home/user/audit/AUDITORIA/pruebas/` (ver `README.md`). Cómo correr: `./run.sh` (todo) o `./run.sh unit|api|e2e|permisos|concurrencia`.

- **a) API/integración:** login correcto/incorrecto, cookie adulterada o vencida, 401 sin sesión, freno de intentos (10 por IP → 429), `/api/write` (7 validaciones con 400, transaccionalidad de un lote con una operación inválida en el medio → no se guarda ninguna ni queda historial, idempotencia del reintento, >2 MB), `/api/dir` sin clave (`{on:true, ok:false}`, 403 en escritura y médicos), backup con y sin Dirección, portal médico aislado (no ve otro médico, ni stock, ni compras; solo escribe su ficha; no pisa registros; regenerar código corta la sesión), blobs (subir/leer, 415, 401/404).
- **b) Permisos:** se documenta con pruebas que el servidor no aplica roles (TST-02 a–f) y que la interfaz sí adapta el menú al usuario elegido sin clave.
- **c) Concurrencia:** dos y treinta `update` simultáneos al mismo registro (no se pierden campos), mismo campo (gana uno entero), patrón leer-modificar-escribir con arreglos (TST-07), numeración de OC en dos celulares (se repite y luego `fixRepetidos` la corrige), renumeración cuando la autora no abre la app (TST-08), cola sin conexión (se guarda en el celular y se envía una sola vez al volver), lote con un registro inválido (TST-06) y registro que da 500 (TST-05).
- **d) E2E Playwright (3 flujos críticos, por la interfaz real, entrando por `/login` y eligiendo usuario):**
  1. *Cirugía completa* (Brenda): entrega del canasto (quirófano 2, 5 jeringas + equipo oftalmo) → consumo (3 jeringas) → cierre con devolución (propone 2 que vuelven) → verifica en `/api/docs` `estado:"cerrada"`, `ent`, `dev`, `items`, módulo vigente, `fac:0` y stock final = inicial − usado. Pasa.
  2. *Ingreso de mercadería* (Brenda, Más › Ingreso): proveedor, remito, Vicryl 5-0 × 24, precio "12.345,50", lote y vencimiento → guarda `precio:12345.5`, stock +24, el lote aparece en vencimientos. Pasa.
  3. *Cobro a médico* (Agustina, Más › Cuenta de cada médico): la cirugía del flujo 1 aparece en la cuenta; pago "150.000,50" con lectura en vivo "Se guarda: $ 150.000,5" → `mcobro` de 150000.5 firmado por Agustina, saldo bajado; un pago de "500" pide confirmación ("Es un monto chico"). Pasa.
  Además: `blob-svg` (TST-04) y `robustez` (TST-12).
- **e) Unitarias de cálculo:** **sí fue posible extraerlas sin tocar código**, por *evaluación aislada*: Playwright abre `public/app.html` por `file://`, sin servidor; como `window.claude` no existe, la app arranca en modo local y todas sus funciones quedan globales. Las pruebas cargan un `S.mov` sintético, llaman a `compute()` y evalúan las funciones **reales** (no copias): `pm`, `pf`, `modPrecio` (IVA de plástica 100/0/50 %, valor nuevo de Juan), `calcMod` (incluido/excedente/costo + 26 %, lo más barato primero, sin módulo, módulo con insumos pendientes), stock (`ing`, `cx` en sus tres estados, devolución de más, `aj`, anulados), canasto compartido (`cxDif`), `liqCx` (tiempo excedido por hora o fracción y salto de módulo p1 → p3) y saldo del médico (`ctaLineas`). Para llevarlas a Node puro (más rápidas, sin navegador) hace falta el refactor de TST-16.

## 4. Mapa de cobertura funcional

"Sí" = existe al menos una prueba automatizada en esta batería (antes de esta auditoría, todo era "No"). No se informan porcentajes de líneas: no se midieron.

| Módulo | Unit | API | Permisos | Concurrencia | E2E |
|---|---|---|---|---|---|
| Login / sesión / freno de intentos | – | Sí | Sí | – | Sí (entrada) |
| Elección de usuario y menú por rol | – | – | Sí | – | Sí |
| Escritura genérica `/api/write` | – | Sí | Sí | Sí | – |
| Cola sin conexión (`shim.js`) | No | – | – | Sí | Sí |
| Service worker (`sw.js`) | No | No | – | – | No |
| Cirugía (entrega → consumo → cierre) | Sí (stock) | – | No | No | Sí |
| Canasto compartido / repartir insumo | Sí (`cxDif`) | – | No | Sí (patrón TST-07) | No |
| Valor de módulos / IVA plástica / salto | Sí | – | Sí (TST-02b) | – | No |
| Stock, ajustes, vencimientos | Sí | – | No | – | Sí (ingreso) |
| Ingreso de mercadería | Sí (costo) | – | No | – | Sí |
| Faltantes automáticos | No | – | No | No | No |
| Órdenes de compra y recepción | No | – | No | Sí (numeración) | No |
| Facturas de proveedor y pagos | No | – | Sí (anular, TST-02d) | No | No |
| Caja, arqueos, pases | No | – | No | No | No |
| Cuenta del médico (cargos, pagos, saldo) | Sí | – | Sí (TST-02a) | – | Sí |
| Saldos vencidos (`vencidos`) | No | – | – | – | Sí (robustez TST-12) |
| Liquidación semanal / PDF / mail | Sí (`liqCx`) | No (`/api/mail/*`) | No | No | No |
| Lectura de facturas (QR / IA) | No | No | No | – | No |
| Dirección (break-even) | No (cálculo) | Sí | Sí | – | No |
| Accesos de médicos (códigos) | – | Sí | Sí | – | No |
| Portal del médico | – | Sí | Sí | – | No (solo API) |
| Adjuntos (blobs) | – | Sí | Sí | – | Sí (TST-04) |
| Backup `/api/backup` | – | Sí | Sí | – | – |
| Importaciones (historial JSON, Excel) | No | – | No | No | No |
| Sueldos (`sueliq`) | No | – | No | – | No |

**No pude auditar / quedó fuera:** envío real de mail (requiere SMTP; prohibido salir a la red), lectura de facturas con IA (requiere clave de Anthropic), service worker offline con recarga, importaciones de Excel/JSON, Dirección (cálculo del break-even), caja/arqueos, liquidación PDF, rendimiento con base grande (lo cubre Arquitectura). Tampoco medí cobertura de líneas: con un único `<script>` de 408 KB no hay instrumentación útil sin refactor.

## 5. Hallazgos (ordenados por gravedad)

Resumen: **P0: 2 · P1: 4 · P2: 6 · P3: 4** (16 hallazgos).

### TST-04 — Un adjunto SVG ejecuta código con la sesión de quien lo abre (incluso si lo subió un médico)
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Adjuntos (`/api/blob`, `/m/api/blob`, `/_blob/:id`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P0 Crítico |
| Probabilidad | Baja (requiere alguien con intención y que una usuaria abra el archivo) |
| Descripción | El server acepta cualquier `image/*`, incluido `image/svg+xml`, y lo sirve por `/_blob/:id` desde el mismo origen de la app y sin `Content-Security-Policy: sandbox` (que sí tiene `/m/_blob`). Un SVG con `<script>` corre con la cookie de la usuaria: lee toda la base y podría escribir. El médico también puede subirlo desde su portal (en su ficha) y el equipo lo abre por `/_blob/`. Los selectores de archivo usan `accept="image/*,application/pdf"`, que incluye SVG. |
| Evidencia | `e2e/blob-svg.test.js`: `# registros leídos por el script del SVG: 42` y `# SVG del médico abierto por el equipo; registros leídos: 43`. `api/blob.test.js`: sirve `image/svg+xml` sin CSP. |
| Archivo y ubicación | `server.js:331-345` (`/api/blob` y `/_blob`), `server.js:462-468` (`/m/api/blob`); `app.html:1267`, `:1926`, `:872` (`accept`); `app.html:1531` (enlace "Abrir el archivo") |
| Pasos para reproducir | `NO_SERVER=1 ./run.sh e2e` (o `node --test e2e/blob-svg.test.js`) |
| Resultado esperado | El SVG se rechaza (415) o se sirve como descarga / con `CSP: sandbox`; el script no corre |
| Resultado observado | El script corre y lee 42–43 registros de `/api/docs` |
| Impacto operativo | Un tercero (médico con código) puede leer pacientes, cuentas y caja de toda la clínica, o alterar registros con la sesión de Agustina o Juan |
| Impacto económico | Fuga de datos de salud (Ley 25.326/26.529) y posible manipulación de cuentas; no cuantificable |
| Solución propuesta | Lista blanca de tipos (`image/jpeg|png|webp|gif`, `application/pdf`) en ambos endpoints; servir `/_blob` con `Content-Security-Policy: sandbox` y `Content-Disposition: attachment` para lo que no sea imagen raster; quitar SVG de `accept`. Revisar blobs SVG ya guardados (`SELECT id FROM blobs WHERE ctype LIKE '%svg%'`) |
| Complejidad | Baja (1–2 h) |
| Verificación de la corrección | `e2e/blob-svg.test.js` y `api/blob.test.js` (TST-04) pasan; sacarles el `todo` |
| Estado vs auditoría previa / PR abierto | Nuevo |

### TST-02 — El servidor no conoce usuarias ni roles ni valida el contenido: cualquiera con la clave común carga, firma como otra, anula o pisa registros de plata
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Escritura genérica `/api/write` · permisos |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P0 Crítico |
| Probabilidad | Media (basta la consola del navegador o un error de versión) |
| Descripción | La cookie `fq` solo tiene vencimiento y firma. `can(...)` existe solo en el navegador y el usuario se elige sin clave (incluido "Juan · Acceso total"). El server acepta cualquier `t`, monto, fecha o `por`; `set` reemplaza registros enteros; `update` anula lo que sea. `doc_history` no guarda usuaria ni IP. |
| Evidencia | `permisos/servidor.test.js`: pago de médico de $ 1.000.000 aceptado sin rol (TST-02a); `modpr` de oftalmología a $ 1 aceptado (TST-02b) y en una corrida exploratoria la cirugía siguiente quedó con `"modP":1`; `por:"Juan"` falsificado (TST-02c); factura de Administración anulada por cualquier sesión (TST-02d); pago reemplazado por `{t:"nota"}` (TST-02e). `permisos/ui.test.js`: desde "Otra circulante" (`can("admin")===false`) se guarda un `mcobro` (TST-02f). `api/write.test.js`: `monto:-999999999`, `fecha:"no-es-fecha"` → 200. Columnas de `doc_history`: `hid, col, id, op, body, at`. |
| Archivo y ubicación | `server.js:268-292`; `server.js:57-69` (cookie sin identidad); `app.html:450-462` (`USERS`, `PERM`, `can`) |
| Pasos para reproducir | `./run.sh permisos` |
| Resultado esperado | 403 para acciones fuera del rol; `por` y hora los pone el servidor; validación por tipo de registro |
| Resultado observado | Todas aceptadas con 200 |
| Impacto operativo | No hay trazabilidad confiable de quién cargó o anuló un pago, una factura o un valor de módulo |
| Impacto económico | Alto potencial: cambiar el valor del módulo o anular pagos altera la facturación a médicos sin rastro de autor |
| Solución propuesta | Etapa 1: usuario + PIN por persona (cookie con usuario), `por` y `ts` del servidor, matriz rol × tipo de registro en `/api/write`, prohibir `set` sobre registros existentes de plata, `doc_history` con usuario e IP. Etapa 2: validación de esquema por tipo (`t`) |
| Complejidad | Media (16–24 h la etapa 1) |
| Verificación de la corrección | Las 6 pruebas TST-02 de `permisos/` y la de `api/write.test.js` pasan; agregar la matriz completa rol × acción |
| Estado vs auditoría previa / PR abierto | Nuevo como prueba; coincide con ARQ-02 (P0), INT-05, DAT-05/DAT-06 de otros agentes, que este informe respalda con pruebas ejecutables |

### TST-01 — No existe ninguna prueba automatizada ni integración continua
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Proceso de desarrollo |
| Tipo | Riesgo potencial |
| Gravedad | P1 Alto |
| Probabilidad | Alta |
| Descripción | 99 commits y 37 PRs sin una sola prueba, sin CI y con deploy automático en Render al mergear. Errores ya vistos en producción (montos 1000× menores, OC repetidas, faltantes duplicados) habrían sido detectables con pruebas de este tipo. |
| Evidencia | `npm test` → `Missing script: "test"`; sin `.github`; `git log --all --name-only` sin archivos de prueba; `render.yaml` `buildCommand: npm install` |
| Archivo y ubicación | `package.json:6-8`; `render.yaml:7-8` |
| Pasos para reproducir | `cd /home/user/farmacia-quirofano && npm test; ls -a .github` |
| Resultado esperado | Pruebas que corren en cada PR y bloquean el merge si fallan |
| Resultado observado | Nada se verifica antes de publicar |
| Impacto operativo | Cada cambio de `app.html` (430 KB) puede romper cirugías, stock o cuentas sin aviso |
| Impacto económico | Indirecto: errores de facturación a médicos que se notan semanas después |
| Solución propuesta | Copiar `pruebas/` al repo, `"test"` en `package.json`, `pruebas/ci/pruebas.yml` como workflow y protección de rama en `main` |
| Complejidad | Baja (2–4 h para adoptar la batería; mantenimiento continuo) |
| Verificación de la corrección | Un PR de prueba muestra el check "pruebas" en verde y otro con un error inducido queda bloqueado |
| Estado vs auditoría previa / PR abierto | Nuevo (coincide con ARQ-07 "sin pruebas") |

### TST-12 — Una cirugía guardada con la fecha borrada deja a Administración y a Dirección sin poder entrar a la app
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Cirugía · Inicio (saldos vencidos) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Media (borrar la fecha es un toque en el selector del celular; también entran fechas "15/11/2026" por la importación de historial) |
| Descripción | `cxsave` no valida la fecha. Con `fecha:""` (o cualquier texto que no sea AAAA-MM-DD en cirugías, cargos o pagos de médicos), `vencidos()` llama a `semFin("")` → `toISOString()` tira `RangeError: Invalid time value`, el render de Inicio se corta y Agustina y Juan quedan en "¿Quién sos?". Paula y las circulantes no se ven afectadas. Se arregla solo al anular el registro. |
| Evidencia | `e2e/robustez.test.js`: `# aviso al guardar sin fecha: Cirugía guardada. El stock ya se descontó.` → `# cirugía guardada: true fecha: "" ... | Agustina: Invalid time value | ¿Quién sos?`; con `fecha:"15/11/2026"`: Agustina y Juan bloqueados, Paula OK; tras anular: `sin errores`. Capturas `pruebas/salida/robustez-Agustina.png`, `robustez-Juan.png`, `robustez-Paula.png`. Stack: `semFin (app.html:1018) ← vencidos (app.html:556)` |
| Archivo y ubicación | `app.html:1018` (`semFin`), `app.html:556` (`vencidos`), `app.html:1644` (`cxsave` sin validar `fecha`), `app.html:1745-1747` (`histimp` acepta cualquier `fecha`) |
| Pasos para reproducir | Brenda › Cirugía › Cargar sin entrega previa › borrar la fecha › cirujano y un insumo › Guardar. Entrar como Agustina. (`NO_SERVER=1 ./run.sh e2e`) |
| Resultado esperado | No deja guardar sin fecha; una fecha mala en un registro no rompe la pantalla de nadie |
| Resultado observado | Se guarda y Administración/Dirección quedan bloqueadas |
| Impacto operativo | Agustina no puede cobrar ni cargar caja hasta que alguien con conocimiento técnico encuentre y anule el registro |
| Impacto económico | Medio: días de caja/cobros sin cargar; riesgo de errores al recuperar |
| Solución propuesta | Validar fecha obligatoria y con formato en `cxsave`, `ctacargo`, `ctapago`, `histimp`; en `semFin/semDe/vencidos` ignorar fechas inválidas; validar `fecha` en el servidor (TST-02); envolver cada bloque del render en `try/catch` que muestre "hay un registro con datos inválidos" |
| Complejidad | Baja (2–3 h) |
| Verificación de la corrección | Las 2 pruebas de `e2e/robustez.test.js` pasan |
| Estado vs auditoría previa / PR abierto | Nuevo (otro disparador del mismo patrón que ARQ-03) |

### TST-03 — El freno de intentos de clave se evade cambiando el encabezado X-Forwarded-For
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Login (`/login`, `/medico`, `/api/dir/login`) |
| Tipo | Vulnerabilidad confirmada (local) · inferida en Render |
| Gravedad | P1 Alto |
| Probabilidad | Media |
| Descripción | `clientIp` toma el **primer** valor de `X-Forwarded-For`, que lo escribe el cliente. Cambiándolo en cada intento, el límite de 10 por 15 min no actúa nunca. Detrás de Render el primer valor sigue siendo el que manda el cliente (Render agrega el suyo al final) — esto es inferido, no lo probé contra Render. Además el contador es por IP compartida: desde el wifi de la clínica, 10 errores de una persona bloquean a todas 15 min (comprobado: al 11.º intento responde 429 aunque la clave sea correcta). |
| Evidencia | `api/auth.test.js`: 30 intentos fallidos con `X-Forwarded-For` distinto → 0 respuestas 429 (TST-03); mismo valor → 429 en el 11.º |
| Archivo y ubicación | `server.js:204` (`clientIp`), `server.js:95-100` (`tooMany`) |
| Pasos para reproducir | `node --test api/auth.test.js` |
| Resultado esperado | Bloqueo por IP real (último salto de confianza) y además un límite global por cuenta |
| Resultado observado | Intentos ilimitados |
| Impacto operativo | Con una clave común de 180 días, adivinarla da acceso total (ver TST-02) |
| Impacto económico | Indirecto (acceso a datos y cuentas) |
| Solución propuesta | Usar el último valor de `X-Forwarded-For` (el que agrega Render) o `req.socket.remoteAddress` fuera de Render; límite global adicional (p. ej. 50 fallos/h para todo el login); clave larga |
| Complejidad | Baja (1 h) |
| Verificación de la corrección | TST-03 de `api/auth.test.js` pasa |
| Estado vs auditoría previa / PR abierto | Nuevo |

### TST-06 — Si un envío de la cola tiene un registro inválido, el celular descarta un registro válido
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Cola sin conexión (`shim.js`) |
| Tipo | Error comprobado |
| Gravedad | P1 Alto |
| Probabilidad | Baja hoy (los ids los genera la app); sube a Media apenas el servidor empiece a validar (TST-02) |
| Descripción | El server rechaza el lote entero (correcto, es una transacción), pero `flush()` ante cualquier 400 descarta `pend[0]` —el primero, aunque sea válido— y lo pasa a "rechazados". En el siguiente intento vuelve a fallar y descarta el próximo, hasta llegar al inválido. |
| Evidencia | `concurrencia/navegador.test.js`: cola A (válido), B (id inválido), C (válido) → `rechazados: ["okA-…","id con espacios"] | A en servidor: false | C en servidor: true`; aviso: `2 registro(s) no se pudieron guardar` |
| Archivo y ubicación | `public/shim.js:56-70` (línea 67: `if (e.status === 400) { … rech.push(… pend[0]) … pend.shift() }`) |
| Pasos para reproducir | `./run.sh concurrencia` |
| Resultado esperado | Solo se marca como rechazado el registro inválido |
| Resultado observado | Se pierde el registro válido A (queda solo en el aviso, para recargarlo a mano) |
| Impacto operativo | Una circulante tiene que volver a cargar algo que estaba bien; si cierra el aviso, se pierde |
| Impacto económico | Bajo–medio (consumos o cobros no registrados) |
| Solución propuesta | Que el server responda qué op falló (`{error, k}`) y la cola descarte solo esa; o enviar de a una op cuando un lote da 400 |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | TST-06 pasa |
| Estado vs auditoría previa / PR abierto | Coincide con DAT-04 e INT-04 (otros agentes); acá con prueba automatizada en navegador |

### TST-05 — Un registro que el server no puede guardar (500, o cuerpo > 2 MB) traba para siempre la cola de ese celular
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Cola sin conexión (`shim.js`) · `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Baja |
| Descripción | Cualquier error que no sea 400 se trata como "sin conexión" y se reintenta cada 5 s sin fin. Un texto con el carácter NUL (`\u0000`, posible al pegar desde un PDF) hace fallar a Postgres → 500. Un lote > 2 MB hace `req.destroy()` y el cliente ve un corte de red, no 413. JSON roto → 500 (TST-09). Todo lo que se carga después en ese celular nunca llega, y el encabezado dice "Sin conexión". |
| Evidencia | `api/write.test.js`: `\u0000` → 500; 2,1 MB → `corte de conexión (ECONNRESET)`. `concurrencia/navegador.test.js`: `# a los 15 s: pendientes 2 | encabezado: Sin conexión · 2 sin enviar | la cirugía llegó: false`. Log del server: `unsupported Unicode escape sequence` (`jsonfuncs.c`) |
| Archivo y ubicación | `public/shim.js:65-68`; `server.js:163-170` (`readBody` con `req.destroy()`), `server.js:268-292` |
| Pasos para reproducir | `./run.sh concurrencia` |
| Resultado esperado | El registro problemático pasa a "rechazados" (400/413) y el resto se envía |
| Resultado observado | Cola trabada indefinidamente |
| Impacto operativo | Un celular deja de sincronizar sin que nadie lo note; si se borra el navegador se pierde todo lo pendiente |
| Impacto económico | Medio si ocurre (cirugías y cobros sin registrar) |
| Solución propuesta | Server: limpiar `\u0000` o responder 400; responder 413 antes de cortar; `JSON.parse` en try → 400. Cliente: tras N reintentos con el mismo primer registro, apartarlo y avisar |
| Complejidad | Baja (2–3 h) |
| Verificación de la corrección | TST-05 y TST-05b pasan |
| Estado vs auditoría previa / PR abierto | Coincide con DAT-09 (otro agente); acá con prueba automatizada |

### TST-07 — Dos personas que agregan a la misma lista de un registro a la vez: se pierde una
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Canasto compartido, correcciones de cierre, comprobantes, cambios de faltantes |
| Tipo | Error comprobado (a nivel API, con el patrón exacto del código) |
| Gravedad | P2 Medio |
| Probabilidad | Baja (requiere dos celulares sobre la misma cirugía en segundos) |
| Descripción | `update` mezcla campos de primer nivel de forma atómica (verificado: 30 updates simultáneos, ninguno perdido), pero la app arma los arreglos en el celular (`items:[...(c.items||[]), nuevo]`) y manda el arreglo completo: el último reemplaza al otro. |
| Evidencia | `concurrencia/servidor.test.js`: `# items finales: [[89,1,418.5],[56,1,16000]]` (se perdió `[291,0.5,900]`) |
| Archivo y ubicación | `app.html:1615` (`compok`: `items` y `comp`), `:1628` (`corr`), `:2278` (`comps`), `:2335` (`camb`) |
| Pasos para reproducir | `node --test concurrencia/servidor.test.js` |
| Resultado esperado | Ambos agregados quedan |
| Resultado observado | Queda uno |
| Impacto operativo | Un insumo repartido no aparece en una cirugía; stock y cobro al médico quedan mal |
| Impacto económico | Bajo por evento |
| Solución propuesta | Op de servidor `append` (`jsonb` `||` sobre el arreglo) o versión del registro (`if seq = X`) con reintento |
| Complejidad | Media (4–6 h) |
| Verificación de la corrección | TST-07 pasa |
| Estado vs auditoría previa / PR abierto | Coincide con ARQ-12 (otro agente) |

### TST-08 — Un número de OC repetido solo se corrige si la autora de la más nueva vuelve a abrir la app
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Compras · órdenes de compra |
| Tipo | Error comprobado |
| Gravedad | P2 Medio |
| Probabilidad | Media |
| Descripción | Dos celulares calculan el mismo "mayor + 1" (`OC-0001` y `OC-0001`). `fixRepetidos` lo corrige (comprobado: pasa a `OC-0002`), pero solo en el celular de quien armó la orden más nueva (`o.por===S.user`). Si esa persona no vuelve a entrar, las dos quedan iguales. El server no impone unicidad. |
| Evidencia | `concurrencia/navegador.test.js`: `número calculado en cada celular: OC-0001 OC-0001` → `después de sincronizar: OC-0001 OC-0002`; TST-08: con la autora ("Paula") sin abrir la app, a los 12 s `siguen las dos como OC-…` |
| Archivo y ubicación | `app.html:417-424` (`ocSigNro`, `fixRepetidos`), `app.html:1837` (`ocnew`) |
| Pasos para reproducir | `./run.sh concurrencia` |
| Resultado esperado | Número único garantizado al guardar |
| Resultado observado | Puede quedar repetido |
| Impacto operativo | Dos órdenes con el mismo número ante el proveedor y en el control de facturas |
| Impacto económico | Bajo |
| Solución propuesta | Número asignado por el servidor (secuencia Postgres) en un endpoint `/api/oc` o índice único sobre `data->>'nro'` para `t='oc'` |
| Complejidad | Baja–Media (3 h) |
| Verificación de la corrección | TST-08 pasa |
| Estado vs auditoría previa / PR abierto | La auditoría UX previa reportó OC repetidas; el PR posterior las mitiga (`fixRepetidos`) pero sigue el caso descrito. Coincide con DAT-12 |

### TST-11 — Cualquiera con la clave del equipo puede unir dos médicos y que uno vea los pacientes y la cuenta del otro
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Portal del médico · alias (`malias`) |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 Medio |
| Probabilidad | Baja |
| Descripción | `/m/api/docs` suma a la cuenta del médico los nombres unidos por registros `t:"malias"`. Esos registros se escriben por el `/api/write` común: la interfaz solo deja hacerlo a "Juan", pero el server no exige la clave de Dirección. |
| Evidencia | `api/medico.test.js` TST-11: tras escribir `{t:"malias", de: B, a: A}` con la cookie común, el médico A recibe cirugías, pacientes y cargos de B |
| Archivo y ubicación | `server.js:435-442`; `app.html:1143`, `:1164` (solo visual `S.user==="Juan"`) |
| Pasos para reproducir | `node --test api/medico.test.js` |
| Resultado esperado | Unir cuentas requiere la clave de Dirección (endpoint propio) |
| Resultado observado | Lo hace cualquiera |
| Impacto operativo | Un médico ve datos de pacientes de otro |
| Impacto económico | Riesgo legal (datos de salud) |
| Solución propuesta | Mover los alias a `/api/dir/alias` con `dirOk` o leer `malias` desde `dir_log` |
| Complejidad | Baja (2 h) |
| Verificación de la corrección | TST-11 pasa |
| Estado vs auditoría previa / PR abierto | Nuevo |

### TST-14 — Salir no cierra la sesión: una cookie copiada sigue sirviendo 180 días
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Login / sesión |
| Tipo | Vulnerabilidad confirmada |
| Gravedad | P2 Medio |
| Probabilidad | Baja |
| Descripción | `/salir` solo borra la cookie del navegador. La cookie es "vencimiento + firma" y no hay lista de sesiones: quien la copió antes sigue entrando. La única forma de cortar todas es cambiar `SESSION_SECRET`/`APP_PASSWORD`. |
| Evidencia | `api/auth.test.js` TST-14: después de `/salir` (303), `/api/docs` con la misma cookie → 200 |
| Archivo y ubicación | `server.js:257`, `server.js:57-69` |
| Pasos para reproducir | `node --test api/auth.test.js` |
| Resultado esperado | 401 después de salir (o al menos un "cerrar todas las sesiones") |
| Resultado observado | 200 |
| Impacto operativo | Un celular perdido o de alguien que se fue mantiene acceso hasta 6 meses |
| Impacto económico | Indirecto |
| Solución propuesta | Tabla de sesiones (id aleatorio en la cookie, revocable) o "generación" de sesiones que Juan pueda incrementar |
| Complejidad | Media (4 h) |
| Verificación de la corrección | TST-14 pasa |
| Estado vs auditoría previa / PR abierto | Nuevo como prueba (revisar con Seguridad) |

### TST-16 — La lógica de negocio no se puede probar en Node sin un navegador: está en un único script de 408 KB con estado global
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Arquitectura de `app.html` (testabilidad) |
| Tipo | Recomendación de mejora |
| Gravedad | P2 Medio |
| Probabilidad | Alta |
| Descripción | Las funciones de cálculo existen y son extraíbles **por evaluación aislada en Chromium** (lo que hace `unit/calculos.test.js`, sin tocar código). Pero no se pueden importar en Node: todo vive en un solo `<script>` inline (líneas 184–2730, 408.518 bytes) que al cargarse toca el DOM (`init()`, `document.addEventListener`, 118 accesos a `document.`/`$(`), y las funciones dependen de globales mutables (`S`, `C`, `P`, `PL`, `MODS`) que llena `compute()`. Copiar funciones a mano crearía una segunda versión que no prueba la real. |
| Evidencia | Inspección del script; las 13 unitarias corren en ~0,5 s pero requieren Playwright |
| Archivo y ubicación | `public/app.html:184-2730`; `compute()` en `:370-389` |
| Pasos para reproducir | `node -e "require('vm')…"` sobre el script falla al primer acceso a `document` |
| Resultado esperado | `require('./public/calc.js')` desde una prueba |
| Resultado observado | Solo vía navegador |
| Impacto operativo | Pruebas más lentas y frágiles; cuesta escribir unitarias nuevas |
| Impacto económico | Costo de mantenimiento |
| Solución propuesta | Refactor mínimo: mover a `public/calc.js` (módulo UMD: `window.Calc` en el navegador y `module.exports` en Node) las funciones puras recibiendo el estado por parámetro: `pm`, `pf`, `calcMod(items, mod, catalogo)`, `modPrecio(esp, id, conf)`, `cxSale`, `cxDif`, `computeStock(mov, productos)`, `liqCx(m, conf)`, `ctaLineas(mov, med)`, `semDe/semFin`. `app.html` las sigue usando igual (envoltorios). No cambia comportamiento y las 13 unitarias actuales sirven como red para el refactor |
| Complejidad | Media (8–12 h) |
| Verificación de la corrección | `node --test pruebas/unit/` corre sin Chromium con los mismos resultados |
| Estado vs auditoría previa / PR abierto | Coincide con ARQ-07 |

### TST-09 — Un JSON mal formado devuelve 500 "error del servidor" en vez de 400
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | API (`/api/write`, `/api/dir/*`, `/m/api/write`, `/api/mail/liq`) |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `JSON.parse` sin `try`: el `SyntaxError` no tiene `code` y termina en 500. Para la cola del celular un 500 es "sin conexión" (ver TST-05). |
| Evidencia | `curl -d '{bad' /api/write` → `{"error":"error del servidor"} 500`; `api/write.test.js` TST-09 |
| Archivo y ubicación | `server.js:269`, `:300`, `:352`, `:366`, `:387`, `:449` |
| Pasos para reproducir | `node --test api/write.test.js` |
| Resultado esperado | 400 |
| Resultado observado | 500 y traza en el log |
| Impacto operativo | Bajo; ensucia el log y alimenta TST-05 |
| Impacto económico | Nulo |
| Solución propuesta | Función `readJson(req, limit)` que devuelva 400 ante JSON inválido |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | TST-09 pasa |
| Estado vs auditoría previa / PR abierto | Nuevo |

### TST-10 — El portal del médico guarda parte de un envío aunque responda error
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Portal del médico (`/m/api/write`) |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | A diferencia de `/api/write`, no usa transacción: valida y escribe op por op. Si la segunda es inválida responde 400, pero la primera ya quedó; el celular, por TST-06, la marca como "no se guardó". |
| Evidencia | `api/medico.test.js` TST-10: lote [válida, inválida] → 400 y la válida queda en `/m/api/docs` |
| Archivo y ubicación | `server.js:448-460` |
| Pasos para reproducir | `node --test api/medico.test.js` |
| Resultado esperado | Todo o nada |
| Resultado observado | Parcial |
| Impacto operativo | El médico ve un aviso de error por algo que sí se guardó (y lo puede cargar dos veces) |
| Impacto económico | Nulo |
| Solución propuesta | Validar todas las ops antes de escribir, o `BEGIN/COMMIT` como en `/api/write` |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | TST-10 pasa |
| Estado vs auditoría previa / PR abierto | Nuevo |

### TST-13 — `pm()` convierte en silencio formatos ambiguos en otro monto
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Montos (facturas, pagos, caja, cuenta del médico) |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | El arreglo del bug de miles (PRs posteriores a la auditoría UX) funciona para el formato argentino (comprobado: "85.430" → 85430, "250.000,50" → 250000.5). Pero "1,234.56" (formato EE. UU., p. ej. copiado de un PDF o de la lectura de facturas) da 1,23456 y "0.500" da 500, sin aviso. La lectura en vivo "Se guarda: $ …" y el aviso de "monto chico" mitigan el primero. |
| Evidencia | `unit/calculos.test.js`: `# pm('1,234.56') = 1.23456 | pm('0.500') = 500` |
| Archivo y ubicación | `app.html:1548-1551` |
| Pasos para reproducir | `./run.sh unit` |
| Resultado esperado | `NaN` ("No se entiende el monto") ante formatos mezclados |
| Resultado observado | Otro monto |
| Impacto operativo | Bajo (hay lectura en vivo) |
| Impacto económico | Bajo por evento |
| Solución propuesta | Si hay coma **y** punto con la coma antes del punto, o un grupo inicial "0.", devolver `NaN` |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | TST-13a pasa |
| Estado vs auditoría previa / PR abierto | El bug de miles de la auditoría previa está **corregido** (verificado por prueba); este caso borde es nuevo |

### TST-15 — Una cirugía que cruza la medianoche queda "sin horario" y no se cobra el tiempo excedido
| Campo | Valor |
|---|---|
| Agente | 8 – Testing |
| Módulo | Liquidación (plástica) |
| Tipo | Error comprobado |
| Gravedad | P3 Bajo |
| Probabilidad | Baja |
| Descripción | `cxDur` devuelve `null` si la hora de fin es menor que la de inicio. Se muestra la alerta "sin horario", pero el tiempo excedido queda en 0 salvo que alguien lo corrija. |
| Evidencia | `unit/calculos.test.js`: `# 22:00 a 01:00 → duración null | extra 0 | avisos sin horario` (esperado 180 min → $ 700.000 en Módulo I) |
| Archivo y ubicación | `app.html:998` (`cxDur`) |
| Pasos para reproducir | `./run.sh unit` |
| Resultado esperado | 180 min |
| Resultado observado | `null` |
| Impacto operativo | Bajo (hay alerta) |
| Impacto económico | Hasta $ 350.000 por hora excedida no cobrada si nadie mira la alerta |
| Solución propuesta | Si `d < 0` sumar 1440 cuando la diferencia resultante sea razonable (< 16 h) |
| Complejidad | Baja (0,5 h) |
| Verificación de la corrección | TST-15 pasa |
| Estado vs auditoría previa / PR abierto | Nuevo |

## 6. Lo que se comprobó que funciona bien (pruebas en verde)

- Login: cookie `HttpOnly; SameSite=Lax`; firma no adulterable (cambiar la fecha la invalida); 401 en toda la API sin sesión.
- `/api/write`: las 7 validaciones dan 400; **un lote con una op inválida no guarda nada ni deja historial** (transacción correcta); el reintento de un `set` es idempotente; `doc_history` registra cada op.
- Dirección: sin clave `{on:true, ok:false}` y 403 en escritura y accesos; `dir_log` no se pisa; el backup no incluye `dir_log` sin la clave de Dirección.
- Portal del médico: aislamiento correcto (no ve otro médico, ni stock ni compras), solo escribe su ficha con campos saneados, no pisa registros, regenerar el código corta la sesión y el código viejo. `/m/_blob` exige que el adjunto sea de su ficha y tiene `CSP: sandbox`.
- Concurrencia en servidor: `update` simultáneos a campos distintos no se pierden (30/30).
- Cola sin conexión: lo cargado sin wifi queda en el celular ("Sin conexión · 1 sin enviar") y se envía **una sola vez** al volver.
- Cálculos: stock, costo sin IVA de la última compra, canasto compartido, módulo oftalmología, IVA parcial de plástica, tiempo excedido por hora o fracción, salto de módulo y saldo del médico dan los valores esperados.
- Los 3 flujos E2E completos pasan sin errores de JavaScript.

## 7. Recomendaciones (en orden)

1. **Esta semana:** corregir TST-04 (SVG, 1–2 h) y TST-12 (fecha, 2–3 h); agregar la batería al repo con el workflow de `pruebas/ci/pruebas.yml` y protección de rama (TST-01).
2. **Antes de agregar validación en el servidor (TST-02):** corregir la cola (TST-06 y TST-05). Si no, cada rechazo nuevo del servidor descartará registros buenos o trabará celulares.
3. **Este mes:** TST-02 etapa 1 (usuario + PIN, `por` y `ts` del servidor, matriz de roles), TST-03, TST-11, TST-14.
4. **Refactor de testabilidad (TST-16):** sacar las funciones de cálculo a `calc.js` usando las unitarias actuales como red.
5. Ampliar la batería hasta la meta de la sección 2: faltan E2E de OC → recepción → factura → pago, caja/arqueo, liquidación semanal con PDF, portal médico por la interfaz, importaciones, Dirección.
6. Cada error corregido: sacar el `todo` de su prueba en el mismo PR.

## Puntaje propuesto para la dimensión "Testing y calidad automatizada"

**18 / 100.**

- 0 pruebas y 0 CI en el repo antes de esta auditoría: el proceso de calidad depende de pruebas manuales (−).
- A favor: el código del servidor es chico y determinista, y la batería mostró que la mayoría de las funciones de negocio dan lo esperado (53 pruebas en verde, incluidos los 3 flujos críticos), además de que se puede probar sin tocar código (+).
- En contra: 2 P0 y 4 P1 detectables con pruebas simples, permisos solo visuales y lógica no testeable en Node sin refactor (−).
- Si se adopta la batería en CI con protección de rama, el puntaje subiría a ~45 sin tocar la app; con TST-16 y la meta de la sección 2, a ~70.

## Pedidos de revisión cruzada

| Hallazgo | Para | Por qué |
|---|---|---|
| TST-04 (SVG / XSS) | Seguridad | Confirmar alcance (escritura con la sesión robada, otros tipos peligrosos) y revisar blobs existentes en producción por `ctype` |
| TST-02, TST-03, TST-14 | Seguridad · Arquitectura | Diseño de identidad por usuaria y rate limit detrás del proxy de Render (no verificado contra Render por regla) |
| TST-11 | Seguridad · Legal/datos de salud | Exposición de pacientes entre médicos |
| TST-12 | UX · Arquitectura (ARQ-03) | Validación de fechas en todos los formularios e importaciones; aislar errores de render |
| TST-05, TST-06 | Integridad de datos (DAT-04, DAT-09) · Integraciones (INT-04) | Mismo origen; acordar una sola solución para la cola |
| TST-07, TST-08 | Integridad de datos (DAT-12) · Arquitectura (ARQ-12) | Operación `append` / numeración en el servidor |
| TST-15, TST-13 | Financiero / Rentabilidad | Impacto en liquidación de plástica y en montos copiados de PDF |
| TST-16 | Arquitectura (ARQ-07) | Alcance del refactor `calc.js` |
