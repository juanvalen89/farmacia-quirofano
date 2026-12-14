// N03 · La validación por tipo (validar.js) tiene que alcanzar también a un registro que se CREA con "update"
// (el servidor acepta update sobre un id que no existe y lo crea). Sirve en los dos modos de VALIDACION.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { write, doc, uid, login, db, closeDb, REPO } = require("./_h");
const V = require(require("path").join(REPO, "validar.js"));
let C;
before(async () => { C = (await login()).cookie; });
after(closeDb);
const avisos = async id => (await db().query("SELECT body FROM doc_history WHERE col='validacion' AND id=$1", [id])).rows;
const limpiar = id => write(C, [{ op: "update", id, data: { anul: { motivo: "limpieza de prueba", ts: new Date().toISOString() } } }]);

test("N03a: una cirugía SIN FECHA creada con 'update' se rechaza (modo rechazar) o queda anotada (modo registrar)", async () => {
  const id = uid("n3");
  const r = await write(C, [{ op: "update", id, data: { t: "cx", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 3" } }]);
  const d = await doc(C, id), av = await avisos(id);
  if (d) await limpiar(id);
  console.log("# respuesta", r.status, "| ¿quedó guardada?", !!d, "| avisos de validación:", av.length);
  assert.ok(r.status === 400 || av.length === 1, "la cirugía sin fecha entró sin rechazo ni aviso (la misma que trababa pantallas: TST-12)");
});

test("N03b: un pago a médico sin monto ni fecha creado con 'update' se rechaza o queda anotado", async () => {
  const id = uid("n3");
  const r = await write(C, [{ op: "update", id, data: { t: "mcobro", med: "Dr. Prueba A" } }]);
  const d = await doc(C, id), av = await avisos(id);
  if (d) await limpiar(id);
  assert.ok(r.status === 400 || av.length === 1, "el pago sin monto ni fecha entró sin rechazo ni aviso (respuesta " + r.status + ")");
});

test("N03c: reglas por tipo que la batería oficial no ejercita (ing, aj, fac, ingr, mhist, arqueo, transf, pago)", () => {
  const p = (d, completo = true) => V.problemas(d, completo).length;
  assert.equal(p({ t: "ing", prod: 89, cant: 0 }), 1, "ingreso con cantidad 0");
  assert.equal(p({ t: "ing", prod: 89, cant: -3 }), 1, "ingreso negativo");
  assert.equal(p({ t: "ing", prod: "89", cant: "24" }), 2, "producto y cantidad como texto");
  assert.equal(p({ t: "ing", prod: 89, cant: 24 }), 0);
  assert.equal(p({ t: "aj", prod: 89, cant: "x" }), 1);
  assert.equal(p({ t: "fac", prov: " ", total: 0, fecha: "10/12/2026" }), 3);
  assert.equal(p({ t: "fac", prov: "Proveedor Prueba", total: 100 }), 0, "factura sin fecha se acepta (regla actual)");
  assert.equal(p({ t: "pago", monto: 0, fecha: "2026-12-10" }), 1); assert.equal(p({ t: "pago", monto: 10 }), 1, "pago sin fecha");
  assert.equal(p({ t: "mhist", med: "", fecha: "2026-12-10" }), 1);
  assert.equal(p({ t: "arqueo", fecha: "" }), 1); assert.equal(p({ t: "transf" }), 1);
  assert.equal(p({ t: "ingr", fecha: "2026-12-10", monto: 0, usd: 100 }), 1, "dólares sin cotización");
  assert.equal(p({ t: "mcobro", med: "Dr. Prueba A", fecha: "2026-12-10", monto: 0, usd: 100, tc: 1500 }), 0);
});

test("N03e: una fecha imposible (30 de febrero, 31 de abril) no pasa como fecha válida", () => {
  const p = d => V.problemas(d, true).length;
  assert.equal(p({ t: "ingr", fecha: "2026-13-01", monto: 1 }), 1, "control: el mes 13 sí se rechaza");
  assert.equal(p({ t: "ingr", fecha: "2026-02-30", monto: 1 }), 1, "30 de febrero pasó como fecha válida");
  assert.equal(p({ t: "cx", fecha: "2026-04-31", cirujano: "Dr. Prueba A" }), 1, "31 de abril pasó como fecha válida");
});

test("N03d: una transferencia entre cuentas o un arqueo sin importe válido se rechaza o queda anotado", async () => {
  // Hoy validar.js solo mira la FECHA de transf y arqueo: el importe (monto / contado) no se revisa.
  const casos = [{ t: "transf", fecha: "2026-12-10", de: "ARS", a: "GAL", monto: "mil" }, { t: "arqueo", fecha: "2026-12-10", cta: "ARS", contado: "mucho" }];
  const mal = [];
  for (const data of casos) { const id = uid("n3"); const r = await write(C, [{ id, data }]); const av = await avisos(id); if (r.status === 200) await limpiar(id);
    if (!(r.status === 400 || av.length === 1)) mal.push(data.t + " con importe de texto: entró sin rechazo ni aviso"); }
  assert.deepEqual(mal, []);
});
