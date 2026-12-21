// Ingreso desde la foto de la factura (Johana, 2026-12-21): "No es este" en un renglón pendiente y lo facturado que no llegó.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { REPO } = require("../lib/h");
let br, pg;
const ev = (fn, arg) => pg.evaluate(fn, arg);
before(async () => {
  br = await chromium.launch(); pg = await (await br.newContext()).newPage();
  await pg.goto("file://" + path.join(REPO, "public", "app.html"));
  await pg.waitForFunction(() => typeof compute === "function" && typeof S !== "undefined" && S.mode === "local");
  await ev(() => { S.user = "Juan";
    S.mov = [{ id: "a1", t: "palias", prov: "Prov X", de: normF("JERINGA 60 CC S/AG ROSCA BD PLASTIPAK"), desc: "x", cod: "JGA 2100", prod: 93, factor: 1, ts: "2026-12-20T10:00:00Z" },
      { id: "p1", t: "ingpend", prov: "Prov X", desc: "JERINGA 60 CC S/AG ROSCA BD PLASTIPAK", cod: "JGA 2100", cant: 60, precio: 3100, ivaF: 21, por: "Johana", ts: "2026-12-21T10:00:00Z" },
      { id: "p2", t: "ingpend", prov: "Prov X", desc: "CATETER JELCO 20G", cod: "AGA 2050", cant: 50, precio: 1500, ivaF: 21, por: "Johana", ts: "2026-12-21T10:00:01Z" }];
    compute(); S.view = "mas"; S.sub = "ifo"; render(); });
});
after(async () => { await br?.close(); });
const kDe = rid => ev(r => Object.keys(S.ifoPL).find(k => S.ifoPL[k].rid === r), rid);

test("'No es este' en un renglón pendiente lo deja sin producto (antes la app lo volvía a reconocer solo)", async () => {
  const k = await kDe("p1");
  assert.equal(await ev(k => S.ifoPL[k].prod, k), 93);
  await pg.click(`[data-a="ifox"][data-k="${k}"]`);
  assert.equal(await ev(k => S.ifoPL[k].prod, k), null);
  await ev(k => { ifoSet(ifoL(k), 97, 1, "elegido"); render(); }, k);
  await pg.fill(`[data-ifo="q"][data-k="${k}"]`, "40");
  await pg.click(`[data-a="ifopok"][data-k="${k}"]`);
  const r = await ev(() => ({ ing: S.mov.filter(m => m.t === "ing").map(m => [m.prod, m.cant]), falta: S.mov.filter(m => m.t === "faltent").map(m => [m.prod, m.cant]), match: prodDeRenglon("Prov X", "JERINGA 60 CC S/AG ROSCA BD PLASTIPAK", "JGA 2100").prod }));
  assert.deepEqual(r.ing, [[97, 40]]);
  assert.deepEqual(r.falta, [[97, 20]], "la diferencia queda como falta entregar");
  assert.equal(r.match, 97, "la próxima factura usa el vínculo nuevo");
});

test("'No llegó' deja el renglón como facturado y no entregado; cuando llega entra al stock y lo que no viene se cierra con motivo", async () => {
  const k = await kDe("p2");
  await ev(k => { ifoSet(ifoL(k), 4, 1, "elegido"); render(); }, k);
  const st0 = await ev(() => C.st[4]);
  await pg.click(`[data-a="ifonl"][data-k="${k}"]`);
  await pg.click(`[data-a="ifopnl"][data-k="${k}"]`);
  const id = await ev(() => S.mov.find(m => m.t === "faltent" && m.prod === 4).id);
  assert.equal(await ev(() => S.mov.find(m => m.id === "p2").hecho.nollego), 1);
  assert.equal(await ev(() => C.st[4]), st0, "no toca el stock");
  await pg.click(`[data-a="faltamodo"][data-id="${id}"][data-m="llego"]`);
  await pg.fill(`[data-falf="${id}.q"]`, "30");
  await pg.check(`#recok-fal${id}`);
  await pg.click(`[data-a="faltaok"][data-id="${id}"]`);
  assert.equal(await ev(() => C.st[4]), st0 + 30);
  assert.equal(await ev(id => faltaQueda(S.mov.find(m => m.id === id)), id), 20);
  await pg.click(`[data-a="faltacer"][data-id="${id}"]`);
  await pg.selectOption(`[data-falf="${id}.motivo"]`, "Nota de crédito del proveedor");
  await pg.click(`[data-a="faltacerok"][data-id="${id}"]`);
  const m = await ev(id => S.mov.find(m => m.id === id), id);
  assert.equal(m.cerr.motivo, "Nota de crédito del proveedor");
  assert.ok(!m.anul, "no se borra ni se anula: queda cerrado");
  assert.equal(await ev(id => faltaPend().some(m => m.id === id), id), false);
});
