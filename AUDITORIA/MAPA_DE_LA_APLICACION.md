# Mapa de la aplicación · Farmacia de Quirófano (segunda auditoría)

Agente 3 · Arquitecto de software · 2026-12-14 · Repo `/home/user/farmacia-quirofano`, rama `claude/auditoria-2` (igual a `main` con los PR 41 a 53, último commit de código `0b425e4`).
Mapa anterior: `AUDITORIA/anterior-2026-12-12/MAPA_DE_LA_APLICACION.md` (commit `297cc43`).

> Convención: **[E]** = verificado **ejecutando** (servidor local en `127.0.0.1:4103`, base `a2_arq`, datos sintéticos; la salida está en `AUDITORIA/evidencias/arquitectura/`). **[C]** = verificado **leyendo el código**, con archivo y línea. **[I]** = inferido (no lo ejecuté de punta a punta).

## Resumen para directores

- La aplicación sigue siendo **una sola página web** (`public/app.html`, ahora 469 KB) que corre en el celular o la PC. **Las cuentas del negocio** (stock, módulos, liquidación a médicos, caja, tablero de Dirección) **se siguen haciendo dentro de cada celular**.
- El **servidor** creció de 488 a 822 líneas y ahora hace cosas que antes no hacía: conoce a cada persona (usuario y clave propios), filtra lo que cada perfil recibe, frena lo que cada perfil puede guardar en los registros de plata, numera las órdenes de compra, avisa si dos personas cambian lo mismo, manda mails con registro, envía facturas de compra a Xubio y lee la agenda de Treelan.
- Todo se sigue guardando en **una sola tabla** como fichas de **36 tipos** distintos (antes 31). Los vínculos entre fichas siguen siendo por número interno o **por el nombre escrito** (médico, proveedor, empleado).
- Hay **6 perfiles** y **22 permisos**. La tabla de permisos está escrita **dos veces** (en la página y en el servidor); hoy coinciden [E]. El servidor aplica 9 de los 22; los otros 13 (cirugías, stock, compras, libro) siguen siendo solo de pantalla [E].
- **Importante**: mientras la **clave común** del equipo siga encendida (es como viene), el servidor no restringe nada a quien entra con ella [E].
- **Nuevo y terminado**: usuarios y claves, permisos de plata en el servidor, pruebas automáticas, copia local grande (IndexedDB), cierre de semanas y meses, padrón de proveedores, notas de crédito, facturas en dólares, cheques por acreditar, envío de facturas de compra a Xubio, lectura de Treelan. **Pendiente**: facturación electrónica de ventas (ARCA), alta de productos desde la app, decisiones de directores (IVA de plástica, reparto de aportes, precio del módulo de oftalmología).

---

## 1. Tecnologías y dependencias

| Pieza | Versión | Para qué | Fuente |
|---|---|---|---|
| Node.js | `>=20` pedido en `package.json`; 22 en CI | Servidor HTTP propio, sin framework (`http.createServer`) | `package.json`, `server.js:814` [C] |
| `pg` | `^8.13.1` | Conexión a Postgres. Pool de 5 conexiones con tiempos máximos (10 s para conectar, 60 s por consulta) | `server.js:35-47` [C] |
| `@anthropic-ai/sdk` | `^1.20.0` | Lectura de facturas con IA (opcional, `ANTHROPIC_API_KEY`; modelo por defecto `claude-opus-5-5`, se cambia con `FACTURA_MODELO`) | `server.js:175-228` [C] |
| `jsqr` | `^1.4.0` | Lee el QR de ARCA de una factura; se sirve al navegador en `/jsqr.js` | `server.js:555` [C] |
| PostgreSQL | Render plan `0.1c-256mb`, **1 GB de disco** | Base de datos (incluye las fotos y PDF) | `render.yaml` [C] |
| Hosting | Render, plan `starter`, región Virginia, `healthCheckPath: /healthz` | Web + base | `render.yaml` [C] |
| Navegador | HTML + CSS + JavaScript "a mano", sin librerías ni compilación | Toda la lógica de negocio | `public/app.html` [C] |
| Playwright + Chromium | solo para pruebas (no es dependencia de la app) | Pruebas de navegador | `.github/workflows/pruebas.yml` [C] |
| SMTP (Gmail por defecto) | cliente propio sobre `tls` | Mail de liquidación | `server.js:263-294` [C] |
| Xubio API 1.1 | `fetch` nativo | Envío de facturas de compra | `xubio.js` [C] |
| Treelan | `http`/`https` nativos, lectura de HTML | Agenda de quirófanos (una vez por día) | `treelan.js` [C] |

Hay ahora: batería de pruebas (`pruebas/`, 135 casos `test(` en 17 archivos [C]) y CI en GitHub en cada PR y cada push a `main`. Sigue sin haber: framework, compilación, linter, tipado, migraciones versionadas, monitoreo, ambiente de ensayo (staging).

## 2. Estructura del repositorio

