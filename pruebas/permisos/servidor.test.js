// Permisos en el servidor (etapa 1, E1-2 y E1-3). Con usuario propio el servidor sabe quién es y qué perfil tiene:
// no deja cargar ni leer lo que ese perfil no puede, y el historial guarda el valor anterior.
// Con la clave común (que Juan apaga desde Usuarios y permisos) el servidor no sabe quién es: sigue como antes.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, write, doc, docs, uid, db, closeDb, usuario } = require("../lib/h");
let C, CIRC2, CIRC, ADM, JEFA, DIR;
before(async () => {
  C = (await login()).cookie;
  [CIRC2, CIRC, ADM, JEFA, DIR] = await Promise.all(["circ2", "circ", "adm", "jefa", "dir"].map(r => usuario(r)));
});
after(closeDb);
const st = r => r.status;

test("TST-02a: un pago de médico (mcobro, solo Administración) no se acepta de una circulante", async () => {
  const r = await write(CIRC2.cookie, [{ id: uid("perm"), data: { t: "mcobro", med: "Dr. Prueba A", monto: 1000000, fecha: "2026-12-12" } }]);
  assert.equal(st(r), 403);
  assert.equal(st(await write(ADM.cookie, [{ id: uid("perm"), data: { t: "mcobro", med: "Dr. Prueba A", monto: 1000, fecha: "2026-12-12" } }])), 200, "Administración sí puede");
});

test("TST-02b: cambiar el valor de un módulo (modpr) solo lo puede Dirección", async () => {
  for (const U of [CIRC, ADM, JEFA]) assert.equal(st(await write(U.cookie, [{ id: uid("perm"), data: { t: "modpr", esp: "Plástica", mod: 1, v: 1 } }])), 403, U.nombre);
  assert.equal(st(await write(DIR.cookie, [{ id: uid("perm"), data: { t: "modpr", esp: "Plástica", mod: 1, v: 1, motivo: "prueba" } }])), 200);
});

test("TST-02c: el campo 'por' (quién lo cargó) no se puede falsificar con usuario propio", async () => {
  const id = uid("perm");
  await write(ADM.cookie, [{ id, data: { t: "pago", monto: 5, por: "Juan" } }]);
  assert.equal((await doc(ADM.cookie, id)).data.por, ADM.nombre);
});

test("TST-02d: anular un registro ajeno necesita permiso; la anulación queda firmada por quien la hizo", async () => {
  const id = uid("perm");
  await write(ADM.cookie, [{ id, data: { t: "fac", prov: "Prov P", nro: "1-1", total: 250000 } }]);
  const r = await write(CIRC.cookie, [{ op: "update", id, data: { anul: { por: "Brenda", motivo: "prueba", ts: new Date().toISOString() } } }]);
  assert.equal(st(r), 403, "una circulante anuló una factura");
  const cx = uid("perm");
  await write(CIRC.cookie, [{ id: cx, data: { t: "cx", cirujano: "Dr. Prueba", pac: "Paciente Prueba", fecha: "2026-12-12" } }]);
  assert.equal(st(await write(CIRC2.cookie, [{ op: "update", id: cx, data: { anul: { motivo: "prueba", ts: new Date().toISOString() } } }])), 403, "anuló la cirugía de otra persona");
  assert.equal(st(await write(JEFA.cookie, [{ op: "update", id: cx, data: { anul: { por: "Otro", motivo: "prueba", ts: new Date().toISOString() } } }])), 200, "la jefa puede anular lo de otros");
  assert.equal((await doc(JEFA.cookie, cx)).data.anul.por, JEFA.nombre);
});

test("E1-3: una anulación no se quita ni se cambia", async () => {
  const id = uid("perm");
  await write(DIR.cookie, [{ id, data: { t: "ped", prod: 1, cant: 1 } }, { op: "update", id, data: { anul: { motivo: "uno", ts: "2026-12-12T10:00:00Z" } } }]);
  assert.equal(st(await write(DIR.cookie, [{ op: "update", id, data: { anul: null } }])), 409);
  assert.equal(st(await write(C, [{ op: "update", id, data: { anul: { motivo: "otro" } } }])), 409);
  assert.equal((await doc(DIR.cookie, id)).data.anul.motivo, "uno");
});

test("TST-02e: un 'set' no reemplaza entero un registro existente (si es idéntico, es un reenvío y no hace nada)", async () => {
  const id = uid("perm"), data = { t: "mcobro", med: "Dr. Prueba A", monto: 300000, fecha: "2026-12-01" };
  await write(C, [{ id, data }]);
  assert.equal(st(await write(C, [{ id, data: { t: "nota" } }])), 409);
  assert.equal(st(await write(C, [{ id, data }])), 200, "reenvío idéntico");
  assert.equal((await doc(C, id)).data.monto, 300000);
  assert.equal((await db().query("SELECT count(*)::int n FROM doc_history WHERE id = $1", [id])).rows[0].n, 1);
});

