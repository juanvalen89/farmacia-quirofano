// Servidor de la Farmacia de Quirófano.
// Sirve la aplicación (public/app.html) y guarda los datos en una base Postgres compartida,
// para que todas las usuarias vean lo mismo. Entrada con una clave común (APP_PASSWORD).
// Los registros nunca se borran: solo se agregan o se marcan (por ejemplo, anulados).
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const tls = require("tls");
const { Pool } = require("pg");
const Anthropic = require("@anthropic-ai/sdk");
const treelanMod = require("./treelan");
const xubio = require("./xubio");
const PERMS = require("./permisos");
const VAL = require("./validar");
// Las escrituras toman este candado para que los números de secuencia se confirmen en orden y ningún celular se saltee
// un registro que se guardó un instante después (E1-6, INT-01).
const LOCK_ESCRITURA = 7311;
const META = new Set(["ts", "por", "renum", "at"]);   // campos que cualquiera actualiza: no cuentan como conflicto
// Número de orden de compra (E1-7): lo da el servidor, nunca se repite.
async function sigOc(client) { const r = await client.query("SELECT nextval('oc_seq') AS n"); return "OC-" + String(r.rows[0].n).padStart(4, "0"); }

const PORT = process.env.PORT || 3000;
const PASSWORD = process.env.APP_PASSWORD || "";
// Clave aparte para la sección Dirección (break-even). Sin esta variable, la sección queda apagada.
const DIR_PASSWORD = process.env.DIR_PASSWORD || "";
const SECRET = process.env.SESSION_SECRET || crypto.createHash("sha256").update("fq:" + PASSWORD).digest("hex");
const DAYS = 180; // la sesión dura 6 meses en cada celular
const COLS = new Set(["mov", "kits"]);

if (!process.env.DATABASE_URL) { console.error("Falta la variable DATABASE_URL"); process.exit(1); }
if (!PASSWORD) { console.error("Falta la variable APP_PASSWORD"); process.exit(1); }

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Render por red interna (host sin puntos, ej. dpg-xxxx-a) o local: sin SSL. Host externo: con SSL.
  ssl: /^(localhost|127\.0\.0\.1|[^.]+)$/.test(new URL(process.env.DATABASE_URL).hostname) ? false : { rejectUnauthorized: false },
  max: 5,
  // Auditoría 2026-12-12 (RND-04/05): si la base no responde, cortar en vez de quedar colgado para siempre.
  connectionTimeoutMillis: 10000,
  query_timeout: 60000,
  statement_timeout: 60000,
  idleTimeoutMillis: 30000,
});
// Una conexión inactiva que la base corta no debe tirar abajo todo el servidor.
pool.on("error", e => console.error("base: conexión inactiva perdida:", e.message));

const USUARIOS_INICIALES = [["Paula", "jefa"], ["Johana", "circ"], ["Brenda", "circ"], ["Otra circulante", "circ2"], ["Silvana García", "circ2"], ["Mariela Klug", "circ2"], ["María Turienzo", "circ2"], ["Agustina Piccoli", "adm"], ["Juan", "dir"], ["Directores (solo ver)", "dirv"]];
const ROLES = new Set(["jefa", "circ", "circ2", "adm", "dir", "dirv"]);
// Clave inicial común (pedido de Juan, 2026-12-17): circulantes, farmacia, administración y jefa de quirófano entran la primera vez con
// Golf2026 y la app las obliga a poner una propia antes de hacer cualquier cosa. Nunca se muestra en la pantalla de entrada.
const CLAVE_INICIAL = "Golf2026", ROLES_CLAVE_INICIAL = ["circ", "circ2", "adm", "jefa"];
let TL; // lectura de la agenda de Treelan (se arma cuando está la base)
async function migrate() {
  await pool.query(`
    CREATE SEQUENCE IF NOT EXISTS doc_seq;
    CREATE SEQUENCE IF NOT EXISTS oc_seq;
    CREATE TABLE IF NOT EXISTS docs (
      col text NOT NULL, id text NOT NULL, data jsonb NOT NULL,
      seq bigint NOT NULL DEFAULT nextval('doc_seq'),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (col, id));
    CREATE INDEX IF NOT EXISTS docs_seq ON docs (seq);
    CREATE TABLE IF NOT EXISTS doc_history (
      hid bigserial PRIMARY KEY, col text NOT NULL, id text NOT NULL, op text NOT NULL,
      body jsonb NOT NULL, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS dir_log (
      id bigserial PRIMARY KEY, k text NOT NULL, v jsonb, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS medicos (
      nombre text PRIMARY KEY, code_hash text NOT NULL, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS blobs (
      id text PRIMARY KEY, ctype text NOT NULL, data bytea NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now());
    -- Usuario y clave por persona (pedido de Juan, 2026-12-12). La clave se guarda solo como huella (scrypt).
    CREATE TABLE IF NOT EXISTS usuarios (
      nombre text PRIMARY KEY, rol text NOT NULL, clave_hash text, activo boolean NOT NULL DEFAULT true,
      at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS sesiones (
      id text PRIMARY KEY, nombre text NOT NULL, vence timestamptz NOT NULL, ip text,
      at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS ajustes (k text PRIMARY KEY, v jsonb NOT NULL);
    ALTER TABLE doc_history ADD COLUMN IF NOT EXISTS usuario text;
    -- Clave puesta por la persona (pedido de Juan, 2026-12-16): false = la clave la generó Juan y la app pide cambiarla.
    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS clave_propia boolean NOT NULL DEFAULT false;
    -- Historial confiable (E1-3): IP de quien escribe y cómo estaba el registro antes del cambio.
    ALTER TABLE doc_history ADD COLUMN IF NOT EXISTS ip text;
    ALTER TABLE doc_history ADD COLUMN IF NOT EXISTS antes jsonb;
    ALTER TABLE blobs ADD COLUMN IF NOT EXISTS dueno text;
    CREATE INDEX IF NOT EXISTS blobs_dueno_dia ON blobs (dueno, created_at);
    -- Auditoría de uso (pedido de Juan, 2026-12-16): un renglón por persona y por minuto con la app abierta en pantalla.
    -- comun = entró con la clave del equipo y el nombre es el que eligió de la lista (no está verificado).
    CREATE TABLE IF NOT EXISTS uso (nombre text NOT NULL, min timestamptz NOT NULL, comun boolean NOT NULL DEFAULT false, PRIMARY KEY (nombre, min));
    CREATE INDEX IF NOT EXISTS uso_min ON uso (min);
    CREATE INDEX IF NOT EXISTS doc_history_at ON doc_history (at);
  `);
  // Los usuarios que ya existían en la app (y las circulantes con usuario propio, pedido de Juan 2026-12-16), sin clave todavía: Juan les genera una desde Más > Usuarios y permisos.
  for (const [n, r] of USUARIOS_INICIALES) await pool.query("INSERT INTO usuarios (nombre, rol) VALUES ($1,$2) ON CONFLICT DO NOTHING", [n, r]);
  // El contador de órdenes arranca después del número más alto que ya existe.
  const mx = (await pool.query("SELECT COALESCE(MAX((substring(data->>'nro' from '(\\d+)\\s*$'))::int),0) AS m FROM docs WHERE col='mov' AND data->>'t'='oc'")).rows[0].m;
  const cur = (await pool.query("SELECT last_value, is_called FROM oc_seq")).rows[0];
  const usado = cur.is_called ? Number(cur.last_value) : Number(cur.last_value) - 1;
  if (mx > usado) await pool.query("SELECT setval('oc_seq', $1, true)", [mx]);
  // Una sola vez por tanda: a quien de esos perfiles todavía no puso su clave propia se le pone Golf2026 (queda en el historial).
  // 2026-12-17: primero circulantes y administración; después Juan sumó a Paula (jefa).
  for (const [k, roles] of [["clave_inicial_2026", ["circ", "circ2", "adm"]], ["clave_inicial_2026_jefa", ["jefa"]]]) {
    if ((await pool.query("SELECT 1 FROM ajustes WHERE k = $1", [k])).rows.length) continue;
    const r = await pool.query("UPDATE usuarios SET clave_hash = $1, clave_propia = false WHERE rol = ANY($2) AND activo AND NOT clave_propia RETURNING nombre",
      [hashClave(normCode(CLAVE_INICIAL)), roles]);
    for (const u of r.rows) await pool.query("INSERT INTO doc_history (col, id, op, body, usuario) VALUES ('usuario', $1, 'clave-inicial', '{}', 'sistema')", [u.nombre]);
    await pool.query("INSERT INTO ajustes (k, v) VALUES ($1, $2) ON CONFLICT DO NOTHING", [k, JSON.stringify({ at: new Date().toISOString(), usuarios: r.rows.map(u => u.nombre) })]);
    console.log("Clave inicial puesta a:", r.rows.map(u => u.nombre).join(", ") || "nadie");
  }
}

