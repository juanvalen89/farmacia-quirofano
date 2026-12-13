// Portal del médico (/medico, /m/api/*): aislamiento entre médicos.
"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, dirLogin, write, uid, cookieFrom, ip } = require("../lib/h");
let C, CD, A, B, MA, MB;
const sfx = Date.now().toString(36);
const nomA = "Dr. Prueba A " + sfx, nomB = "Dr. Prueba B " + sfx;

async function medLogin(codigo) {
  const r = await req("/medico", { method: "POST", body: new URLSearchParams({ codigo }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false });
  return { ...r, cookie: cookieFrom(r.setCookie, "fqm") };
}
before(async () => {
  C = (await login()).cookie; CD = C + "; " + (await dirLogin(C)).cookie;
  A = (await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: nomA } })).data.codigo;
  B = (await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: nomB } })).data.codigo;
  // Datos sintéticos: una cirugía y un cargo de cada médico.
  await write(C, [
    { id: uid("cxA"), data: { t: "cx", cirujano: nomA, pac: "Paciente Prueba 001", fecha: "2026-12-01", estado: "cerrada" } },
    { id: uid("cxB"), data: { t: "cx", cirujano: nomB, pac: "Paciente Prueba 002", fecha: "2026-12-01", estado: "cerrada" } },
    { id: uid("cgA"), data: { t: "mcargo", med: nomA, monto: 50000, tipo: "ecg", fecha: "2026-12-01" } },
    { id: uid("cgB"), data: { t: "mcargo", med: nomB, monto: 70000, tipo: "ecg", fecha: "2026-12-01" } },
    { id: uid("ing"), data: { t: "ing", prod: 89, cant: 10, precio: 500 } }]);
  MA = (await medLogin(A.toLowerCase().replace("-", ""))).cookie; // acepta minúsculas y sin guion
  MB = (await medLogin(B)).cookie;
});

test("el código se genera con formato XXXXX-XXXXX y el login acepta minúsculas", () => {
  assert.match(A, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/); assert.ok(MA.startsWith("fqm="));
});

test("código incorrecto: 401", async () => {
  assert.equal((await medLogin("AAAAA-AAAAA")).status, 401);
});

test("cada médico ve solo lo suyo: nada de otros médicos, stock ni compras", async () => {
  const r = await req("/m/api/docs?since=0", { cookie: MA });
  assert.equal(r.status, 200);
  const d = r.data.docs.map(x => x.data);
  assert.ok(d.some(x => x.t === "cx" && x.cirujano === nomA)); assert.ok(d.some(x => x.t === "mcargo" && x.med === nomA));
  assert.ok(!d.some(x => JSON.stringify(x).includes(nomB)), "no aparece el otro médico");
  assert.ok(!d.some(x => ["ing", "oc", "fac", "pago", "aj", "ped"].includes(x.t)), "no aparecen stock ni compras");
});

test("la cookie del médico no sirve para la API del equipo ni para Dirección", async () => {
  assert.equal((await req("/api/docs", { cookie: MA })).status, 401);
  assert.equal((await req("/api/backup", { cookie: MA })).status, 401);
  assert.equal((await req("/api/dir", { cookie: MA })).status, 401);
});

test("el médico solo puede escribir renglones de SU ficha", async () => {
  const bad = [
    { op: "set", col: "mov", id: uid("f"), data: { t: "mficha", med: nomB, campo: "mail", v: "x@y.com" } },
    { op: "set", col: "mov", id: uid("f"), data: { t: "mcobro", med: nomA, monto: 1 } },
    { op: "update", col: "mov", id: uid("f"), data: { t: "mficha", med: nomA } },
    { op: "set", col: "kits", id: uid("f"), data: { t: "mficha", med: nomA } }];
  for (const o of bad) assert.equal((await req("/m/api/write", { method: "POST", cookie: MA, body: { ops: [o] } })).status, 400, JSON.stringify(o.data));
  const id = uid("fa");
  const ok = await req("/m/api/write", { method: "POST", cookie: MA, body: { ops: [{ k: "1", op: "set", col: "mov", id, data: { t: "mficha", med: nomA, campo: "matricula", v: "MN 0000", extra: "ignorado" } }] } });
  assert.equal(ok.status, 200);
  const mine = (await req("/m/api/docs?since=0", { cookie: MA })).data.docs.find(x => x.id === id);
  assert.equal(mine.data.v, "MN 0000"); assert.equal(mine.data.extra, undefined); assert.equal(mine.data.por, nomA);
});

test("el médico no puede pisar un registro existente (ON CONFLICT DO NOTHING)", async () => {
  const id = uid("cxpisar");
  await write(C, [{ id, data: { t: "cx", cirujano: nomA, pac: "Paciente Prueba 003", modP: 598000, fecha: "2026-12-01" } }]);
  await req("/m/api/write", { method: "POST", cookie: MA, body: { ops: [{ op: "set", col: "mov", id, data: { t: "mficha", med: nomA, campo: "x", v: "y" } }] } });
  const d = (await req("/api/docs?since=0", { cookie: C })).data.docs.find(x => x.id === id);
  assert.equal(d.data.t, "cx"); assert.equal(d.data.modP, 598000);
});

test("regenerar el código anula la sesión anterior del médico", async () => {
  const nom = "Dr. Prueba C " + sfx;
  const c1 = (await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: nom } })).data.codigo;
  const m1 = (await medLogin(c1)).cookie;
  assert.equal((await req("/m/api/docs", { cookie: m1 })).status, 200);
  await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: nom } });
  assert.equal((await req("/m/api/docs", { cookie: m1 })).status, 401);
  assert.equal((await medLogin(c1)).status, 401, "el código viejo ya no entra");
});

test("TST-10: un lote del médico con una operación inválida no debería guardar las válidas", { todo: "HALLAZGO TST-10: /m/api/write no usa transacción" }, async () => {
  const id = uid("mtx");
  const r = await req("/m/api/write", { method: "POST", cookie: MA, body: { ops: [
    { op: "set", col: "mov", id, data: { t: "mficha", med: nomA, campo: "mail", v: "a@b.com" } },
    { op: "set", col: "mov", id: uid("x"), data: { t: "mficha", med: nomB } }] } });
  assert.equal(r.status, 400);
  const quedo = (await req("/m/api/docs?since=0", { cookie: MA })).data.docs.some(x => x.id === id);
  assert.equal(quedo, false, "la 1.ª operación quedó guardada aunque el lote dio 400 (y el celular la marca como rechazada)");
});

test("TST-11: unir cuentas de médicos (malias) debería requerir la clave de Dirección", { todo: "HALLAZGO TST-11: cualquiera con la clave del equipo une cuentas y expone datos de otro médico" }, async () => {
  // Cualquier usuaria con la clave del equipo (no hace falta Dirección) une la cuenta de B a la de A.
  await write(C, [{ id: uid("alias"), data: { t: "malias", de: nomB, a: nomA, por: "Juan" } }]);
  const d = (await req("/m/api/docs?since=0&nk=", { cookie: MA })).data.docs.map(x => x.data);
  assert.ok(!d.some(x => x.cirujano === nomB || x.med === nomB), "el médico A ahora ve cirugías, pacientes y cargos del médico B");
});
