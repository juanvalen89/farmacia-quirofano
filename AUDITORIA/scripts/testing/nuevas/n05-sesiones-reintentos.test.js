// N05 · Sesiones personales que vencen, reintentos que de verdad no dejan rastro doble y el registro de rechazos.
// (La batería oficial comprueba "no duplica" contando filas de una tabla que por diseño no puede tener dos filas iguales.)
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, write, uid, usuario, login, db, closeDb } = require("./_h");
let C;
before(async () => { C = (await login()).cookie; });
after(closeDb);

test("N05a: una sesión personal VENCIDA deja de servir (y una vigente sigue)", async () => {
  const a = await usuario("circ"), b = await usuario("circ");
  assert.equal((await req("/api/docs", { cookie: a.cookie })).status, 200);
  await db().query("UPDATE sesiones SET vence = now() - interval '1 minute' WHERE nombre = $1", [a.nombre]);
  assert.equal((await req("/api/docs", { cookie: a.cookie })).status, 401, "la sesión vencida sigue entrando");
  assert.equal((await req("/api/docs", { cookie: b.cookie })).status, 200);
});

test("N05b: reenviar el mismo registro (reintento de la cola) no agrega historial ni mueve la secuencia", async () => {
  const id = uid("n5"), ops = [{ id, k: "z", data: { t: "ped", prod: 89, cant: 1, ts: "2026-12-10T10:00:00Z" } }];
  assert.equal((await write(C, ops)).status, 200);
  const s1 = (await db().query("SELECT seq FROM docs WHERE id=$1", [id])).rows[0].seq;
  const r2 = await write(C, ops);
  assert.equal(r2.status, 200); assert.deepEqual(r2.data, { done: ["z"] }, "el reintento tiene que contestar 'hecho' para que el celular lo saque de la cola");
  const s2 = (await db().query("SELECT seq FROM docs WHERE id=$1", [id])).rows[0].seq;
  const h = (await db().query("SELECT count(*)::int n FROM doc_history WHERE col='mov' AND id=$1", [id])).rows[0].n;
  assert.equal(h, 1, "el reintento dejó una segunda entrada en el historial"); assert.equal(s2, s1, "el reintento volvió a repartir el registro a todos los celulares");
});

test("N05c: el mismo registro enviado DOS VECES A LA VEZ (doble toque con mala señal) queda una sola vez", async () => {
  const id = uid("n5"), ops = [{ id, k: "z", data: { t: "mcobro", med: "Dr. Prueba A", monto: 1000, fecha: "2026-12-10", ts: "2026-12-10T10:00:00Z", anul: { motivo: "prueba" } } }];
  const rs = await Promise.all([write(C, ops), write(C, ops), write(C, ops)]);
  assert.deepEqual(rs.map(r => r.status), [200, 200, 200]);
  assert.equal((await db().query("SELECT count(*)::int n FROM doc_history WHERE col='mov' AND id=$1", [id])).rows[0].n, 1);
});

test("N05d: /api/rechazo deja en el historial el registro completo que el celular no pudo guardar (para poder recuperarlo)", async () => {
  const id = uid("n5");
  const r = await req("/api/rechazo", { method: "POST", cookie: C, body: { status: 409, op: { col: "mov", id, op: "set", data: { t: "mcobro", med: "Dr. Prueba A", monto: 123456.78 } } } });
  assert.equal(r.status, 200);
  const h = (await db().query("SELECT op, body, usuario FROM doc_history WHERE col='rechazo' AND id=$1", [id])).rows;
  assert.equal(h.length, 1); assert.equal(h[0].body.status, 409); assert.equal(h[0].body.data.monto, 123456.78); assert.equal(h[0].usuario, "clave común");
});

test("N05e: 20 órdenes de compra creadas a la vez: 20 números distintos y seguidos", async () => {
  const ids = Array.from({ length: 20 }, () => uid("n5oc"));
  const rs = await Promise.all(ids.map(id => write(C, [{ id, data: { t: "oc", nro: "OC-0001", prov: "Proveedor Prueba", lines: [], anul: { motivo: "prueba" } } }])));
  assert.ok(rs.every(r => r.status === 200));
  const n = (await db().query("SELECT data->>'nro' AS nro FROM docs WHERE id = ANY($1)", [ids])).rows.map(x => +x.nro.replace(/\D/g, "")).sort((a, b) => a - b);
  assert.equal(new Set(n).size, 20, "hay números repetidos");
  assert.equal(n[19] - n[0], 19, "quedaron huecos en la numeración: " + n.join(","));
});
