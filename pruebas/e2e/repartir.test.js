// E2E: repartir una ampolla abierta en una cirugía con otras cirugías sueltas del mismo día (pedido de Juan, 2026-12-16).
// El stock se descuenta una sola vez (en la cirugía donde se abrió); cada cirugía queda con su parte para cobrarla.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, write, docs, uid } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const DICLO = 284, JER = 89;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

test("Repartir un diclofenac entre 3 cirugías de dos médicos", async () => {
  const hoy = new Date().toISOString().slice(0, 10), ts = new Date().toISOString(), s = uid("r");
  const A = "a-" + s, B = "b-" + s, X = "c-" + s;
  await write(C, [
    { id: A, data: { t: "cx", fecha: hoy, qx: "1", esp: "Oftalmología", cirujano: "Dr. Uno " + s, pac: "Pac A", items: [[DICLO, 1, 1000, 0, 0], [JER, 2, 100, 0, 0]], por: "Brenda", ts } },
    { id: B, data: { t: "cx", fecha: hoy, qx: "2", esp: "Oftalmología", cirujano: "Dr. Dos " + s, pac: "Pac B", estado: "consumo", ent: [[JER, 2]], items: [[JER, 2, 100, 0, 0]], por: "Brenda", ts } },
    { id: X, data: { t: "cx", fecha: hoy, qx: "3", esp: "Oftalmología", cirujano: "Dr. Uno " + s, pac: "Pac C", items: [[JER, 1, 100, 0, 0]], por: "Brenda", ts } },
  ]);
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const err = []; pg.on("pageerror", e => err.push(e.message));
  await pg.goto(BASE + "/"); await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/");
  await pg.click('[data-a=userpick][data-n="Brenda"]');
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  await pg.waitForFunction(id => S.mov.some(m => m.id === id), A);
  const s0 = await pg.evaluate(id => C.st[id], DICLO);
  await pg.evaluate(id => openSheet(shMov(id)), A);
  await pg.click(`[data-a=repcx][data-id="${A}"]`);
  assert.equal(await pg.inputValue("#rep-row"), "0", "propone el diclofenac (primer renglón)");
  await pg.check(`[data-repcx="${B}"]`); await pg.check(`[data-repcx="${X}"]`);
  await pg.screenshot({ path: path.join(OUT, "e2e-repartir.png") });
  await pg.click(`[data-a=repok][data-id="${A}"]`);
  assert.match(await pg.evaluate(() => document.querySelector("#toast")?.textContent || ""), /Repartido: 0,33 para cada una de las 3/);
  await pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
  const d = Object.fromEntries((await docs(C)).filter(x => [A, B, X].includes(x.id)).map(x => [x.id, x.data]));
  const dA = d[A].items.find(i => i[0] === DICLO), dB = d[B].items.find(i => i[0] === DICLO), dX = d[X].items.find(i => i[0] === DICLO);
  assert.deepEqual(dA, [DICLO, 0.3334, 1000, 0, 0, 3]);
  assert.deepEqual(dB, [DICLO, 0.3333, 1000, 0, 0, 3, A]); assert.deepEqual(dX, [DICLO, 0.3333, 1000, 0, 0, 3, A]);
  assert.equal(d[A].rep.length, 1);
  const s1 = await pg.evaluate(id => C.st[id], DICLO);
  assert.equal(Math.round((s0 - s1) * 1e4) / 1e4, 0, "repartir no cambia el stock: la ampolla ya estaba descontada");
  assert.equal(await pg.evaluate(id => cxDif(S.mov.find(m => m.id === id)).length, B), 0, "B no muestra sobrante por la parte recibida");
  assert.equal(await pg.evaluate(id => repPuede(S.mov.find(m => m.id === id)) && repFilas(S.mov.find(m => m.id === id)).some(([it]) => it[0] === 284), A), false, "lo ya repartido no se vuelve a repartir");
  assert.deepEqual(err, []);
  await ctx.close();
});
