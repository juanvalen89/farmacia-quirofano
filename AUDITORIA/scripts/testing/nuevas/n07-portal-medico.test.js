// N07 · Portal del médico: aislamiento tipo por tipo y archivo propio de punta a punta (subir → adjuntar → leer).
// En la batería oficial el camino feliz de subir y leer un archivo propio del médico no se ejecuta nunca (cobertura medida).
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, write, uid, login, dirLogin, cookieFrom, closeDb } = require("./_h");
let CD, A, B;
const medico = async nombre => {
  const { codigo } = (await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre } })).data;
  const r = await req("/medico", { method: "POST", body: new URLSearchParams({ codigo }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false });
  return { nombre, cookie: cookieFrom(r.setCookie, "fqm") };
};
before(async () => { const C = (await login()).cookie; CD = C + "; " + (await dirLogin(C)).cookie; A = await medico("Dr. Prueba N7A " + uid("m")); B = await medico("Dr. Prueba N7B " + uid("m")); });
after(closeDb);
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082", "hex");

test("N07a: el médico A no recibe NINGÚN tipo de registro del médico B (cirugía, cargo, pago, ficha, historial) ni nada del equipo", async () => {
  const F = "2026-12-10", ids = {};
  const put = async (k, data) => { ids[k] = uid("n7"); assert.equal((await write(CD, [{ id: ids[k], data }])).status, 200, k); };
  for (const [M, s] of [[A, "A"], [B, "B"]]) {
    await put("cx" + s, { t: "cx", cirujano: M.nombre, pac: "Paciente Prueba " + s, fecha: F, estado: "cerrada" });
    await put("mcargo" + s, { t: "mcargo", med: M.nombre, fecha: F, monto: 10, tipo: "otro" });
    await put("mcobro" + s, { t: "mcobro", med: M.nombre, fecha: F, monto: 10 });
    await put("mficha" + s, { t: "mficha", med: M.nombre, campo: "tel", v: "000" });
    await put("mhist" + s, { t: "mhist", med: M.nombre, fecha: F, pac: "Paciente Prueba " + s });
  }
  await put("egr", { t: "egr", fecha: F, monto: 1, concepto: "Prueba", anul: { motivo: "prueba" } });
  await put("fac", { t: "fac", prov: "Proveedor Prueba", total: 1, anul: { motivo: "prueba" } });
  await put("sueliq", { t: "sueliq", persona: "Empleada Prueba", periodo: "2026-11", monto: 1, anul: { motivo: "prueba" } });
  await put("ing", { t: "ing", prod: 89, cant: 1, anul: { motivo: "prueba" } });
  const visto = new Set((await req("/m/api/docs?since=0", { cookie: A.cookie })).data.docs.map(d => d.id));
  const mal = [];
  for (const [k, id] of Object.entries(ids)) { const esperado = /A$/.test(k); if (visto.has(id) !== esperado) mal.push((esperado ? "no recibe " : "RECIBE ") + k); }
  assert.deepEqual(mal, []);
});

test("N07b: el médico sube un archivo propio, lo adjunta a su ficha y lo vuelve a leer; el otro médico no lo puede leer", async () => {
  const up = await req("/m/api/blob", { method: "POST", cookie: A.cookie, body: PNG, headers: { "Content-Type": "image/png" } });
  assert.equal(up.status, 200); assert.match(up.data.id, /^[0-9a-f]{32}$/);
  assert.equal((await req("/m/_blob/" + up.data.id, { cookie: A.cookie })).status, 404, "sin adjuntarlo a la ficha todavía no se sirve");
  const w = await req("/m/api/write", { method: "POST", cookie: A.cookie, body: { ops: [{ k: "1", op: "set", col: "mov", id: uid("n7f"), data: { t: "mficha", med: A.nombre, campo: "matricula", v: "MN 000", blob: up.data.id } }] } });
  assert.equal(w.status, 200);
  const r = await fetch(process.env.BASE_URL + "/m/_blob/" + up.data.id, { headers: { Cookie: A.cookie } });
  assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "image/png"); assert.match(r.headers.get("content-security-policy") || "", /sandbox/);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()), PNG, "el archivo vuelve idéntico");
  assert.equal((await req("/m/_blob/" + up.data.id, { cookie: B.cookie })).status, 404, "otro médico lo pudo leer");
  // B no puede adjuntar a SU ficha un archivo que subió A (SEG-17)
  const idB = uid("n7f");
  await req("/m/api/write", { method: "POST", cookie: B.cookie, body: { ops: [{ k: "1", op: "set", col: "mov", id: idB, data: { t: "mficha", med: B.nombre, campo: "matricula", v: "x", blob: up.data.id } }] } });
  assert.equal((await req("/m/_blob/" + up.data.id, { cookie: B.cookie })).status, 404, "B se apropió del archivo de A adjuntándolo a su ficha");
});

test("N07c: /m/salir borra la cookie del médico y quitarle el acceso lo deja afuera", async () => {
  const X = await medico("Dr. Prueba N7X " + uid("m"));
  const s = await req("/m/salir", { cookie: X.cookie, json: false });
  assert.equal(s.status, 303); assert.match(s.setCookie.join(";"), /fqm=;/);
  assert.equal((await req("/m/api/docs?since=0", { cookie: X.cookie })).status, 200, "control: la cookie copiada sigue sirviendo hasta que Dirección quita el acceso");
  assert.equal((await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: X.nombre, quitar: true } })).status, 200);
  assert.notEqual((await req("/m/api/docs?since=0", { cookie: X.cookie })).status, 200, "sin acceso sigue leyendo");
});
