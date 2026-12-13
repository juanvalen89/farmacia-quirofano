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

test("TST-07: dos celulares agregan a la misma lista (patrón leer-modificar-escribir de app.html) y no se pierde ninguno", async () => {
  const id = uid("rmw");
  await write(C, [{ id, data: { t: "cx", items: [[89, 1, 418.5]], comp: [], fecha: "2026-12-12", estado: "cerrada" } }]);
  // Ambos leen el mismo estado...
  const visto = (await doc(C, id)).data;
  // ...y cada uno agrega su insumo compartido (como compok, app.html:1615) y manda el arreglo completo.
  await Promise.all([
    // El celular (shim.js) manda en "prev" cómo veía cada campo: el servidor suma los dos agregados (E1-5).
    write(C, [{ op: "update", id, prev: { items: visto.items, comp: visto.comp }, data: { items: [...visto.items, [291, 0.5, 900]], comp: [...visto.comp, { por: "Johana", id: 291 }] } }]),
    write(C, [{ op: "update", id, prev: { items: visto.items, comp: visto.comp }, data: { items: [...visto.items, [56, 1, 16000]], comp: [...visto.comp, { por: "Brenda", id: 56 }] } }])]);
  const d = (await doc(C, id)).data;
  console.log("# items finales:", JSON.stringify(d.items));
  assert.equal(d.items.length, 3, "se perdió un insumo cargado por otra persona");
  assert.equal(d.comp.length, 2);
});

test("E1-5: si otra persona cambió el mismo campo, el servidor avisa (409) en vez de pisar", async () => {
  const id = uid("conf");
  await write(C, [{ id, data: { t: "cx", fecha: "2026-12-12", cirujano: "Dr. Prueba", estado: "consumo" } }]);
  assert.equal((await write(C, [{ op: "update", id, prev: { estado: "consumo" }, data: { estado: "cerrada" } }])).status, 200);
  const r = await write(C, [{ op: "update", id, prev: { estado: "consumo" }, data: { estado: "entregada" } }]);
  assert.equal(r.status, 409);
  assert.equal((await doc(C, id)).data.estado, "cerrada");
  assert.equal((await write(C, [{ op: "update", id, prev: { estado: "consumo" }, data: { estado: "cerrada" } }])).status, 200, "si ya quedó igual, no hay conflicto");
});

test("E1-7: el número de orden de compra lo da el servidor: dos órdenes a la vez nunca quedan con el mismo número", async () => {
  const nro = "OC-0001";
  const a = uid("oc"), b = uid("oc");
  await Promise.all([write(C, [{ id: a, data: { t: "oc", nro, prov: "Proveedor Prueba 1", por: "Johana" } }]), write(C, [{ id: b, data: { t: "oc", nro, prov: "Proveedor Prueba 2", por: "Brenda" } }])]);
  const A = (await doc(C, a)).data.nro, B = (await doc(C, b)).data.nro;
  assert.notEqual(A, B); assert.match(A, /^OC-\d{4,}$/);
  // Un reenvío idéntico (corte de wifi) no da error aunque el número haya cambiado en el servidor.
  assert.equal((await write(C, [{ id: a, data: { t: "oc", nro, prov: "Proveedor Prueba 1", por: "Johana" } }])).status, 200);
});
