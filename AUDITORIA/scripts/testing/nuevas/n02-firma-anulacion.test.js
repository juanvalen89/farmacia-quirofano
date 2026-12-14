// N02 · La firma "por" (quién cargó) y la anulación de registros ajenos, por los tres caminos de escritura (set, create, update).
// La batería oficial solo prueba la firma con "set".
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { write, doc, uid, usuario, closeDb } = require("./_h");
let CIRC, CIRC2, JEFA, DIR;
before(async () => { [CIRC, CIRC2, JEFA, DIR] = await Promise.all(["circ", "circ2", "jefa", "dir"].map(r => usuario(r))); });
after(closeDb);
const ts = () => new Date().toISOString();

test("N02a: con 'create' la firma no se puede falsificar (queda el usuario real)", async () => {
  const id = uid("n2");
  assert.equal((await write(CIRC.cookie, [{ op: "create", id, data: { t: "ped", prod: 89, cant: 1, por: "Juan", ts: ts() } }])).status, 200);
  assert.equal((await doc(DIR.cookie, id)).data.por, CIRC.nombre, "el registro quedó firmado con otro nombre");
});

test("N02b: con 'update' sobre un id nuevo (que crea el registro) la firma tampoco se puede falsificar", async () => {
  const id = uid("n2");
  assert.equal((await write(CIRC.cookie, [{ op: "update", id, data: { t: "ped", prod: 89, cant: 1, por: "Juan", ts: ts() } }])).status, 200);
  assert.equal((await doc(DIR.cookie, id)).data.por, CIRC.nombre, "el registro quedó firmado con otro nombre");
});

test("N02c: nadie puede cambiar la firma 'por' de un registro de otra persona para después anularlo", async () => {
  const id = uid("n2");
  await write(JEFA.cookie, [{ id, data: { t: "cx", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 1", fecha: "2026-12-10", por: "x", ts: ts() } }]);
  assert.equal((await write(CIRC2.cookie, [{ op: "update", id, data: { anul: { motivo: "prueba", ts: ts() } } }])).status, 403, "control: sin trampa no puede anular lo ajeno");
  const r = await write(CIRC2.cookie, [{ op: "update", id, data: { por: CIRC2.nombre } }]);
  const d1 = (await doc(DIR.cookie, id)).data;
  const a = await write(CIRC2.cookie, [{ op: "update", id, data: { anul: { motivo: "prueba", ts: ts() } } }]);
  const d2 = (await doc(DIR.cookie, id)).data;
  console.log("# cambiar 'por':", r.status, "→ por =", d1.por === JEFA.nombre ? "(sigue la jefa)" : "(pasó a la circulante)", "| anular después:", a.status, "| anulada:", !!d2.anul);
  assert.equal(d1.por, JEFA.nombre, "la circulante se adueñó de la cirugía de la jefa");
  assert.ok(!d2.anul, "y después la anuló");
});

test("N02d: el valor que se le cobra al médico en una cirugía cerrada (modP, fac) no lo cambia 'Otra circulante'", async () => {
  const id = uid("n2");
  await write(JEFA.cookie, [{ id, data: { t: "cx", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 2", fecha: "2026-12-10", estado: "cerrada", esp: "Oftalmología", mod: "of", modP: 598000, fac: 12600, items: [], ts: ts() } }]);
  const r = await write(CIRC2.cookie, [{ op: "update", id, data: { modP: 1, fac: 0 } }]);
  const d = (await doc(DIR.cookie, id)).data;
  console.log("# respuesta", r.status, "| modP quedó en", d.modP, "| fac quedó en", d.fac);
  assert.equal(d.modP, 598000, "el valor del módulo de una cirugía cerrada cambió de $ 598.000 a $ " + d.modP);
});
