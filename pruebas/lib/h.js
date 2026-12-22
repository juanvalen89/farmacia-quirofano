// Utilidades comunes de la batería de pruebas (node:test, sin dependencias nuevas).
// Variables: BASE_URL (por defecto http://127.0.0.1:4008), APP_PASSWORD (prueba), DIR_PASSWORD (dir),
// DATABASE_URL (postgres://postgres@127.0.0.1:5433/audit_testing), REPO (carpeta de la app, solo lectura).
"use strict";
const path = require("path");
const crypto = require("crypto");
const BASE = process.env.BASE_URL || "http://127.0.0.1:4008";
const APP_PASSWORD = process.env.APP_PASSWORD || "prueba";
const DIR_PASSWORD = process.env.DIR_PASSWORD || "dir";
const REPO = process.env.REPO || path.join(__dirname, "..", "..");
const DATABASE_URL = process.env.DATABASE_URL || "postgres://postgres@127.0.0.1:5433/audit_testing";

// Cada prueba usa una IP "propia" en X-Forwarded-For para no gastar el cupo de intentos de otra
// (el server cuenta intentos por el primer valor de ese encabezado: ver TST-03).
const ip = () => "10." + [1, 2, 3].map(() => crypto.randomInt(1, 254)).join(".");
const uid = (p = "t") => p + "-" + Date.now().toString(36) + "-" + crypto.randomBytes(3).toString("hex");

// Nombre de médico que la app no confunde con otro. Con uid() (hora en base 36) dos médicos creados en la misma corrida pueden
// quedar con una palabra igual o casi igual ("mxyo"); la app avisa "se parece a…" y pide tocar Guardar otra vez, y la prueba
// falla según la hora en que corra. Palabras de 3 letras: el control de parecidos solo compara palabras de 4 o más.
const nombreMed = () => { const tri = () => Array.from({ length: 3 }, () => String.fromCharCode(97 + crypto.randomInt(26))).join(""); return "Dr " + tri() + " " + tri() + " " + tri(); };

async function req(p, { method = "GET", cookie = "", body, headers = {}, xff = ip(), json = true, redirect = "manual" } = {}) {
  const h = { "X-Forwarded-For": xff, ...headers };
  if (cookie) h.Cookie = cookie;
  let b = body;
  if (body !== undefined && typeof body === "object" && !Buffer.isBuffer(body) && !(body instanceof URLSearchParams)) { b = JSON.stringify(body); h["Content-Type"] = h["Content-Type"] || "application/json"; }
  const r = await fetch(BASE + p, { method, headers: h, body: b, redirect });
  const txt = await r.text();
  let data = txt; if (json) { try { data = JSON.parse(txt); } catch { /* html o vacío */ } }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  return { status: r.status, data, text: txt, headers: r.headers, setCookie: sc };
}
const cookieFrom = (setCookie, name) => { const c = setCookie.find(x => x.startsWith(name + "=")); return c ? c.split(";")[0] : ""; };

async function login(clave = APP_PASSWORD, xff = ip()) {
  const r = await req("/login", { method: "POST", body: new URLSearchParams({ clave }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, xff, json: false });
  return { ...r, cookie: cookieFrom(r.setCookie, "fq") };
}
async function dirLogin(fq, clave = DIR_PASSWORD) {
  const r = await req("/api/dir/login", { method: "POST", cookie: fq, body: { clave } });
  return { ...r, cookie: cookieFrom(r.setCookie, "fqd") };
}
async function write(cookie, ops) {
  return req("/api/write", { method: "POST", cookie, body: { ops: ops.map((o, i) => ({ k: o.k || "k" + i, op: "set", col: "mov", ...o })) } });
}
async function docs(cookie, since = 0) { return (await req("/api/docs?since=" + since, { cookie })).data.docs; }
async function doc(cookie, id, col = "mov") { return (await docs(cookie)).find(d => d.col === col && d.id === id); }

// Acceso directo a la base de prueba (solo lectura de verificación) con el módulo pg de la app.
let pool;
function db() {
  if (!pool) { const { Pool } = require(path.join(REPO, "node_modules", "pg")); pool = new Pool({ connectionString: DATABASE_URL, max: 2 }); }
  return pool;
}
async function closeDb() { if (pool) await pool.end(); pool = null; }

// Usuarios propios (etapa 0, PR 43): crear uno con un perfil, darle clave y entrar.
let _cd = null;
async function cookieDir() { if (!_cd) { const C = (await login()).cookie; _cd = C + "; " + (await dirLogin(C)).cookie; } return _cd; }
async function entrar(usuario, clave) {
  const r = await req("/login", { method: "POST", body: new URLSearchParams({ usuario, clave }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false });
  return { ...r, cookie: cookieFrom(r.setCookie, "fqu") };
}
async function usuario(rol = "circ", nombre) {
  const CD = await cookieDir(); nombre = nombre || "Prueba " + uid("u").slice(2);
  await req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "crear", nombre, rol } });
  const gen = (await req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "clave", nombre } })).data.clave;
  // Con la clave generada solo se puede poner una propia (Juan 2026-12-17): se pone una y se sigue con esa sesión.
  const cookie = (await entrar(nombre, gen)).cookie, clave = "PROPIA" + gen.replace("-", "");
  await req("/api/mi-clave", { method: "POST", cookie, body: { nueva: clave } });
  return { nombre, clave, cookie };
}

module.exports = { nombreMed, usuario, entrar, cookieDir, BASE, APP_PASSWORD, DIR_PASSWORD, REPO, ip, uid, req, login, dirLogin, write, docs, doc, db, closeDb, cookieFrom };