```
farmacia-quirofano/
├── server.js        822 líneas · 61 KB · login, sesiones, API, permisos, mail, IA de facturas, portal médico, backup JSON
├── permisos.js       63 líneas · tabla PERM del servidor + grupos de tipos con plata (lectura/escritura/anulación)
├── validar.js        46 líneas · reglas por tipo de registro (13 tipos); modo registrar o rechazar
├── xubio.js         128 líneas · envío de una factura de compra a Xubio
├── treelan.js       157 líneas · lectura diaria de la agenda de quirófanos + 2 tablas propias
├── package.json     3 dependencias; scripts start y test
├── render.yaml      web + Postgres + 9 variables
├── README.md
├── public/
│   ├── app.html   2.956 líneas · 469.018 bytes (146 KB con gzip) · TODA la app (CSS + HTML + JS + datos maestros)
│   ├── shim.js      209 líneas · capa de datos: sondeo cada 5 s, cola sin conexión, copia local en IndexedDB
│   ├── sw.js         31 líneas · service worker (abre la app sin wifi)
│   ├── login.html   pantalla de usuario y clave (se reusa para /medico)
│   └── icon.svg, raleway.woff2
├── pruebas/         unit (27), api (56), permisos (14), concurrencia (14), e2e (24) · run.sh · lib/h.js
├── scripts/backup-mac/   copia diaria con pg_dump a la computadora de Juan
├── .github/workflows/pruebas.yml
└── AUDITORIA/       informes (esta auditoría y la anterior)
```

Composición de `app.html` [C, medido con `awk`/`node`]:

| Bloque | Líneas |
|---|---|
| `<head>` | 1-5 |
| CSS | 6-172 |
| Esqueleto HTML | 173-183 |
| JavaScript | 184-2955 (2.770 líneas; 628 líneas de más de 200 caracteres; la más larga 20.017) |

Dentro del JavaScript: **365 funciones** (364 globales), **115 variables globales**, un objeto `A` con **148 acciones** (146 `data-a` distintos en botones), **60 vistas** (`v…`) y **23 hojas** (`sh…`) [E: `evidencias/arquitectura/duplicados.json`].

Zonas del JS (líneas) [C]:

| Líneas | Zona |
|---|---|
| 185-283 | Datos maestros escritos en el código: 361 productos (`PROD_RAW`), mínimos sugeridos (`MIN_SUG`), proveedores de siempre (`PROVS0`), módulos y precios (`MODS`), tarifario de plástica, `calcMod` |
| 284-345 | Utilidades (`esc`, `money`, `today`, `newId`, `pm`, `pq`), estado global `S`, `init`, `addDoc`, `updDoc` |
| 346-458 | Motor de cálculo: `cxSale`, `compute()`/`computeRaw()` (stock, costo con historia `prH`, lotes, controlados, mínimos, precios de módulos), faltantes automáticos, número de OC |
| 459-502 | Usuarios, roles y permisos (`USERS`, `PERM`, `can`, `NEED`), administración de usuarios |
| 503-560 | `changed()`, `render()`, pestañas |
| 561-1054 | Pantallas: Inicio, Cirugía, Stock, Compras (lista, órdenes, padrón y Xubio, facturas y notas de crédito), Más |
| 1055-1140 | Liquidación a médicos (`T_EXC`, salto de módulo), **cierre de semanas y meses** (`cierres`, `liqTot`, `ajustesPend`) |
| 1141-1375 | Cuenta de cada médico, cheques, alias de médicos, PDF de liquidación |
| 1376-1519 | Farmacia consumo y cobro, reportes, conteo, control de stock, mínimos, libro, kits |
| 1520-1651 | Hojas (ventanas inferiores) |
| 1652-2097 | Acciones (`A`): cirugía, ingresos, órdenes, facturas, pagos, cargos, cierres, importación de historial |
| 2098-2535 | Caja: salidas, entradas, pagar facturas, sueldos, cuentas y arqueos, conciliación, importar Excel/CSV |
| 2536-2955 | Dirección: datos, semáforo, equilibrio, aportes, costo por hora, simulador, tiempos, insumos |

## 3. Módulos y pantallas

Pestañas (`TABS`, `app.html:515`; regla `tabOk`, `:516`) [C]:

| Pestaña | Regla | jefa | circ | circ2 | adm | dir | dirv |
|---|---|---|---|---|---|---|---|
| Inicio | `can("stock")` | Sí | Sí | — | Sí | Sí | — |
| Cirugía | `can("cx")` | Sí | Sí | **Sí (única)** | — | Sí | — |
| Stock | `can("stock")` | Sí | Sí | — | Sí | Sí | — |
| Compras | `can("ped")` o `can("admin")` | Sí | Sí | — | Sí | Sí | — |
| Caja | `can("cajaver")` | — | — | — | Sí | Sí | **Sí (única)** |
| Más | `can("stock")` | Sí | Sí | — | Sí | Sí | — |

- **Compras** (`vPedidos`): Lista de faltantes, Órdenes, Facturas y pagos (con notas de crédito, facturas en dólares, botón "Enviar a Xubio").
- **Caja** (`vCaja` y `vCaja*`): Cargar salida, Cargar entrada, Pagar facturas, Importar Excel (solo `caja`); Sueldos, Movimientos del mes, Saldos y arqueo, Dólares, Impuestos, Por categoría, Gastos fijos; cheques por acreditar y conciliación de fin de mes.
- **Más** (`app.html:960`) [C]:

