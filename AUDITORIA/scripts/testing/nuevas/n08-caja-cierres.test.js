// N08 · Caja y cierres: reglas de plata que la batería oficial no toca (transferencias, dólares, arqueo del mismo día,
// dos cierres de la misma semana). Mismo método que pruebas/unit: funciones REALES de app.html en Chromium, sin servidor.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { REPO } = require("./_h");
let br, pg;
before(async () => { br = await chromium.launch(); pg = await (await br.newContext()).newPage(); await pg.goto("file://" + path.join(REPO, "public", "app.html")); await pg.waitForFunction(() => typeof compute === "function" && typeof S !== "undefined" && S.mode === "local"); });
after(async () => { await br?.close(); });
const ev = (fn, arg) => pg.evaluate(fn, arg);
const conMov = mov => ev(m => { S.mov = m; compute(); return true; }, mov);
const saldos = () => ev(() => Object.fromEntries(["ARS", "USD", "GAL"].map(c => [c, ctaSaldo(c).s])));
const T = "2026-06-01T10:00:00Z";

test("N08a: una transferencia entre cuentas sale de una y entra en la otra (la plata total no cambia)", async () => {
  await conMov([{ id: "i", t: "ingr", de: "Prueba", monto: 1000, medio: "Efectivo", fecha: "2026-06-01", ts: T }, { id: "t", t: "transf", de: "ARS", a: "GAL", monto: 400, fecha: "2026-06-02", ts: T }]);
  assert.deepEqual(await saldos(), { ARS: 600, USD: 0, GAL: 400 });
  await conMov([{ id: "i", t: "ingr", de: "Prueba", monto: 1000, medio: "Efectivo", fecha: "2026-06-01", ts: T }, { id: "t", t: "transf", de: "ARS", a: "GAL", monto: 400, fecha: "2026-06-02", ts: T, anul: { motivo: "prueba" } }]);
  assert.deepEqual(await saldos(), { ARS: 1000, USD: 0, GAL: 0 }, "una transferencia anulada no mueve nada");
});

test("N08b: compra de dólares (transferencia con otro importe de llegada): salen pesos, entran dólares", async () => {
  await conMov([{ id: "i", t: "ingr", de: "Prueba", monto: 1500000, medio: "Efectivo", fecha: "2026-06-01", ts: T }, { id: "t", t: "transf", de: "ARS", a: "USD", monto: 1500000, montoA: 1000, fecha: "2026-06-02", ts: T }]);
  assert.deepEqual(await saldos(), { ARS: 0, USD: 1000, GAL: 0 });
});

test("N08c: un cobro en dólares suma DÓLARES a la caja en dólares (no los pesos equivalentes) y nada a la de pesos", async () => {
  await conMov([{ id: "c", t: "mcobro", med: "Dr. Prueba A", monto: 1500000, usd: 1000, tc: 1500, medio: "Efectivo", fecha: "2026-06-01", ts: T }]);
  assert.deepEqual(await saldos(), { ARS: 0, USD: 1000, GAL: 0 });
  assert.equal(await ev(() => { const l = ctaLineas("Dr. Prueba A"); return l[l.length - 1].s; }), -1500000, "en la cuenta del médico descuenta los pesos de ese día");
});

test("N08d: los medios 'Cuenta corriente' y 'Otro' no mueven ninguna caja; transferencia, tarjeta y cheque van al banco", async () => {
  const mk = (id, medio) => ({ id, t: "egr", aquien: "Prueba", monto: 100, medio, fecha: "2026-06-01", ts: T });
  await conMov([mk("a", "Cuenta corriente"), mk("b", "Otro"), mk("c", "Transferencia"), mk("d", "Efectivo")]);
  assert.deepEqual(await saldos(), { ARS: -100, USD: 0, GAL: -100 });
});

test("N08e: lo que se carga con la MISMA FECHA del arqueo, después de hacerlo, tiene que contar en el saldo", async () => {
  // Agustina cuenta la caja el 1/6 a la mañana (arqueo) y a la tarde paga $ 300 en efectivo con fecha 1/6.
  await conMov([{ id: "q", t: "arqueo", cta: "ARS", fecha: "2026-06-01", contado: 1000, ts: "2026-06-01T12:00:00Z" },
    { id: "e", t: "egr", aquien: "Prueba", monto: 300, medio: "Efectivo", fecha: "2026-06-01", ts: "2026-06-01T18:00:00Z" }]);
  const s = (await saldos()).ARS;
  console.log("# saldo de caja en pesos después de arqueo $ 1.000 y salida posterior de $ 300 del mismo día:", s);
  assert.equal(s, 700, "la salida de $ 300 no se descontó: la caja muestra $ " + s);
});

test("N08f: dos cierres de la misma semana (dos celulares a la vez) no duplican el ajuste de la semana siguiente", async () => {
  const cx = (id, fecha, fac) => ({ id, t: "cx", estado: "cerrada", esp: "Oftalmología", mod: "of", modP: 598000, fac, cirujano: "Dr. Prueba C", fecha, ts: fecha + "T10:00:00Z", items: [] });
  const cierre = id => ({ id, t: "cierre", tipo: "sem", per: "2026-11-02", tot: { "Dr. Prueba C": 598000 }, c: { a: 598000 }, ts: "2026-11-09T10:00:0" + id.slice(-1) + "Z" });
  await conMov([cx("a", "2026-11-02", 1000), cierre("k1")]);
  const uno = await ev(() => ajustesPend("sem", "2026-11-09"));
  await conMov([cx("a", "2026-11-02", 1000), cierre("k1"), cierre("k2")]);
  const dos = await ev(() => ajustesPend("sem", "2026-11-09"));
  console.log("# ajustes con un cierre:", JSON.stringify(uno), "| con dos cierres iguales:", JSON.stringify(dos));
  assert.deepEqual(uno, [{ per: "2026-11-02", med: "Dr. Prueba C", v: 1000 }]);
  assert.equal(dos.reduce((a, x) => a + x.v, 0), 1000, "al médico se le ajustaría $ " + dos.reduce((a, x) => a + x.v, 0) + " en vez de $ 1.000");
});

test("N08g: cuenta del médico — una cirugía solo entregada no se cobra; anulada tampoco; cargo y pago anulados no cuentan", async () => {
  const b = { t: "cx", esp: "Oftalmología", mod: "of", modP: 598000, fac: 0, cirujano: "Dr. Prueba G", fecha: "2026-06-01", ts: T, items: [] };
  await conMov([{ ...b, id: "a", estado: "entregada" }, { ...b, id: "b", estado: "cerrada", anul: { motivo: "x" } }, { ...b, id: "c", estado: "cerrada" },
    { id: "d", t: "mcargo", med: "Dr. Prueba G", tipo: "otro", monto: 5000, fecha: "2026-06-02", ts: T, anul: { motivo: "x" } },
    { id: "e", t: "mcobro", med: "Dr. Prueba G", monto: 98000, fecha: "2026-06-03", ts: T }, { id: "f", t: "mcobro", med: "Dr. Prueba G", monto: 500000, fecha: "2026-06-03", ts: T, anul: { motivo: "x" } }]);
  assert.equal(await ev(() => { const l = ctaLineas("Dr. Prueba G"); return l[l.length - 1].s; }), 500000);
});
