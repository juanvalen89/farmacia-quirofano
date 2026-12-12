# Mapa de la aplicación · Farmacia de Quirófano (Clínica del Golf)

Agente 3 · Arquitectura · Auditoría integral 2026-12-12 · Repo `/home/user/farmacia-quirofano`, rama `main`, commit `297cc43`.

> Convención: **[C]** = comprobado ejecutando o leyendo código con cita exacta. **[I]** = inferido leyendo el código (no lo ejecuté de punta a punta). Todos los datos de ejemplo son sintéticos.

## Resumen para directores

- La aplicación es **una sola página web** (`public/app.html`, 430 KB) que se abre en el celular o la PC. **Todas las reglas del negocio** (stock, módulos, cobro a médicos, caja, permisos) **corren dentro del celular**, no en el servidor.
- El **servidor** (`server.js`, 488 líneas) hace poco: pide la clave común, guarda y devuelve "fichas" (registros JSON) en una base Postgres, guarda fotos, manda un mail y lee facturas con IA si está configurada.
- Todo lo que se carga (cirugías, ingresos, órdenes, facturas, pagos, caja, cuentas de médicos) va a **una misma tabla** como registros de **31 tipos** distintos, diferenciados por una etiqueta (`t`). Los vínculos entre registros (qué factura paga un pago, de qué médico es un cargo) se hacen por número interno o **por el nombre escrito**.
- Hay **7 usuarios fijos** que se eligen de una lista **sin clave**; lo que cada uno puede hacer lo decide la propia página (función `can()`), no el servidor.
- Los médicos tienen un **portal propio** (`/medico`) con código personal, y Juan una **sección Dirección** con clave aparte.
- **Terminado**: farmacia (cirugías, stock, compras, facturas de proveedores), caja, cuentas de médicos con PDF y mail, Dirección. **Pendiente**: facturación electrónica (Xubio/ARCA, sin una sola línea de código), integración con Treelan (hoy son números copiados a mano), claves por persona.

---

## 1. Tecnologías y dependencias

| Pieza | Versión | Para qué | Fuente |
|---|---|---|---|
| Node.js | `>=20` pedido; 22.23.5 en el entorno de auditoría | Servidor HTTP propio, sin framework (`http.createServer`) | `package.json`, `server.js:478` [C] |
| `pg` | `^8.13.1` declarado, 8.23.1 instalado | Conexión a Postgres (pool de 5) | `package.json`, `server.js:25-30` [C] |
| `@anthropic-ai/sdk` | `^1.20.0` (1.20.0) | Lectura de facturas con IA (opcional, `ANTHROPIC_API_KEY`) | `server.js:104-156` [C] |
| `jsqr` | `^1.4.0` (1.4.0) | Lee el QR de AFIP/ARCA de una factura sin IA (se sirve al navegador en `/jsqr.js`) | `server.js:315` [C] |
| PostgreSQL | Render plan `0.1c-256mb`, 1 GB de disco | Base de datos | `render.yaml` [C] |
| Hosting | Render, plan `starter`, región Virginia, deploy automático | Web + base | `render.yaml` [C] |
| Navegador | HTML + CSS + JavaScript "a mano", sin librerías ni compilación | Toda la lógica | `public/app.html` [C] |
| Tipografía | Raleway (woff2, 48 KB, SIL OFL) | Marca | `public/raleway.woff2` |

No hay: framework, compilación (build), tests automáticos, linter, tipado, migraciones versionadas, monitoreo. [C] (`ls test tests` → no existen; `package.json` solo tiene `start`).

## 2. Estructura de archivos

```
farmacia-quirofano/
├── server.js            488 líneas · 33.514 bytes · servidor, login, API, mail, IA de facturas, portal médico
├── package.json         3 dependencias, script "start"
├── render.yaml          infraestructura en Render (web + Postgres + variables)
├── README.md            38 líneas
└── public/
    ├── app.html         2.731 líneas · 430.919 bytes · TODA la app (CSS + HTML + JS + datos maestros)
    ├── shim.js          130 líneas · capa de datos: lee cada 5 s, cola sin conexión en localStorage
    ├── sw.js            31 líneas · service worker (abre la app sin wifi)
    ├── login.html       pantalla de clave (también se reusa para /medico)
    ├── icon.svg, raleway.woff2
```

Composición de `app.html` (medido con `awk`) [C]:

| Bloque | Líneas | Tamaño aprox. |
|---|---|---|
| `<head>` | 1-5 | 0,8 KB |
| CSS | 6-172 | 16 KB |
| Esqueleto HTML | 173-183 | 2,5 KB |
| JavaScript | 184-2730 (2.549 líneas) | 411 KB |
| …de eso, datos maestros embebidos (productos, mínimos, listas de precios, datos de Dirección) | 185-187, 197, 245-247, 2344-2352 | ≈ 29 KB |

Dentro del JavaScript hay **330 funciones globales** y **un objeto `A` con al menos 141 acciones** (un botón con `data-a="x"` llama a `A.x`), definido en `app.html:1580` y ampliado en 2045, 2222 y 2690. Hay **136 acciones distintas** referenciadas desde botones. [C]

Mapa del JS por zonas (líneas aproximadas) [C]:

| Líneas | Zona |
|---|---|
| 185-274 | Datos maestros: 361 productos (`PROD_RAW`, id, rubro, nombre, costo, stock inicial al 26/11, consumo diario), mínimos sugeridos, proveedores, módulos y precios (`MODS`), tarifario de plástica, `calcMod` (qué entra en el módulo y qué se cobra aparte) |
| 275-320 | Utilidades (`esc`, `money`, `today`, `newId`), estado global `S`, formulario de cirugía |
| 322-346 | Conexión con datos: `init`, `addDoc`, `updDoc` |
| 348-447 | Motor de cálculo: `compute()` (stock, costo vigente, lotes, controlados, mínimos, precios de módulos), faltantes automáticos, numeración de OC |
| 449-473 | Usuarios, roles y permisos (`USERS`, `PERM`, `can`, `NEED`) |
| 475-514 | `render()` y pestañas |
| 515-1270 | Pantallas: Inicio, Cirugía, Stock, Compras (lista, órdenes, facturas), Más (ingreso, movimientos, liquidación, cuenta de médicos, PDF), portal médico |
| 1270-1416 | Farmacia: consumo y cobro, reportes, conteo, control de stock, mínimos, libro de controlados, kits |
| 1417-1578 | Hojas (ventanas inferiores) de producto, cirugía, canasto, OC, factura, usuario |
| 1580-1907 | Acciones (`A`): guardar cirugía, ingresos, órdenes, pagos, cargos, importación de historial, códigos de médicos |
| 1908-2337 | Caja: salidas, entradas, pagar facturas, sueldos, adelantos, cuentas y arqueos, importar Excel/CSV, comprobantes |
| 2338-2713 | Dirección: break-even, semáforo, aportes, costo por hora, simulador, tiempos, insumos |

## 3. Pantallas y quién ve cada una

Pestañas inferiores (`TABS`, `app.html:487`; regla `tabOk`, `app.html:488`) [C]:

| Pestaña | Regla | Paula (jefa) | Johana / Brenda (circ) | Otra circulante (circ2) | Agustina (adm) | Juan (dir) | Directores (dirv) |
|---|---|---|---|---|---|---|---|
| Inicio | `can("stock")` | Sí | Sí | — | Sí | Sí | — |
| Cirugía | `can("cx")` | Sí | Sí | **Sí (única)** | — | Sí | — |
| Stock | `can("stock")` | Sí | Sí | — | Sí | Sí | — |
| Compras | `can("ped")` o `can("admin")` | Sí | Sí | — | Sí | Sí | — |
| Caja | `can("cajaver")` | — | — | — | Sí | Sí | **Sí (única)** |
| Más | `can("stock")` | Sí | Sí | — | Sí | Sí | — |

Subpantallas de **Compras** (`vPedidos`, `app.html:775`): Lista de faltantes (`ped`), Órdenes, Facturas y pagos (`admin`).
Subpantallas de **Caja** (`vCaja`, `app.html:1927`): Cargar salida, Cargar entrada, Pagar facturas, Importar Excel (solo `caja`); Sueldos y aguinaldos, Movimientos del mes, Saldos y arqueo, Por categoría, Gastos fijos (todos los que ven Caja).

Ítems de **Más** (lista y filtro en `app.html:893`; despacho en `vMas`, `app.html:892`) [C]:

| Ítem | Condición | Quiénes lo ven |
|---|---|---|
| Conteo del día | `can("aj")` y `CONTEO_CIEGO` (hoy `false`) | **Nadie** (apagado) |
| Control de stock | `control` o `verctrl` | Paula, Agustina, Juan |
| Stock mínimo | `stock` | Paula, Johana, Brenda, Agustina, Juan |
| Ingreso de mercadería | `ing` | Paula, Johana, Brenda, Juan |
| Stock para el balance | `admin` | Paula, Agustina, Juan |
| Movimientos | siempre | todos los que ven Más |
| Liquidación a médicos / Cuenta de cada médico | `fact` | Paula, Agustina, Juan |
| Farmacia: consumo y cobro | `fact` y `precios` | Paula, Agustina, Juan |
| Reportes | `rep` | Paula, Agustina, Juan |
| Vencimientos | siempre | todos los que ven Más |
| Libro de psicotrópicos | `libro` | Paula, Johana, Brenda, Juan |
| Kits | `cx` o `kits` | Paula, Johana, Brenda, Juan |
| Usuarios y permisos | `S.user==="Juan"` o rol jefa | Paula, Juan |
| Montos para revisar | `admin` | Paula, Agustina, Juan |
| Dirección del quirófano | `S.user==="Juan"` + clave `DIR_PASSWORD` en el servidor | Juan |

Portal del médico (`/medico`): la misma `app.html` con `window.FQ_MED`; `render()` muestra solo `vMedico()` (`app.html:493`, `1270`): su cuenta semanal, detalle de medicación, ficha (matrícula, título, seguro). [C]

## 4. Roles y permisos (matriz usuario × acción)

Generada ejecutando las constantes reales `USERS`, `PERM_TXT` y `PERM` (`app.html:450-456`) con `node /home/user/audit/work/arquitectura/perm.js` [C]:

| Permiso | Paula (jefa) | Johana (circ) | Brenda (circ) | Otra circulante (circ2) | Agustina Piccoli (adm) | Juan (dir) | Directores (solo ver) (dirv) |
|---|---|---|---|---|---|---|---|
| `cx` Registrar cirugías y consumo | Sí | Sí | Sí | Sí | — | Sí | — |
| `farm` Entregar canastos y cerrar cirugías con la devolución | Sí | Sí | Sí | — | — | Sí | — |
| `stock` Ver stock, vencimientos y movimientos | Sí | Sí | Sí | — | Sí | Sí | — |
| `ing` Recibir mercadería e ingresarla al stock | Sí | Sí | Sí | — | — | Sí | — |
| `aj` Conteos, bajas y roturas | Sí | Sí | Sí | — | — | Sí | — |
| `ped` Anotar faltantes en la lista | Sí | Sí | Sí | — | — | Sí | — |
| `armaoc` Armar órdenes de compra | — | Sí | Sí | — | — | Sí | — |
| `pedir` Llamar al proveedor y marcar la orden como pedida | Sí | — | — | — | — | Sí | — |
| `compra` Autorizar insumos especiales y anular cualquier orden | Sí | — | — | — | — | Sí | — |
| `admin` Facturas, pagos y saldo con proveedores | Sí | — | — | — | Sí | Sí | — |
| `fact` Ver lo que se factura al médico | Sí | — | — | — | Sí | Sí | — |
| `rep` Reportes de costos | Sí | — | — | — | Sí | Sí | — |
| `kits` Crear y quitar kits | Sí | Sí | Sí | — | — | Sí | — |
| `precios` Ver precios de costo | Sí | Sí | Sí | — | Sí | Sí | — |
| `libro` Libro de psicotrópicos y estupefacientes | Sí | Sí | Sí | — | — | Sí | — |
| `ctrl` Marcar qué productos son controlados | Sí | — | — | — | — | Sí | — |
| `control` Revisar diferencias de conteo y control de stock | Sí | — | — | — | — | Sí | — |
| `verctrl` Ver control de stock y diferencias al cerrar cirugías | Sí | — | — | — | Sí | Sí | — |
| `min` Aprobar y cambiar el stock mínimo | Sí | — | — | — | — | Sí | — |
| `anultodo` Anular registros de otra persona | Sí | — | — | — | — | Sí | — |
| `caja` Cargar la plata que entra y sale, con comprobante | — | — | — | — | Sí | Sí | — |
| `cajaver` Ver la plata que entra y sale | — | — | — | — | Sí | Sí | Sí |

Además hay **8 controles por nombre** (`S.user==="Juan"`: Dirección, códigos de médicos, importar historial, unir cuentas) y 2 por rol jefa (`app.html:893`). Uso de `can()` en el código: 142 llamadas con permiso literal sobre 22 permisos (la más usada `admin`, 25 veces). El despachador de clics bloquea 45 acciones según `NEED` (`app.html:463`, `2307`). [C]