| Ítem | Condición | Quiénes |
|---|---|---|
| Conteo del día | `can("aj")` y `CONTEO_CIEGO` (sigue en `false`, `:1417`) | Nadie (apagado) |
| Control de stock | `control` o `verctrl` | jefa, adm, dir |
| Stock mínimo | `stock` | jefa, circ, adm, dir |
| Ingreso de mercadería | `ing` | jefa, circ, dir |
| Stock para el balance | `admin` | jefa, adm, dir |
| Movimientos, Vencimientos | siempre | todos los que ven Más |
| Liquidación a médicos (con **cerrar/reabrir** semana o mes) / Cuenta de cada médico | `fact` | jefa, adm, dir |
| Farmacia: consumo y cobro | `fact` y `precios` | jefa, adm, dir |
| Reportes | `rep` | jefa, adm, dir |
| Libro de psicotrópicos | `libro` | jefa, circ, dir |
| Kits | `cx` o `kits` | jefa, circ, dir |
| **Proveedores (padrón, nuevo)** | `admin` o `compra` | jefa, adm, dir |
| Usuarios y permisos | **`S.user==="Juan"`** o rol jefa | Paula y **solo el usuario llamado "Juan"** |
| Montos para revisar | `admin` | jefa, adm, dir |
| Dirección del quirófano | **`S.user==="Juan"`** + clave de Dirección | **solo el usuario llamado "Juan"** |

  Hay **21 controles por nombre** `S.user==="Juan"` en la página [C]. Un segundo usuario con perfil `dir` y otro nombre tiene los 22 permisos y el servidor le deja cambiar precios de módulos (HTTP 200), pero la pantalla **no** le muestra Dirección ni Usuarios [E: `dir2_y_cierre.txt`].
- **Dirección** (`vDir*`): Semáforo, Equilibrio, Módulos, Datos, Aportes, Costo por hora, Simulador, Tiempos, Insumos; lectura de Treelan.
- **Portal del médico** (`/medico`): la misma `app.html` con `window.FQ_MED`; muestra solo `vMedico()` (su cuenta y su ficha) [C `server.js:315`].
- **Ingreso**: `/login` con usuario y clave propios (cookie `fqu`, sesión de 60 días en tabla `sesiones`) o, si la clave común está encendida, clave del equipo (cookie `fq`, 180 días) y se elige el nombre de una lista [C `server.js:368-396`].

## 4. Roles y permisos

### 4.1 Tabla `PERM` (pantalla) contra `permisos.js` (servidor)

Comparadas ejecutando las dos tablas reales (`scripts/arquitectura/perm_compara.js`): **iguales para los 6 perfiles; 22 permisos definidos; 0 diferencias** [E: `perm_compara.txt`]. No hay nada que las mantenga iguales: son dos copias a mano (`app.html:466` y `permisos.js:8-15`; el propio archivo lo advierte en su línea 4).

| Permiso | circ | circ2 | adm | jefa | dirv | dir | ¿Lo usa el servidor? |
|---|---|---|---|---|---|---|---|
| `cx` Registrar cirugías y consumo | sí | sí | · | sí | · | sí | no |
| `farm` Entregar canastos y cerrar cirugías | sí | · | · | sí | · | sí | no |
| `stock` Ver stock y movimientos | sí | · | sí | sí | · | sí | no |
| `ing` Recibir mercadería | sí | · | · | sí | · | sí | no |
| `aj` Conteos, bajas y roturas | sí | · | · | sí | · | sí | no |
| `ped` Anotar faltantes | sí | · | · | sí | · | sí | solo para anular `ped`/`oc` |
| `armaoc` Armar órdenes | sí | · | · | · | · | sí | solo para anular `ped`/`oc` |
| `pedir` Marcar orden pedida | · | · | · | sí | · | sí | solo para anular `ped`/`oc` |
| `compra` Autorizar especiales, padrón | · | · | · | sí | · | sí | sí (padrón) |
| `admin` Facturas, pagos, proveedores | · | · | sí | sí | · | sí | sí |
| `fact` Ver lo que se factura al médico | · | · | sí | sí | · | sí | sí (lectura, mail) |
| `rep`, `kits`, `precios`, `libro`, `ctrl`, `control`, `verctrl`, `min` | varios | · | varios | sí | · | sí | **no** |
| `anultodo` Anular registros de otra persona | · | · | · | sí | · | sí | sí |
| `caja` Cargar caja | · | · | sí | · | · | sí | sí |
| `cajaver` Ver caja | · | · | sí | · | sí | sí | sí |

### 4.2 Qué aplica el servidor, por tipo de registro (con usuario personal)

Medido con un usuario real de cada perfil [E: `escritura_por_tipo.txt`]:

| Grupo (`permisos.js:21-29`) | Tipos | Lo reciben en `/api/docs` | Lo pueden guardar |
|---|---|---|---|
| caja | `egr, ingr, transf, arqueo, sueliq` | adm, dirv, dir | adm, dir |
| medicos | `mcargo, mcobro, mhist, mficha, mmail, cierre` | jefa, adm, dirv, dir | jefa, adm, dir |
| proveedores | `fac, pago, xubio` | jefa, adm, dirv, dir | jefa, adm, dir |
| precios | `modpr, ivapl, fuspr, saltomg` | todos | solo dir |
| vencidos | `vencd` | todos | jefa, adm, dir |
| padrón | `prov` | todos | jefa, adm, dir |
| unir médicos | `malias` | todos (no está en ningún grupo de lectura) [C] | solo con la clave de Dirección puesta (`server.js:442`); en la prueba dio 403 a los 6 perfiles sin esa clave [E] |
| **todo lo demás** | `cx, cxc, farm, compra, ing, aj, cnt, cod, iva, ctrl, libro, min, repo, ped, oc`, colección `kits` y **cualquier tipo inventado** | todos | **todos menos dirv** (incluida "Otra circulante") |

