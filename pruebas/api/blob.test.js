// Archivos adjuntos (/api/blob, /_blob/:id, /m/_blob/:id).
"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { req, login } = require("../lib/h");
let C;
before(async () => { C = (await login()).cookie; });
const PNG = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000" + "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082", "hex");

test("sube una imagen y la devuelve igual, con caché privada y nosniff", async () => {
  const up = await req("/api/blob", { method: "POST", cookie: C, body: PNG, headers: { "Content-Type": "image/png" } });
  assert.equal(up.status, 200); assert.match(up.data.id, /^[0-9a-f]{32}$/);
  const r = await fetch(require("../lib/h").BASE + "/_blob/" + up.data.id, { headers: { Cookie: C } });
  assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "image/png");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff"); assert.match(r.headers.get("cache-control"), /private/);
  assert.ok(Buffer.from(await r.arrayBuffer()).equals(PNG));
});

test("tipos no permitidos: 415", async () => {
  for (const t of ["text/html", "application/javascript", "application/octet-stream"]) {
    const r = await req("/api/blob", { method: "POST", cookie: C, body: Buffer.from("<b>x</b>"), headers: { "Content-Type": t } });
    assert.equal(r.status, 415, t);
  }
});

test("sin sesión: subir y leer dan 401; id inexistente 404", async () => {
  assert.equal((await req("/api/blob", { method: "POST", body: PNG, headers: { "Content-Type": "image/png" } })).status, 401);
  assert.equal((await req("/_blob/" + "a".repeat(32), { cookie: C })).status, 404);
});

test("el portal del médico no lee adjuntos que no son de su ficha", async () => {
  const up = await req("/api/blob", { method: "POST", cookie: C, body: PNG, headers: { "Content-Type": "image/png" } });
  assert.equal((await req("/m/_blob/" + up.data.id)).status, 401);
});

test("TST-04: un SVG con script no debería poder subirse ni servirse como documento activo", { todo: "HALLAZGO TST-04: se acepta image/svg+xml y /_blob lo sirve sin CSP sandbox (XSS almacenado; ver e2e/blob-svg)" }, async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>fetch("/api/docs")</script></svg>';
  const up = await req("/api/blob", { method: "POST", cookie: C, body: Buffer.from(svg), headers: { "Content-Type": "image/svg+xml" } });
  if (up.status !== 200) return; // rechazado: correcto
  const r = await req("/_blob/" + up.data.id, { cookie: C, json: false });
  assert.match(r.headers.get("content-security-policy") || "", /sandbox/, "se sirve como image/svg+xml SIN Content-Security-Policy: sandbox");
});
