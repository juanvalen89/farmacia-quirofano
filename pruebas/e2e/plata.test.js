// Etapa 0, PR-D (B-11, B-12): doble toque, factura repetida, pago mayor que la deuda y anulación de factura con pagos.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { BASE, login, docs, write, uid } = require("../lib/h");
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function abrir(usuario) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 } });
  await ctx.addInitScript(u => { if (!localStorage.getItem("fq_user")) localStorage.setItem("fq_user", JSON.stringify(u)); }, usuario);
  const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
  await pg.goto(BASE + "/");
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced && S.user, null, { timeout: 15000 });
  return { ctx, pg, errs };
}
const esperar = async (fn, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 400)); } return false; };
const toast = pg => pg.evaluate(() => document.querySelector("#toast")?.textContent || "");

test("B-11: doble toque en 'Guardar salida' guarda una sola vez", async () => {
  const { ctx, pg, errs } = await abrir("Agustina Piccoli");
  const quien = "Proveedor Doble " + uid("d");
  await pg.evaluate(q => { S.view = "caja"; const K = cajaS(); K.tab = "egr"; Object.assign(S.caja.e, { monto: "123.456", aquien: q, concepto: "Prueba doble toque", medio: "Efectivo" }); render(); }, quien);
  await pg.dblclick("[data-a=cajaegr]");
  await pg.waitForTimeout(2500);
  const ok = await esperar(async () => (await docs(C)).some(d => d.data.aquien === quien));
  const n = (await docs(C)).filter(d => d.data.t === "egr" && d.data.aquien === quien).length;
  await ctx.close();
  assert.ok(ok); assert.equal(n, 1, "se guardaron " + n + " salidas"); assert.deepEqual(errs, []);
});

test("B-12: factura repetida pide confirmación, pago mayor que el saldo también, y no se anula una factura con pagos", async () => {
  const prov = "Prov Rep " + uid("p");
  await write(C, [{ id: uid("fac"), data: { t: "fac", prov, nro: "0001-00000002", fecha: "2026-12-05", total: 50000, por: "Agustina Piccoli", ts: new Date().toISOString() } }]);
  const { ctx, pg, errs } = await abrir("Agustina Piccoli");
  await esperar(() => pg.evaluate(p => S.mov.some(m => m.t === "fac" && m.prov === p), prov));
  // 1) misma factura escrita distinto
  const facDe = async () => (await docs(C)).filter(d => d.data.t === "fac" && d.data.prov === prov && !d.data.anul);
  await pg.evaluate(p => { Object.assign(S.fac, { prov: p, nro: "1-2", fecha: "2026-12-06", total: "50.000" }); return A.facsave(); }, prov);
  const t1 = await toast(pg);
  await pg.waitForTimeout(800);
  assert.equal((await facDe()).length, 1, "la factura repetida se guardó sin preguntar");
  assert.match(t1, /Ya hay una factura/);
  // 2) pago mayor que el saldo
  const f = await pg.evaluate(p => S.mov.find(m => m.t === "fac" && m.prov === p).id, prov);
  await pg.evaluate(id => { openSheet(shFac(id)); }, f);
  await pg.fill("#pg-monto", "70.000");
  await pg.click("[data-a=pagosave]");
  const t2 = await toast(pg);
  await pg.waitForTimeout(800);
  const pagos = async () => (await docs(C)).filter(d => d.data.t === "pago" && d.data.fac === f && !d.data.anul);
  assert.equal((await pagos()).length, 0, "el pago mayor se registró sin preguntar");
  assert.match(t2, /mayor que lo que falta pagar/);
  const medios = await pg.$$eval("#pg-medio option", o => o.map(x => x.value));
  assert.ok(!medios.includes("Cuenta corriente"), "'Cuenta corriente' sigue como medio de pago");
  await pg.click("[data-a=pagosave]");            // confirma
  assert.ok(await esperar(async () => (await pagos()).length === 1), "el pago confirmado no se guardó");
  // 3) anular la factura con un pago
  await pg.evaluate(id => { closeSheet(); openSheet(shFac(id)); }, f);
  await pg.evaluate(id => { const b = document.createElement("button"); b.dataset.id = id; const i = document.getElementById("an-mot") || Object.assign(document.body.appendChild(document.createElement("input")), { id: "an-mot" }); i.value = "prueba"; return A.anular(b); }, f);
  const t3 = await toast(pg);
  await pg.waitForTimeout(800);
  assert.equal((await facDe()).length, 1, "se anuló la factura con pagos");
  assert.match(t3, /Primero anulá esos pagos/);
  await ctx.close();
  assert.deepEqual(errs, []);
});