Además [C/E]: `dirv` no guarda nada (403); `set` sobre un registro existente da 409; una anulación no se quita; anular lo ajeno pide `anultodo` (con excepciones); el servidor pone `por` en los `set` (no en `create` ni `update`); con **clave común** ninguna de estas reglas rige (`permisos.js:36, 49, 58`).

### 4.3 Otras llaves

- **Clave de Dirección** (`DIR_PASSWORD`, cookie `fqd`): abre `dir_log`, códigos de médicos, Treelan, backup y, junto con rol `dir` o clave común, la administración de usuarios (`server.js:677`).
- **Código de médico** (tabla `medicos`, cookie `fqm`): solo `/medico` y `/m/…`.

## 5. Modelo de datos real

### 5.1 Tablas de Postgres [E: `information_schema` de la base recién creada por `migrate()`]

| Tabla | Columnas | Índices | Qué guarda |
|---|---|---|---|
| `docs` | `col` text, `id` text, `data` jsonb, `seq` bigint (`doc_seq`), `created_at`, `updated_at` | PK (`col`,`id`); `docs_seq (seq)` | **Todos** los datos de la app. `col` = `mov` (36 tipos) o `kits` |
| `doc_history` | `hid` bigserial, `col`, `id`, `op`, `body` jsonb, `at`, `usuario`, `ip`, `antes` jsonb | solo PK (`hid`) | Copia de cada escritura con el valor anterior; además seudo-colecciones `usuario`, `medico`, `validacion`, `rechazo`, `mail` |
| `usuarios` (nueva) | `nombre` PK, `rol`, `clave_hash` (scrypt), `activo`, `at` | PK | Personas con clave |
| `sesiones` (nueva) | `id` PK (hash del token), `nombre`, `vence`, `ip`, `at` | PK | Sesiones personales |
| `ajustes` (nueva) | `k` PK, `v` jsonb | PK | Hoy una sola clave: `clave_comun` |
| `dir_log` | `id` bigserial, `k`, `v` jsonb, `at` | PK | Valores de Dirección; vale el último por clave |
| `medicos` | `nombre` PK, `code_hash`, `at` | PK | Código de acceso de cada médico |
| `blobs` | `id` PK, `ctype`, `data` bytea, `created_at`, `dueno` | PK; `blobs_dueno_dia (dueno, created_at)` | Fotos y PDF, **dentro de la base** |
| `treelan_dia` (nueva) | `fecha` PK, `turnos` jsonb, `leido` | PK | Agenda de quirófanos por día |
| `treelan_lectura` (nueva) | `id`, `at`, `ok`, `dias`, `msg`, `origen` | PK | Bitácora de lecturas de Treelan |

Secuencias: `doc_seq`, `oc_seq` (número de orden de compra, nueva). **Claves foráneas: 0. Restricciones CHECK o UNIQUE de negocio: 0. Índices sobre el contenido de `data`: 0** [E]. Las tablas se crean y alteran al arrancar el servidor (`migrate()`, `server.js:52-94`), sin número de versión.

### 5.2 Tipos de registro de `mov` (36) y colección `kits`

"Crea" y "lee" salen de recorrer el código real (`scripts/arquitectura/tipos.js` → `evidencias/arquitectura/tipos.txt`) [E para la lista; C para los campos]. Todos llevan `por` y `ts` (hora del celular) puestos en `addDoc` (`app.html:337`); anular = agregar `anul:{por,ts,motivo}`.

