// Permisos en la interfaz: el menú se adapta al usuario elegido (sin clave), pero el mismo navegador puede escribir cualquier cosa.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { BASE, login, doc, uid, usuario } = require("../lib/h");
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function abrir(usuario) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 } });
  await ctx.addInitScript(u => localStorage.setItem("fq_user", JSON.stringify(u)), usuario);
  const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); await pg.goto(BASE + "/"); await pg.waitForFunction(() => typeof S !== "undefined" && S.synced && S.user, null, { timeout: 15000 });
  return { ctx, pg };
}

test("la interfaz oculta Caja a 'Otra circulante' y se la muestra a Administración", async () => {
  const o = await abrir("Otra circulante");
  const tabsO = await o.pg.$$eval("nav [data-a=go]", e => e.map(x => x.dataset.v));
  const a = await abrir("Agustina Piccoli");
  const tabsA = await a.pg.$$eval("nav [data-a=go]", e => e.map(x => x.dataset.v));
  console.log("# pestañas Otra circulante:", tabsO.join(",") || "(barra oculta)", "| Agustina:", tabsA.join(","));
  assert.ok(!tabsO.includes("caja")); assert.ok(tabsA.includes("caja"));
  await o.ctx.close(); await a.ctx.close();
});

test("cualquiera puede elegir ser 'Juan' (acceso total) sin clave", async () => {
  const j = await abrir("Juan");
  assert.equal(await j.pg.evaluate(() => can("admin") && can("compra")), true);
  await j.ctx.close();
});

test("TST-02f: con usuario propio de 'Otra circulante', un pago de médico cargado a mano desde el navegador no se guarda", async () => {
  const u = await usuario("circ2");
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 } });
  const [n, v] = u.cookie.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); await pg.goto(BASE + "/"); await pg.waitForFunction(() => typeof S !== "undefined" && S.synced && S.user, null, { timeout: 15000 });
  assert.equal(await pg.evaluate(() => S.user), u.nombre);
  assert.equal(await pg.evaluate(() => can("admin")), false, "la interfaz dice que no tiene permiso");
  const id = uid("ui");
  await pg.evaluate(async id => { const db = await window.claude.use("db"); await db.collection("mov").doc(id).set({ t: "mcobro", med: "Dr. Prueba A", monto: 123456, fecha: "2026-12-12", ts: new Date().toISOString() }); }, id);
  await pg.waitForTimeout(2500);
  const aviso = await pg.textContent("#syncbar");
  console.log("# aviso en el celular:", aviso);
  await ctx.close();
  assert.equal(await doc(C, id), undefined, "el servidor guardó el pago cargado desde un perfil sin permiso");
  assert.match(aviso, /no se pudieron guardar/);
});