**Importante**: todo esto es solo de pantalla. El servidor **no sabe qué usuario está usando la app**: cualquiera con la clave común puede leer todos los datos y escribir cualquier registro (ver AUDITORIA_ARQUITECTURA.md, ARQ-02). [C]

Fuera de la app: portal médico (código personal → solo sus registros, solo escribe su ficha) y Dirección (`DIR_PASSWORD` → tabla `dir_log`, códigos de médicos, backup con datos de dirección). [C]

## 5. Tablas SQL (`server.js:32-52`) [C]

| Tabla | Columnas | Qué guarda |
|---|---|---|
| `docs` | `col` text, `id` text, `data` jsonb, `seq` bigint (secuencia `doc_seq`), `created_at`, `updated_at`; PK (`col`,`id`); índice en `seq` | **Todos** los datos de la app. `col` es `mov` (31 tipos de registro) o `kits` |
| `doc_history` | `hid`, `col`, `id`, `op`, `body` jsonb, `at` | Copia de cada escritura (set/update) y altas/bajas de acceso de médicos |
| `dir_log` | `id`, `k` text, `v` jsonb, `at` | Valores de Dirección como pares clave-valor; vale el último por clave |
| `medicos` | `nombre` PK, `code_hash`, `at` | Huella del código de acceso de cada médico |
| `blobs` | `id` (32 hex), `ctype`, `data` bytea, `created_at` | Fotos y PDF (comprobantes, facturas, ficha del médico) |

No hay columnas por concepto de negocio, ni claves foráneas, ni restricciones de valores, ni índices sobre `data`. [C]

## 6. Endpoints del servidor

| Método y ruta | Acceso requerido | Qué hace | Línea |
|---|---|---|---|
| GET `/healthz` | público | `{ok:true}` | 225 |
| GET `/raleway.woff2`, `/sw.js`, `/manifest.webmanifest`, `/icon.svg` | público | estáticos | 227-231 |
| GET/POST `/login` | público (10 intentos/15 min por IP) | clave común `APP_PASSWORD` → cookie `fq` 180 días | 233-245 |
| GET `/` | cookie `fq` | `app.html` con `shim.js` | 255 |
| GET `/shim.js` | `fq` | capa de datos | 256 |
| GET `/salir` | `fq` | borra cookie | 257 |
| GET `/api/docs?since=N` | `fq` | **todos** los registros con `seq > N`, de a 5.000 | 260-265 |
| POST `/api/write` | `fq` | lote de `set`/`update` sobre `mov` o `kits`, en transacción; valida solo forma del id y que `data` sea objeto | 268-292 |
| GET `/api/mail/estado` | `fq` | ¿hay SMTP? | 296 |
| POST `/api/mail/liq` | `fq` (60/15 min por IP) | manda PDF de liquidación al mail de la ficha del médico | 297-312 |
| GET `/jsqr.js` | `fq` | lector de QR | 315 |
| GET `/api/factura/estado` | `fq` | ¿hay IA? | 319 |
| POST `/api/factura/leer` | `fq` (40/15 min por IP) | imagen/PDF → datos de la factura con Claude; no guarda | 320-329 |
| POST `/api/blob` | `fq` | sube imagen o PDF (≤ 8 MB) | 331-338 |
| GET `/_blob/:id` | `fq` | descarga foto/PDF | 339-345 |
| POST `/api/dir/login` | `fq` + `DIR_PASSWORD` | cookie `fqd` | 348-356 |
| GET `/api/dir` | `fq` (+`fqd` para datos) | historial `dir_log` | 357-362 |
| POST `/api/dir/write` | `fq` + `fqd` | agrega renglones a `dir_log` | 364-378 |
| GET `/api/dir/medicos` | `fq` + `fqd` | médicos con acceso | 380-384 |
| POST `/api/dir/medico` | `fq` + `fqd` | genera o quita código de un médico | 385-399 |
| POST `/api/dir/salir` | `fq` | borra `fqd` | 400-402 |
| GET `/api/backup` | `fq` (`dir_log` solo con `fqd`) | todo en un JSON | 405-410 |
| GET/POST `/medico` | público / código | login del médico (cookie `fqm`) o la app en modo médico | 416-428 |
| GET `/m/salir`, `/m/shim.js` | `fqm` | salir / capa de datos | 429-431 |
| GET `/m/api/docs` | `fqm` | solo `cx` donde es cirujano o "cobra", y sus `mcargo`, `mcobro`, `mficha`, `mhist`, `malias` | 434-445 |
| POST `/m/api/write` | `fqm` | solo `set` de `mficha` propia, sin pisar | 447-458 |
| POST `/m/api/blob`, GET `/m/_blob/:id` | `fqm` | sube y ve solo blobs de su ficha | 459-473 |