| `t` | Qué es | Campos principales | Lo crea | Lo lee / usa |
|---|---|---|---|---|
| `cx` | Cirugía | `fecha, qx, esp, mod, modP, ivaPl, cirujano, proc, pac, equipo y matrículas, hIni, hFin, items:[[prod,cant,costo,nuevo,sobrante]], ent, dev, estado, inc, exc, fac, salto, cc, cobra, cierre, corr` | `A.cxsave` (permiso de pantalla `cx`/`farm`) | 29 funciones: stock, liquidación, cuenta, control, reportes, Dirección, portal |
| `cxc` | Canasto compartido | `fecha, esp, nota, estado, ent, dev` | `A.cxsave` (`farm`) | stock, control, libro |
| `ing` | Ingreso de mercadería | `prov, remito, prod, cant, lote, venc, precio, iva, est, oc` | `A.ingsave`, `A.ocrec` (`ing`) | stock, costo con historia, lotes, recepción |
| `aj` | Ajuste de stock | `prod, delta, tipo, motivo` | `A.ajsave`, `A.cntaj` | stock, reportes |
| `cnt` | Conteo del día | `prod, cont, sis, fecha` | `A.cntsave` (función apagada) | control |
| `cod` | Código de barras | `prod, cod` | `A.codsave` | lector |
| `iva` | IVA de un producto | `prod, v` | ficha del producto | costos |
| `ctrl` | Producto controlado | `prod, v` | ficha del producto (`ctrl`) | libro |
| `libro` | Marca "pasado al libro" | `prod, hasta` | `A.libromark` | libro |
| `min` | Mínimos aprobados | `mins:{prod:valor}, motivo` | `A.minok/minauto/minall` | estado de stock, faltantes |
| `repo` | Precio de reposición | `prod, precio, antes, fecha` | `A.reposave` | stock para el balance |
| `ped` | Faltante | `prod, cant, prov, especial, estado, auto, motivo, vio` | `A.pedadd`, `A.pedsug`, **automático** (`autoFalt`, con `create`) | armado de OC |
| `oc` | Orden de compra | `nro` (**lo pone el servidor**, `oc_seq`), `prov, especial, lines:[[prod,cant,costo]], paso, pedida, aut` | `A.ocnew` (`armaoc`) | recepción, facturas |
| `prov` (nuevo) | Proveedor del padrón | `nombre, cuit, alias[]` (otros nombres) | `A.provsave` (`admin`/`compra`); el servidor exige `admin` o `compra` | `provsL()`, `provPorCuit()`, pantalla Xubio, facturas |
| `fac` | Factura o **nota de crédito** de proveedor | `prov, nro, fecha, total, usd, tc, oc, foto, fotoTipo, leida, imp{cuit, letra, tipo, netos, IVA, percepciones, vencimiento}` | `A.facsave` (`admin`) | saldo con proveedores, `ncAplicadas`, Caja, Xubio |
| `pago` | Pago a proveedor | `fac, prov, monto, fecha, medio, datos del cheque, grp` | `A.pagosave`, `A.cajapf` | saldo de la factura, Caja |
| `xubio` (nuevo) | Constancia de envío a Xubio | `fac, prov, nro, tx, provNuevo, total, por, ts` | **solo el servidor** (`server.js:586`) | `xbDe`, Movimientos |
| `egr` | Salida de caja | `fecha, monto, usd, tc, aquien, concepto, cat, medio, cheque, fact, fijo, foto, sue{…}` | `A.cajaegr`, `A.suesave`, importación (`caja`) | Caja, sueldos, dólares, impuestos |
| `ingr` | Entrada de caja | `de, concepto, fecha, medio, fact, monto/usd/tc` | `A.cajaing`, importación | Caja |
| `transf` | Pase entre cuentas | `de, a, monto, montoA, tc, fecha, nota` | `A.transf` | saldos |
| `arqueo` | Arqueo o saldo inicial | `cta, mon, fecha, contado, esperado, dif, ini, nota` | `A.arqueo` | saldos |
| `sueliq` | Planilla de sueldos importada | `periodo, persona, neto, sobre, total, det, archivo, hoja` | `A.liqok` | Sueldos |
| `mcargo` | Cargo a un médico | `med, tipo, fecha, pac, monto, nota, origen` | `A.ctacargo`, `A.histimp` | cuenta del médico, portal |
| `mcobro` | Pago de un médico | `med, fecha, monto, usd, tc, medio, cheque, fact, pac, nota` | `A.ctapago`, `A.cajaing`, importación | cuenta, Caja, portal |
| `mhist` | Cirugía histórica importada | `med, fecha, pac, proc, esp, qx, hIni, hFin, mod, ext, ins, nota, cobra` | `A.histimp` (solo "Juan") | cuenta, portal |
| `mficha` | Dato de la ficha del médico | `med, campo, v, blob, venc` | `A.fichasave` o el propio médico (`/m/api/write`) | mail de liquidación (servidor), avisos |
| `malias` | Unir dos nombres de médico | `de, a, motivo` | `A.aliasok` (pide clave de Dirección en el servidor) | cuentas; el servidor lo usa en `/m/api/docs` |
| `mmail` | Constancia de mail enviado | `med, sem, to, saldo` | `A.semmail` | cuenta |
| `cierre` (nuevo) | **Cierre de una semana o mes de liquidación** | `tipo` (`sem`/`mes`), `per` (lunes o `AAAA-MM`), `tot:{médico: total}`, `c:{idCirugía: total}`, `n`, `aj:{…}` (ajustes absorbidos), `fecha` | `A.liqcerrar` (`app.html:1974`, permiso de pantalla `admin`); el servidor exige `admin` o `caja` y **no revisa el contenido** [E] | **una sola función**, `cierres()` (`:1097`), de la que cuelgan `cierreDe`, `ajustesPend`, la pantalla Liquidación. Reabrir = anular el cierre |
| `modpr` | Precio vigente de un módulo | `esp, mod, precio, antes, motivo` | `A.modprsave` (servidor: solo rol dir) | precio de cirugías nuevas |
| `ivapl`, `fuspr`, `saltomg` | % de IVA en plástica, precio Fusavi, margen de salto de módulo | `pct` / `precio` / `mg`, `antes`, `motivo` | Dirección (servidor: solo rol dir) | liquidación |
| `vencd` | Días para "saldo vencido" | `dias, antes` | `A.vencdsave` | cuentas |
| `farm`, `compra` | **No son tipos reales**: el recorrido automático los detecta en textos; ningún código los crea ni los lee | — | — | — |
| (col `kits`) | Kit de insumos | `nombre, esp, items:[[prod,cant]], reemplaza, anul` | `A.kitsave` | formulario de cirugía |