const sha = v => crypto.createHash("sha256").update(v).digest("hex");
/* ---------- sesión con cookie firmada ---------- */
function sign(v) { return crypto.createHmac("sha256", SECRET).update(v).digest("hex"); }
// name "fq" = entrada a la app; "fqd" = sección Dirección (firma distinta, depende de DIR_PASSWORD).
function cookieOk(req, name = "fq") {
  const m = new RegExp("(?:^|;\\s*)" + name + "=([^;]+)").exec(req.headers.cookie || "");
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split(".");
  if (!exp || !sig || +exp < Date.now()) return false;
  const good = sign(name === "fq" ? "fq:" + sha(PASSWORD) + ":" + exp : name + ":" + DIR_PASSWORD + ":" + exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
function setCookie(res, name = "fq") {
  const exp = String(Date.now() + DAYS * 864e5);
  const v = sign(name === "fq" ? "fq:" + sha(PASSWORD) + ":" + exp : name + ":" + DIR_PASSWORD + ":" + exp);
  res.setHeader("Set-Cookie", `${name}=${encodeURIComponent(exp + "." + v)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DAYS * 86400}` + (process.env.RENDER ? "; Secure" : ""));
}
function sameSecret(a, b) {
  return crypto.timingSafeEqual(crypto.createHash("sha256").update(a).digest(), crypto.createHash("sha256").update(b).digest());
}
/* ---------- acceso de cada médico: código propio, ve solo su cuenta ---------- */
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin letras ni números que se confunden
function newCode() { let c = ""; for (let i = 0; i < 10; i++) c += ABC[crypto.randomInt(ABC.length)]; return c; }
const normCode = v => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
function setMedCookie(res, nombre, hash) {
  const exp = String(Date.now() + DAYS * 864e5), n = Buffer.from(nombre).toString("base64url");
  res.setHeader("Set-Cookie", `fqm=${n}.${exp}.${sign("fqm:" + nombre + ":" + exp + ":" + hash)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DAYS * 86400}` + (process.env.RENDER ? "; Secure" : ""));
}
// Devuelve el nombre del médico si la cookie es válida y su código sigue vigente (si se regenera, la sesión anterior cae).
async function medAuth(req) {
  const m = /(?:^|;\s*)fqm=([^;]+)/.exec(req.headers.cookie || "");
  if (!m) return null;
  const [n, exp, sig] = m[1].split(".");
  if (!n || !exp || !sig || +exp < Date.now()) return null;
  const nombre = Buffer.from(n, "base64url").toString();
  const r = await pool.query("SELECT code_hash FROM medicos WHERE nombre = $1", [nombre]);
  if (!r.rows.length) return null;
  const good = sign("fqm:" + nombre + ":" + exp + ":" + r.rows[0].code_hash);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good)) ? nombre : null;
}
const dirOk = req => !!DIR_PASSWORD && cookieOk(req, "fqd");
// Freno simple a intentos de clave: 10 por IP cada 15 minutos.
const tries = new Map();
function tooMany(ip, max = 10) {
  const now = Date.now(), t = (tries.get(ip) || []).filter(x => now - x < 15 * 60e3);
  tries.set(ip, t); return t.length >= max;
}
// El mapa de intentos no crece sin límite (SEG-15): cada 15 minutos se limpian las entradas viejas.
setInterval(() => { const now = Date.now(); for (const [k, t] of tries) if (!t.some(x => now - x < 15 * 60e3)) tries.delete(k); }, 15 * 60e3).unref();

