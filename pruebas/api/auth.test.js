// API: entrada con clave común, cookie firmada y freno de intentos.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, ip } = require("../lib/h");

test("healthz responde sin sesión", async () => {
  const r = await req("/healthz");
  assert.equal(r.status, 200); assert.deepEqual(r.data, { ok: true });
});

test("login con la clave correcta da cookie fq HttpOnly y redirige a /", async () => {
  const r = await login();
  assert.equal(r.status, 303); assert.equal(r.headers.get("location"), "/");
  assert.match(r.cookie, /^fq=\d+\.[0-9a-f]{64}$/);
  assert.match(r.setCookie[0], /HttpOnly/); assert.match(r.setCookie[0], /SameSite=Lax/);
});

test("login con clave incorrecta da 401 y no da cookie", async () => {
  const r = await login("otra");
  assert.equal(r.status, 401); assert.equal(r.cookie, ""); assert.match(r.text, /Clave incorrecta/);
});

test("sin cookie: /api/* responde 401 JSON y / redirige a /login", async () => {
  for (const p of ["/api/docs", "/api/backup", "/_blob/" + "0".repeat(32)]) {
    const r = await req(p); assert.equal(r.status, 401, p); assert.deepEqual(r.data, { error: "login" });
  }
  const w = await req("/api/write", { method: "POST", body: { ops: [] } }); assert.equal(w.status, 401);
  const h = await req("/", { json: false }); assert.equal(h.status, 303); assert.equal(h.headers.get("location"), "/login");
});

test("cookie adulterada o vencida es rechazada", async () => {
  const { cookie } = await login();
  const [, val] = cookie.split("=");
  const [exp, sig] = val.split(".");
  const otraFirma = "fq=" + exp + "." + (sig[0] === "a" ? "b" : "a") + sig.slice(1);
  assert.equal((await req("/api/docs", { cookie: otraFirma })).status, 401);
  const vencida = "fq=" + (Date.now() - 1000) + "." + sig;
  assert.equal((await req("/api/docs", { cookie: vencida })).status, 401);
  const masLarga = "fq=" + (+exp + 864e5 * 365) + "." + sig; // estirar la fecha invalida la firma
  assert.equal((await req("/api/docs", { cookie: masLarga })).status, 401);
});

test("freno de intentos: al 11.º intento desde la misma IP responde 429 (aunque la clave sea correcta)", async () => {
  const x = ip();
  for (let i = 0; i < 10; i++) assert.equal((await login("mal" + i, x)).status, 401, "intento " + (i + 1));
  const r = await login("prueba", x);
  assert.equal(r.status, 429); assert.match(r.text, /Demasiados intentos/);
});

test("TST-03: el freno no se puede evadir cambiando X-Forwarded-For", async () => {
  // Un atacante manda 30 claves desde la misma conexión, cambiando solo el encabezado. El proxy (Render) agrega
  // la IP real al final: aquí se simula con un último valor fijo.
  let bloqueos = 0;
  for (let i = 0; i < 30; i++) { const r = await login("adivinanza" + i, "203.0.113." + (i + 1) + ", 198.51.100.77"); if (r.status === 429) bloqueos++; }
  assert.ok(bloqueos > 0, "30 intentos fallidos seguidos sin ningún 429: el freno no actúa");
});

test("TST-14 (clave del equipo): /salir debería invalidar la sesión en el servidor", { todo: "Con la clave del equipo la sesión no se puede revocar una por una: se corta cambiando APP_PASSWORD o apagando la clave del equipo. Con usuario propio sí (ver usuarios.test.js)" }, async () => {
  const { cookie } = await login();
  const s = await req("/salir", { cookie, json: false });
  assert.equal(s.status, 303);
  const r = await req("/api/docs", { cookie }); // alguien que copió la cookie antes de salir
  assert.equal(r.status, 401, "la cookie copiada sigue válida (hasta 180 días)");
});

test("clave de Dirección: incorrecta 401, correcta da cookie fqd", async () => {
  const { cookie } = await login();
  const mal = await req("/api/dir/login", { method: "POST", cookie, body: { clave: "x" } });
  assert.equal(mal.status, 401);
  const ok = await req("/api/dir/login", { method: "POST", cookie, body: { clave: "dir" } });
  assert.equal(ok.status, 200); assert.ok(ok.setCookie.some(c => c.startsWith("fqd=")));
});