Datos que **no** están en la base sino escritos en el código [C]: catálogo de 361 productos con costo y stock inicial (`app.html:185`), proveedores de siempre (`:187`), módulos y precios (`:216`, repetidos para Dirección en `D_PM`, `:2543`), tiempo excedido `T_EXC=350000` (`:1056`), margen de salto (`:1062`), cuentas de caja `CTAS` (`:2246`), datos históricos de Treelan (`:2540-2542`), 7 usuarios iniciales (`app.html:460` y `server.js:49`).

### 5.3 Relaciones (sin claves foráneas)

| Relación | Cómo se vincula | Garantía |
|---|---|---|
| `cx.items`, `ing.prod`, `aj.prod`, `ped.prod`, `oc.lines` → producto | **número de fila** del catálogo escrito en el código | ninguna |
| `cx.cc` → `cxc`; `ped.oc`, `ing.oc`, `fac.oc` → `oc`; `pago.fac` → `fac`; `xubio.fac` → `fac`; `cierre.c{id}` → `cx` | **id interno** | ninguna en la base (el servidor acepta huérfanos; ver DAT2-08) |
| Médico: `cx.cirujano`, `cx.cobra`, `mcargo.med`, `mcobro.med`, `mhist.med`, `mficha.med`, `cierre.tot{nombre}`, tabla `medicos` | **nombre escrito**, unido por `malias` | ninguna |
| Proveedor: `oc.prov`, `ing.prov`, `fac.prov`, `pago.prov` | **nombre escrito**; el padrón `prov` suma CUIT y otros nombres, pero las fichas siguen guardando el nombre | ninguna |
| Empleado: `egr.aquien`, `sueliq.persona` | **nombre normalizado** | ninguna |
| Usuario: `por`, `anul.por`; tabla `usuarios`/`sesiones` | **nombre** | `sesiones.nombre` sin FK |
| Cuenta de caja: `arqueo.cta`, `transf.de/a`, medio de pago | clave de `CTAS` en el código | ninguna |
| Archivo: `fac.foto`, `egr.foto`, `mficha.blob` → `blobs.id` | id de 32 hex | ninguna |
| Lote → paciente | **no existe**: el lote está solo en `ing` | — |

## 6. Endpoints del servidor

Método, ruta y código HTTP real por tipo de sesión [E: `scripts/arquitectura/endpoints.js` → `endpoints.txt`; 35 rutas × 11 sesiones]. "Dirección" = además la cookie `fqd`.

| Método y ruta | Autenticación | Permiso que aplica el servidor | Línea |
|---|---|---|---|
| GET `/healthz` | pública | — (consulta la base, 5 s máximo) | 357 |
| GET `/raleway.woff2`, `/sw.js`, `/manifest.webmanifest`, `/icon.svg` | pública | — | 362-366 |
| GET/POST `/login` | pública (10 intentos/15 min por IP; 20 por usuario) | — | 368-396 |
| GET `/salir` | — | borra sesión personal y cookies | 401 |
| GET `/` , `/shim.js`, `/jsqr.js` | sesión (`fqu` o `fq`) | — | 412, 413, 555 |
| GET `/api/docs?since=N&pv=…` | sesión | con usuario personal **filtra por perfil** (`permisos.ocultos`); de a 5.000 | 416-429 |
| POST `/api/write` | sesión | `dirv` 403; grupos de plata por perfil; `malias` pide Dirección; `set` existente 409; anulación; `prev` 409; validación; número de OC | 432-515 |
| POST `/api/rechazo` | sesión | ninguno (cualquiera anota en el historial) | 518 |
| GET `/api/mail/estado` | sesión | ninguno | 529 |
| POST `/api/mail/liq` | sesión | con usuario: `fact` o `admin` (403 a circ, circ2, dirv [E]); 60/15 min | 530-552 |
| GET `/api/factura/estado` | sesión | ninguno | 559 |
| POST `/api/factura/leer` | sesión | **ninguno** (cualquier perfil; 40/15 min) | 560-569 |
| GET `/api/xubio/estado` | sesión | ninguno | 573 |
| POST `/api/xubio/factura` | sesión | **ninguno**: responde igual a `dirv`, `circ2` y `circ` [E: `xubio_permisos.txt`] | 574-593 |
| POST `/api/blob` | sesión | ninguno por perfil; solo fotos y PDF (SVG 415); cuota diaria | 595-603 |
| GET `/_blob/:id` | sesión | ninguno por perfil | 604-610 |
| POST `/api/dir/login` | sesión + `DIR_PASSWORD` | cualquier perfil que sepa la clave | 613 |
| GET `/api/dir` | sesión (datos solo con `fqd`) | — | 622 |
| POST `/api/dir/write`, GET `/api/dir/medicos`, POST `/api/dir/medico`, GET `/api/dir/treelan`, POST `/api/dir/treelan/leer` | sesión + `fqd` | solo la clave de Dirección (un `circ2` con la clave entra [E]) | 629-675 |
| GET `/api/dir/usuarios`, POST `/api/dir/usuario` | sesión + `fqd` | además rol `dir` o clave común | 677-714 |
| POST `/api/dir/salir` | sesión | — | 715 |
| GET `/api/backup` | sesión + `fqd` | solo la clave de Dirección; exporta `docs` y `dir_log` (no usuarios, historial, archivos ni Treelan) | 720-727 |
| GET/POST `/medico`, GET `/m/salir`, `/m/shim.js` | pública / código / `fqm` | — | 733-747 |
| GET `/m/api/docs` | `fqm` | solo sus `cx`, `mcargo`, `mcobro`, `mficha`, `mhist` y `malias` hacia él | 750-764 |
| POST `/m/api/write` | `fqm` | solo `set` de `mficha` propia, sin pisar | 766-793 |
| POST `/m/api/blob`, GET `/m/_blob/:id` | `fqm` | solo archivos de su ficha; cuota 20/día | 794-811 |

