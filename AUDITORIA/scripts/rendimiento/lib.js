// Utilidades comunes de los scripts de rendimiento (auditoría 2). Solo 127.0.0.1.
"use strict";
const { execSync } = require("child_process");
const PORT = process.env.PORT || 4111, B = "http://127.0.0.1:" + PORT;
const rip = () => "10." + [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 250)).join(".");
const ck = (r, n) => { const c = (r.headers.getSetCookie() || []).find(x => x.startsWith(n + "=")); return c ? c.split(";")[0] : ""; };
async function loginComun() { const r = await fetch(B + "/login", { method: "POST", body: "clave=prueba", headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Forwarded-For": rip() }, redirect: "manual" }); return ck(r, "fq"); }
async function loginDir(fq) { const r = await fetch(B + "/api/dir/login", { method: "POST", headers: { cookie: fq, "Content-Type": "application/json", "X-Forwarded-For": rip() }, body: JSON.stringify({ clave: "dir" }) }); return fq + "; " + ck(r, "fqd"); }
// crea (si falta) un usuario personal con ese rol, le genera clave y devuelve {nombre, clave, cookie}
async function usuario(rol, nombre) {
  const cd = await loginDir(await loginComun()); const H = { cookie: cd, "Content-Type": "application/json" };
  await fetch(B + "/api/dir/usuario", { method: "POST", headers: H, body: JSON.stringify({ accion: "crear", nombre, rol }) });
  const c = await (await fetch(B + "/api/dir/usuario", { method: "POST", headers: H, body: JSON.stringify({ accion: "clave", nombre }) })).json();
  const r = await entrar(nombre, c.clave);
  return { nombre, clave: c.clave, cookie: ck(r, "fqu") };
}
async function entrar(usuario, clave) { return fetch(B + "/login", { method: "POST", body: new URLSearchParams({ usuario, clave }), headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Forwarded-For": rip() }, redirect: "manual" }); }
const pid = () => require("fs").readFileSync("/tmp/a2perf/srv-" + PORT + ".pid", "utf8").trim();
const rss = () => { try { return +execSync("ps -o rss= -p " + pid()).toString().trim() / 1024; } catch { return 0; } };
const cpuS = () => { try { const s = require("fs").readFileSync("/proc/" + pid() + "/stat", "utf8").split(" "); return (+s[13] + +s[14]) / 100; } catch { return 0; } }; // segundos de CPU (user+sys) del proceso Node
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1); };
const stats = a => ({ n: a.length, p50: pct(a, .5), p95: pct(a, .95), p99: pct(a, .99), max: pct(a, 1) });
const sql = (db, q) => execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d ${db} -tAc "${q}"`).toString().trim();
module.exports = { B, PORT, rip, ck, loginComun, loginDir, usuario, entrar, pid, rss, cpuS, pct, stats, sql };
