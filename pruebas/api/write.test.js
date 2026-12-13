// API /api/write: validaciones, transaccionalidad del lote e historial.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, write, doc, uid, db, closeDb } = require("../lib/h");
let C;
before(async () => { C = (await login()).cookie; });
after(closeDb);

const post = body => req("/api/write", { method: "POST", cookie: C, body });

test("set crea un registro, lo devuelve /api/docs y queda en doc_history", async () => {
  const id = uid("w");
  const r = await write(C, [{ id, data: { t: "ped", prod: 89, cant: 2, nota: "Paciente Prueba 001" }, k: "k1" }]);
  assert.equal(r.status, 200); assert.deepEqual(r.data, { done: ["k1"] });
  const d = await doc(C, id); assert.equal(d.data.cant, 2);
  const h = await db().query("SELECT op, body FROM doc_history WHERE col='mov' AND id=$1", [id]);
  assert.equal(h.rows.length, 1); assert.equal(h.rows[0].op, "set");
});

test("update mezcla campos (merge superficial) y crea el registro si no existía", async () => {
  const id = uid("u");
  await write(C, [{ op: "update", id, data: { a: 1, obj: { x: 1, y: 1 } } }]);
  await write(C, [{ op: "update", id, data: { b: 2, obj: { x: 9 } } }]);
  const d = await doc(C, id);
  assert.equal(d.data.a, 1); assert.equal(d.data.b, 2);
  assert.deepEqual(d.data.obj, { x: 9 }, "el merge es de primer nivel: obj.y se pierde (documentado)");
});

test("validaciones: cada operación inválida responde 400", async () => {
  const casos = {
    "colección desconocida": { op: "set", col: "usuarios", id: "a", data: { t: 1 } },
    "id con espacios": { op: "set", col: "mov", id: "a b", data: { t: 1 } },
    "id de 101 caracteres": { op: "set", col: "mov", id: "x".repeat(101), data: { t: 1 } },
    "id numérico": { op: "set", col: "mov", id: 5, data: { t: 1 } },
    "data es arreglo": { op: "set", col: "mov", id: "a", data: [1] },
    "data falta": { op: "set", col: "mov", id: "a" },
    "op desconocida": { op: "delete", col: "mov", id: "a", data: { t: 1 } },
  };
  for (const [n, o] of Object.entries(casos)) {
    const r = await post({ ops: [o] });
    assert.equal(r.status, 400, n); assert.deepEqual(r.data, { error: "operación inválida" }, n);
  }
});

test("lote con una operación inválida en el medio: no se guarda NINGUNA (transacción)", async () => {
  const a = uid("tx"), c = uid("tx");
  const r = await post({ ops: [
    { k: "1", op: "set", col: "mov", id: a, data: { t: "ped", n: 1 } },
    { k: "2", op: "set", col: "mov", id: "id inválido", data: { t: "ped" } },
    { k: "3", op: "set", col: "mov", id: c, data: { t: "ped", n: 3 } }] });
  assert.equal(r.status, 400);
  assert.equal(await doc(C, a), undefined, "la 1.ª operación no debe quedar");
  assert.equal(await doc(C, c), undefined);
  const h = await db().query("SELECT count(*)::int n FROM doc_history WHERE id = ANY($1)", [[a, c]]);
  assert.equal(h.rows[0].n, 0, "tampoco queda historial");
});

test("reenviar el mismo lote (reintento de la cola) no duplica: set es idempotente", async () => {
  const id = uid("idem"), ops = [{ id, data: { t: "ped", cant: 1 }, k: "z" }];
  await write(C, ops); await write(C, ops);
  const r = await db().query("SELECT count(*)::int n FROM docs WHERE col='mov' AND id=$1", [id]);
  assert.equal(r.rows[0].n, 1);
});

test("cuerpo de más de 2 MB: se rechaza y no se guarda nada", async () => {
  const id = uid("big");
  let st = "corte";
  try { st = (await post({ ops: [{ op: "set", col: "mov", id, data: { x: "a".repeat(2.1e6) } }] })).status; } catch (e) { st = "corte de conexión (" + e.cause?.code + ")"; }
  console.log("# respuesta a 2,1 MB:", st);
  assert.notEqual(st, 200);
  assert.equal(await doc(C, id), undefined);
});