Ninguna respuesta va comprimida y la página se sirve con `Cache-Control: no-store` [E: `curl` con `Accept-Encoding: gzip` devuelve 469.051 bytes sin `Content-Encoding`]. La API no lleva número de versión y el celular no informa qué versión de la página tiene [E: `version_cliente.txt`].

## 7. Variables de entorno [C: `grep process.env`]

| Variable | Obligatoria | Para qué | ¿Está en `render.yaml`? |
|---|---|---|---|
| `DATABASE_URL` | sí | Postgres | sí |
| `APP_PASSWORD` | sí (el servidor no arranca sin ella) | Clave común del equipo | sí |
| `SESSION_SECRET` | recomendada (si falta se deriva de la clave común) | Firma de cookies | sí (generada) |
| `DIR_PASSWORD` | no (sin ella Dirección queda apagada) | Clave de Dirección | sí |
| `SMTP_USER`, `SMTP_PASS` | no | Mail de liquidación | sí |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_NAME` | no | Opciones de mail | no |
| `ANTHROPIC_API_KEY` | no | Lectura de facturas con IA | sí |
| `FACTURA_MODELO` | no | Modelo de IA | no |
| `TREELAN_USER`, `TREELAN_PASS` (alias `TREELAN_USUARIO`, `TREELAN_PASSWORD`, `TREELAN_CLAVE`), `TREELAN_URL` | no | Agenda de Treelan | usuario y clave sí |
| `XUBIO_CLIENT_ID`, `XUBIO_CLIENT_SECRET` | no (sin ellas el botón responde 422) | Envío a Xubio | **no** |
| `XUBIO_URL`, `XUBIO_DEPOSITO`, `XUBIO_PROVINCIA`, `XUBIO_PRODUCTO_21/105/27/EXENTO`, `XUBIO_PERCEPCION_IVA/IIBB` | no | Códigos de la cuenta de Xubio | **no** |
| `VALIDACION` | no (`registrar` por defecto; `rechazar`) | Modo de `validar.js` | **no** |
| `CUOTA_ARCHIVOS`, `CUOTA_MB` | no (150 archivos / 300 MB por persona y día) | Cuota de archivos | no |
| `RENDER`, `TRUST_PROXY` | automática / no | Cookie `Secure`, HSTS, IP real | — |
| `PORT` | automática | Puerto | — |

## 8. Flujos principales (sin cambios de forma respecto del mapa anterior, salvo lo marcado)

```mermaid
flowchart TD
  subgraph Celular["Celular o PC (app.html + shim.js)"]
    UI[Pantallas y botones] --> CALC[compute: stock, costos, liquidación, caja]
    CALC --> UI
    UI -->|addDoc / updDoc| COLA[Cola de envío en localStorage]
    COPIA[(Copia local IndexedDB: TODOS los registros que su perfil puede ver)] --> CALC
  end
  COLA -->|POST /api/write con prev| SRV
  SRV -->|GET /api/docs cada 5 s| COPIA
  subgraph Servidor["server.js"]
    SRV[Sesión → perfil] --> PERMS[permisos.js: grupos de plata]
    PERMS --> VAL[validar.js: 13 tipos, modo registrar]
    VAL --> OCN[Número de OC, candado, 409]
  end
  OCN --> DB[(Postgres: docs jsonb + doc_history)]
  SRV -.-> X[Xubio] & M[SMTP] & T[Treelan] & IA[Claude]
