// E2E: salida para uso diario, fuera de los canastos (pedido de Juan, 2026-12-16).
// Una circulante sin permisos de farmacia (perfil circ2) saca insumos para esterilización: baja el stock y queda registrado.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const JER = 89, FENTA = 291;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function entrar(pg, quien) {
  await pg.goto(BASE + "/"); if (await pg.$("input[name=clave]")) { await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/"); }
  if (!(await pg.$(`[data-a=userpick][data-n="${quien}"]`))) await pg.evaluate(() => { localStorage.removeItem("fq_user"); location.reload(); }).catch(() => {});
  await pg.click(`[data-a=userpick][data-n="${quien}"]`);
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
}

test("Mariela saca 3 unidades para esterilización: baja el stock sin aprobación (Juan, 2026-12-17)", async () => {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const err = []; pg.on("pageerror", e => err.push(e.message));
  await entrar(pg, "Mariela Klug");
  const s0 = await pg.evaluate(id => C.st[id], JER);
  await pg.click('#tabs [data-v=cx]');
  await pg.click('[data-a=usonew]');
  await pg.selectOption("#uso-dest", "Esterilización");
  await pg.fill("#uso-para", "autoclave 2");
  await pg.evaluate(id => A.pick({ dataset: { id: String(id), ctx: "uso" } }), FENTA);
  assert.equal(await pg.evaluate(() => S.uso.items.length), 0, "el fentanilo no sale por uso diario");
  await pg.evaluate(id => A.pick({ dataset: { id: String(id), ctx: "uso" } }), JER);
  await pg.click('[data-a=usoq][data-i="0"][data-d="1"]'); await pg.click('[data-a=usoq][data-i="0"][data-d="1"]');
  await pg.screenshot({ path: path.join(OUT, "e2e-uso-diario.png") });
  await pg.click("[data-a=usosave]");
  await pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
  const all = (await docs(C)).map(x => x.data);
  assert.equal(all.filter(x => x.t === "usop").length, 0, "no queda ningún pedido para aprobar");
  const d = all.filter(x => x.t === "aj" && x.tipo === "Uso diario");
  assert.equal(d.length, 1);
  assert.equal(d[0].prod, JER); assert.equal(d[0].delta, -3); assert.equal(d[0].dest, "Esterilización"); assert.equal(d[0].para, "autoclave 2"); assert.equal(d[0].por, "Mariela Klug");
  assert.equal(await pg.evaluate(id => C.st[id], JER), s0 - 3, "baja el stock en el momento");
  assert.equal(await pg.evaluate(id => concil(id).uso, JER), 3, "en Control de stock va como uso diario, no como baja");
  assert.deepEqual(err, []);
  await ctx.close();
});