## 7. Modelo de datos (registros `data.t`)

Todos los registros llevan `por` (nombre elegido en la app) y `ts` (fecha-hora ISO UTC del celular), agregados en `addDoc` (`app.html:336`). Anular = agregar `anul:{por,ts,motivo}` con `update`; nada se borra. Conteos de creación y lectura medidos con `grep -oE 't:"x"'` y `'\.t==="x"'` [C]. Columnas "crea / lee" según permisos del botón que lo genera [I donde se indica].

### 7.1 Colección `mov` (31 tipos) y `kits`

| `t` | Qué es | Campos principales | Quién lo crea | Quién lo lee / usa |
|---|---|---|---|---|
| `cx` | Cirugía (hoja de consumo) | `fecha, qx, esp, mod, modP, ivaPl, cirujano, proc, pac, cirMat, ayud(+Mat), anest(+Mat), instr(+Mat), circ, hIni, hFin, anestTipo, items:[[prodId,cant,costo,nuevo,sobrante]], ent:[[prodId,cant]], dev, estado (entregada/consumo/cerrada), inc, exc, fac, rev, salto, facS, cc, cobra, cons, cierre, corr` | `cx` (consumo) y `farm` (entregar canasto / cerrar) | stock (`compute`), liquidación, cuenta del médico, control, reportes, Dirección, portal médico |
| `cxc` | Canasto compartido para varias cirugías | `fecha, esp, nota, estado, ent, dev` | `farm` | stock, control; las `cx` hijas lo referencian con `cc` |
| `ing` | Ingreso de mercadería | `prov, remito, prod, cant, lote, venc, precio, oc, fecha` | `ing` | stock, costo vigente (`pr`), lotes y vencimientos, recepción de OC, control de factura |
| `aj` | Ajuste de stock (conteo, rotura, baja) | `prod, delta, tipo, motivo` | `aj` / `control` | stock, control |
| `cnt` | Conteo del día (ciego) | `prod, cont, sis, fecha, res` | `aj` (función apagada) | control |
| `ped` | Faltante en la lista de compras | `prod, cant, prov, especial, estado (pendiente/pedido/duplicado), oc, auto, motivo, vio, camb` | `ped`, o **automático** por bajo mínimo (`por:"Automático"`) | armado de OC |
| `oc` | Orden de compra | `nro (OC-0001), prov, especial, lines:[[prodId,cant,costo]], paso, pedida, aut, renum` | `armaoc`; `pedir` la marca; `compra` autoriza | recepción, control de factura |
| `fac` | Factura de proveedor | `prov, nro, fecha, total, oc, foto, fotoTipo, leida, imp{cuit, netos, IVA, percepciones…}` | `admin` | pagos, saldo con proveedores, Caja |
| `pago` | Pago a proveedor | `fac, prov, monto, fecha, medio, cheque…, grp` | `admin` (Compras) o `caja` (Pagar facturas) | factura (saldo), Caja, saldos de cuentas |
| `egr` | Salida de caja | `fecha, monto, usd, tc, aquien, concepto, cat, medio, cta, fact (A/B), fijo, finFijo, foto, sue{tipo,periodo,cuotas,descAdel}` | `caja` | Caja, gastos fijos, sueldos y adelantos, saldos |
| `ingr` | Entrada de caja (no médicos) | `de, concepto, fecha, medio, fact, monto/usd, cta, foto` | `caja` | Caja, saldos |
| `transf` | Pase entre cuentas | `de, a, monto, montoA, tc, fecha, nota` | `caja` | saldos de cuentas |
| `arqueo` | Arqueo / saldo inicial de una cuenta | `cta, mon, fecha, contado, esperado, dif, ini, nota` | `caja` | saldos |
| `sueliq` | Liquidación de sueldo importada | `periodo, persona, neto, sobre, total, det, archivo, hoja` | `caja` (importa Excel) | Sueldos |
| `mcargo` | Cargo a un médico (ECG, cafetería, medicación, saldo anterior, otro) | `med, tipo, fecha, pac, monto, nota, det, rec, parte, origen` | `fact`/`caja` [I]; importación de historial (Juan) | cuenta del médico, portal |
| `mcobro` | Pago de un médico | `med, fecha, monto, usd, tc, medio, fact, pac, nota, origen, foto` | `caja` o desde la cuenta del médico | cuenta del médico, Caja, saldos, portal |
| `mhist` | Cirugía histórica importada (antes de la app) | `med, fecha, pac, proc, esp, qx, hIni, hFin, mod, ext, ins, nota, origen, cobra` | Juan (importar historial JSON, `app.html:1747`) | cuenta del médico, portal |
| `mficha` | Dato de la ficha del médico (mail, matrícula, seguro…) | `med, campo, v, blob, venc` | equipo o el propio médico (`/m/api/write`) | mail de liquidación (servidor), avisos de seguro |
| `malias` | Unir dos nombres del mismo médico | `de, a, motivo` | Juan | cuentas, portal (el servidor lo usa en `/m/api/docs`) |
| `mmail` | Constancia de mail enviado | `med, sem, to, saldo` | quien aprieta "PDF y mail" | cuenta del médico |
| `min` | Stock mínimo aprobado | `mins:{prodId:valor}, motivo` | `min` | estado de stock, faltantes automáticos |
| `repo` | Precio de reposición | `prod, precio, antes, fecha` | `admin` | Stock para el balance |
| `modpr` | Valor vigente de un módulo | `esp, mod, precio, antes, motivo` | Juan/`fact` [I] | precio de cirugías nuevas |
| `ivapl` | % del IVA que se cobra en plástica | `pct, antes, motivo` | Juan [I] | precio de módulo de plástica |
| `iva` | IVA de un producto | `prod, v` | `admin` | costos con IVA |
| `vencd` | Días para considerar vencido un saldo | `dias, antes` | Juan/`fact` [I] | saldos vencidos |
| `saltomg` | Margen para pasar de módulo por tiempo | `mg, antes` | Juan [I] | liquidación de plástica |
| `fuspr` | Precio de Fusavi | `precio, antes, motivo` | Juan/`fact` [I] | cargos de medicación |
| `libro` | Marca de "pasado al libro" de controlados | `prod, hasta` | `libro` | libro |
| `ctrl` | Producto controlado (E/P) | `prod, v` | `ctrl` | libro, obligación de paciente |
| `cod` | Código de barras de un producto | `prod, cod` | `ing` | lector de códigos |
| (col `kits`) | Kit de insumos por especialidad | `nombre, esp, items:[[prodId,cant]], reemplaza, anul` | `kits` | formulario de cirugía |

