// E2E: carros de paro (pedido de Juan, 2026-12-16). Stock aparte del de farmacia, con aviso en Inicio cuando un medicamento
// vence en 15 días o menos; renovar deja el anterior en el historial; sacar pide motivo. Solo escriben quienes tienen "carro".
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, write, docs, uid, usuario } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });
const enDias = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

test("Carro de paro: cargar, avisar, renovar y sacar, sin tocar el stock de farmacia", async () => {
  const s = uid("c"), nom = "Adrenalina prueba " + s;
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const err = []; pg.on("pageerror", e => err.push(e.message));
  await pg.goto(BASE + "/"); await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/");
  await pg.click('[data-a=userpick][data-n="Silvana García"]');
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  const st0 = await pg.evaluate(() => JSON.stringify(C.st));
  await pg.click('nav [data-a=go][data-v=mas]'); await pg.click('[data-a=go][data-s=carros]');
  await pg.click('[data-a=carrosel][data-c="2"]');
  await pg.fill("#ca-nom", nom); await pg.fill("#ca-cant", "3"); await pg.fill("#ca-lote", "L1"); await pg.fill("#ca-venc", enDias(10));
  await pg.click("[data-a=carroadd]");
  await pg.waitForFunction(n => carroItems("2").some(m => m.nom === n), nom);
  assert.equal(await pg.inputValue("#ca-nom"), "", "limpia el formulario para cargar otro");
  assert.equal(await pg.evaluate(() => JSON.stringify(C.st)), st0, "no cambia el stock de farmacia");
  await pg.click('nav [data-a=go][data-v=inicio]');
  const fila = pg.locator('[data-a=go][data-s=carros]');
  assert.match(await fila.innerText(), /Carros de paro: medicamentos para renovar/);
  await pg.screenshot({ path: path.join(OUT, "e2e-carros-inicio.png") });
  // renovar
  await fila.click();
  const id = await pg.evaluate(n => carroItems("2").find(m => m.nom === n).id, nom);
  await pg.click(`[data-a=carroit][data-id="${id}"]`);
  await pg.fill("#cr-lote", "L2"); await pg.fill("#cr-venc", enDias(400));
  await pg.click(`[data-a=carroren][data-id="${id}"]`);
  await pg.waitForFunction(n => carroItems("2").some(m => m.nom === n && m.lote === "L2"), nom);
  assert.equal(await pg.evaluate(n => carroItems().filter(m => m.nom === n).length, nom), 1, "el renovado reemplaza al anterior");
  assert.equal(await pg.evaluate(n => carroAvisos().some(m => m.nom === n), nom), false, "ya no avisa");
  await pg.screenshot({ path: path.join(OUT, "e2e-carros.png") });
  // sacar
  const id2 = await pg.evaluate(n => carroItems("2").find(m => m.nom === n).id, nom);
  await pg.click(`[data-a=carroit][data-id="${id2}"]`);
  assert.equal((await pg.evaluate(i => carroHist(S.mov.find(m => m.id === i)).length, id2)), 2, "el historial guarda el anterior");
  await pg.click(`[data-a=carrox][data-id="${id2}"]`);
  assert.match(await pg.evaluate(() => document.querySelector("#toast")?.textContent || ""), /motivo es obligatorio/);
  await pg.fill("#crx-mot", "se usó en un paro");
  await pg.click(`[data-a=carrox][data-id="${id2}"]`);
  await pg.waitForFunction(n => !carroItems().some(m => m.nom === n), nom);
  await pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
  const d = (await docs(C)).filter(x => x.col === "mov" && x.data.nom === nom).map(x => x.data);
  assert.equal(d.filter(x => x.t === "carro").length, 2); assert.equal(d.filter(x => x.t === "carrox").length, 1);
  assert.deepEqual(err, []);
  await ctx.close();
});

test("Carro de paro: Administración no puede cargar en el servidor; una circulante sí", async () => {
  const adm = await usuario("adm"), circ = await usuario("circ2");
  const data = { t: "carro", carro: "1", nom: "Atropina", cant: 2, venc: enDias(100), ts: new Date().toISOString() };
  const r1 = await write(adm.cookie, [{ id: uid("x"), data: { ...data, por: adm.nombre } }]);
  const r2 = await write(circ.cookie, [{ id: uid("x"), data: { ...data, por: circ.nombre } }]);
  const ok = r => r.status === 200 && !(r.data.res || r.data.results || []).some(x => x && x.error);
  assert.equal(ok(r1), false, JSON.stringify(r1.data)); assert.equal(ok(r2), true, JSON.stringify(r2.data));
});
