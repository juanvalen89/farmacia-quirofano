// E2E: cancelar un canasto, cancelar o pasar la cirugía y modificar el canasto entregado (pedido de Juan, 2026-12-21).
// Brenda entrega; Johana (otra persona de farmacia) modifica y cancela, sin permiso de "anular registros de otros".
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const FISIO = 284, JER = 89;
// Nombres sin palabras de 4 letras o más: si no, la app pregunta si es el mismo médico que otro parecido de otra prueba.
const tri = () => Array.from({ length: 3 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");
const nombre = () => "Dr " + tri() + " " + tri() + " " + tri();
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function entrar(nombre) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); pg.err = []; pg.on("pageerror", e => pg.err.push(e.message));
  await pg.goto(BASE + "/"); await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/");
  await pg.click(`[data-a=userpick][data-n="${nombre}"]`);
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  return { ctx, pg };
}
const guardado = pg => pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });

async function entregarPlastica(pg, cir) {
  await pg.evaluate(() => A.cxent());
  await pg.selectOption("#cx-esp", "Plástica");
  await pg.fill("#cx-cir", cir);
  await pg.click('[data-a=cxg][data-v="in"]');
  await pg.evaluate(([j, f]) => { cxAdd(j, 2); cxAdd(f, 3); render() }, [JER, FISIO]);
  await pg.click('[data-a=cxg][data-v="an"]');
  await pg.evaluate(f => { cxAdd(f, 2); render() }, FISIO);
  await pg.click(".actbar [data-a=cxsave]"); await guardado(pg);
  let d; for (let i = 0; i < 40 && !d; i++) { d = (await docs(C)).find(x => x.data.cirujano === cir); if (!d) await pg.waitForTimeout(250); }
  assert.ok(d, "se guardó la entrega"); return d.id;
}

test("Modificar el canasto entregado y cancelar el de anestesia", async () => {
  const cir = nombre();
  const B = await entrar("Brenda"); const id = await entregarPlastica(B.pg, cir);
  const J = await entrar("Johana"); const pg = J.pg;
  await pg.waitForFunction(i => S.mov.some(m => m.id === i), id);
  const st0 = await pg.evaluate(f => C.st[f], FISIO);
  // Modificar: se agrega 1 jeringa a instrumentación a último momento
  await pg.evaluate(i => A.mov({ dataset: { id: i } }), id);
  await pg.click(`#sheet [data-a=cxmod][data-id="${id}"]`);
  assert.match(await pg.textContent("h2"), /Modificar el canasto entregado/);
  const idx = await pg.evaluate(j => S.cx.items.findIndex(it => it.id === j && it.g === "in"), JER);
  await pg.click(`[data-a=cxq][data-i="${idx}"][data-d="1"]`);
  await pg.fill("#cx-modmot", "El cirujano pidió una jeringa más");
  await pg.screenshot({ path: path.join(OUT, "e2e-modificar-canasto.png"), fullPage: true });
  await pg.click(".actbar [data-a=cxsave]"); await guardado(pg);
  let d = (await docs(C)).find(x => x.id === id).data;
  assert.deepEqual(d.ent, [[JER, 3, "in"], [FISIO, 3, "in"], [FISIO, 2, "an"]]);
  assert.equal(d.entH.length, 1); assert.equal(d.entH[0].por, "Johana"); assert.equal(d.entH[0].motivo, "El cirujano pidió una jeringa más");
  assert.equal(d.estado, "entregada");
  // Cancelar el canasto de anestesia: de 2 fisiológicas vuelve 1 (la otra se abrió)
  await pg.waitForFunction(i => S.mov.find(m => m.id === i)?.entH?.length === 1, id);
  await pg.evaluate(i => A.mov({ dataset: { id: i } }), id);
  await pg.click(`#sheet [data-a=cgcanc][data-g="an"]`);
  assert.equal(await pg.inputValue("#canc-det"), "Solo anestesia local");
  const i2 = await pg.evaluate(i => S.mov.find(m => m.id === i).ent.findIndex(x => x[2] === "an"), id);
  await pg.fill("#cdv-" + i2, "1");
  await pg.screenshot({ path: path.join(OUT, "e2e-cancelar-canasto.png"), fullPage: true });
  await pg.click("#sheet [data-a=cancok]"); await guardado(pg);
  const all = await docs(C);
  d = all.find(x => x.id === id).data;
  // Lo abierto queda en la cirugía para cobrarse (Juan, 2026-12-21)
  assert.deepEqual(d.ent, [[JER, 3, "in"], [FISIO, 3, "in"], [FISIO, 1, "an"]]);
  assert.equal(d.entH.length, 2); assert.equal(d.entH[1].canc, "an"); assert.deepEqual(d.entH[1].baja, [[FISIO, 1, "an"]]);
  assert.ok(!all.some(x => x.data.t === "aj" && x.data.cx === id), "no queda como baja");
  // Stock: entregado al principio 5 fisio; ahora 3 en el canasto + 1 de baja = 4 afuera → vuelve 1
  await pg.waitForFunction(([f, v]) => C.st[f] === v, [FISIO, st0 + 1], { timeout: 10000 });
  // La circulante carga lo usado desde el canasto que quedó
  await pg.evaluate(i => A.cxcons({ dataset: { id: i } }), id);
  assert.equal(await pg.evaluate(() => S.cx.items.length), 3);
  assert.deepEqual([...B.pg.err, ...pg.err], []);
  await B.ctx.close(); await J.ctx.close();
});

