// E2E: un canasto de oftalmo (no compartido) para varios pacientes del mismo médico (pedido de Johana, 2026-12-21).
// Al entregar con 2 pacientes queda como canasto de varios pacientes; la circulante carga lo usado de cada uno y cada cirugía cobra su módulo.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const FISIO = 284, JER = 89;
const tri = () => Array.from({ length: 3 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");
const nombre = () => "Dr " + tri() + " " + tri() + " " + tri();
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });
async function entrar(n) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); pg.err = []; pg.on("pageerror", e => pg.err.push(e.message));
  await pg.goto(BASE + "/"); await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/");
  await pg.click(`[data-a=userpick][data-n="${n}"]`);
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  return { ctx, pg };
}
const guardado = pg => pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });

test("Canasto de oftalmo con 2 pacientes del mismo médico", async () => {
  const cir = nombre();
  const J = await entrar("Johana"), pg = J.pg;
  await pg.evaluate(() => A.cxent());
  await pg.fill("#cx-cir", cir); await pg.fill("#cx-proc", "Facoemulsificación");
  await pg.fill("#cx-pac", "Paciente Prueba 101");
  await pg.click("[data-a=cxpadd]");
  await pg.fill("#cx-pac0", "Paciente Prueba 102");
  await pg.evaluate(([j, f]) => { cxAdd(j, 4); cxAdd(f, 2); render() }, [JER, FISIO]);
  await pg.screenshot({ path: path.join(OUT, "e2e-varios-pacientes-entrega.png"), fullPage: true });
  await pg.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(pg);
  let cc; for (let i = 0; i < 40 && !cc; i++) { cc = (await docs(C)).find(x => x.data.t === "cxc" && x.data.cab?.cirujano === cir); if (!cc) await pg.waitForTimeout(250); }
  assert.ok(cc, "se guardó como canasto de varios pacientes");
  assert.deepEqual(cc.data.pend.map(p => p.pac), ["Paciente Prueba 101", "Paciente Prueba 102"]);
  assert.equal(cc.data.pend[1].proc, "Facoemulsificación");
  assert.equal(cc.data.cab.mod, "of");
  // La circulante carga el primero desde la lista de pendientes y "Guardar y cargar otro paciente" trae el segundo
  const B = await entrar("Brenda"), b = B.pg;
  await b.waitForFunction(i => S.mov.some(m => m.id === i), cc.id);
  await b.evaluate(i => A.ccver({ dataset: { id: i } }), cc.id);
  await b.screenshot({ path: path.join(OUT, "e2e-varios-pacientes-canasto.png"), fullPage: true });
  await b.click(`#sheet [data-a=ccnew][data-p="0"]`);
  assert.equal(await b.inputValue("#cx-pac"), "Paciente Prueba 101");
  assert.equal(await b.inputValue("#cx-cir"), cir);
  await b.evaluate(([j, f]) => { cxAdd(j, 2); cxAdd(f, 1); render() }, [JER, FISIO]);
  await b.$eval("[data-a=cxsave][data-rep]", e => e.click()); await guardado(b); // la barra fija de abajo tapa el botón en CI
  assert.equal(await b.inputValue("#cx-pac"), "Paciente Prueba 102");
  await b.evaluate(([j, f]) => { cxAdd(j, 2); cxAdd(f, 1); render() }, [JER, FISIO]);
  await b.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(b);
  const hs = (await docs(C)).filter(x => x.data.t === "cx" && x.data.cc === cc.id);
  assert.equal(hs.length, 2);
  assert.deepEqual(hs.map(x => x.data.ccp).sort(), [0, 1]);
  for (const h of hs) { assert.equal(h.data.mod, "of"); assert.equal(h.data.cirujano, cir); assert.equal(h.data.proc, "Facoemulsificación"); }
  await b.waitForFunction(i => ccPend(S.mov.find(m => m.id === i)).length === 0, cc.id);
  assert.deepEqual([...J.pg.err, ...b.err], []);
});

test("Canasto ya entregado con un paciente: al cargar lo usado se suman otros pacientes", async () => {
  const cir = nombre();
  const J = await entrar("Johana"), pg = J.pg;
  await pg.evaluate(() => A.cxent());
  await pg.fill("#cx-cir", cir); await pg.fill("#cx-proc", "Facoemulsificación");
  await pg.fill("#cx-pac", "Paciente Prueba 201");
  await pg.evaluate(([j, f]) => { cxAdd(j, 4); cxAdd(f, 2); render() }, [JER, FISIO]);
  await pg.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(pg);
  let m; for (let i = 0; i < 40 && !m; i++) { m = (await docs(C)).find(x => x.data.t === "cx" && x.data.cirujano === cir); if (!m) await pg.waitForTimeout(250); }
  assert.ok(m, "se entregó como canasto de un paciente");
  // Mariela (circulante sin permisos de farmacia) carga lo usado y agrega el segundo paciente
  const M = await entrar("Mariela Klug"), b = M.pg;
  await b.waitForFunction(i => S.mov.some(x => x.id === i), m.id);
  await b.evaluate(i => { S.view = "cx"; S.sub = null; A.cxcons({ dataset: { id: i } }) }, m.id);
  await b.click("[data-a=cxpadd]");
  await b.fill("#cx-pac0", "Paciente Prueba 202");
  const ij = await b.evaluate(j => S.cx.items.findIndex(it => it.id === j), JER);
  await b.click(`[data-a=cxq][data-i="${ij}"][data-d="-1"]`); await b.click(`[data-a=cxq][data-i="${ij}"][data-d="-1"]`);
  await b.screenshot({ path: path.join(OUT, "e2e-varios-pacientes-cons.png"), fullPage: true });
  await b.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(b);
  const all = await docs(C);
  const viejo = all.find(x => x.id === m.id).data;
  assert.ok(viejo.anul && viejo.anul.acc, "la cirugía de un paciente quedó anulada con pase al canasto nuevo");
  const cc = all.find(x => x.id === viejo.anul.acc);
  assert.equal(cc.data.t, "cxc"); assert.equal(cc.data.de, m.id);
  assert.deepEqual(cc.data.ent, [[JER, 4], [FISIO, 2]]);
  assert.deepEqual(cc.data.pend.map(p => p.pac), ["Paciente Prueba 201", "Paciente Prueba 202"]);
  const h = all.filter(x => x.data.t === "cx" && x.data.cc === cc.id);
  assert.equal(h.length, 1); assert.equal(h[0].data.ccp, 0); assert.equal(h[0].data.pac, "Paciente Prueba 201");
  assert.deepEqual(h[0].data.items.map(it => [it[0], it[1]]), [[JER, 2], [FISIO, 2]]);
  await b.waitForFunction(i => { const c = S.mov.find(x => x.id === i); return c && ccPend(c).length === 1 }, cc.id);
  assert.deepEqual([...J.pg.err, ...b.err], []);
});