test("E1-2: cada perfil recibe solo lo que puede ver (las circulantes no reciben caja, sueldos, facturas ni cuentas de médicos)", async () => {
  const ids = { egr: uid("v"), sueliq: uid("v"), fac: uid("v"), mcobro: uid("v"), cx: uid("v") };
  await write(DIR.cookie, [
    { id: ids.egr, data: { t: "egr", fecha: "2026-12-12", monto: 1, aquien: "X", concepto: "Prueba" } },
    { id: ids.sueliq, data: { t: "sueliq", persona: "X", periodo: "2026-11", monto: 1 } },
    { id: ids.fac, data: { t: "fac", prov: "P", nro: "1-9", total: 1 } },
    { id: ids.mcobro, data: { t: "mcobro", med: "Dr. X", monto: 1, fecha: "2026-12-12" } },
    { id: ids.cx, data: { t: "cx", cirujano: "Dr. X", pac: "Paciente Prueba", fecha: "2026-12-12" } }]);
  const ve = async U => { const d = await docs(U.cookie); return Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, d.some(x => x.id === id)])); };
  assert.deepEqual(await ve(CIRC), { egr: false, sueliq: false, fac: false, mcobro: false, cx: true });
  assert.deepEqual(await ve(CIRC2), { egr: false, sueliq: false, fac: false, mcobro: false, cx: true });
  // Farmacia y administración separadas (2026-12-16): la jefa de quirófano ya no recibe facturas ni cuentas de médicos.
  assert.deepEqual(await ve(JEFA), { egr: false, sueliq: false, fac: false, mcobro: false, cx: true });
  assert.deepEqual(await ve(ADM), { egr: true, sueliq: true, fac: true, mcobro: true, cx: true });
  const dirv = await usuario("dirv");
  assert.deepEqual(await ve(dirv), { egr: true, sueliq: true, fac: true, mcobro: true, cx: true });
});

test("E1-2: si el celular leyó con otro perfil, el servidor le pide volver a leer todo", async () => {
  const r1 = await req("/api/docs?since=0", { cookie: CIRC.cookie });
  assert.match(r1.data.pv, /:circ$/);
  const r2 = await req("/api/docs?since=" + r1.data.seq + "&pv=" + encodeURIComponent("p1:adm"), { cookie: CIRC.cookie });
  assert.equal(r2.data.reset, true); assert.equal(r2.data.pv, r1.data.pv);
  const r3 = await req("/api/docs?since=" + r1.data.seq + "&pv=" + encodeURIComponent(r1.data.pv), { cookie: CIRC.cookie });
  assert.ok(!r3.data.reset);
});

test("E1-3: el historial guarda quién, desde qué IP y cómo estaba antes", async () => {
  const id = uid("hist");
  await write(ADM.cookie, [{ id, data: { t: "pago", monto: 100, fecha: "2026-12-01" } }]);
  await write(ADM.cookie, [{ op: "update", id, data: { monto: 200 } }]);
  const h = (await db().query("SELECT op, usuario, ip, antes FROM doc_history WHERE id = $1 ORDER BY hid", [id])).rows;
  assert.equal(h.length, 2); assert.equal(h[1].usuario, ADM.nombre); assert.ok(h[1].ip);
  assert.equal(h[0].antes, null); assert.equal(h[1].antes.monto, 100);
});

test("Separación 2026-12-16: la jefa de quirófano no carga ni anula lo de administración", async () => {
  assert.equal(st(await write(JEFA.cookie, [{ id: uid("perm"), data: { t: "fac", prov: "Prov J", nro: "1-2", total: 1 } }])), 403, "cargó una factura");
  assert.equal(st(await write(JEFA.cookie, [{ id: uid("perm"), data: { t: "mcobro", med: "Dr. X", monto: 1, fecha: "2026-12-16" } }])), 403, "cargó un pago de médico");
  const id = uid("perm");
  await write(ADM.cookie, [{ id, data: { t: "fac", prov: "Prov J", nro: "1-3", total: 1 } }]);
  assert.equal(st(await write(JEFA.cookie, [{ op: "update", id, data: { anul: { motivo: "prueba", ts: new Date().toISOString() } } }])), 403, "anuló una factura de Agustina");
  assert.equal(st(await write(DIR.cookie, [{ op: "update", id, data: { anul: { motivo: "prueba", ts: new Date().toISOString() } } }])), 200, "Juan sí puede");
});