/* ---------- usuario y clave por persona ---------- */
const UDAYS = 60; // la sesión personal dura 60 días en cada celular; "Salir" o una clave nueva la cortan
function hashClave(c) { const salt = crypto.randomBytes(16); return "s1:" + salt.toString("hex") + ":" + crypto.scryptSync(c, salt, 32).toString("hex"); }
function claveOk(c, h) {
  const [v, salt, hx] = String(h || "").split(":"); if (v !== "s1" || !salt || !hx) return false;
  const a = crypto.scryptSync(c, Buffer.from(salt, "hex"), 32), b = Buffer.from(hx, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function claveComun() { const r = await pool.query("SELECT v FROM ajustes WHERE k = 'clave_comun'"); return r.rows.length ? r.rows[0].v === true : true; }
async function nuevaSesion(res, req, nombre) {
  const tok = crypto.randomBytes(32).toString("base64url");
  await pool.query("INSERT INTO sesiones (id, nombre, vence, ip) VALUES ($1,$2, now() + interval '" + UDAYS + " days', $3)", [sha(tok), nombre, clientIp(req)]);
  res.setHeader("Set-Cookie", [`fqu=${tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${UDAYS * 86400}` + (process.env.RENDER ? "; Secure" : ""), "fq=; Path=/; Max-Age=0"]);
}
// Quién está usando la app: {nombre, rol} con usuario propio, {comun:true} con la clave del equipo (mientras siga activa), o null.
async function quien(req) {
  const m = /(?:^|;\s*)fqu=([A-Za-z0-9_-]{20,100})/.exec(req.headers.cookie || "");
  if (m) {
    const r = await pool.query(`SELECT u.nombre, u.rol, u.clave_propia FROM sesiones s JOIN usuarios u ON u.nombre = s.nombre
      WHERE s.id = $1 AND s.vence > now() AND u.activo`, [sha(m[1])]);
    if (r.rows.length) return r.rows[0];
  }
  if (cookieOk(req) && await claveComun()) return { comun: true };
  return null;
}
const quienTxt = w => w && w.nombre ? w.nombre : "clave común";

/* ---------- auditoría de uso (Juan, 2026-12-16) ----------
   El celular lee cada 5 s solo mientras la app está en pantalla: cada lectura marca ese minuto como "en uso" para esa persona.
   Se guarda un renglón por minuto (no por lectura) y se recuerda el último en memoria para no escribir de más. */
const USO_ULT = new Map();
function registrarUso(yo, url) {
  let n = yo.nombre, comun = false;
  if (!n) { comun = true; n = String(url.searchParams.get("u") || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80) || "Sin elegir usuario"; }
  const min = Math.floor(Date.now() / 60000) * 60000, k = n + "|" + comun;
  if (USO_ULT.get(k) === min) return;
  USO_ULT.set(k, min);
  if (USO_ULT.size > 500) USO_ULT.clear();
  pool.query("INSERT INTO uso (nombre, min, comun) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [n, new Date(min), comun]).catch(e => console.error("uso:", e.message));
}
const TZ_AR = "America/Argentina/Buenos_Aires";
// Quién hizo cada escritura del historial: el usuario propio; con la clave común, la firma que trae el registro.
const QUIEN_HIST = `CASE WHEN usuario IS NOT NULL AND usuario <> 'clave común' THEN usuario
  ELSE COALESCE(body->>'por', body->'cierre'->>'por', body->'cons'->>'por', body->'anul'->>'por', body->'data'->>'por', 'Sin identificar') END`;
async function datosUso(desde, hasta) {
  const rango = c => c + " >= ($1::date::timestamp AT TIME ZONE '" + TZ_AR + "') AND " + c + " < (($2::date + 1)::timestamp AT TIME ZONE '" + TZ_AR + "')";
  const loc = c => "(" + c + " AT TIME ZONE '" + TZ_AR + "')";
  const q = (sql) => pool.query(sql, [desde, hasta]).then(r => r.rows);
  const [min, esc, ent, val, rech] = await Promise.all([
    q(`SELECT nombre AS n, bool_or(comun) AS c, to_char(${loc("min")}, 'YYYY-MM-DD') AS d, extract(hour FROM ${loc("min")})::int AS h, count(*)::int AS m
       FROM uso WHERE ${rango("min")} GROUP BY 1, 3, 4`),
    q(`SELECT ${QUIEN_HIST} AS n, to_char(${loc("at")}, 'YYYY-MM-DD') AS d, extract(hour FROM ${loc("at")})::int AS h, count(*)::int AS e
       FROM doc_history WHERE col IN ('mov', 'kits') AND id NOT LIKE 'cxb-%' AND ${rango("at")} GROUP BY 1, 2, 3`),
    q(`SELECT id AS n, count(*)::int AS e FROM doc_history WHERE col = 'usuario' AND op = 'entrada' AND ${rango("at")} GROUP BY 1`),
    q(`SELECT ${QUIEN_HIST.replace("body->'data'->>'por'", "(SELECT d.data->>'por' FROM docs d WHERE d.col = 'mov' AND d.id = doc_history.id)")} AS n, count(*)::int AS e FROM doc_history WHERE col = 'validacion' AND ${rango("at")} GROUP BY 1`),
    q(`SELECT ${QUIEN_HIST} AS n, count(*)::int AS e FROM doc_history WHERE col = 'rechazo' AND ${rango("at")} GROUP BY 1`),
  ]);
  const desdeUso = (await pool.query("SELECT to_char(min(" + loc("min") + "), 'YYYY-MM-DD') AS d FROM uso")).rows[0].d;
  return { desde, hasta, desdeUso, min, esc, ent, val, rech };
}

/* ---------- lectura de facturas con IA ---------- */
let JSQR;
const IA = process.env.ANTHROPIC_API_KEY ? new Anthropic({ maxRetries: 2, timeout: 120e3 }) : null;
// Modelo: por defecto Claude Opus 5.5. Se puede cambiar sin tocar el código con FACTURA_MODELO (por ejemplo claude-haiku-5-5, más barato).
const FAC_MODELO = process.env.FACTURA_MODELO || "claude-opus-5-5";
const FAC_IMG = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const FAC_NUM = ["n21", "n105", "n27", "iva21", "iva105", "iva27", "exe", "piva", "piibb", "otros"];
const FAC_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["es_comprobante", "tipo", "letra", "proveedor", "cuit", "punto_venta", "numero", "fecha", "vencimiento", "moneda", "total", ...FAC_NUM, "dudas"],
  properties: {
    es_comprobante: { type: "boolean", description: "true si la imagen es una factura, nota de crédito o nota de débito" },
    tipo: { type: "string", enum: ["Factura", "Nota de crédito", "Nota de débito", "Recibo", "Otro"] },
    letra: { type: "string", enum: ["A", "B", "C", "M", "E", ""] },
    proveedor: { type: "string", description: "Razón social del EMISOR del comprobante (no del cliente)" },
    cuit: { type: "string", description: "CUIT del emisor, formato 30-12345678-9" },
    punto_venta: { type: "string", description: "Punto de venta, solo dígitos" },
    numero: { type: "string", description: "Número del comprobante, solo dígitos" },
    fecha: { type: "string", description: "Fecha de emisión, AAAA-MM-DD" },
    vencimiento: { type: "string", description: "Fecha de vencimiento del pago, AAAA-MM-DD; vacío si no figura" },
    moneda: { type: "string", description: "PES, DOL u otra" },
    total: { type: "number" },
    n21: { type: "number", description: "Neto gravado al 21 %" },
    n105: { type: "number", description: "Neto gravado al 10,5 %" },
    n27: { type: "number", description: "Neto gravado al 27 %" },
    iva21: { type: "number" }, iva105: { type: "number" }, iva27: { type: "number" },
    exe: { type: "number", description: "Importe exento más no gravado" },
    piva: { type: "number", description: "Percepciones de IVA" },
    piibb: { type: "number", description: "Percepciones de Ingresos Brutos (sumar todas las jurisdicciones)" },
    otros: { type: "number", description: "Otros tributos o impuestos internos" },
    dudas: { type: "string", description: "Datos que no se leen bien o no cierran, en una frase en español; vacío si no hay" },
  },
};
const FAC_PROMPT = `Leé este comprobante de compra argentino (de un proveedor de una clínica) y devolvé sus datos.
- Los datos del proveedor son los del EMISOR (arriba, junto a la letra). No uses los del cliente (la clínica).
- Montos en número, sin separador de miles y con punto decimal (por ejemplo 123456.78). Si un importe no figura, poné 0.
- Si la factura no discrimina el IVA (por ejemplo B o C), dejá netos, IVA y percepciones en 0 y poné solo el total.
- Si no se lee un dato, dejalo vacío o en 0 y explicalo en "dudas". No inventes.
- Revisá que neto + IVA + exento + percepciones + otros sumen el total; si no cierra, decilo en "dudas".`;
// Renglones de la factura o remito, para cargar el ingreso de mercadería desde la foto (pedido de Juan, 2026-12-16).
const ITEMS_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["es_comprobante", "tipo", "proveedor", "cuit", "punto_venta", "numero", "fecha", "precios_con_iva", "items", "dudas"],
  properties: {
    es_comprobante: { type: "boolean", description: "true si es una factura, remito, nota de crédito o nota de débito" },
    tipo: { type: "string", enum: ["Factura", "Remito", "Nota de crédito", "Nota de débito", "Otro"] },
    proveedor: FAC_SCHEMA.properties.proveedor, cuit: FAC_SCHEMA.properties.cuit,
    punto_venta: FAC_SCHEMA.properties.punto_venta, numero: FAC_SCHEMA.properties.numero, fecha: FAC_SCHEMA.properties.fecha,
    precios_con_iva: { type: "boolean", description: "true si los precios unitarios de los renglones ya incluyen IVA (típico de factura B o C); false si son netos (factura A)" },
    items: {
      type: "array", description: "Un elemento por renglón de producto, en el orden de la factura. No incluir subtotales, impuestos, fletes ni descuentos generales.",
      items: {
        type: "object", additionalProperties: false,
        required: ["descripcion", "codigo", "cantidad", "precio_unitario", "iva", "lote", "vencimiento"],
        properties: {
          descripcion: { type: "string", description: "Descripción del producto tal como figura, completa (marca, medida, presentación)" },
          codigo: { type: "string", description: "Código del producto del proveedor o código de barras, si figura; vacío si no" },
          cantidad: { type: "number", description: "Cantidad facturada, en la unidad de la factura (cajas, unidades, etc.)" },
          precio_unitario: { type: "number", description: "Precio unitario después de bonificaciones del renglón; 0 si no figura (por ejemplo en un remito)" },
          iva: { type: "number", description: "Alícuota de IVA del renglón (21, 10.5, 0); si no figura, 0" },
          lote: { type: "string", description: "Lote, si figura; vacío si no" },
          vencimiento: { type: "string", description: "Vencimiento del lote AAAA-MM-DD (si solo hay mes y año, usar el último día del mes); vacío si no figura" },
        },
      },
    },
    dudas: FAC_SCHEMA.properties.dudas,
  },
};
const ITEMS_PROMPT = `Leé este comprobante de compra argentino (factura o remito de un proveedor de insumos y medicamentos de una clínica) y devolvé el detalle de los productos.
- Los datos del proveedor son los del EMISOR (arriba, junto a la letra). No uses los del cliente (la clínica).
- Un renglón por producto, con la descripción completa tal como figura. No los agrupes ni los renombres.
- Números sin separador de miles y con punto decimal (por ejemplo 123456.78).
- Si un mismo producto viene con dos lotes distintos, poné un renglón por lote con su cantidad.
- Si algo no se lee bien, dejalo vacío o en 0 y explicalo en "dudas". No inventes.`;
async function leerFactura(buf, mt, items) {
  const src = { type: "base64", media_type: mt, data: buf.toString("base64") };
  const r = await IA.beta.messages.create({
    model: FAC_MODELO,
    max_tokens: items ? 16000 : 8000,
    // Si el modelo rechaza el pedido, la API lo reintenta sola con otro modelo.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: items ? ITEMS_SCHEMA : FAC_SCHEMA } },
    messages: [{ role: "user", content: [mt === "application/pdf" ? { type: "document", source: src } : { type: "image", source: src }, { type: "text", text: items ? ITEMS_PROMPT : FAC_PROMPT }] }],
  });
  if (r.stop_reason === "refusal") throw new Error("rechazo");
  const txt = r.content.filter(b => b.type === "text").map(b => b.text).join("");
  const d = JSON.parse(txt);
  console.log("factura leída", r.model, "tokens", r.usage.input_tokens, "+", r.usage.output_tokens);
  return { ...d, modelo: r.model };
}

/* ---------- utilidades HTTP ---------- */
function send(res, code, body, type = "application/json; charset=utf-8", extra = {}) {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}
function readBody(req, limit) {
  return new Promise((ok, ko) => {
    const chunks = []; let n = 0;
    let tope = false;
    // Si se pasa del límite se sigue leyendo (sin guardar) para poder contestar 413 en vez de cortar la conexión (TST-09).
    req.on("data", c => { n += c.length; if (n > limit) { if (!tope) { tope = true; ko(Object.assign(new Error("El envío es demasiado grande."), { code: 413 })); } } else chunks.push(c); });
    req.on("end", () => { if (!tope) ok(Buffer.concat(chunks)); });
    req.on("error", ko);
  });
}
// Cuerpo JSON: si viene roto es un error del que manda (400), no del servidor (500).
async function jsonBody(req, limit) {
  const txt = (await readBody(req, limit)).toString();
  try { return JSON.parse(txt || "{}"); } catch { throw Object.assign(new Error("JSON inválido"), { code: 400 }); }
}
// Postgres no acepta el carácter NUL en jsonb: se rechaza con 400 en vez de un 500 que deja el registro trabado en la cola.
// Cuota de archivos por persona y por día (E1-9, SEG-08): la base es chica (1 GB) y las fotos ocupan mucho.
const CUOTA = { equipo: { n: +process.env.CUOTA_ARCHIVOS || 150, mb: +process.env.CUOTA_MB || 300 }, medico: { n: 20, mb: 40 } };
async function cuota(dueno, bytes, lim) {
  const r = (await pool.query("SELECT count(*)::int AS n, COALESCE(sum(length(data)),0)::bigint AS b FROM blobs WHERE dueno = $1 AND created_at > now() - interval '24 hours'", [dueno])).rows[0];
  if (r.n + 1 > lim.n || Number(r.b) + bytes > lim.mb * 1e6) return "Llegaste al límite de archivos de hoy (" + lim.n + " archivos o " + lim.mb + " MB). Probá mañana o avisale a Juan.";
  return "";
}
// Comparar dos registros sin importar el orden de los campos (Postgres los guarda ordenados a su manera).
const canonJ = v => Array.isArray(v) ? "[" + v.map(canonJ).join(",") + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canonJ(v[k])).join(",") + "}" : JSON.stringify(v);
const igual = (a, b) => canonJ(a) === canonJ(b);
const tieneNul = v => JSON.stringify(v).includes("\\u0000");
// Envío de mails por SMTP (por ejemplo Gmail con una contraseña de aplicación). Sin SMTP_USER y SMTP_PASS no se manda nada.
const SMTP = { host: process.env.SMTP_HOST || "smtp.gmail.com", port: +process.env.SMTP_PORT || 465, user: process.env.SMTP_USER || "", pass: process.env.SMTP_PASS || "", name: process.env.MAIL_NAME || "Clínica del Golf" };
const MAIL_RE = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const b64Lines = buf => buf.toString("base64").replace(/.{76}/g, "$&\r\n");
const encWord = t => "=?UTF-8?B?" + Buffer.from(t, "utf8").toString("base64") + "?=";
function smtpSend({ to, subject, text, pdf, filename }) {
  return new Promise((ok, ko) => {
    const bnd = "fq" + crypto.randomBytes(12).toString("hex"), from = SMTP.user;
    const msg = [
      "From: " + encWord(SMTP.name) + " <" + from + ">", "To: <" + to + ">", "Subject: " + encWord(subject),
      "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomBytes(16).toString("hex") + "@" + from.split("@")[1] + ">",
      "MIME-Version: 1.0", 'Content-Type: multipart/mixed; boundary="' + bnd + '"', "",
      "--" + bnd, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64Lines(Buffer.from(text, "utf8")),
      "--" + bnd, 'Content-Type: application/pdf; name="' + filename + '"', "Content-Transfer-Encoding: base64", 'Content-Disposition: attachment; filename="' + filename + '"', "", b64Lines(pdf),
      "--" + bnd + "--", ""].join("\r\n");
    const steps = [[220, "EHLO clinica"], [250, "AUTH LOGIN"], [334, Buffer.from(SMTP.user).toString("base64")], [334, Buffer.from(SMTP.pass).toString("base64")],
      [235, "MAIL FROM:<" + from + ">"], [250, "RCPT TO:<" + to + ">"], [250, "DATA"], [354, msg + "\r\n."], [250, "QUIT"]];
    let i = 0, buf = "", done = false;
    const end = e => { if (done) return; done = true; clearTimeout(t); sock.destroy(); e ? ko(e) : ok(); };
    const sock = tls.connect({ host: SMTP.host, port: SMTP.port, servername: SMTP.host });
    const t = setTimeout(() => end(new Error("smtp: sin respuesta")), 25000);
    sock.on("error", end);
    sock.on("data", d => {
      buf += d.toString("latin1");
      let m; while ((m = buf.match(/^(?:\d{3}-[^\n]*\n)*(\d{3}) [^\n]*\n/))) {
        buf = buf.slice(m[0].length); const code = +m[1], st = steps[i];
        if (!st) return end();
        if (code !== st[0]) return end(new Error("smtp " + code + " en el paso " + i));
        i++; sock.write(st[1] + "\r\n"); if (i === steps.length) return end();
      }
    });
  });
}
// IP para el freno de intentos (auditoría SEG-05): el primer valor de X-Forwarded-For lo escribe quien hace el pedido y se
// puede inventar. Se usa la IP que pone Cloudflare (delante de Render) o, si no está, el último valor, que agrega el proxy.
// Sin proxy delante (una computadora local) no se confía en ningún encabezado.
const PROXY = !!(process.env.RENDER || process.env.TRUST_PROXY);
let ipFuente = "";
function clientIp(req) {
  let ip = "", f = "conexión";
  if (PROXY) {
    const cf = String(req.headers["cf-connecting-ip"] || "").trim();
    const xff = String(req.headers["x-forwarded-for"] || "").split(",").map(x => x.trim()).filter(Boolean);
    if (cf) { ip = cf; f = "cf-connecting-ip"; } else if (xff.length) { ip = xff[xff.length - 1]; f = "x-forwarded-for (último)"; }
  }
  if (f !== ipFuente) { ipFuente = f; console.log("freno de intentos: la IP sale de " + f); }
  return ip || req.socket.remoteAddress;
}