test("E2-8: factura en dólares guarda pesos + dólares + cotización; nota de crédito baja la deuda", async () => {
  const prov = "Prov USD " + uid("u");
  const { ctx, pg, errs } = await abrir("Agustina Piccoli");
  const facDe = async () => (await docs(C)).filter(d => d.data.t === "fac" && d.data.prov === prov && !d.data.anul).map(d => d.data);
  // sin cotización no guarda
  await pg.evaluate(p => { Object.assign(S.fac, { prov: p, nro: "00001-00000010", fecha: "2026-12-06", total: "100", mon: "USD", tc: "" }); render(); return A.facsave(); }, prov);
  await pg.waitForTimeout(800);
  assert.equal((await facDe()).length, 0, "guardó una factura en dólares sin cotización");
  await pg.evaluate(p => { Object.assign(S.fac, { prov: p, nro: "00001-00000010", fecha: "2026-12-06", total: "100", mon: "USD", tc: "1.050,50", i_n21: "82,64", i_iva21: "17,36" }); return A.facsave(); }, prov);
  assert.ok(await esperar(async () => (await facDe()).length === 1), "no se guardó la factura en dólares");
  const f = (await facDe())[0];
  assert.equal(f.total, 105050); assert.equal(f.usd, 100); assert.equal(f.tc, 1050.5);
  assert.equal(f.imp.n21, Math.round(82.64 * 1050.5 * 100) / 100, "el detalle de impuestos también pasa a pesos");
  // nota de crédito por $5.050: la deuda baja a $100.000
  await pg.evaluate(p => { Object.assign(S.fac, { prov: p, nro: "00001-00000011", fecha: "2026-12-07", total: "5.050", mon: "ARS", tc: "", i_n21: "", i_iva21: "", i_tipo: "Nota de crédito" }); return A.facsave(); }, prov);
  assert.ok(await esperar(async () => (await facDe()).length === 2), "no se guardó la nota de crédito");
  assert.ok(await esperar(() => pg.evaluate(p => S.mov.filter(m => m.t === "fac" && m.prov === p).length === 2, prov)));
  const saldo = await pg.evaluate(p => { const f = S.mov.find(m => m.t === "fac" && m.prov === p && !esNC(m)); return f.total - facPagado(f); }, prov);
  assert.equal(saldo, 100000);
  await ctx.close();
  assert.deepEqual(errs, []);
});

test("E2-1: salida en dólares sin cotización no se guarda; arqueo con diferencia pide el motivo", async () => {
  const quien = "Prov Dolar " + uid("q");
  const { ctx, pg, errs } = await abrir("Agustina Piccoli");
  const egr = async () => (await docs(C)).filter(d => d.data.t === "egr" && d.data.aquien === quien).map(d => d.data);
  await pg.evaluate(q => { S.view = "caja"; const K = cajaS(); K.tab = "egr"; Object.assign(S.caja.e, { monto: "100", moneda: "USD", tc: "", aquien: q, concepto: "Prueba dólar", medio: "Efectivo" }); render(); return A.cajaegr(); }, quien);
  await pg.waitForTimeout(800);
  assert.equal((await egr()).length, 0, "guardó una salida en dólares sin cotización");
  await pg.evaluate(() => { S.caja.e.tc = "1.050"; return A.cajaegr(); });
  assert.ok(await esperar(async () => (await egr()).length === 1));
  const e = (await egr())[0]; assert.equal(e.usd, 100); assert.equal(e.monto, 105000); assert.equal(e.tc, 1050);
  // arqueo: el primero es saldo inicial; el segundo con diferencia necesita nota
  const arq = async () => (await docs(C)).filter(d => d.data.t === "arqueo" && d.data.cta === "GAL" && !d.data.anul).length;
  const n0 = await arq();
  const hacer = async (v, nota) => { await pg.evaluate(() => { S.view = "caja"; const K = cajaS(); K.tab = "usd"; K.ctaSel = "GAL"; render(); });
    await pg.fill("#aq-v", v); await pg.fill("#aq-n", nota); await pg.click("[data-a=arqueo]"); await pg.waitForTimeout(800); };
  if (n0 === 0) { await hacer("1.000", ""); assert.ok(await esperar(async () => (await arq()) === 1)); }
  const n1 = await arq();
  await hacer("987.654", "");
  assert.equal(await arq(), n1, "guardó un arqueo con diferencia sin motivo");
  assert.match(await toast(pg) + await pg.evaluate(() => document.querySelector(".bad,[aria-invalid=true]")?.closest("label")?.textContent || ""), /motivo/);
  await hacer("987.654", "comisión del banco");
  assert.ok(await esperar(async () => (await arq()) === n1 + 1), "con motivo no se guardó");
  const txt = await pg.evaluate(() => document.body.textContent);
  assert.match(txt, /Conciliación de fin de mes/);
  await ctx.close();
  assert.deepEqual(errs, []);
});

