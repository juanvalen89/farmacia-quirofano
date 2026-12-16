// Auditoría de uso (pedido de Juan, 2026-12-16): minutos con la app abierta, escrituras por persona y hora, y quién la ve.
"use strict";
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, usuario, write, uid, closeDb, db } = require("../lib/h");
after(closeDb);

const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });

test("cada lectura con la app en pantalla marca un minuto de uso a nombre de la persona real", async () => {
  const c = await usuario("circ");
  assert.equal((await req("/api/docs?since=0&vis=1&u=Paula", { cookie: c.cookie })).status, 200);   // el nombre del celular no cuenta
  await req("/api/docs?since=0&vis=1", { cookie: c.cookie });                                          // mismo minuto: un solo renglón
  await req("/api/docs?since=0", { cookie: c.cookie });                                                // sin vis (en segundo plano): no cuenta
  await new Promise(r => setTimeout(r, 200));
  const r = await db().query("SELECT nombre, comun FROM uso WHERE nombre = $1", [c.nombre]);
  assert.equal(r.rows.length, 1); assert.equal(r.rows[0].comun, false);
});

test("la ven Administración y Dirección; las circulantes y la jefa no", async () => {
  const circ = await usuario("circ"), jefa = await usuario("jefa"), adm = await usuario("adm"), dirv = await usuario("dirv");
  assert.equal((await req("/api/uso", { cookie: circ.cookie })).status, 403);
  assert.equal((await req("/api/uso", { cookie: jefa.cookie })).status, 403);
  assert.equal((await req("/api/uso", { cookie: dirv.cookie })).status, 200);
  const id = uid("aj");
  assert.equal((await write(circ.cookie, [{ id, data: { t: "aj", prod: "p1", q: -1, motivo: "rotura", fecha: hoy(), ts: new Date().toISOString(), por: circ.nombre } }])).status, 200);
  await req("/api/docs?since=0&vis=1", { cookie: circ.cookie });
  await new Promise(r => setTimeout(r, 200));
  const u = await req("/api/uso?desde=" + hoy() + "&hasta=" + hoy(), { cookie: adm.cookie });
  assert.equal(u.status, 200);
  assert.ok(u.data.esc.some(x => x.n === circ.nombre && x.e >= 1), "escrituras de la circulante");
  assert.ok(u.data.min.some(x => x.n === circ.nombre && x.m === 1 && x.d === hoy()), "minuto de uso");
  assert.ok(u.data.ent.some(x => x.n === circ.nombre), "entrada con su clave");
  assert.equal((await req("/api/uso?desde=2026-12-10&hasta=2026-01-01", { cookie: adm.cookie })).status, 400);
});