const LOGIN = fs.readFileSync(path.join(__dirname, "public", "login.html"), "utf8");
const SHIM = fs.readFileSync(path.join(__dirname, "public", "shim.js"), "utf8");
const APP_RAW = fs.readFileSync(path.join(__dirname, "public", "app.html"), "utf8");
const APP = APP_RAW.replace("<body>", '<body>\n<script src="/shim.js"></script>');
const appMed = nombre => APP_RAW.replace("<body>", () => "<body>\n<script>window.FQ_MED=" + JSON.stringify({ nombre }).replace(/</g, "\\u003c") + '</script>\n<script src="/m/shim.js"></script>');
const MLOGIN = LOGIN.replace('action="/login"', 'action="/medico"').replace("<h1>Farmacia de Quirófano</h1>", "<h1>Clínica del Golf · Mi cuenta</h1>")
  .replace("Ingresá la clave del equipo. Queda recordada en este celular.", "Ingresá tu código personal. Queda recordado en este celular.")
  .replace('type="password" name="clave" autocomplete="current-password" placeholder="Clave"', 'type="text" name="codigo" autocomplete="off" autocapitalize="characters" placeholder="Código"');

// Archivos: solo fotos comunes y PDF. Un SVG puede llevar código y ejecutarse con la sesión de quien lo abre (SEG-02).
const BLOB_OK = /^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf)$/;
function blobTipo(req) { const t = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase(); return BLOB_OK.test(t) ? t : null; }
function blobHdr(ctype) {
  const h = { "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" };
  // Lo que no es foto o PDF (por ejemplo un SVG viejo) se descarga como archivo y nunca se abre como página.
  if (!BLOB_OK.test(ctype)) return { ...h, "Content-Type": "application/octet-stream", "Content-Disposition": "attachment", "Content-Security-Policy": "sandbox" };
  h["Content-Type"] = ctype;
  // A las fotos se les agrega "sandbox" (no ejecutan nada). Al PDF no, porque Chrome se niega a mostrarlo con sandbox.
  if (ctype.startsWith("image/")) h["Content-Security-Policy"] = "sandbox; default-src 'none'; img-src 'self' data:";
  return h;
}
// Cabeceras de la pantalla de la app (SEG-10): no se puede meter en un marco de otro sitio.
const PAGE_HDR = { "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'none'; object-src 'none'", "Referrer-Policy": "same-origin",
  ...(process.env.RENDER ? { "Strict-Transport-Security": "max-age=15552000" } : {}) };
// Con usuario propio, la app abre ya con esa persona (no se elige de la lista).
const appYo = yo => APP.replace("<body>", () => "<body>\n<script>window.FQ_YO=" + JSON.stringify({ nombre: yo.nombre, rol: yo.rol, temp: !yo.clave_propia }).replace(/</g, "\\u003c") + "</script>");
const LOGIN_U = comun => LOGIN.replace("<!--USR-->", '<input type="text" name="usuario" autocomplete="username" autocapitalize="words" placeholder="Usuario (tu nombre)"' + (comun ? "" : " required") + ">")
  .replace("Ingresá la clave del equipo. Queda recordada en este celular.", comun ? "Ingresá tu usuario y tu clave. Si todavía no tenés usuario, dejalo vacío y poné la clave del equipo." : "Ingresá tu usuario y tu clave. Queda recordada en este celular.");