test("E2-5: Administración cierra la semana; queda lo de cada médico y no se cierra dos veces", async () => {
  const med = "Dr. Cierre " + uid("m"), sem = "2026-11-23";
  await write(C, [{ id: uid("cx"), data: { t: "cx", estado: "cerrada", esp: "Oftalmología", mod: "of", modP: 598000, fac: 0, cirujano: med, fecha: "2026-11-24", items: [], por: "Brenda", ts: new Date().toISOString() } }]);
  const { ctx, pg, errs } = await abrir("Agustina Piccoli");
  await esperar(() => pg.evaluate(m => S.mov.some(x => x.cirujano === m), med));
  await pg.evaluate(s => { S.view = "mas"; S.sub = "liq"; S.liq = { per: "sem", sem: s, mes: s.slice(0, 7), med: null }; render(); }, sem);
  const cierres = async () => (await docs(C)).filter(d => d.data.t === "cierre" && d.data.per === sem && !d.data.anul).map(d => d.data);
  await pg.click("[data-a=liqcerrar]");
  await pg.waitForTimeout(600);
  assert.equal((await cierres()).length, 0, "cerró sin confirmar");
  await pg.click("[data-a=liqcerrar]");
  assert.ok(await esperar(async () => (await cierres()).length === 1), "no se guardó el cierre");
  const c = (await cierres())[0];
  assert.equal(c.tot[med], 598000); assert.equal(c.tipo, "sem"); assert.equal(c.por, "Agustina Piccoli");
  await esperar(() => pg.evaluate(() => !document.querySelector("[data-a=liqcerrar]")));
  assert.match(await pg.evaluate(() => document.body.textContent), /Semana cerrada/);
  assert.equal(await pg.$("[data-a=liqcerrar]"), null, "sigue el botón de cerrar");
  await ctx.close();
  assert.deepEqual(errs, []);
});

test("E2-4: Administración agrega un proveedor con CUIT; CUIT inválido o repetido no se guarda; aparece para elegir en Facturas", async () => {
  const nombre = "Proveedor Padron " + uid("v");
  const { ctx, pg, errs } = await abrir("Agustina Piccoli");
  const provs = async () => (await docs(C)).filter(d => d.data.t === "prov" && d.data.nombre === nombre && !d.data.anul).map(d => d.data);
  await pg.evaluate(() => { S.view = "mas"; S.sub = "prov"; S.provF = null; render(); });
  await pg.fill("#pv-n", nombre); await pg.fill("#pv-c", "30-71111111-2"); await pg.fill("#pv-a", "Padrón SA, Padron Distribuidora");
  await pg.click("[data-a=provsave]"); await pg.waitForTimeout(700);
  assert.equal((await provs()).length, 0, "guardó un CUIT inválido");
  await pg.fill("#pv-c", "30-71111111-1"); await pg.click("[data-a=provsave]");
  assert.ok(await esperar(async () => (await provs()).length === 1), "no se guardó el proveedor");
  const p = (await provs())[0]; assert.equal(p.cuit, "30-71111111-1"); assert.deepEqual(p.alias, ["Padrón SA", "Padron Distribuidora"]); assert.equal(p.por, "Agustina Piccoli");
  await esperar(() => pg.evaluate(n => provsL().includes(n), nombre));
  // otro proveedor con el mismo CUIT: no
  await pg.evaluate(() => { S.provF = null; render(); });
  await pg.fill("#pv-n", nombre + " bis"); await pg.fill("#pv-c", "30711111111"); await pg.click("[data-a=provsave]"); await pg.waitForTimeout(700);
  assert.match(await toast(pg), /ya es de/);
  const opciones = await pg.evaluate(() => { S.view = "mas"; S.sub = "ing"; render(); return provsL(); });
  assert.ok(opciones.includes(nombre));
  await ctx.close();
  assert.deepEqual(errs, []);
});