test("Cancelar la cirugía (pasa a otro día) aunque la haya entregado otra persona", async () => {
  const cir = nombre();
  const B = await entrar("Brenda"); const id = await entregarPlastica(B.pg, cir);
  const J = await entrar("Johana"); const pg = J.pg;
  await pg.waitForFunction(i => S.mov.some(m => m.id === i), id);
  const st0 = await pg.evaluate(f => C.st[f], FISIO);
  // Brenda tenía abierta la carga de lo usado: después no tiene que poder guardarla
  await B.pg.evaluate(i => A.cxcons({ dataset: { id: i } }), id);
  await pg.evaluate(i => A.mov({ dataset: { id: i } }), id);
  await pg.click(`#sheet [data-a=cxcanc]`);
  await pg.selectOption("#canc-mot", "pasa");
  await pg.click("#sheet [data-a=cancok]");
  assert.equal(await pg.evaluate(() => S.cx.paso || ""), "", "sin la nueva fecha no se cancela");
  await pg.fill("#canc-fecha", "2027-01-05");
  // De instrumentación se abrió 1 fisiológica: se le cobra al médico
  const i3 = await pg.evaluate(([i, f]) => S.mov.find(m => m.id === i).ent.findIndex(x => x[0] === f && x[2] === "in"), [id, FISIO]);
  await pg.fill("#cdv-" + i3, "2");
  await pg.click("#sheet [data-a=cancok]"); await guardado(pg);
  let all = await docs(C);
  for (let k = 0; k < 20 && !all.some(x => x.data.canc === id); k++) { await pg.waitForTimeout(250); all = await docs(C); }
  const d = all.find(x => x.id === id).data;
  const cob = all.find(x => x.data.canc === id)?.data;
  assert.ok(cob, "lo abierto queda para cobrar"); assert.equal(cob.t, "cx"); assert.equal(cob.cirujano, cir);
  assert.deepEqual(cob.items.map(it => [it[0], it[1], it[7]]), [[FISIO, 1, "in"]]); assert.equal(cob.fac, Math.round(cob.exc * 1.26));
  await pg.waitForFunction(i => S.mov.some(m => m.canc === i), id);
  const lq = await pg.evaluate(i => { const m = S.mov.find(x => x.canc === i); const x = liqData(m.fecha.slice(0, 7)).find(y => y.m.id === m.id); return x && { mod: x.mod, ins: x.ins, al: x.al }; }, id);
  assert.ok(lq, "aparece en la liquidación"); assert.equal(lq.mod, 0); assert.equal(lq.ins, cob.fac); assert.deepEqual(lq.al, []);
  assert.equal(d.anul.canc, "pasa"); assert.equal(d.anul.fechaN, "2027-01-05"); assert.equal(d.anul.por, "Johana");
  // Queda el canasto preparado con la nueva fecha
  assert.equal(await pg.evaluate(() => S.cx.paso), "ent");
  assert.equal(await pg.evaluate(() => S.cx.fecha), "2027-01-05");
  assert.equal(await pg.evaluate(() => S.cx.items.length), 3);
  await pg.screenshot({ path: path.join(OUT, "e2e-cancelar-cirugia.png"), fullPage: true });
  // Todo volvió al stock y la cirugía no aparece como abierta ni se liquida
  await pg.waitForFunction(([f, v]) => C.st[f] === v, [FISIO, st0 + 4], { timeout: 10000 });
  assert.equal(await pg.evaluate(i => cxAbiertas().some(m => m.id === i), id), false);
  assert.match(await pg.evaluate(i => movRow(S.mov.find(m => m.id === i)), id), /CANCELADA: Pasa a otro día/);
  // La que tenía abierta Brenda no se guarda
  await B.pg.waitForFunction(i => S.mov.find(m => m.id === i)?.anul, id);
  await B.pg.fill("#cx-hIni", "10:00"); await B.pg.fill("#cx-hFin", "11:00"); await B.pg.selectOption("#cx-anestTipo", "General");
  await B.pg.click(".actbar [data-a=cxsave]");
  assert.equal((await docs(C)).find(x => x.id === id).data.estado, "entregada");
  assert.deepEqual([...B.pg.err, ...pg.err], []);
  await B.ctx.close(); await J.ctx.close();
});

test("Si farmacia cambia el canasto mientras se carga lo usado, se suma a la pantalla", async () => {
  const cir = nombre();
  const B = await entrar("Brenda"); const id = await entregarPlastica(B.pg, cir);
  const J = await entrar("Johana");
  await J.pg.waitForFunction(i => S.mov.some(m => m.id === i), id);
  await J.pg.evaluate(i => { S.view = "cx"; A.cxcons({ dataset: { id: i } }) }, id);
  // Brenda agrega 1 jeringa mientras tanto
  await B.pg.evaluate(i => A.cxmod({ dataset: { id: i } }), id);
  await B.pg.evaluate(j => { cxAdd(j, 1); render() }, JER);
  await B.pg.click(".actbar [data-a=cxsave]"); await guardado(B.pg);
  await J.pg.waitForFunction(i => S.mov.find(m => m.id === i)?.entH, id);
  await J.pg.fill("#cx-hIni", "10:00"); await J.pg.fill("#cx-hFin", "11:00"); await J.pg.selectOption("#cx-anestTipo", "Sedación asistida");
  await J.pg.click(".actbar [data-a=cxsave]");
  const it = await J.pg.evaluate(j => S.cx.items.find(x => x.id === j && x.g === "in"), JER);
  assert.equal(it.q, 3); assert.equal(it.k, 3);
  await J.pg.click(".actbar [data-a=cxsave]"); await guardado(J.pg);
  const d = (await docs(C)).find(x => x.id === id).data;
  assert.equal(d.estado, "consumo");
  assert.deepEqual(d.items.filter(x => x[0] === JER).map(x => x[1]), [3]);
  assert.deepEqual([...B.pg.err, ...J.pg.err], []);
  await B.ctx.close(); await J.ctx.close();
});
