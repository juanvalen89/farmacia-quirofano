// E2E: en plástica la cirugía lleva dos canastos, anestesia e instrumentación (pedido de Brenda, 17/12/2026),
// y existe el quirófano 6 (implante capilar).
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs, uid, nombreMed } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const FISIO = 284, JER = 89;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

test("Plástica: entrega en dos canastos, carga de lo usado y reporte separado", async () => {
  const s = uid("p"), cir = nombreMed(), an = "Dr. Anestesia " + s;
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const err = []; pg.on("pageerror", e => err.push(e.message));
  await pg.goto(BASE + "/"); await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/");
  await pg.click('[data-a=userpick][data-n="Brenda"]');
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  await pg.evaluate(() => A.cxent());
  await pg.selectOption("#cx-esp", "Plástica");
  await pg.click('[data-a=cxqx][data-v="6"]');
  await pg.fill("#cx-cir", cir); await pg.evaluate(a => { S.cx.anest = a; saveCx() }, an);
  // Instrumentación: 2 jeringas y 3 fisio; anestesia: 1 fisio
  await pg.click('[data-a=cxg][data-v="in"]');
  await pg.evaluate(([j, f]) => { cxAdd(j, 2); cxAdd(f, 3); render() }, [JER, FISIO]);
  await pg.click('[data-a=cxg][data-v="an"]');
  await pg.evaluate(f => { cxAdd(f, 1); render() }, FISIO);
  assert.equal(await pg.locator("[data-cxqty]").count(), 3, "el mismo producto queda en los dos canastos por separado");
  await pg.screenshot({ path: path.join(OUT, "e2e-plastica-canastos.png"), fullPage: true });
  await pg.click('.actbar [data-a=cxsave]');
  await pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
  let d = (await docs(C)).find(x => x.data.cirujano === cir)?.data;
  assert.ok(d, "se guardó la entrega"); assert.equal(d.qx, "6");
  assert.deepEqual(d.ent, [[JER, 2, "in"], [FISIO, 3, "in"], [FISIO, 1, "an"]]);
  const id = (await docs(C)).find(x => x.data.cirujano === cir).id;
  // Paso 2: lo usado conserva el canasto; la cirujana usó 2 fisio de 3
  await pg.waitForFunction(i => S.mov.some(m => m.id === i), id);
  await pg.evaluate(i => { A.cxcons({ dataset: { id: i } }) }, id);
  const idx = await pg.evaluate(f => S.cx.items.findIndex(it => it.id === f && it.g === "in"), FISIO);
  await pg.click(`[data-a=cxq][data-i="${idx}"][data-d="-1"]`);
  // Desde el 17/12 en plástica hora de inicio, de finalización y anestesia son obligatorias al cargar lo usado
  await pg.fill("#cx-hIni", "10:00"); await pg.fill("#cx-hFin", "11:30"); await pg.selectOption("#cx-anestTipo", "General");
  await pg.click('.actbar [data-a=cxsave]');
  await pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
  d = (await docs(C)).find(x => x.id === id).data;
  const g = d.items.map(it => [it[0], it[1], it[7]]);
  assert.deepEqual(g, [[JER, 2, "in"], [FISIO, 2, "in"], [FISIO, 1, "an"]]);
  assert.equal(d.mod, "p3", "anestesia general: módulo III automático");
  // Reporte separado
  await pg.waitForFunction(i => S.mov.find(m => m.id === i)?.estado === "consumo", id);
  const html = await pg.evaluate(() => repGrp(S.mov.filter(m => m.t === "cx" && !m.anul && m.estado !== "entregada")));
  assert.match(html, /Canasto de anestesia · por anestesiólogo/); assert.ok(html.includes(an)); assert.ok(html.includes(cir));
  assert.deepEqual(err, []);
  await ctx.close();
});
