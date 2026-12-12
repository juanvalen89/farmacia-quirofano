// API de Dirección (/api/dir*) y copia de seguridad.
"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, dirLogin, uid } = require("../lib/h");
let C, D;
before(async () => { C = (await login()).cookie; D = (await dirLogin(C)).cookie; });

test("/api/dir sin clave de Dirección: on=true, ok=false y sin datos", async () => {
  const r = await req("/api/dir", { cookie: C });
  assert.equal(r.status, 200); assert.deepEqual(r.data, { on: true, ok: false });
});

test("endpoints de Dirección sin clave: 403", async () => {
  assert.equal((await req("/api/dir/write", { method: "POST", cookie: C, body: { items: [{ k: "x", v: 1 }] } })).status, 403);
  assert.equal((await req("/api/dir/medicos", { cookie: C })).status, 403);
  assert.equal((await req("/api/dir/medico", { method: "POST", cookie: C, body: { nombre: "Dr. Prueba Z" } })).status, 403);
});

test("la cookie fqd sola (sin fq) no alcanza", async () => {
  assert.equal((await req("/api/dir", { cookie: D })).status, 401);
});

test("con clave: escribe renglones nuevos y los lee; valida claves", async () => {
  const both = C + "; " + D, k = uid("gasto").replace(/-/g, "_");
  assert.equal((await req("/api/dir/write", { method: "POST", cookie: both, body: { items: [{ k, v: { monto: 100 } }] } })).status, 200);
  await req("/api/dir/write", { method: "POST", cookie: both, body: { items: [{ k, v: { monto: 200 } }] } });
  const r = await req("/api/dir", { cookie: both });
  const mios = r.data.log.filter(x => x.k === k);
  assert.equal(mios.length, 2, "no pisa: queda el historial"); assert.equal(mios[1].v.monto, 200);
  assert.equal((await req("/api/dir/write", { method: "POST", cookie: both, body: { items: [{ k: "con espacio", v: 1 }] } })).status, 400);
  assert.equal((await req("/api/dir/write", { method: "POST", cookie: both, body: { items: [] } })).status, 400);
  assert.equal((await req("/api/dir/write", { method: "POST", cookie: both, body: { items: Array(201).fill({ k: "a", v: 1 }) } })).status, 400);
});

test("backup: con la clave del equipo sola, 403; con Dirección trae docs y dir_log (SEG-12)", async () => {
  const sin = await req("/api/backup", { cookie: C });
  assert.equal(sin.status, 403);
  const con = await req("/api/backup", { cookie: C + "; " + D });
  assert.equal(con.status, 200); assert.ok(Array.isArray(con.data.docs)); assert.ok(Array.isArray(con.data.dir));
  assert.match(con.headers.get("content-disposition"), /farmacia-backup-\d{4}-\d\d-\d\d\.json/);
});