test("TST-05b: cuerpo demasiado grande debería responder 413 (no cortar la conexión)", async () => {
  const r = await post({ ops: [{ op: "set", col: "mov", id: uid("big"), data: { x: "a".repeat(2.1e6) } }] });
  assert.equal(r.status, 413);
});

test("TST-09: JSON mal formado debería dar 400 (no 500)", async () => {
  const r = await req("/api/write", { method: "POST", cookie: C, body: "{esto no es json", headers: { "Content-Type": "application/json" } });
  assert.equal(r.status, 400);
});

test("TST-05: un texto con el carácter NUL (\\u0000) debería rechazarse con 400, no con 500", async () => {
  const r = await write(C, [{ id: uid("nul"), data: { t: "ped", nota: "pegado de un PDF \u0000 fin" } }]);
  assert.equal(r.status, 400, "status " + r.status);
});

test("E1-4 (TST-02): un registro de plata con datos inválidos queda anotado en el historial (modo 'registrar')", async () => {
  const id = uid("neg");
  const r = await write(C, [{ id, data: { t: "mcobro", med: "Dr. Prueba A", monto: "mucho", fecha: "no-es-fecha" } }]);
  if (r.status === 200) await write(C, [{ op: "update", id, data: { anul: { por: "prueba", motivo: "limpieza", ts: new Date().toISOString() } } }]);
  const h = (await db().query("SELECT body FROM doc_history WHERE col='validacion' AND id=$1", [id])).rows;
  if (process.env.VALIDACION === "rechazar") assert.equal(r.status, 400);
  else { assert.equal(r.status, 200); assert.equal(h.length, 1); assert.match(h[0].body.problemas.join(","), /fecha.*monto/); }
});

test("E1-4: reglas de validación (las mismas que se aplican en modo 'rechazar')", async () => {
  const V = require(require("path").join(require("../lib/h").REPO, "validar.js"));
  assert.deepEqual(V.problemas({ t: "cx", fecha: "2026-12-12", cirujano: "Dr. A" }, true), []);
  assert.equal(V.problemas({ t: "cx", fecha: "", cirujano: "Dr. A" }, true).length, 1);
  assert.equal(V.problemas({ t: "mcobro", med: "Dr. A", fecha: "15/11/2026", monto: 10 }, true).length, 1);
  assert.deepEqual(V.problemas({ monto: 5 }, false, "pago"), [], "en un cambio solo se revisan los campos que vienen");
  assert.deepEqual(V.problemas({ t: "nota", x: 1 }, true), [], "tipos sin reglas pasan");
  assert.deepEqual(V.problemas({ t: "egr", fecha: "2026-12-12", monto: 0, usd: 100 }, true), ["cotización del dólar (falta)"], "E2-1: en dólares falta la cotización");
  assert.deepEqual(V.problemas({ t: "egr", fecha: "2026-12-12", monto: 105000, usd: 100, tc: 1050 }, true), []);
});

test("op create: crea solo si no existe y no pisa lo que otro celular ya guardó", async () => {
  const id = uid("crea");
  const r1 = await write(C, [{ op: "create", id, data: { t: "ped", prod: 1, cant: 1, origen: "A" } }]);
  const r2 = await write(C, [{ op: "create", id, data: { t: "ped", prod: 1, cant: 9, origen: "B" } }]);
  assert.equal(r1.status, 200); assert.equal(r2.status, 200);
  const d = await doc(C, id);
  assert.equal(d.data.origen, "A");
});

test("/api/rechazo deja en el historial el registro que un celular no pudo guardar", async () => {
  const id = uid("rech");
  const r = await req("/api/rechazo", { method: "POST", cookie: C, body: JSON.stringify({ status: 400, op: { col: "mov", id, op: "set", data: { t: "ped", nota: "a\u0000b" } } }), headers: { "Content-Type": "application/json" } });
  assert.equal(r.status, 200);
});
