// Utilidades de la auditoría de seguridad 2 (solo 127.0.0.1:4102, datos sintéticos).
"use strict";
const crypto = require("crypto");
const BASE = process.env.BASE_URL || "http://127.0.0.1:4102";
const DBURL = process.env.DATABASE_URL || "postgres://postgres@127.0.0.1:5433/" + (process.env.DB || "a2_sec");
const ip = () => "10." + [1, 2, 3].map(() => crypto.randomInt(1, 254)).join(".");
const uid = (p = "s") => p + Date.now().toString(36) + crypto.randomBytes(3).toString("hex");
async function req(p, { method = "GET", cookie = "", body, headers = {}, xff = ip(), raw = false } = {}) {
  const h = { ...headers }; if (xff) h["X-Forwarded-For"] = xff;
  if (cookie) h.Cookie = cookie;
  let b = body;
  if (body !== undefined && typeof body === "object" && !Buffer.isBuffer(body) && !(body instanceof URLSearchParams)) { b = JSON.stringify(body); h["Content-Type"] = h["Content-Type"] || "application/json"; }
  const r = await fetch(BASE + p, { method, headers: h, body: b, redirect: "manual" });
  const buf = Buffer.from(await r.arrayBuffer()); const txt = raw ? "" : buf.toString();
  let data = txt; try { data = JSON.parse(txt); } catch {}
  return { status: r.status, data, text: txt, buf, headers: r.headers, setCookie: r.headers.getSetCookie() };
}
const ck = (sc, n) => { const c = sc.find(x => x.startsWith(n + "=")); return c ? c.split(";")[0] : ""; };
async function login(clave = "prueba", xff) { const r = await req("/login", { method: "POST", body: new URLSearchParams({ clave }), xff }); return { ...r, cookie: ck(r.setCookie, "fq") }; }
async function entrar(usuario, clave, xff) { const r = await req("/login", { method: "POST", body: new URLSearchParams({ usuario, clave }), xff }); return { ...r, cookie: ck(r.setCookie, "fqu") }; }
async function dirLogin(c, clave = "dir") { const r = await req("/api/dir/login", { method: "POST", cookie: c, body: { clave } }); return { ...r, cookie: ck(r.setCookie, "fqd") }; }
async function write(cookie, ops) { return req("/api/write", { method: "POST", cookie, body: { ops: ops.map((o, i) => ({ k: o.k || "k" + i, op: "set", col: "mov", ...o })) } }); }
async function docs(cookie, since = 0, extra = "") { const r = await req("/api/docs?since=" + since + extra, { cookie }); return r.data.docs || r; }
let pool; function db() { if (!pool) { const { Pool } = require("/home/user/farmacia-quirofano/node_modules/pg"); pool = new Pool({ connectionString: DBURL, max: 2 }); } return pool; }
const q = async (s, a) => (await db().query(s, a)).rows;
const out = (...a) => console.log(...a.map(x => typeof x === "string" ? x : JSON.stringify(x)));
module.exports = { BASE, ip, uid, req, ck, login, entrar, dirLogin, write, docs, db, q, out, end: async () => { if (pool) await pool.end(); } };
