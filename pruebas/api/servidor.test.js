// Estabilidad del servidor y restauración (etapa 0 de corrección, PR-A).
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { req, login } = require("../lib/h");

test("healthz pregunta a la base y responde 200 si está bien", async () => {
  const r = await req("/healthz");
  assert.equal(r.status, 200);
  assert.equal(r.data.ok, true);
});

test("DAT-07: si el celular leyó más allá de lo que hay (base restaurada), el servidor le pide volver a leer todo", async () => {
  const C = (await login()).cookie;
  const r = await req("/api/docs?since=999999999999", { cookie: C });
  assert.equal(r.status, 200);
  assert.equal(r.data.reset, true);
  assert.equal(r.data.seq, "0");
  const normal = await req("/api/docs?since=0", { cookie: C });
  assert.equal(normal.data.reset, undefined);
});