Datos que **no** están en la base sino escritos en el código: catálogo de 361 productos con costo y stock inicial al 26/11 (`app.html:185`), 10 proveedores (`187`), módulos y precios (`216-226`, repetidos en Dirección `2350`), lista de precios de plástica (`245-247`), tiempo excedido `T_EXC=350000`, cuentas de caja (`CTAS`), datos de Treelan para Dirección (`2347-2349`). [C]

### 7.2 Relaciones implícitas (sin claves foráneas)

```mermaid
erDiagram
  PRODUCTO_en_codigo ||--o{ CX_items : "prodId (número de fila de PROD_RAW)"
  PRODUCTO_en_codigo ||--o{ ING : prod
  PRODUCTO_en_codigo ||--o{ AJ : prod
  PRODUCTO_en_codigo ||--o{ PED : prod
  PRODUCTO_en_codigo ||--o{ OC_lines : prodId
  CXC ||--o{ CX : "cc = id del canasto"
  PED }o--|| OC : "oc = id de la orden"
  OC ||--o{ ING : "oc = id de la orden"
  OC ||--o{ FAC : "oc = id de la orden"
  FAC ||--o{ PAGO : "fac = id de la factura"
  MEDICO_por_nombre ||--o{ CX : "cirujano / cobra (texto)"
  MEDICO_por_nombre ||--o{ MCARGO : "med (texto)"
  MEDICO_por_nombre ||--o{ MCOBRO : "med (texto)"
  MEDICO_por_nombre ||--o{ MFICHA : "med (texto)"
  MEDICO_por_nombre ||--o{ MALIAS : "de / a (texto)"
  MEDICO_por_nombre ||--|| medicos_SQL : "nombre (texto)"
  PERSONA_por_nombre ||--o{ EGR : "aquien (texto normalizado)"
  PERSONA_por_nombre ||--o{ SUELIQ : "persona (texto)"
  CUENTA_en_codigo ||--o{ ARQUEO : cta
  CUENTA_en_codigo ||--o{ TRANSF : "de / a"
  BLOB ||--o{ FAC : foto
  BLOB ||--o{ EGR : foto
  BLOB ||--o{ MFICHA : blob
```

