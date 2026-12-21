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
  await pg.click(".actbar [data-a=cxsave]"); await guardado(pg);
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
  await b.click("[data-a=cxsave][data-rep]"); await guardado(b);
  assert.equal(await b.inputValue("#cx-pac"), "Paciente Prueba 102");
  await b.evaluate(([j, f]) => { cxAdd(j, 2); cxAdd(f, 1); render() }, [JER, FISIO]);
  await b.click(".actbar [data-a=cxsave]"); await guardado(b);
  const hs = (await docs(C)).filter(x => x.data.t === "cx" && x.data.cc === cc.id);
  assert.equal(hs.length, 2);
  assert.deepEqual(hs.map(x => x.data.ccp).sort(), [0, 1]);
  for (const h of hs) { assert.equal(h.data.mod, "of"); assert.equal(h.data.cirujano, cir); assert.equal(h.data.proc, "Facoemulsificación"); }
  await b.waitForFunction(i => ccPend(S.mov.find(m => m.id === i)).length === 0, cc.id);
  assert.deepEqual([...J.pg.err, ...b.err], []);
});
