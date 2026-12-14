// N06 · Envío de facturas a Xubio (PR 46): la batería oficial no tiene NINGUNA prueba de este botón.
// No se llama a Xubio: se prueban las reglas que el servidor aplica ANTES de salir a internet.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, write, uid, usuario, closeDb } = require("./_h");
let ADM, CIRC2, DIRV;
before(async () => { [ADM, CIRC2, DIRV] = await Promise.all(["adm", "circ2", "dirv"].map(r => usuario(r))); });
after(closeDb);
const enviar = (U, id) => req("/api/xubio/factura", { method: "POST", cookie: U.cookie, body: { id, por: "Juan" } });
const fac = async extra => { const id = uid("n6"); await write(ADM.cookie, [{ id, data: { t: "fac", prov: "Proveedor Prueba", nro: "A-0001-00000001", total: 1000, fecha: "2026-12-01", ...extra } }]); return id; };

test("N06a: factura inexistente, anulada o id inválido: no se envía (404/400)", async () => {
  assert.equal((await enviar(ADM, uid("noexiste"))).status, 404);
  assert.equal((await enviar(ADM, await fac({ anul: { motivo: "prueba" } }))).status, 404);
  assert.equal((await enviar(ADM, "id con espacios")).status, 400);
  const ped = uid("n6"); await write(ADM.cookie, [{ id: ped, data: { t: "ped", prod: 89, cant: 1, anul: { motivo: "prueba" } } }]);
  assert.equal((await enviar(ADM, ped)).status, 404, "un registro que no es factura");
});

test("N06b: una factura que ya se mandó a Xubio no se manda de nuevo (409)", async () => {
  const id = await fac();
  assert.equal((await write(ADM.cookie, [{ id: uid("n6x"), data: { t: "xubio", fac: id, prov: "Proveedor Prueba", nro: "X-1", ts: "2026-12-02T10:00:00Z" } }])).status, 200);
  const r = await enviar(ADM, id);
  assert.equal(r.status, 409); assert.match(r.data.error, /ya se mandó a Xubio el 2026-12-02/);
});

test("N06c: 'Otra circulante' y el perfil 'solo ver' no pueden mandar facturas a la contabilidad (403)", async () => {
  const id = await fac();
  const a = await enviar(CIRC2, id), b = await enviar(DIRV, id);
  console.log("# circulante:", a.status, JSON.stringify(a.data).slice(0, 80), "| solo ver:", b.status);
  assert.equal(a.status, 403, "a una circulante el servidor la dejó seguir hasta el paso de conectarse a Xubio");
  assert.equal(b.status, 403, "al perfil de solo lectura también");
});
