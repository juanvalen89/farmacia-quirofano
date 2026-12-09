// Servidor de la Farmacia de Quirófano.
// Sirve la aplicación (public/app.html) y guarda los datos en una base Postgres compartida,
// para que todas las usuarias vean lo mismo. Entrada con una clave común (APP_PASSWORD).
// Los registros nunca se borran: solo se agregan o se marcan (por ejemplo, anulados).
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");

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
});

async function migrate() {
  await pool.query(`
    CREATE SEQUENCE IF NOT EXISTS doc_seq;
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
    CREATE TABLE IF NOT EXISTS blobs (
      id text PRIMARY KEY, ctype text NOT NULL, data bytea NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now());
  `);
}

/* ---------- sesión con cookie firmada ---------- */
function sign(v) { return crypto.createHmac("sha256", SECRET).update(v).digest("hex"); }
// name "fq" = entrada a la app; "fqd" = sección Dirección (firma distinta, depende de DIR_PASSWORD).
function cookieOk(req, name = "fq") {
  const m = new RegExp("(?:^|;\\s*)" + name + "=([^;]+)").exec(req.headers.cookie || "");
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split(".");
  if (!exp || !sig || +exp < Date.now()) return false;
  const good = sign(name === "fq" ? exp : name + ":" + DIR_PASSWORD + ":" + exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
function setCookie(res, name = "fq") {
  const exp = String(Date.now() + DAYS * 864e5);
  const v = sign(name === "fq" ? exp : name + ":" + DIR_PASSWORD + ":" + exp);
  res.setHeader("Set-Cookie", `${name}=${encodeURIComponent(exp + "." + v)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DAYS * 86400}` + (process.env.RENDER ? "; Secure" : ""));
}
function sameSecret(a, b) {
  return crypto.timingSafeEqual(crypto.createHash("sha256").update(a).digest(), crypto.createHash("sha256").update(b).digest());
}
const dirOk = req => !!DIR_PASSWORD && cookieOk(req, "fqd");
// Freno simple a intentos de clave: 10 por IP cada 15 minutos.
const tries = new Map();
function tooMany(ip) {
  const now = Date.now(), t = (tries.get(ip) || []).filter(x => now - x < 15 * 60e3);
  tries.set(ip, t); return t.length >= 10;
}

/* ---------- utilidades HTTP ---------- */
function send(res, code, body, type = "application/json; charset=utf-8", extra = {}) {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}
function readBody(req, limit) {
  return new Promise((ok, ko) => {
    const chunks = []; let n = 0;
    req.on("data", c => { n += c.length; if (n > limit) { ko(Object.assign(new Error("too big"), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on("end", () => ok(Buffer.concat(chunks)));
    req.on("error", ko);
  });
}
function clientIp(req) { return (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress; }

const LOGIN = fs.readFileSync(path.join(__dirname, "public", "login.html"), "utf8");
const SHIM = fs.readFileSync(path.join(__dirname, "public", "shim.js"), "utf8");
const APP = fs.readFileSync(path.join(__dirname, "public", "app.html"), "utf8")
  .replace("<body>", '<body>\n<script src="/shim.js"></script>');

async function handle(req, res) {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;

  if (p === "/healthz") return send(res, 200, { ok: true });

  if (p === "/login") {
    if (req.method === "POST") {
      const ip = clientIp(req);
      if (tooMany(ip)) return send(res, 429, LOGIN.replace("<!--ERR-->", "<p class=err>Demasiados intentos. Esperá 15 minutos.</p>"), "text/html; charset=utf-8");
      const form = new URLSearchParams((await readBody(req, 4096)).toString());
      const pw = form.get("clave") || "";
      const a = crypto.createHash("sha256").update(pw).digest(), b = crypto.createHash("sha256").update(PASSWORD).digest();
      if (crypto.timingSafeEqual(a, b)) { setCookie(res); res.writeHead(303, { Location: "/" }); return res.end(); }
      tries.get(ip).push(Date.now());
      return send(res, 401, LOGIN.replace("<!--ERR-->", "<p class=err>Clave incorrecta.</p>"), "text/html; charset=utf-8");
    }
    return send(res, 200, LOGIN, "text/html; charset=utf-8");
  }

  if (!cookieOk(req)) {
    if (p.startsWith("/api/") || p.startsWith("/_blob/")) return send(res, 401, { error: "login" });
    res.writeHead(303, { Location: "/login" }); return res.end();
  }

  if (p === "/" && req.method === "GET") return send(res, 200, APP, "text/html; charset=utf-8");
  if (p === "/shim.js") return send(res, 200, SHIM, "text/javascript; charset=utf-8");
  if (p === "/salir") { res.writeHead(303, { Location: "/login", "Set-Cookie": "fq=; Path=/; Max-Age=0" }); return res.end(); }

  // Lectura: todos los documentos cambiados después de "since" (número de secuencia).
  if (p === "/api/docs" && req.method === "GET") {
    const since = Math.max(0, parseInt(url.searchParams.get("since") || "0", 10) || 0);
    const r = await pool.query("SELECT col, id, data, seq FROM docs WHERE seq > $1 ORDER BY seq LIMIT 5000", [since]);
    const max = r.rows.length ? r.rows[r.rows.length - 1].seq : since;
    return send(res, 200, { seq: String(max), docs: r.rows.map(x => ({ col: x.col, id: x.id, data: x.data })) });
  }

  // Escritura: varias operaciones en orden. op "set" crea o reemplaza, op "update" mezcla campos.
  if (p === "/api/write" && req.method === "POST") {
    const body = JSON.parse((await readBody(req, 2e6)).toString() || "{}");
    const ops = Array.isArray(body.ops) ? body.ops : [];
    const done = [];
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const o of ops) {
        if (!COLS.has(o.col) || typeof o.id !== "string" || !/^[\w.:-]{1,100}$/.test(o.id) || !o.data || typeof o.data !== "object" || Array.isArray(o.data))
          throw Object.assign(new Error("operación inválida"), { code: 400 });
        if (o.op === "set") {
          await client.query(`INSERT INTO docs (col, id, data) VALUES ($1,$2,$3)
            ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, seq = nextval('doc_seq'), updated_at = now()`, [o.col, o.id, o.data]);
        } else if (o.op === "update") {
          await client.query(`INSERT INTO docs (col, id, data) VALUES ($1,$2,$3)
            ON CONFLICT (col, id) DO UPDATE SET data = docs.data || EXCLUDED.data, seq = nextval('doc_seq'), updated_at = now()`, [o.col, o.id, o.data]);
        } else throw Object.assign(new Error("operación inválida"), { code: 400 });
        await client.query("INSERT INTO doc_history (col, id, op, body) VALUES ($1,$2,$3,$4)", [o.col, o.id, o.op, o.data]);
        done.push(o.k);
      }
      await client.query("COMMIT");
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }
    finally { client.release(); }
    return send(res, 200, { done });
  }

  // Fotos de facturas
  if (p === "/api/blob" && req.method === "POST") {
    const buf = await readBody(req, 8e6);
    const ctype = String(req.headers["content-type"] || "application/octet-stream").slice(0, 100);
    if (!/^(image\/|application\/pdf)/.test(ctype)) return send(res, 415, { error: "tipo de archivo no permitido" });
    const id = crypto.randomBytes(16).toString("hex");
    await pool.query("INSERT INTO blobs (id, ctype, data) VALUES ($1,$2,$3)", [id, ctype, buf]);
    return send(res, 200, { id });
  }
  const mb = /^\/_blob\/([0-9a-f]{32})$/.exec(p);
  if (mb) {
    const r = await pool.query("SELECT ctype, data FROM blobs WHERE id = $1", [mb[1]]);
    if (!r.rows.length) return send(res, 404, { error: "no existe" });
    res.writeHead(200, { "Content-Type": r.rows[0].ctype, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" });
    return res.end(r.rows[0].data);
  }

  /* ---------- Dirección: break-even y semáforo (solo con la clave de dirección) ---------- */
  if (p === "/api/dir/login" && req.method === "POST") {
    if (!DIR_PASSWORD) return send(res, 503, { error: "apagada" });
    const ip = clientIp(req);
    if (tooMany(ip)) return send(res, 429, { error: "Demasiados intentos. Esperá 15 minutos." });
    const body = JSON.parse((await readBody(req, 4096)).toString() || "{}");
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
    const body = JSON.parse((await readBody(req, 1e5)).toString() || "{}");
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
  if (p === "/api/dir/salir" && req.method === "POST") {
    return send(res, 200, { ok: true }, "application/json; charset=utf-8", { "Set-Cookie": "fqd=; Path=/; Max-Age=0" });
  }

  // Copia de seguridad: todo en un JSON
  if (p === "/api/backup" && req.method === "GET") {
    const r = await pool.query("SELECT col, id, data, created_at, updated_at FROM docs ORDER BY seq");
    const dir = dirOk(req) ? (await pool.query("SELECT id, k, v, at FROM dir_log ORDER BY id")).rows : undefined;
    return send(res, 200, { exportado: new Date().toISOString(), docs: r.rows, dir }, "application/json; charset=utf-8",
      { "Content-Disposition": `attachment; filename="farmacia-backup-${new Date().toISOString().slice(0, 10)}.json"` });
  }

  send(res, 404, { error: "no existe" });
}

http.createServer((req, res) => {
  handle(req, res).catch(e => {
    console.error(e);
    if (!res.headersSent) send(res, e.code >= 400 && e.code < 500 ? e.code : 500, { error: e.code >= 400 && e.code < 500 ? e.message : "error del servidor" });
  });
}).listen(PORT, () => console.log("Farmacia escuchando en el puerto " + PORT));

migrate().then(() => console.log("Base lista")).catch(e => { console.error("No se pudo preparar la base:", e.message); process.exit(1); });
