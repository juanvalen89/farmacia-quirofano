// Concurrencia a nivel API: escrituras simultáneas sobre el mismo registro.
"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { login, write, doc, docs, uid } = require("../lib/h");
let C;
before(async () => { C = (await login()).cookie; });

test("dos 'update' simultáneos con campos distintos al mismo registro: se conservan los dos", async () => {
  const id = uid("cc");
  await write(C, [{ id, data: { t: "cx", estado: "entregada", fecha: "2026-12-12" } }]);
  const [a, b] = await Promise.all([
    write(C, [{ op: "update", id, data: { cons: { por: "Johana" } } }]),
    write(C, [{ op: "update", id, data: { cierre: { por: "Brenda" } } }])]);
  assert.equal(a.status, 200); assert.equal(b.status, 200);
  const d = (await doc(C, id)).data;
  assert.equal(d.cons.por, "Johana"); assert.equal(d.cierre.por, "Brenda");
});

test("30 'update' simultáneos (campos distintos) al mismo registro: no se pierde ninguno", async () => {
  const id = uid("cc30");
  await write(C, [{ id, data: { t: "x" } }]);
  const rs = await Promise.all(Array.from({ length: 30 }, (_, i) => write(C, [{ op: "update", id, data: { ["f" + i]: i } }])));
  assert.ok(rs.every(r => r.status === 200));
  const d = (await doc(C, id)).data;
  for (let i = 0; i < 30; i++) assert.equal(d["f" + i], i);
});

test("dos 'update' simultáneos al MISMO campo: gana uno entero, sin mezclas corruptas", async () => {
  const id = uid("ccsame");
  await Promise.all([write(C, [{ op: "update", id, data: { estado: "cerrada", dev: [[89, 2]] } }]), write(C, [{ op: "update", id, data: { estado: "consumo", dev: [[56, 1]] } }])]);
  const d = (await doc(C, id)).data;
  assert.ok((d.estado === "cerrada" && d.dev[0][0] === 89) || (d.estado === "consumo" && d.dev[0][0] === 56), JSON.stringify(d));
});

test("TST-07: dos celulares agregan a la misma lista (patrón leer-modificar-escribir de app.html) y no se pierde ninguno", { todo: "HALLAZGO TST-07: el arreglo se reemplaza entero; gana el último y se pierde el otro agregado" }, async () => {
  const id = uid("rmw");
  await write(C, [{ id, data: { t: "cx", items: [[89, 1, 418.5]], comp: [], fecha: "2026-12-12", estado: "cerrada" } }]);
  // Ambos leen el mismo estado...
  const visto = (await doc(C, id)).data;
  // ...y cada uno agrega su insumo compartido (como compok, app.html:1615) y manda el arreglo completo.
  await Promise.all([
    write(C, [{ op: "update", id, data: { items: [...visto.items, [291, 0.5, 900]], comp: [...visto.comp, { por: "Johana", id: 291 }] } }]),
    write(C, [{ op: "update", id, data: { items: [...visto.items, [56, 1, 16000]], comp: [...visto.comp, { por: "Brenda", id: 56 }] } }])]);
  const d = (await doc(C, id)).data;
  console.log("# items finales:", JSON.stringify(d.items));
  assert.equal(d.items.length, 3, "se perdió un insumo cargado por otra persona");
});

test("numeración: el servidor acepta dos órdenes con el mismo número (no hay unicidad)", async () => {
  const nro = "OC-" + String(9000 + Math.floor(Math.random() * 900));
  const a = uid("oc"), b = uid("oc");
  await Promise.all([write(C, [{ id: a, data: { t: "oc", nro, prov: "Proveedor Prueba 1", por: "Johana" } }]), write(C, [{ id: b, data: { t: "oc", nro, prov: "Proveedor Prueba 2", por: "Brenda" } }])]);
  const ocs = (await docs(C)).filter(x => x.data.t === "oc" && x.data.nro === nro);
  assert.equal(ocs.length, 2); // comportamiento actual documentado: la unicidad depende del navegador (fixRepetidos)
});