```

- **Compra**: faltante (manual o automático con `create`) → OC (número del servidor) → recepción (`ing`) → factura o nota de crédito (`fac`, pesos o dólares) → pago (`pago`, con cheque) → **botón Enviar a Xubio** (nuevo).
- **Cirugía**: canasto → consumo → cierre con devolución → descuenta stock en cada celular.
- **Cobro a médicos**: `cx` + `mhist` + `mcargo` − `mcobro` → cuenta semanal → PDF armado en el celular → mail → **cierre de semana o mes** (nuevo): el celular calcula el total por médico y lo guarda en `t:"cierre"`; si después el cálculo da distinto (por un cambio de datos **o de código**), aparece un "ajuste" en la siguiente liquidación abierta [E: `nav_regla.txt`].
- **Caja**: salidas, entradas, pases, arqueos, cheques por acreditar, conciliación; saldos calculados en el celular.
- **Dirección**: valores en `dir_log` + cirugías de la app + agenda de Treelan leída por el servidor.

## 9. Funcionalidades terminadas y pendientes

| Área | Estado | Evidencia |
|---|---|---|
| Cirugía, canastos, cierre con devolución | Terminado | pruebas E2E del repo; `A.cxsave` |
| Stock, lotes, vencimientos, mínimos, faltantes automáticos | Terminado (calculado en el celular) | `computeRaw` |
| Costo de insumos con historia (`costoAl`, `prH`) | Terminado (PR 50) | `app.html:386-389` |
| Compras: lista, OC con número del servidor, recepción | Terminado | [E] `nav_provde.txt` (OC-0006 la numeró el servidor) |
| Facturas de proveedores, **notas de crédito, facturas en dólares** | Terminado (PR 42, 50) | `A.facsave` `:2050` |
| **Padrón de proveedores con CUIT** | Terminado a medias: existe, pero las fichas siguen guardando el nombre | `:866-872` |
| **Enviar factura de compra a Xubio** | Terminado en código; sin permiso por perfil; requiere claves de Xubio | `xubio.js`, [E] `xubio_permisos.txt` |
| Caja, **cheques por acreditar, cotización obligatoria, conciliación** | Terminado (PR 51) | `vCaja*` |
| Cuenta de médicos, PDF, mail con registro | Terminado | `server.js:530-552` |
| **Cierre de semanas y meses de liquidación** | Terminado en la página; el servidor no calcula ni valida el cierre | [E] `dir2_y_cierre.txt` |
| **Usuarios y claves, sesiones, perfil de solo lectura** | Terminado; la clave común sigue encendida por defecto | `server.js:146-171` |
| **Permisos en el servidor** | Parcial: registros de plata sí; cirugías, stock, compras y libro no | [E] `escritura_por_tipo.txt` |
| **Validación por tipo** | Parcial: 13 de 36 tipos, modo "registrar" por defecto | `validar.js` |
| **Pruebas automáticas y CI** | Terminado (primera versión) | `pruebas/`, workflow |
| **Lectura de la agenda de Treelan** | Terminado (solo lectura, una vez por día) | `treelan.js` |
| Portal del médico | Terminado; sigue recibiendo la app entera | `server.js:315` |
| Dirección | Terminado; valores por defecto en el código | `dDef`, `:2546` |
| Conteo ciego del día | Apagado | `:1417` |
| Módulos "Cirugía menor" e "Implante capilar" | Pendiente (insumos incluidos sin relevar) [I] | `MODS` |
| Alta de productos nuevos desde la app | **No existe**: el catálogo está en el código | `:185` |
| Facturación electrónica de ventas (ARCA, CAE) | **Pendiente total** | sin código |
| Staging, migraciones versionadas, versión del cliente, monitoreo y alertas | **No existen** | — |
| Decisiones de directores (IVA de plástica, renglón de IVA y Devoto, "lo más barato primero", reparto de aportes, precio del módulo de oftalmología) | Pendiente de decisión, no de código | brief |

## 10. Qué cambió respecto del mapa del 2026-12-12

| Tema | Antes | Ahora |
|---|---|---|
| `app.html` | 430.919 bytes, 2.731 líneas, 330 funciones, ≥141 acciones | 469.018 bytes, 2.956 líneas, 365 funciones, 148 acciones |
| `server.js` | 488 líneas, 1 archivo | 822 líneas + `permisos.js`, `validar.js`, `xubio.js`, `treelan.js` |
| Tipos de registro | 31 | 36 (nuevos: `cierre`, `prov`, `xubio`; ahora contados `arqueo`, `transf`, `sueliq`, etc.) |
| Tablas | 5 | 10 (+ `usuarios`, `sesiones`, `ajustes`, `treelan_dia`, `treelan_lectura`); `doc_history` suma `usuario`, `ip`, `antes`; `blobs` suma `dueno` |
| Identidad | lista de 7 nombres sin clave | usuario y clave propios; la lista sin clave sigue mientras la clave común esté encendida |
| Permisos | solo en pantalla | en pantalla **y** en el servidor para los registros de plata (dos copias de `PERM`) |
| Escritura | `set`/`update`, gana el último | + `create`, `prev` con 409, `set` existente 409, candado global, validación |
| Número de OC | lo calculaba el celular | secuencia `oc_seq` del servidor |
| Copia local | `localStorage` (~5 MB) | IndexedDB; probado con 30.058 registros (6,8 MB) [E] |
| Función `provDe` duplicada | la sugerencia de proveedor no funcionaba | corregido: una sola `provDe`, la otra es `provPorCuit` [E] |
| Integraciones | mail, IA | + Xubio (compras), Treelan (lectura) |
| Pruebas | 0 | 135 casos + CI |
| Endpoints | 23 | 35 (nuevos: `/api/rechazo`, `/api/xubio/*`, `/api/dir/usuario(s)`, `/api/dir/treelan*`) |
| Backup | JSON para cualquier sesión | JSON solo con clave de Dirección; `scripts/backup-mac` con `pg_dump` |
| Sin cambios | — | toda la lógica en el navegador; todo `mov` viaja al celular; datos maestros en el código; sin compresión; portal médico con la app entera; sin staging |
