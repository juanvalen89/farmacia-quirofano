// E2E: en plástica la circulante carga hora de inicio, de finalización y anestesia, y el módulo sale solo.
// Administración (Agustina) lo ajusta después, y los cirujanos con arreglo previo no calculan solos (Juan, 17/12/2026).
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs, uid } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const JER = 89;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function abrir(quien) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const err = []; pg.on("pageerror", e => err.push(e.message));
  await pg.goto(BASE + "/"); await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/");
  await pg.click(`[data-a=userpick][data-n="${quien}"]`);
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  return { ctx, pg, err };
}
const sinPend = pg => pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });

test("Plástica: módulo automático, obligatorios al guardar y ajuste de administración", async () => {
  const s = uid("pa"), cir = "Dr. Auto " + s;
  const { ctx, pg, err } = await abrir("Brenda");
  await pg.evaluate(() => { S.view = "cx"; S.sub = null; A.cxdir() });
  await pg.selectOption("#cx-esp", "Plástica");
  assert.equal(await pg.locator("#cx-mod").count(), 0, "en plástica no se elige el módulo a mano");
  await pg.fill("#cx-cir", cir);
  await pg.evaluate(j => { cxAdd(j, 2); render() }, JER);
  await pg.click('.actbar [data-a=cxsave]');
  assert.equal(await pg.evaluate(() => S.cx.paso), "dir", "sin horario ni anestesia no guarda");
  await pg.fill("#cx-hIni", "09:00"); await pg.fill("#cx-hFin", "10:40");
  await pg.selectOption("#cx-anestTipo", "Sedación asistida");
  assert.match(await pg.textContent("main"), /Módulo II/);
  await pg.screenshot({ path: path.join(OUT, "e2e-plastica-modulo-auto.png"), fullPage: true });
  await pg.click('.actbar [data-a=cxsave]'); await sinPend(pg);
  const x = (await docs(C)).find(d => d.data.cirujano === cir); assert.ok(x, "se guardó");
  assert.equal(x.data.mod, "p2"); assert.equal(x.data.anestTipo, "Sedación asistida"); assert.equal(x.data.tipoPl, "cx");
  await ctx.close();

  const a = await abrir("Agustina Piccoli");
  await a.pg.waitForFunction(i => S.mov.some(m => m.id === i), x.id);
  await a.pg.evaluate(i => openSheet(shLiqCx(i)), x.id);
  await a.pg.click(`[data-a=modaj][data-id="${x.id}"]`);
  await a.pg.selectOption("#aj-mod", "p1");
  assert.equal(await a.pg.inputValue("#aj-val"), "598000", "propone el valor del módulo elegido");
  await a.pg.fill("#aj-val", "500.000"); await a.pg.uncheck("#aj-ext");
  await a.pg.click(`[data-a=modajsave][data-id="${x.id}"]`);
  assert.equal(await a.pg.locator("#aj-mot[aria-invalid=true]").count(), 1, "sin motivo no guarda");
  await a.pg.fill("#aj-mot", "prueba de ajuste");
  await a.pg.click(`[data-a=modajsave][data-id="${x.id}"]`); await sinPend(a.pg);
  const y = (await docs(C)).find(d => d.id === x.id).data;
  assert.equal(y.mod, "p1"); assert.equal(y.modP, 500000); assert.equal(y.modAj, true); assert.equal(y.sinExt, true);
  assert.equal(y.modH.length, 1); assert.equal(y.modH[0].por, "Agustina Piccoli"); assert.equal(y.modH[0].antes.mod, "p2");
  const l = await a.pg.evaluate(i => { const r = liqCx(S.mov.find(m => m.id === i)); return { mod: r.mod, ext: r.ext } }, x.id);
  assert.deepEqual(l, { mod: 500000, ext: 0 });

  // Arreglo previo: desde ahora sus cirugías quedan "a cargar"
  await a.pg.evaluate(() => A.arred({ dataset: {} }));
  await a.pg.fill("#ar-med", cir); await a.pg.fill("#ar-p2", "780000"); await a.pg.check("#ar-ins");
  await a.pg.click("[data-a=arrsave]"); await sinPend(a.pg);
  await a.pg.waitForFunction(n => arrActivos().some(z => z.med === n), cir);
  const z = await a.pg.evaluate(i => { const m = S.mov.find(k => k.id === i); return { aj: liqCx(m).mod, sin: liqCx({ ...m, modAj: false }).al } }, x.id);
  assert.equal(z.aj, 500000, "lo ya ajustado se respeta"); assert.ok(z.sin.some(t => /arreglo previo/.test(t)));
  await a.pg.evaluate(i => openSheet(shModAj(i)), x.id);
  await a.pg.selectOption("#aj-mod", "p2");
  assert.equal(await a.pg.inputValue("#aj-val"), "780000", "propone el valor del arreglo");
  assert.deepEqual([...err, ...a.err], []);
  await a.ctx.close();
});