let FONT;
// Service worker, manifiesto e ícono: públicos (no tienen datos). La versión cambia con cada app.html o shim.js nuevo.
const SW_VER = crypto.createHash("sha256").update(APP_RAW + SHIM).digest("hex").slice(0, 12);
const SW = fs.readFileSync(path.join(__dirname, "public", "sw.js"), "utf8").replace("__VERSION__", SW_VER);
const ICON = fs.readFileSync(path.join(__dirname, "public", "icon.svg"), "utf8");
const MANIFEST = JSON.stringify({ name: "Farmacia de Quirófano · Clínica del Golf", short_name: "Farmacia", start_url: "/", scope: "/", display: "standalone", background_color: "#ffffff", theme_color: "#26489B", lang: "es-AR", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] });
// Si el celular ya leyó más allá de lo que hay en la base, la base se restauró desde una copia (DAT-07):
// se le pide que vuelva a leer todo, en vez de quedarse esperando números que ya no van a llegar.
async function seqAtras(since) {
  if (!since) return false;
  const r = await pool.query("SELECT last_value FROM doc_seq");
  return since > +r.rows[0].last_value;
}
async function handle(req, res) {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;

  // Render reinicia el servicio si esto falla: por eso también pregunta a la base (con tiempo máximo corto).
  if (p === "/healthz") {
    try { await Promise.race([pool.query("SELECT 1"), new Promise((_, ko) => setTimeout(() => ko(new Error("timeout")), 5000))]); return send(res, 200, { ok: true }); }
    catch (e) { console.error("healthz:", e.message); return send(res, 503, { ok: false }); }
  }
  // Tipografía de la clínica (Raleway, licencia SIL OFL 1.1): pública y guardada un año en el celular.
  if (p === "/raleway.woff2") { FONT = FONT || fs.readFileSync(path.join(__dirname, "public", "raleway.woff2")); res.writeHead(200, { "Content-Type": "font/woff2", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" }); return res.end(FONT); }

  if (p === "/sw.js") { res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" }); return res.end(SW); }
  if (p === "/manifest.webmanifest") return send(res, 200, MANIFEST, "application/manifest+json; charset=utf-8");
  if (p === "/icon.svg") return send(res, 200, ICON, "image/svg+xml");

  if (p === "/login") {
    if (req.method === "POST") {
      const ip = clientIp(req);
      if (tooMany(ip)) return send(res, 429, LOGIN.replace("<!--ERR-->", "<p class=err>Demasiados intentos. Esperá 15 minutos.</p>"), "text/html; charset=utf-8");
      const form = new URLSearchParams((await readBody(req, 4096)).toString());
      const pw = form.get("clave") || "", usr = String(form.get("usuario") || "").trim().slice(0, 120);
      const err = t => send(res, 401, (LOGIN_U(comun)).replace("<!--ERR-->", "<p class=err>" + t + "</p>").replace('name="usuario"', 'name="usuario" value="' + usr.replace(/[&<>"']/g, "") + '"'), "text/html; charset=utf-8");
      const comun = await claveComun();
      if (usr) {
        const uk = "u:" + usr.toLowerCase();
        if (tooMany(uk, 20)) return send(res, 429, LOGIN_U(comun).replace("<!--ERR-->", "<p class=err>Demasiados intentos con ese usuario. Esperá 15 minutos.</p>"), "text/html; charset=utf-8");
        const r = await pool.query("SELECT nombre, clave_hash FROM usuarios WHERE lower(nombre) = lower($1) AND activo", [usr]);
        if (r.rows.length && r.rows[0].clave_hash && claveOk(normCode(pw), r.rows[0].clave_hash)) {
          await nuevaSesion(res, req, r.rows[0].nombre);
          await pool.query("INSERT INTO doc_history (col, id, op, body, usuario) VALUES ('usuario', $1, 'entrada', $2, $1)", [r.rows[0].nombre, { ip: ip }]);
          res.writeHead(303, { Location: "/" }); return res.end();
        }
        tries.get(ip).push(Date.now()); tries.get(uk).push(Date.now());
        return err("Usuario o clave incorrectos.");
      }
      if (comun) {
        const a = crypto.createHash("sha256").update(pw).digest(), b = crypto.createHash("sha256").update(PASSWORD).digest();
        if (crypto.timingSafeEqual(a, b)) { setCookie(res); res.writeHead(303, { Location: "/" }); return res.end(); }
      }
      tries.get(ip).push(Date.now());
      return err(comun ? "Clave incorrecta." : "Escribí tu usuario y tu clave.");
    }
    return send(res, 200, LOGIN_U(await claveComun()), "text/html; charset=utf-8");
  }

  /* ---------- portal del médico: /medico y /m/... (no usa la clave del equipo) ---------- */
  if (p === "/medico" || p.startsWith("/m/")) return handleMed(req, res, url, p);

  if (p === "/salir") {
    const m = /(?:^|;\s*)fqu=([A-Za-z0-9_-]{20,100})/.exec(req.headers.cookie || "");
    if (m) await pool.query("DELETE FROM sesiones WHERE id = $1", [sha(m[1])]);
    res.writeHead(303, { Location: "/login", "Set-Cookie": ["fq=; Path=/; Max-Age=0", "fqu=; Path=/; Max-Age=0", "fqd=; Path=/; Max-Age=0"] }); return res.end();
  }
  const yo = await quien(req);
  if (!yo) {
    if (p.startsWith("/api/") || p.startsWith("/_blob/")) return send(res, 401, { error: "login" });
    res.writeHead(303, { Location: "/login" }); return res.end();
  }

  // Con la clave inicial o generada (clave_propia = false) solo se puede abrir la app y poner la clave propia: nada más.
  if (yo.nombre && !yo.clave_propia && (p.startsWith("/api/") || p.startsWith("/_blob/")) && p !== "/api/mi-clave")
    return send(res, 403, { error: "Primero tenés que poner tu propia clave.", cambiarClave: true });
  if (p === "/" && req.method === "GET") return send(res, 200, yo.nombre ? appYo(yo) : APP, "text/html; charset=utf-8", PAGE_HDR);
  if (p === "/shim.js") return send(res, 200, SHIM, "text/javascript; charset=utf-8");

  /* Cambiar la clave propia (pedido de Juan, 2026-12-16). Con la clave que generó Juan (clave_propia = false) no se pide
     la actual: la persona acaba de entrar con ella. Con una clave propia, sí. Las otras sesiones de esa persona se cierran. */
  if (p === "/api/mi-clave" && req.method === "POST") {
    if (!yo.nombre) return send(res, 403, { error: "Para cambiar la clave hay que entrar con usuario propio." });
    const k = "c:" + yo.nombre.toLowerCase();
    if (tooMany(k, 10)) return send(res, 429, { error: "Demasiados intentos. Esperá 15 minutos." });
    const b = await jsonBody(req, 4096), nueva = normCode(b.nueva);
    const r = await pool.query("SELECT clave_hash, clave_propia FROM usuarios WHERE nombre = $1 AND activo", [yo.nombre]);
    if (!r.rows.length) return send(res, 404, { error: "No existe ese usuario." });
    if (r.rows[0].clave_propia && !claveOk(normCode(b.actual), r.rows[0].clave_hash)) { tries.get(k).push(Date.now()); return send(res, 400, { error: "La clave actual no es correcta." }); }
    if (nueva.length < 6) return send(res, 400, { error: "La clave nueva tiene que tener al menos 6 letras o números." });
    if (r.rows[0].clave_hash && claveOk(nueva, r.rows[0].clave_hash)) return send(res, 400, { error: "Elegí una clave distinta de la que te dieron." });
    await pool.query("UPDATE usuarios SET clave_hash = $2, clave_propia = true WHERE nombre = $1", [yo.nombre, hashClave(nueva)]);
    const m = /(?:^|;\s*)fqu=([A-Za-z0-9_-]{20,100})/.exec(req.headers.cookie || "");
    await pool.query("DELETE FROM sesiones WHERE nombre = $1 AND id <> $2", [yo.nombre, m ? sha(m[1]) : ""]);
    await pool.query("INSERT INTO doc_history (col, id, op, body, usuario, ip) VALUES ('usuario', $1, 'clave-propia', '{}', $1, $2)", [yo.nombre, clientIp(req)]);
    return send(res, 200, { ok: true });
  }

  // Lectura: todos los documentos cambiados después de "since" (número de secuencia).
  if (p === "/api/docs" && req.method === "GET") {
    if (url.searchParams.get("vis") === "1") registrarUso(yo, url);
    const since = Math.max(0, parseInt(url.searchParams.get("since") || "0", 10) || 0);
    if (await seqAtras(since)) return send(res, 200, { reset: true, seq: "0", docs: [] });
    // Cada perfil recibe solo lo que puede ver (E1-2): las circulantes no reciben caja, sueldos ni cuentas de médicos.
    const oc = PERMS.ocultos(yo), pv = PERMS.vista(yo);
    if (url.searchParams.has("pv") && url.searchParams.get("pv") !== pv && since > 0) return send(res, 200, { reset: true, seq: "0", docs: [], pv });
    // Se revisan hasta 5000 registros por vez; los que este perfil no ve se saltean pero cuentan para el número de secuencia.
    const top = await pool.query("SELECT COALESCE(MAX(seq),0) AS m, COUNT(*)::int AS n FROM (SELECT seq FROM docs WHERE seq > $1 ORDER BY seq LIMIT 5000) x", [since]);
    const tope = top.rows[0].m, more = top.rows[0].n >= 5000;
    const r = oc
      ? await pool.query("SELECT col, id, data FROM docs WHERE seq > $1 AND seq <= $2 AND NOT (col = 'mov' AND COALESCE(data->>'t','') = ANY($3)) ORDER BY seq", [since, tope, oc])
      : await pool.query("SELECT col, id, data FROM docs WHERE seq > $1 AND seq <= $2 ORDER BY seq", [since, tope]);
    return send(res, 200, { seq: String(Number(tope) > since ? tope : since), pv, more, docs: r.rows.map(x => ({ col: x.col, id: x.id, data: x.data })) });
  }

  // Escritura: varias operaciones en orden. op "set" crea o reemplaza, op "update" mezcla campos.
  if (p === "/api/write" && req.method === "POST") {
    const body = (await jsonBody(req, 2e6));
    const ops = Array.isArray(body.ops) ? body.ops : [];
    const done = [];
    // Con usuario propio el servidor sabe quién escribe: "solo ver" no graba, y la firma (por) es la del usuario real.
    if (yo.rol === "dirv" && ops.length) return send(res, 403, { error: "Tu usuario es de solo lectura." });
    for (const o of ops) {
      if (o && o.data && typeof o.data === "object" && !Array.isArray(o.data)) {
        if (yo.nombre && o.op === "set" && typeof o.data.por === "string" && o.data.por !== "Automático") o.data.por = yo.nombre;
        // Unir cuentas de médicos expone los datos de uno al otro (SEG-09): solo Dirección.
        if (o.data.t === "malias" && !dirOk(req)) return send(res, 403, { error: "Unir médicos necesita la clave de Dirección." });
      }
    }
    const ip = clientIp(req);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1)", [LOCK_ESCRITURA]);
      for (const o of ops) {
        if (!COLS.has(o.col) || typeof o.id !== "string" || !/^[\w.:-]{1,100}$/.test(o.id) || !o.data || typeof o.data !== "object" || Array.isArray(o.data))
          throw Object.assign(new Error("operación inválida"), { code: 400 });
        if (tieneNul(o.data)) throw Object.assign(new Error("El registro tiene un carácter inválido."), { code: 400 });
        // Cómo estaba antes (para el historial y para controlar permisos y anulaciones).
        const prev = await client.query("SELECT data FROM docs WHERE col = $1 AND id = $2 FOR UPDATE", [o.col, o.id]);
        const antes = prev.rows.length ? prev.rows[0].data : null;
        const tipo = antes ? antes.t : o.data.t;
        { const err = PERMS.puedeEscribir(yo, o.col, tipo); if (err) throw Object.assign(new Error(err), { code: 403 }); }
        if (o.data.t !== undefined && antes && o.data.t !== antes.t) throw Object.assign(new Error("Ese registro ya existe con otro tipo."), { code: 409 });
        if (antes && o.op === "set") {
          // Un registro guardado no se reemplaza entero (E1-3, TST-02e): si es exactamente igual es un reenvío y no hace nada.
          if (igual(antes, o.data) || (antes.t === "oc" && igual(antes, { ...o.data, nro: antes.nro }))) { done.push(o.k); continue; }
          throw Object.assign(new Error("Ese registro ya existe: se corrige con un cambio, no reemplazándolo."), { code: 409 });
        }
        if (antes && o.op === "update" && "anul" in o.data) {
          // Una anulación no se quita ni se cambia, y anular lo de otra persona necesita permiso.
          if (antes.anul) { if (igual(antes.anul, o.data.anul) || (yo.nombre && igual(antes.anul, { ...o.data.anul, por: yo.nombre }))) { done.push(o.k); continue; } throw Object.assign(new Error("El registro ya está anulado."), { code: 409 }); }
          if (!o.data.anul || typeof o.data.anul !== "object") throw Object.assign(new Error("Anulación inválida."), { code: 400 });
          if (o.col === "mov") { const e2 = PERMS.puedeAnular(yo, antes, o.data.anul); if (e2) throw Object.assign(new Error(e2), { code: 403 }); }
          if (yo.nombre) o.data.anul = { ...o.data.anul, por: yo.nombre };
        }
        if (antes && o.op === "update" && o.prev && typeof o.prev === "object") {
          // Escrituras que no se pisan (E1-5, TST-07): el celular manda cómo veía cada campo. Si otra persona lo cambió mientras
          // tanto, se avisa en vez de pisar; si los dos agregaron a la misma lista, se suman los dos agregados.
          for (const k of Object.keys(o.data)) {
            if (META.has(k) || k === "anul") continue;
            const cur = antes[k] === undefined ? null : antes[k], vio = o.prev[k] === undefined ? null : o.prev[k], nuevo = o.data[k];
            if (igual(cur, vio) || igual(cur, nuevo)) continue;
            const prefijo = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length <= b.length && a.every((x, i) => igual(x, b[i]));
            if (Array.isArray(vio) && prefijo(vio, cur) && prefijo(vio, nuevo)) { o.data[k] = cur.concat(nuevo.slice(vio.length)); continue; }
            throw Object.assign(new Error("Otra persona cambió este registro antes (" + k + "). Revisalo y cargalo de nuevo."), { code: 409 });
          }
        }
        // Validación por tipo (E1-4): en modo "registrar" se guarda y se anota; en modo "rechazar" no se guarda.
        if (o.col === "mov" && !(o.op === "update" && "anul" in o.data && Object.keys(o.data).length <= 2)) {
          const pr = VAL.problemas(o.data, o.op !== "update", antes ? antes.t : o.data.t);
          if (pr.length) {
            if (VAL.modo() === "rechazar") throw Object.assign(new Error("Datos incompletos o inválidos: " + pr.join(", ") + "."), { code: 400 });
            await client.query("INSERT INTO doc_history (col, id, op, body, usuario, ip) VALUES ('validacion',$1,'aviso',$2,$3,$4)", [o.id, { tipo: antes ? antes.t : o.data.t, problemas: pr }, quienTxt(yo), ip]);
          }
        }
        // Número de orden de compra: lo pone el servidor al crearla (y si un celular la renumera, también).
        if (o.col === "mov" && ((!antes && o.data.t === "oc") || (antes && antes.t === "oc" && o.op === "update" && "nro" in o.data && o.data.nro !== antes.nro))) {
          o.data.nro = await sigOc(client);
        }
        let hecho = true;
        if (o.op === "create") {
          // Crear solo si no existe (faltantes automáticos y otros registros que dos celulares podrían crear a la vez).
          const r = await client.query(`INSERT INTO docs (col, id, data) VALUES ($1,$2,$3) ON CONFLICT (col, id) DO NOTHING`, [o.col, o.id, o.data]);
          hecho = r.rowCount > 0;
        } else if (o.op === "set") {
          await client.query(`INSERT INTO docs (col, id, data) VALUES ($1,$2,$3)
            ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, seq = nextval('doc_seq'), updated_at = now()`, [o.col, o.id, o.data]);
        } else if (o.op === "update") {
          await client.query(`INSERT INTO docs (col, id, data) VALUES ($1,$2,$3)
            ON CONFLICT (col, id) DO UPDATE SET data = docs.data || EXCLUDED.data, seq = nextval('doc_seq'), updated_at = now()`, [o.col, o.id, o.data]);
        } else throw Object.assign(new Error("operación inválida"), { code: 400 });
        if (hecho) await client.query("INSERT INTO doc_history (col, id, op, body, usuario, ip, antes) VALUES ($1,$2,$3,$4,$5,$6,$7)", [o.col, o.id, o.op, o.data, quienTxt(yo), ip, o.op === "create" ? null : antes]);
        done.push(o.k);
      }
      await client.query("COMMIT");
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }
    finally { client.release(); }
    return send(res, 200, { done });
  }

  // Registro que el servidor rechazó: el celular lo aparta y lo manda acá para que quede en el historial y no se pierda (DAT-04).
  // Auditoría de uso: la ven Administración y Dirección (Juan, 2026-12-16). Con la clave común la app decide quién la ve.
  if (p === "/api/uso" && req.method === "GET") {
    if (!(yo.comun || ["adm", "dir", "dirv"].includes(yo.rol))) return send(res, 403, { error: "permiso" });
    const F = /^\d{4}-\d{2}-\d{2}$/, hoy = new Date().toLocaleDateString("en-CA", { timeZone: TZ_AR });
    let hasta = url.searchParams.get("hasta"), desde = url.searchParams.get("desde");
    if (!F.test(hasta || "")) hasta = hoy;
    if (!F.test(desde || "")) desde = new Date(Date.parse(hasta) - 29 * 864e5).toISOString().slice(0, 10);
    if (desde > hasta || Date.parse(hasta) - Date.parse(desde) > 400 * 864e5) return send(res, 400, { error: "fechas" });
    return send(res, 200, await datosUso(desde, hasta));
  }

  if (p === "/api/rechazo" && req.method === "POST") {
    const b = await jsonBody(req, 1e5);
    const st = Number(b.status) || 0, o = b.op && typeof b.op === "object" ? b.op : {};
    const body = JSON.parse(JSON.stringify({ status: st, col: String(o.col || "").slice(0, 40), id: String(o.id || "").slice(0, 100), op: String(o.op || "").slice(0, 20), data: o.data }).replace(/\\u0000/g, ""));
    await pool.query("INSERT INTO doc_history (col, id, op, body, usuario) VALUES ('rechazo',$1,'rechazado',$2,$3)", [body.id || "?", body, quienTxt(yo)]);
    console.error("registro rechazado en un celular:", st, body.col, body.id, quienTxt(yo));
    return send(res, 200, { ok: true });
  }

  // Fotos de facturas
  // Mail con la liquidación semanal en PDF. Solo sale cuando alguien del equipo aprieta el botón, y solo al mail cargado en la ficha del médico.
  if (p === "/api/mail/estado" && req.method === "GET") return send(res, 200, { listo: !!(SMTP.user && SMTP.pass), desde: SMTP.user });
  if (p === "/api/mail/liq" && req.method === "POST") {
    // Mails seguros (E1-8, SEG-03): manda quien ve la facturación a médicos.
    if (yo.nombre && !PERMS.can(yo.rol, "fact", "admin")) return send(res, 403, { error: "permiso" });
    { const k = "mail:" + clientIp(req), now = Date.now(), t = (tries.get(k) || []).filter(x => now - x < 15 * 60e3); if (t.length >= 60) return send(res, 429, { error: "demasiados" }); t.push(now); tries.set(k, t); }
    const b = (await jsonBody(req, 4e6)), med = String(b.med || "").slice(0, 120);
    const pdf = Buffer.from(String(b.pdf || ""), "base64");
    if (!med || pdf.length < 200 || pdf.length > 2.5e6 || pdf.subarray(0, 5).toString() !== "%PDF-") return send(res, 400, { error: "datos" });
    const r = await pool.query("SELECT data FROM docs WHERE col='mov' AND data->>'t'='mficha' AND data->>'med'=$1 AND data->>'campo'='mail' AND data->'anul' IS NULL ORDER BY data->>'ts' DESC LIMIT 1", [med]);
    const to = r.rows.length ? String(r.rows[0].data.v || "").trim() : "";
    if (!MAIL_RE.test(to)) return send(res, 400, { error: "sin-mail" });
    // Un mail que cargó el propio médico desde su portal no se usa hasta que Administración lo confirme (lo guarda de nuevo en la ficha):
    // así nadie puede poner su casilla en la ficha de otro y recibir su liquidación.
    if (r.rows[0].data.por === med) return send(res, 409, { error: "mail-sin-aprobar", to });
    if (!SMTP.user || !SMTP.pass) return send(res, 503, { error: "sin-configurar" });
    const per = String(b.periodo || "").replace(/[^\w áéíóúñ/.-]/gi, "").slice(0, 60);
    const texto = String(b.texto || "").replace(/[^\S\n]+/g, " ").slice(0, 1500);
    try {
      await smtpSend({ to, subject: "Clínica del Golf · Liquidación " + per, text: texto || "Adjuntamos la liquidación de la " + per + ".", pdf, filename: "liquidacion-" + (per.replace(/[^\w]+/g, "-") || "semanal") + ".pdf" });
    } catch (e) { console.error("mail", e.message); return send(res, 502, { error: "envio" }); }
    // Registro de cada envío: a quién, qué período, quién lo mandó y la huella del PDF.
    await pool.query("INSERT INTO doc_history (col, id, op, body, usuario, ip) VALUES ('mail',$1,'enviado',$2,$3,$4)", [med, { to, periodo: per, bytes: pdf.length, sha256: sha(pdf) }, quienTxt(yo), clientIp(req)]);
    return send(res, 200, { ok: true, to });
  }

  // Lector de QR de facturas (jsQR, licencia Apache 2.0): se baja solo cuando alguien lee una factura sin IA.
  if (p === "/jsqr.js") { JSQR = JSQR || fs.readFileSync(require.resolve("jsqr/dist/jsQR.js")); res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" }); return res.end(JSQR); }

  // Lectura de facturas de proveedores con IA (Claude). Solo funciona si en Render está ANTHROPIC_API_KEY.
  // No guarda nada: devuelve los datos para que administración los revise en el formulario antes de guardar.
  if (p === "/api/factura/estado" && req.method === "GET") return send(res, 200, { ia: !!IA });
  if (p === "/api/factura/leer" && req.method === "POST") {
    if (!IA) return send(res, 503, { error: "sin-configurar" });
    { const k = "fac:" + clientIp(req), now = Date.now(), t = (tries.get(k) || []).filter(x => now - x < 15 * 60e3); if (t.length >= 40) return send(res, 429, { error: "demasiados" }); t.push(now); tries.set(k, t); }
    const buf = await readBody(req, 8e6);
    const ctype = String(req.headers["content-type"] || "").split(";")[0].trim();
    const pdf = ctype === "application/pdf" && buf.subarray(0, 5).toString() === "%PDF-";
    if (!pdf && !FAC_IMG.has(ctype)) return send(res, 415, { error: "tipo" });
    try { return send(res, 200, await leerFactura(buf, pdf ? "application/pdf" : ctype, url.searchParams.get("detalle") === "1")); }
    catch (e) { console.error("factura", e.status || "", e.message); return send(res, 502, { error: e.message === "rechazo" ? "rechazo" : "ia" }); }
  }

  // Envío de una factura de compra a Xubio (pedido de Juan, 2026-12-12). Lee la factura de la base (no confía en lo que
  // manda el navegador), la manda y guarda un registro t:"xubio" con quién, cuándo y el número de Xubio. No la manda dos veces.
  if (p === "/api/xubio/estado" && req.method === "GET") return send(res, 200, { listo: xubio.configurado() });
  if (p === "/api/xubio/factura" && req.method === "POST") {
    { const k = "xubio:" + clientIp(req), now = Date.now(), t = (tries.get(k) || []).filter(x => now - x < 15 * 60e3); if (t.length >= 60) return send(res, 429, { error: "Demasiados envíos seguidos. Esperá unos minutos." }); t.push(now); tries.set(k, t); }
    const b = JSON.parse((await readBody(req, 4096)).toString() || "{}"), id = String(b.id || ""), por = String(b.por || "sin nombre").slice(0, 60);
    if (!/^[\w.:-]{1,100}$/.test(id)) return send(res, 400, { error: "Factura inválida." });
    const r = await pool.query("SELECT data FROM docs WHERE col='mov' AND id=$1", [id]);
    const f = r.rows.length && r.rows[0].data;
    if (!f || f.t !== "fac" || f.anul) return send(res, 404, { error: "No se encontró la factura (o está anulada)." });
    const ya = await pool.query("SELECT data FROM docs WHERE col='mov' AND data->>'t'='xubio' AND data->>'fac'=$1 AND data->'anul' IS NULL LIMIT 1", [id]);
    if (ya.rows.length) return send(res, 409, { error: "Esta factura ya se mandó a Xubio el " + String(ya.rows[0].data.ts || "").slice(0, 10) + "." });
    let out;
    try { out = await xubio.enviarFactura({ ...f, id }); }
    catch (e) { console.error("xubio", e.message); return send(res, e instanceof xubio.XubioError ? 422 : 502, { error: e instanceof xubio.XubioError ? e.message : "No se pudo conectar con Xubio. Probá de nuevo en un rato." }); }
    const doc = { t: "xubio", fac: id, prov: f.prov || "", nro: out.numero, tx: out.tx, provNuevo: out.proveedorNuevo, total: f.total, por, ts: new Date().toISOString() };
    const did = "xb" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex");
    { const c = await pool.connect();
      try { await c.query("BEGIN"); await c.query("SELECT pg_advisory_xact_lock($1)", [LOCK_ESCRITURA]); await c.query("INSERT INTO docs (col, id, data) VALUES ('mov',$1,$2)", [did, doc]); await c.query("COMMIT"); }
      catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); } }
    await pool.query("INSERT INTO doc_history (col, id, op, body) VALUES ('mov',$1,'set',$2)", [did, doc]);
    return send(res, 200, { ok: true, ...out });
  }

  if (p === "/api/blob" && req.method === "POST") {
    const buf = await readBody(req, 8e6);
    const ctype = blobTipo(req);
    if (!ctype) return send(res, 415, { error: "tipo de archivo no permitido" });
    { const c = await cuota(quienTxt(yo), buf.length, yo.nombre ? CUOTA.equipo : { n: CUOTA.equipo.n * 3, mb: CUOTA.equipo.mb * 3 }); if (c) return send(res, 429, { error: c }); }
    const id = crypto.randomBytes(16).toString("hex");
    await pool.query("INSERT INTO blobs (id, ctype, data, dueno) VALUES ($1,$2,$3,$4)", [id, ctype, buf, quienTxt(yo)]);
    return send(res, 200, { id });
  }
  const mb = /^\/_blob\/([0-9a-f]{32})$/.exec(p);
  if (mb) {
    const r = await pool.query("SELECT ctype, data FROM blobs WHERE id = $1", [mb[1]]);
    if (!r.rows.length) return send(res, 404, { error: "no existe" });
    res.writeHead(200, blobHdr(r.rows[0].ctype));
    return res.end(r.rows[0].data);
  }

  /* ---------- Dirección: break-even y semáforo (solo con la clave de dirección) ---------- */
  if (p === "/api/dir/login" && req.method === "POST") {
    if (!DIR_PASSWORD) return send(res, 503, { error: "apagada" });
    const ip = clientIp(req);
    if (tooMany(ip)) return send(res, 429, { error: "Demasiados intentos. Esperá 15 minutos." });
    const body = (await jsonBody(req, 4096));
    if (!sameSecret(String(body.clave || ""), DIR_PASSWORD)) { tries.get(ip).push(Date.now()); return send(res, 401, { error: "Clave incorrecta." }); }
    setCookie(res, "fqd");
    return send(res, 200, { ok: true });
  }
  if (p === "/api/dir" && req.method === "GET") {
    if (!DIR_PASSWORD) return send(res, 200, { on: false });
    if (!dirOk(req)) return send(res, 200, { on: true, ok: false });
    const r = await pool.query("SELECT id, k, v, at FROM dir_log ORDER BY id");
    return send(res, 200, { on: true, ok: true, log: r.rows.map(x => ({ id: String(x.id), k: x.k, v: x.v, at: x.at })) });
  }
  // Cada cambio es un renglón nuevo: nunca se pisa ni se borra lo anterior (queda el historial).
  if (p === "/api/dir/write" && req.method === "POST") {
    if (!dirOk(req)) return send(res, 403, { error: "clave" });
    const body = (await jsonBody(req, 1e5));
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length || items.length > 200 || items.some(x => typeof x.k !== "string" || !/^[\w.:-]{1,80}$/.test(x.k)))
      return send(res, 400, { error: "operación inválida" });
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const x of items) await client.query("INSERT INTO dir_log (k, v) VALUES ($1, $2)", [x.k, JSON.stringify(x.v === undefined ? null : x.v)]);
      await client.query("COMMIT");
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }
    finally { client.release(); }
    return send(res, 200, { ok: true });
  }
  // Accesos de médicos: solo con la clave de dirección. El código se muestra una sola vez; se guarda su huella.
  if (p === "/api/dir/medicos" && req.method === "GET") {
    if (!dirOk(req)) return send(res, 403, { error: "clave" });
    const r = await pool.query("SELECT nombre, at FROM medicos ORDER BY nombre");
    return send(res, 200, { medicos: r.rows });
  }
  if (p === "/api/dir/medico" && req.method === "POST") {
    if (!dirOk(req)) return send(res, 403, { error: "clave" });
    const body = (await jsonBody(req, 4096));
    const nombre = String(body.nombre || "").trim();
    if (!nombre || nombre.length > 120) return send(res, 400, { error: "operación inválida" });
    if (body.quitar) {
      await pool.query("DELETE FROM medicos WHERE nombre = $1", [nombre]);
      await pool.query("INSERT INTO doc_history (col, id, op, body) VALUES ('medico', $1, 'quitar-acceso', '{}')", [nombre]);
      return send(res, 200, { ok: true });
    }
    const codigo = newCode();
    await pool.query("INSERT INTO medicos (nombre, code_hash) VALUES ($1,$2) ON CONFLICT (nombre) DO UPDATE SET code_hash = EXCLUDED.code_hash, at = now()", [nombre, sha(codigo)]);
    await pool.query("INSERT INTO doc_history (col, id, op, body) VALUES ('medico', $1, 'nuevo-codigo', '{}')", [nombre]);
    return send(res, 200, { codigo: codigo.slice(0, 5) + "-" + codigo.slice(5) });
  }
  // Cirugías de la agenda de Treelan, por mes y grupo (las lee el servidor solo, una vez por día).
  if (p === "/api/dir/treelan" && req.method === "GET") {
    if (!dirOk(req)) return send(res, 403, { error: "clave" });
    return send(res, 200, await TL.resumen());
  }
  if (p === "/api/dir/treelan/leer" && req.method === "POST") {
    if (!dirOk(req)) return send(res, 403, { error: "clave" });
    if (!TL.configurado()) return send(res, 503, { error: "Faltan TREELAN_USER y TREELAN_PASS en Render" });
    const r = await TL.leer("botón");
    return send(res, r.ok ? 200 : 502, r);
  }
  /* ---------- usuarios y claves: solo Juan con la clave de Dirección ---------- */
  if (p.startsWith("/api/dir/usuario") && !(dirOk(req) && (yo.comun || yo.rol === "dir"))) return send(res, 403, { error: "clave" });
  if (p === "/api/dir/usuarios" && req.method === "GET") {
    const r = await pool.query(`SELECT u.nombre, u.rol, u.activo, u.clave_hash IS NOT NULL AS clave, u.clave_propia AS propia, u.at,
      (SELECT count(*) FROM sesiones s WHERE s.nombre = u.nombre AND s.vence > now())::int AS sesiones,
      (SELECT max(at) FROM sesiones s WHERE s.nombre = u.nombre) AS ultima FROM usuarios u ORDER BY u.activo DESC, u.nombre`);
    return send(res, 200, { usuarios: r.rows, claveComun: await claveComun() });
  }
  if (p === "/api/dir/usuario" && req.method === "POST") {
    const b = (await jsonBody(req, 4096));
    const nombre = String(b.nombre || "").trim().replace(/\s+/g, " "), acc = String(b.accion || "");
    const log = (op, extra = {}) => pool.query("INSERT INTO doc_history (col, id, op, body, usuario) VALUES ('usuario', $1, $2, $3, $4)", [nombre || "-", op, extra, quienTxt(yo)]);
    if (acc === "clave-comun") {
      await pool.query("INSERT INTO ajustes (k, v) VALUES ('clave_comun', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [JSON.stringify(!!b.activa)]);
      await log(b.activa ? "clave-comun-encendida" : "clave-comun-apagada"); return send(res, 200, { ok: true });
    }
    if (!nombre || nombre.length > 60 || /[<>"]/.test(nombre)) return send(res, 400, { error: "Nombre inválido." });
    if (acc === "crear") {
      if (!ROLES.has(b.rol)) return send(res, 400, { error: "Perfil inválido." });
      const ini = ROLES_CLAVE_INICIAL.includes(b.rol);
      const r = await pool.query("INSERT INTO usuarios (nombre, rol, clave_hash) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [nombre, b.rol, ini ? hashClave(normCode(CLAVE_INICIAL)) : null]);
      if (!r.rowCount) return send(res, 409, { error: "Ya existe un usuario con ese nombre." });
      await log("crear", { rol: b.rol, claveInicial: ini }); return send(res, 200, { ok: true, claveInicial: ini ? CLAVE_INICIAL : null });
    }
    const ex = await pool.query("SELECT rol FROM usuarios WHERE nombre = $1", [nombre]);
    if (!ex.rows.length) return send(res, 404, { error: "No existe ese usuario." });
    if (acc === "clave") {
      const c = newCode(), txt = c.slice(0, 5) + "-" + c.slice(5);
      await pool.query("UPDATE usuarios SET clave_hash = $2, clave_propia = false, activo = true WHERE nombre = $1", [nombre, hashClave(normCode(txt))]);
      await pool.query("DELETE FROM sesiones WHERE nombre = $1", [nombre]);
      await log("nueva-clave"); return send(res, 200, { clave: txt });
    }
    // Volver a la clave inicial (para quien se olvidó la suya): entra con Golf2026 y tiene que elegir otra.
    if (acc === "inicial") {
      await pool.query("UPDATE usuarios SET clave_hash = $2, clave_propia = false, activo = true WHERE nombre = $1", [nombre, hashClave(normCode(CLAVE_INICIAL))]);
      await pool.query("DELETE FROM sesiones WHERE nombre = $1", [nombre]);
      await log("clave-inicial"); return send(res, 200, { ok: true, claveInicial: CLAVE_INICIAL });
    }
    if (acc === "desactivar" || acc === "activar") {
      await pool.query("UPDATE usuarios SET activo = $2 WHERE nombre = $1", [nombre, acc === "activar"]);
      if (acc === "desactivar") await pool.query("DELETE FROM sesiones WHERE nombre = $1", [nombre]);
      await log(acc); return send(res, 200, { ok: true });
    }
    // Cambiar el perfil (2026-12-16: un usuario creado con el perfil equivocado no tenía cómo corregirse). Cierra sus sesiones
    // para que entre de nuevo con los permisos nuevos. Juan no se cambia a sí mismo.
    if (acc === "rol") {
      if (!ROLES.has(b.rol)) return send(res, 400, { error: "Perfil inválido." });
      if (nombre === "Juan") return send(res, 400, { error: "El perfil de Juan no se cambia." });
      await pool.query("UPDATE usuarios SET rol = $2 WHERE nombre = $1", [nombre, b.rol]);
      await pool.query("DELETE FROM sesiones WHERE nombre = $1", [nombre]);
      await log("cambiar-perfil", { antes: ex.rows[0].rol, rol: b.rol }); return send(res, 200, { ok: true });
    }
    if (acc === "cerrar") { await pool.query("DELETE FROM sesiones WHERE nombre = $1", [nombre]); await log("cerrar-sesiones"); return send(res, 200, { ok: true }); }
    return send(res, 400, { error: "Acción inválida." });
  }
  if (p === "/api/dir/salir" && req.method === "POST") {
    return send(res, 200, { ok: true }, "application/json; charset=utf-8", { "Set-Cookie": "fqd=; Path=/; Max-Age=0" });
  }

  // Copia de seguridad: todo en un JSON
  if (p === "/api/backup" && req.method === "GET") {
    // Toda la base, sueldos y caja incluidos: solo con la clave de Dirección (SEG-12).
    if (!dirOk(req)) return send(res, 403, { error: "La copia completa necesita la clave de Dirección." });
    const r = await pool.query("SELECT col, id, data, created_at, updated_at FROM docs ORDER BY seq");
    const dir = dirOk(req) ? (await pool.query("SELECT id, k, v, at FROM dir_log ORDER BY id")).rows : undefined;
    return send(res, 200, { exportado: new Date().toISOString(), docs: r.rows, dir }, "application/json; charset=utf-8",
      { "Content-Disposition": `attachment; filename="farmacia-backup-${new Date().toISOString().slice(0, 10)}.json"` });
  }

  send(res, 404, { error: "no existe" });
}

async function handleMed(req, res, url, p) {
  if (p === "/medico" && req.method === "POST") {
    const ip = clientIp(req), html = "text/html; charset=utf-8";
    if (tooMany(ip)) return send(res, 429, MLOGIN.replace("<!--ERR-->", "<p class=err>Demasiados intentos. Esperá 15 minutos.</p>"), html);
    const form = new URLSearchParams((await readBody(req, 4096)).toString());
    const code = normCode(form.get("codigo"));
    const r = code ? await pool.query("SELECT nombre, code_hash FROM medicos WHERE code_hash = $1", [sha(code)]) : { rows: [] };
    if (!r.rows.length) { tries.get(ip).push(Date.now()); return send(res, 401, MLOGIN.replace("<!--ERR-->", "<p class=err>Código incorrecto.</p>"), html); }
    setMedCookie(res, r.rows[0].nombre, r.rows[0].code_hash);
    res.writeHead(303, { Location: "/medico" }); return res.end();
  }
  const med = await medAuth(req);
  if (p === "/medico") return send(res, 200, med ? appMed(med) : MLOGIN, "text/html; charset=utf-8");
  if (p === "/m/salir") { res.writeHead(303, { Location: "/medico", "Set-Cookie": "fqm=; Path=/; Max-Age=0" }); return res.end(); }
  if (!med) return send(res, 401, { error: "login" });
  if (p === "/m/shim.js") return send(res, 200, SHIM, "text/javascript; charset=utf-8");

  // Solo sus cirugías, sus cargos, sus pagos y su ficha. Nada de stock, compras ni otros médicos.
  if (p === "/m/api/docs" && req.method === "GET") {
    let since = Math.max(0, parseInt(url.searchParams.get("since") || "0", 10) || 0);
    // Nombres unidos a su cuenta por Juan (registros t:"malias" {de, a}): también se le mandan esos registros.
    const al = await pool.query(`SELECT data->>'de' AS de, data->>'a' AS a FROM docs WHERE col = 'mov' AND data->>'t' = 'malias' AND data->'anul' IS NULL`);
    const noms = new Set([med]);
    for (let k = 0; k < 6; k++) for (const x of al.rows) if (noms.has(x.a) && x.de) noms.add(x.de);
    const nk = [...noms].sort().join("|"); if (url.searchParams.get("nk") !== nk) since = 0;
    if (await seqAtras(since)) return send(res, 200, { reset: true, seq: "0", nk, docs: [] });
    const r = await pool.query(`SELECT col, id, data, seq FROM docs WHERE col = 'mov' AND seq > $1 AND (
        (data->>'t' = 'cx' AND (data->>'cirujano' = ANY($2) OR data->>'cobra' = ANY($2))) OR (data->>'t' IN ('mcargo','mcobro','mficha','mhist') AND data->>'med' = ANY($2))
        OR (data->>'t' = 'mhist' AND data->>'cobra' = ANY($2)) OR (data->>'t' = 'malias' AND data->>'a' = ANY($2)))
      ORDER BY seq LIMIT 5000`, [since, [...noms]]);
    const max = r.rows.length ? r.rows[r.rows.length - 1].seq : since;
    return send(res, 200, { seq: String(max), nk, docs: r.rows.map(x => ({ col: x.col, id: x.id, data: x.data })) });
  }
  // Lo único que el médico puede escribir: renglones nuevos de su propia ficha. Nunca pisa un registro existente.
  if (p === "/m/api/write" && req.method === "POST") {
    const body = (await jsonBody(req, 1e5));
    const ops = Array.isArray(body.ops) ? body.ops : [], done = [];
    // El médico solo puede adjuntar archivos que subió él mismo (SEG-17).
    const ids = ops.map(o => o && o.data && o.data.blob).filter(x => /^[0-9a-f]{32}$/.test(x || ""));
    const misBlobs = new Set(ids.length ? (await pool.query("SELECT id FROM blobs WHERE id = ANY($1) AND dueno = $2", [ids, "medico:" + med])).rows.map(x => x.id) : []);
    // Primero se valida todo el lote y después se guarda en una sola transacción: o entra todo o nada (TST-10).
    const filas = [];
    for (const o of ops) {
      const d = o && o.data;
      if (!o || o.op !== "set" || o.col !== "mov" || typeof o.id !== "string" || !/^[\w.:-]{1,100}$/.test(o.id) || !d || typeof d !== "object" || Array.isArray(d) || d.t !== "mficha" || d.med !== med)
        throw Object.assign(new Error("operación inválida"), { code: 400 });
      filas.push([o, { t: "mficha", med, campo: String(d.campo || "").slice(0, 20), v: String(d.v || "").slice(0, 200).replace(/\u0000/g, ""), blob: /^[0-9a-f]{32}$/.test(d.blob || "") && misBlobs.has(d.blob) ? d.blob : "", venc: /^\d{4}-\d\d-\d\d$/.test(d.venc || "") ? d.venc : "", por: med, ts: new Date().toISOString() }]);
    }
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1)", [LOCK_ESCRITURA]);
      for (const [o, data] of filas) {
        const r = await client.query("INSERT INTO docs (col, id, data) VALUES ('mov',$1,$2) ON CONFLICT (col, id) DO NOTHING", [o.id, data]);
        if (r.rowCount) await client.query("INSERT INTO doc_history (col, id, op, body, usuario, ip) VALUES ('mov',$1,'set',$2,$3,$4)", [o.id, data, "medico:" + med, clientIp(req)]);
        done.push(o.k);
      }
      await client.query("COMMIT");
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }
    finally { client.release(); }
    return send(res, 200, { done });
  }
  if (p === "/m/api/blob" && req.method === "POST") {
    const buf = await readBody(req, 8e6);
    const ctype = blobTipo(req);
    if (!ctype) return send(res, 415, { error: "tipo de archivo no permitido" });
    { const c = await cuota("medico:" + med, buf.length, CUOTA.medico); if (c) return send(res, 429, { error: c }); }
    const id = crypto.randomBytes(16).toString("hex");
    await pool.query("INSERT INTO blobs (id, ctype, data, dueno) VALUES ($1,$2,$3,$4)", [id, ctype, buf, "medico:" + med]);
    return send(res, 200, { id });
  }
  const mb = /^\/m\/_blob\/([0-9a-f]{32})$/.exec(p);
  if (mb) {
    const r = await pool.query(`SELECT b.ctype, b.data FROM blobs b WHERE b.id = $1 AND EXISTS (
      SELECT 1 FROM docs d WHERE d.col = 'mov' AND d.data->>'t' = 'mficha' AND d.data->>'med' = $2 AND d.data->>'blob' = $1)`, [mb[1], med]);
    if (!r.rows.length) return send(res, 404, { error: "no existe" });
    res.writeHead(200, blobHdr(r.rows[0].ctype));
    return res.end(r.rows[0].data);
  }
  return send(res, 404, { error: "no existe" });
}

http.createServer((req, res) => {
  handle(req, res).catch(e => {
    console.error(e);
    if (!res.headersSent) send(res, e.code >= 400 && e.code < 500 ? e.code : 500, { error: e.code >= 400 && e.code < 500 ? e.message : "error del servidor" });
  });
}).listen(PORT, () => console.log("Farmacia escuchando en el puerto " + PORT));

TL = treelanMod(pool);
migrate().then(() => TL.migrar()).then(() => { console.log("Base lista"); TL.iniciar(); }).catch(e => { console.error("No se pudo preparar la base:", e.message); process.exit(1); });
