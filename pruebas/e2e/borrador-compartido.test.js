// E2E: lo usado se comparte mientras se carga (Juan, 2026-12-29).
// Johana entrega, Silvana agrega un guante de más y sin guardar lo ve Johana; Silvana sale, vuelve o la releva otra y no se pierde nada.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs, nombreMed } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const FISIO = 284, JER = 89, EXTRA = 56;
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
const guardado = pg => pg.waitForFunction(() => !bT && JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
const abrir = async (pg, id) => { await pg.waitForFunction(i => S.mov.some(m => m.id === i), id); await pg.evaluate(() => { S.view = "cx"; render() }); await pg.click(`[data-a=cxcons][data-id="${id}"]`); };
const cant = (pg, id) => pg.evaluate(i => (S.cx.items.find(x => x.id === i) || { q: 0 }).q, id);
const hastaCant = (pg, id, q) => pg.waitForFunction(([i, q]) => (S.cx.items.find(x => x.id === i) || { q: 0 }).q === q, [id, q], { timeout: 15000 });
const registro = async f => { for (let i = 0; i < 40; i++) { const x = (await docs(C)).find(f); if (x) return x; await new Promise(r => setTimeout(r, 250)); } };
async function entrega(pg, cir, ent) {
  await pg.evaluate(() => A.cxent()); await pg.fill("#cx-cir", cir);
  await pg.evaluate(e => { for (const [i, q] of e) cxAdd(i, q); render() }, ent);
  await pg.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(pg);
  return registro(x => x.data.t === "cx" && x.data.cirujano === cir);
}

test("Lo que carga una circulante lo ve farmacia, y otra puede seguir sin cargar de nuevo", async () => {
  const cir = nombreMed(), J = await entrar("Johana"), V = await entrar("Silvana García"), M = await entrar("Mariela Klug"), j = J.pg, s = V.pg, m = M.pg;
  const cx = await entrega(j, cir, [[JER, 4], [FISIO, 2]]);
  await abrir(s, cx.id);
  const st0 = await j.evaluate(i => C.st[i], EXTRA);
  await s.evaluate(i => A.pick({ dataset: { ctx: "cx", id: i } }), EXTRA);
  await s.evaluate(i => A.cxq({ dataset: { i: S.cx.items.findIndex(x => x.id === i), d: -1 } }), JER);
  await s.fill("#cx-proc", "Facoemulsificación");
  // Johana lo ve en la lista sin que Silvana haya guardado
  await j.waitForFunction(i => { const r = document.querySelector(`[data-a=cxcons][data-id="${i}"]`); return r && /Silvana García/.test(r.textContent) && /Pedido de más/.test(r.textContent) }, cx.id, { timeout: 15000 });
  await j.screenshot({ path: path.join(OUT, "e2e-borrador-lista.png"), fullPage: true });
  assert.equal(await j.evaluate(i => C.st[i], EXTRA), st0, "el borrador no toca el stock");
  // Silvana actualiza la página, sale a la lista y vuelve a entrar
  await s.reload(); await s.waitForFunction(() => typeof S !== "undefined" && S.synced);
  assert.equal(await cant(s, EXTRA), 1);
  await s.evaluate(() => { S.view = "cx"; render() }); await s.click("[data-a=cxback]"); await abrir(s, cx.id);
  assert.deepEqual([await cant(s, EXTRA), await cant(s, JER), await s.inputValue("#cx-proc")], [1, 3, "Facoemulsificación"]);
  // Mariela la releva: ve lo mismo y las dos cargan a la vez sin pisarse
  await abrir(m, cx.id); await hastaCant(m, EXTRA, 1);
  assert.deepEqual([await cant(m, EXTRA), await cant(m, JER), await m.inputValue("#cx-proc")], [1, 3, "Facoemulsificación"]);
  await m.screenshot({ path: path.join(OUT, "e2e-borrador-relevo.png"), fullPage: true });
  await Promise.all([m.evaluate(i => { cxAdd(i, 1); render() }, EXTRA), s.evaluate(i => { S.cx.items.find(x => x.id === i).q = 1; saveCx(); render() }, FISIO)]);
  await hastaCant(m, FISIO, 1); await hastaCant(s, EXTRA, 2);
  // Farmacia suma al canasto el guante que ya estaba cargado de más: no se cuenta dos veces
  await j.evaluate(i => A.cxmod({ dataset: { id: i } }), cx.id);
  await j.evaluate(i => { cxAdd(i, 2); render() }, EXTRA); await j.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(j);
  await m.waitForFunction(i => (S.mov.find(x => x.id === i).ent || []).length === 3, cx.id);
  await m.click("[data-a=cxback]"); await abrir(m, cx.id);
  assert.deepEqual(await m.evaluate(i => { const x = S.cx.items.find(x => x.id === i); return [x.q, x.k] }, EXTRA), [2, 2]);
  // Mariela guarda: queda una sola vez, y a Silvana se le cierra la pantalla
  await m.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(m);
  await s.waitForFunction(() => !S.cx.paso, null, { timeout: 15000 });
  const fin = await registro(x => x.id === cx.id && x.data.estado === "consumo");
  assert.deepEqual(fin.data.items.map(x => [x[0], x[1]]).sort((a, b) => a[0] - b[0]), [[EXTRA, 2], [JER, 3], [FISIO, 1]].sort((a, b) => a[0] - b[0]));
  assert.equal(fin.data.cons.por, "Mariela Klug"); assert.equal(fin.data.proc, "Facoemulsificación");
  assert.ok((await registro(x => x.data.t === "cxb" && x.data.ref === cx.id && x.data.fin)), "el borrador quedó cerrado");
  for (const p of [j, s, m]) { assert.deepEqual(p.err, []); assert.equal(await p.evaluate(() => (JSON.parse(localStorage.getItem("fqs_rech") || "[]")).length), 0); }
  await J.ctx.close(); await V.ctx.close(); await M.ctx.close();
});

test("Sin wifi: lo cargado se junta con lo del otro celular al volver", async () => {
  const cir = nombreMed(), J = await entrar("Johana"), V = await entrar("Silvana García"), j = J.pg, s = V.pg;
  const cx = await entrega(j, cir, [[JER, 4], [FISIO, 2]]);
  await abrir(s, cx.id); await V.ctx.setOffline(true);
  await s.evaluate(i => { cxAdd(i, 1); render() }, EXTRA); await s.waitForTimeout(1500);
  await abrir(j, cx.id); await j.evaluate(i => { S.cx.items.find(x => x.id === i).q = 2; saveCx(); render() }, JER); await guardado(j);
  await V.ctx.setOffline(false); await s.evaluate(() => window.dispatchEvent(new Event("online")));
  await hastaCant(s, JER, 2); await hastaCant(j, EXTRA, 1);
  assert.deepEqual([await cant(s, EXTRA), await cant(j, JER)], [1, 2]);
  await J.ctx.close(); await V.ctx.close();
});

test("Sin entrega previa: otra la sigue desde 'Empezadas sin guardar' y se guarda una sola vez", async () => {
  const cir = nombreMed(), V = await entrar("Silvana García"), M = await entrar("Mariela Klug"), s = V.pg, m = M.pg;
  await s.evaluate(() => { S.view = "cx"; A.cxdir() }); await s.fill("#cx-cir", cir); await s.fill("#cx-pac", "Paciente Prueba 201");
  await s.evaluate(i => { S.cx.qx = "3"; cxAdd(i, 2); render() }, JER); await s.waitForTimeout(1100); await guardado(s);
  const x = await registro(x => x.data.t === "cxb" && x.data["h:cirujano"] === cir);
  await m.evaluate(() => { S.view = "cx"; render() }); await m.waitForFunction(i => S.mov.some(y => y.id === i), x.id);
  await m.click(`[data-a=cxbseg][data-id="${x.id}"]`);
  assert.deepEqual([await m.inputValue("#cx-cir"), await m.inputValue("#cx-pac"), await cant(m, JER), await m.evaluate(() => S.cx.qx + S.cx.mod)], [cir, "Paciente Prueba 201", 2, "3of"]);
  await m.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(m);
  await s.waitForFunction(() => !S.cx.paso, null, { timeout: 15000 });
  assert.equal((await docs(C)).filter(y => y.data.t === "cx" && y.data.cirujano === cir).length, 1);
  assert.equal(await m.evaluate(i => bSueltos().some(y => y.id === i), x.id), false);
  assert.deepEqual([...s.err, ...m.err], []);
  await V.ctx.close(); await M.ctx.close();
});

test("Canasto de varios pacientes: el paciente empezado por una lo sigue otra", async () => {
  const cir = nombreMed(), J = await entrar("Johana"), V = await entrar("Silvana García"), j = J.pg, s = V.pg;
  await j.evaluate(() => A.cxent()); await j.fill("#cx-cir", cir); await j.fill("#cx-pac", "Paciente Prueba 301"); await j.click("[data-a=cxpadd]"); await j.fill("#cx-pac0", "Paciente Prueba 302");
  await j.evaluate(i => { cxAdd(i, 4); render() }, JER); await j.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(j);
  const cc = await registro(x => x.data.t === "cxc" && x.data.cab?.cirujano === cir);
  const ver = async (p, n) => { await p.waitForFunction(i => S.mov.some(y => y.id === i), cc.id); await p.evaluate(i => A.ccver({ dataset: { id: i } }), cc.id); await p.click(`#sheet [data-a=ccnew][data-p="${n}"]`); };
  await ver(s, 1); await s.evaluate(i => { cxAdd(i, 2); render() }, JER); await s.waitForTimeout(1100); await guardado(s);
  await j.waitForFunction(i => !!bDe(i + "-1"), cc.id); await ver(j, 1);
  assert.equal(await cant(j, JER), 2);
  await j.$eval(".actbar [data-a=cxsave]", e => e.click()); await guardado(j);
  await s.waitForFunction(() => !S.cx.paso, null, { timeout: 15000 });
  assert.equal((await docs(C)).filter(y => y.data.t === "cx" && y.data.cc === cc.id).length, 1);
  await J.ctx.close(); await V.ctx.close();
});