- **Cirugía → productos → lotes**: `cx.items` guarda `[prodId, cantidad, costo del momento, …]`. El lote **no** se guarda en la cirugía; los lotes existen solo en `ing` (`lote`, `venc`) y `compute()` los asocia al producto (`C.lots`), no a cada consumo. Trazabilidad lote→paciente: **no existe** [C, `app.html:380`].
- **OC → ingreso → factura → pago**: `ped.oc`, `ing.oc`, `fac.oc` y `pago.fac` guardan el `id` interno; el estado de la OC ("Recibida parcial/completa") se **calcula** sumando ingresos (`ocEstado`, `app.html:742`); el control de factura compara `fac.total` con lo recibido valorizado (`facControl`, `770`).
- **Médico**: se identifica **por el nombre escrito** en `cx.cirujano`; `malias` une variantes ("Dr. X" / "Dr X"). El portal y el servidor dependen de que el nombre sea idéntico (README).
- **Personal**: sueldos y adelantos se agrupan por `norm(aquien)` (texto sin tildes ni mayúsculas) (`adelDe`, `app.html:2005`).

## 8. Flujos principales

### 8.1 Compra (faltante → OC → recepción → factura → pago)

```mermaid
flowchart TD
  A[Producto baja del mínimo<br/>compute] -->|automático| P[ped pendiente<br/>por: Automático]
  U[Circulante anota faltante] --> P
  P --> R[Johana/Brenda revisan por proveedor<br/>armaoc]
  R --> OC[oc paso armada<br/>nro = mayor + 1 en el celular]
  OC -->|especial| AU[Paula/Juan autorizan<br/>compra]
  OC --> PD[Paula llama y marca pedida<br/>pedir]
  AU --> PD
  PD --> RC[Llega mercadería: Recibir<br/>ing con oc, lote, venc, precio]
  RC -->|suma stock y fija costo| ST[(Stock calculado<br/>en cada celular)]
  RC --> FA[Agustina carga factura fac<br/>foto, QR o IA]
  FA --> CTL{Total vs recibido<br/>facControl}
  FA --> PG[pago por factura<br/>Compras o Caja]
  PG --> CJ[Caja y saldo de cuenta]
```

### 8.2 Cirugía (canasto → consumo → cierre)

```mermaid
flowchart TD
  S1[Elegir especialidad, módulo, cirujano, paciente, kit] --> D{¿Farmacia entrega canasto?}
  D -->|No: carga directa cx| C1[cx con items<br/>calcMod: incluido / excedente / a cobrar]
  D -->|Sí: farm| E[cx estado entregada<br/>ent = lo entregado]
  D -->|Canasto para varias| CC[cxc entregada]
  CC --> H[cada cirugía: cx con cc]
  E --> CO[Circulante carga lo usado<br/>estado consumo]
  CO --> CI[Farmacia cierra con devolución<br/>estado cerrada, dev]
  H --> CCC[Cierre del canasto<br/>diferencia = Falta en control]
  C1 --> STK[(compute: descuenta stock)]
  CI --> STK
  CCC --> STK
  CI --> LQ[Liquidación y cuenta del médico<br/>módulo + tiempo excedido + medicación fuera]
  C1 --> LQ
```

### 8.3 Caja

```mermaid
flowchart LR
  AG[Agustina: caja] --> EG[egr salida<br/>categoría, medio, cuenta, foto, fijo]
  AG --> IN[ingr entrada]
  AG --> MC[mcobro pago de médico]
  AG --> PF[Pagar facturas → pago]
  AG --> TR[transf pase entre cuentas]
  AG --> AQ[arqueo / saldo inicial]
  AG --> SU[sueliq importado de Excel<br/>+ egr Sueldos/Adelantos]
  EG & IN & MC & PF & TR --> SAL[(Saldo por cuenta = último arqueo + movimientos<br/>ctaSaldo, calculado en el celular)]
  AQ --> SAL
  SAL --> V[Juan y Directores ven<br/>cajaver]
```

### 8.4 Cobro a médicos

```mermaid
flowchart TD
  CX[cx cerradas o directas<br/>+ mhist importadas] --> LQ[liqCx: módulo vigente, tiempo excedido,<br/>salto de módulo, medicación fuera]
  MCA[mcargo: ECG, cafetería, medicación, saldo anterior] --> CTA
  LQ --> CTA[Cuenta del médico por semana<br/>ctaLineas, saldo acumulado]
  MCO[mcobro: pagos del médico] --> CTA
  AL[malias une nombres] --> CTA
  CTA --> PDF[PDF semanal en el celular]
  PDF --> ML[POST /api/mail/liq<br/>al mail de la ficha mficha]
  ML --> MM[mmail constancia]
  CTA --> PO[Portal /medico<br/>el médico ve su cuenta]
  PO --> FI[El médico carga su ficha<br/>mficha + blob]
```

### 8.5 Dirección

```mermaid
flowchart TD
  J[Juan elige su usuario] --> K[Más › Dirección<br/>pide DIR_PASSWORD]
  K -->|POST /api/dir/login| CK[cookie fqd]
  CK --> LG[GET /api/dir: dir_log completo]
  LG --> CFG[Valores = último por clave<br/>o valor por defecto del código dDef]
  CX[(cx de la app)] --> CALC
  CFG --> CALC[Semáforo, equilibrio, aportes, costo por hora,<br/>simulador, tiempos, insumos]
  CALC --> W[Cambios → POST /api/dir/write<br/>nuevo renglón, nunca pisa]
  K --> MED[Códigos de médicos<br/>/api/dir/medico]
```

## 9. Funcionalidades terminadas y pendientes

| Área | Estado | Evidencia |
|---|---|---|
| Cirugía, canasto, canasto compartido, cierre con devolución | Terminado | `A.cxsave` (`app.html:1641-1665`), `cxSale`, `cxDif` |
| Stock, lotes, vencimientos, mínimos, faltantes automáticos | Terminado (calculado en el celular) | `compute`, `autoFalt` |
| Conteo ciego del día | **Apagado** (`CONTEO_CIEGO=false`) | `app.html` const |
| Compras: lista, OC, autorización, recepción | Terminado | `vPedidos`, `ocEstado` |
| Facturas de proveedores con foto, QR AFIP y lectura IA | Terminado; IA opcional (requiere `ANTHROPIC_API_KEY`) | `server.js:319-329`, commit `f268a47` |
| Caja, cuentas, arqueos, sueldos, adelantos, importación Excel/CSV | Terminado (PR #36) | `app.html:1908-2337` |
| Cuenta corriente de médicos, liquidación semanal, PDF | Terminado | `ctaLineas`, `semPdf` |
| Mail de liquidación | Terminado en código; funciona solo con `SMTP_USER`/`SMTP_PASS` (estado en producción no verificado) | `server.js:171-203`, `296-312` |
| Portal del médico | Terminado | `server.js:416-474` |
| Dirección (break-even, simulador) | Terminado; muchos valores por defecto escritos en el código | `dDef`, `app.html:2353` |
| Módulos "Cirugía menor" e "Implante capilar" | **Pendiente**: insumos incluidos sin relevar (`incPend:1`), no calcula excedente | `app.html:224-226` |
| Precio de cobro de insumos en plástica | **Provisorio** ("a revisar con los directores") | `app.html:244-251` |
| Facturación electrónica / Xubio | **Pendiente total**: 0 menciones de "xubio" en el repo; no hay emisión de comprobantes ni CAE | `grep -ic xubio` = 0 |
| Integración con Treelan | **Pendiente**: solo números copiados a mano en constantes (`D_TREELAN`, `D_EST`) y un campo manual de agenda | `app.html:2347-2359` |
| Claves por persona | **Pendiente**: "Por ahora no pide clave; la clave se agrega antes de usarlo en serio" | `app.html:465, 469` |
| Alta de productos o proveedores nuevos desde la app | **No existe** [I]: el catálogo está en el código; no hay tipo de registro de producto | `app.html:185-187, 272-273` |
| Backup | JSON manual (`/api/backup`); backup diario a la Mac en **PR #38 abierto** (no mergeado) | `server.js:405`, PR #38 |
