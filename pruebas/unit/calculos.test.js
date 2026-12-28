// Unitarias de cálculo: se evalúan las funciones REALES de public/app.html, aisladas en un Chromium sin servidor
// (file://, modo local sin base: window.claude no existe). No se copia ni se modifica código de la app.
// Ver TST-16: para correrlas en Node puro (sin navegador) haría falta extraer estas funciones a un módulo.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { REPO } = require("../lib/h");
let br, pg;
before(async () => {
  br = await chromium.launch(); pg = await (await br.newContext()).newPage();
  const errs = []; pg.on("pageerror", e => errs.push(e.message));
  await pg.goto("file://" + path.join(REPO, "public", "app.html"));
  await pg.waitForFunction(() => typeof compute === "function" && typeof S !== "undefined" && S.mode === "local");
  assert.deepEqual(errs, [], "la app carga sola sin errores");
});
after(async () => { await br?.close(); });
const ev = (fn, arg) => pg.evaluate(fn, arg);
// Carga un estado sintético y recalcula (como hace la app al recibir datos).
const conMov = mov => ev(m => { S.mov = m; compute(); return true; }, mov);

test("pm(): montos en formato argentino", async () => {
  const casos = { "85.430": 85430, "250.000,50": 250000.5, "$ 1.234": 1234, "1.000.000,00": 1000000, "12,5": 12.5, "1.5": 1.5, "1500": 1500, "-1.000": -1000, " $150.000,50 ": 150000.5 };
  const r = await ev(c => Object.fromEntries(Object.keys(c).map(k => [k, pm(k)])), casos);
  assert.deepEqual(r, casos);
  const nan = await ev(() => ["", "abc", "1.2.3", "12,5,3", null].map(v => Number.isNaN(pm(v))));
  assert.deepEqual(nan, [true, true, true, true, true]);
});

test("TST-13a: pm() no debería convertir en silencio un formato ambiguo en otro monto", { todo: "HALLAZGO TST-13: '1,234.56' se lee 1,23 y '0.500' se lee 500" }, async () => {
  const r = await ev(() => ({ us: pm("1,234.56"), cero: pm("0.500") }));
  console.log("# pm('1,234.56') =", r.us, "| pm('0.500') =", r.cero);
  assert.ok(Number.isNaN(r.us) || r.us === 1234.56, "'1,234.56' (formato EE.UU., p. ej. copiado de un PDF) dio " + r.us);
  assert.ok(Number.isNaN(r.cero) || r.cero === 0.5, "'0.500' dio " + r.cero);
});

test("pf(): cantidades (coma o punto decimal)", async () => {
  assert.deepEqual(await ev(() => [pf("1,5"), pf("2"), pf("0.25"), Number.isNaN(pf("x"))]), [1.5, 2, 0.25, true]);
});

test("modPrecio(): oftalmología sin IVA; plástica con la parte de IVA que define Juan", async () => {
  await conMov([]);
  assert.equal(await ev(() => modPrecio("Oftalmología", "of")), 598000);
  assert.equal(await ev(() => modPrecio("Plástica", "p1")), 598000, "ivaPl por defecto = 100 %");
  await conMov([{ id: "i1", t: "ivapl", pct: 0, ts: "2026-12-01T10:00:00Z" }]);
  assert.equal(await ev(() => modPrecio("Plástica", "p1")), Math.round(598000 / 1.21));
  await conMov([{ id: "i1", t: "ivapl", pct: 0, ts: "2026-12-01T10:00:00Z" }, { id: "i2", t: "ivapl", pct: 50, ts: "2026-12-02T10:00:00Z" }]);
  assert.equal(await ev(() => modPrecio("Plástica", "p1")), Math.round(598000 / 1.21 * (1 + 0.21 * 0.5)), "vale el último cargado");
  assert.equal(await ev(() => modPrecio("Oftalmología", "of")), 598000, "oftalmología no cambia");
  await conMov([{ id: "m1", t: "modpr", esp: "Oftalmología", mod: "of", precio: 650000, ts: "2026-12-03T10:00:00Z" }]);
  assert.equal(await ev(() => modPrecio("Oftalmología", "of")), 650000, "valor nuevo de Juan");
});

test("calcMod(): oftalmología — incluido en el módulo, excedente al costo y a facturar costo + 26 %", async () => {
  await conMov([]);
  const r = await ev(() => calcMod([{ id: 89, q: 3, pr: 400 }, { id: 56, q: 2, pr: 16000 }, { id: 312, q: 1, pr: 1000 }], "of"));
  // Jeringas: incluidas sin límite. Equipo: 1 incluido, 1 excedente. Naropin: fuera del módulo.
  assert.equal(r.tot, 3 * 400 + 2 * 16000 + 1000);
  assert.equal(r.exc, 16000 + 1000);
  assert.equal(Math.round(r.fac * 100) / 100, Math.round((16000 + 1000) * 1.26 * 100) / 100);
  assert.equal(r.inc, r.tot - r.exc);
  assert.deepEqual(r.cob.sort(), [312, 56].sort());
});

test("calcMod(): el módulo cubre primero lo más barato", async () => {
  const r = await ev(() => calcMod([{ id: 56, q: 1, pr: 16000 }, { id: 56, q: 1, pr: 9000 }], "of"));
  assert.equal(r.exc, 16000, "queda afuera el más caro");
});

test("calcMod(): sin módulo se factura todo; módulo con insumos sin definir no factura nada", async () => {
  const sin = await ev(() => calcMod([{ id: 89, q: 2, pr: 500 }], ""));
  assert.equal(sin.fac, 1000); assert.equal(sin.sinMod, true);
  const pend = await ev(() => calcMod([{ id: 89, q: 2, pr: 500 }], "pm"));
  assert.equal(pend.pend, true); assert.equal(pend.fac, 0);
});

test("stock: inicial + ingresos − salidas de cirugía ± ajustes; lo anulado no cuenta", async () => {
  const s0 = await ev(() => P[89].s0);
  await conMov([
    { id: "a", t: "ing", prod: 89, cant: 10, precio: 484, ts: "2026-12-01T09:00:00Z" },
    { id: "b", t: "cx", estado: "entregada", ent: [[89, 5]], ts: "2026-12-01T10:00:00Z" },               // canasto afuera: sale lo entregado
    { id: "c", t: "cx", estado: "consumo", ent: [[89, 5]], items: [[89, 3]], ts: "2026-12-01T11:00:00Z" }, // sin cerrar: sigue afuera lo entregado
    { id: "d", t: "cx", estado: "cerrada", ent: [[89, 5]], items: [[89, 3]], dev: [[89, 2]], ts: "2026-12-01T12:00:00Z" }, // cerrada: entregado − devuelto
    { id: "e", t: "cx", estado: "cerrada", ent: [[89, 5]], items: [[89, 3]], dev: [[89, 4]], ts: "2026-12-01T13:00:00Z" }, // devolvieron de más: nunca menos que lo usado
    { id: "f", t: "cx", items: [[89, 1]], ts: "2026-12-01T14:00:00Z" },                                    // sin entrega previa: lo usado
    { id: "g", t: "aj", prod: 89, delta: -2, ts: "2026-12-01T15:00:00Z" },
    { id: "h", t: "ing", prod: 89, cant: 100, anul: { motivo: "mal cargado" }, ts: "2026-12-01T16:00:00Z" }]);
  const st = await ev(() => C.st[89]);
  assert.equal(st, s0 + 10 - 5 - 5 - 3 - 3 - 1 - 2);
  assert.equal(Math.round((await ev(() => C.pr[89])) * 100) / 100, 400, "el costo pasa a la última compra sin IVA (484/1,21)");
});

test("canasto compartido: descuenta lo no asignado a ninguna cirugía; al cerrar, la diferencia queda en control", async () => {
  const s0 = await ev(() => P[89].s0);
  await conMov([
    { id: "cc1", t: "cxc", estado: "cerrada", ent: [[89, 10]], dev: [[89, 3]], ts: "2026-12-01T09:00:00Z" },
    { id: "x1", t: "cx", cc: "cc1", items: [[89, 4]], ts: "2026-12-01T10:00:00Z" },
    { id: "x2", t: "cx", cc: "cc1", items: [[89, 2]], ts: "2026-12-01T11:00:00Z" }]);
  assert.equal(await ev(() => C.st[89]), s0 - 4 - 2 - (10 - 3 - 6));
  const dif = await ev(() => cxDif(S.mov.find(m => m.id === "cc1")));
  assert.deepEqual(dif.map(d => [d.id, d.f]), [[89, 1]], "falta 1 jeringa");
});

test("liqCx(): plástica cobra tiempo excedido por hora o fracción; oftalmología no", async () => {
  await conMov([]);
  const r = await ev(() => [["10:00", "11:00"], ["10:00", "11:01"], ["10:00", "12:00"], ["10:00", "12:01"]].map(([a, b]) => liqCx({ esp: "Plástica", mod: "p1", hIni: a, hFin: b, modP: 598000, fac: 0 }).ext));
  assert.deepEqual(r, [0, 350000, 350000, 700000]);
  const of = await ev(() => liqCx({ esp: "Oftalmología", mod: "of", hIni: "10:00", hFin: "14:00", modP: 598000, fac: 1000 }));
  assert.equal(of.ext, 0); assert.equal(of.tot, 599000);
});

test("Devoto (oculoplástica) paga como oftalmólogo: $ 598.000 sin IVA, sin tiempo excedido; lo guardado antes conserva su valor", async () => {
  const r = await ev(() => ({ def: modDef("Oculoplástica"), precio: modPrecio("Oculoplástica", "of"), mods: MODS["Oculoplástica"].map(m => m.id),
    nueva: liqCx({ esp: "Oculoplástica", mod: "of", hIni: "10:00", hFin: "13:30", modP: 598000, fac: 1000 }),
    vieja: liqCx({ esp: "Oculoplástica", mod: "p1", hIni: "10:00", hFin: "11:30", modP: 598000, fac: 0 }),
    anest: anestFalta("Oculoplástica", "of", "General"), ivaDev: dIvaF("dev") }));
  assert.equal(r.def, "of"); assert.equal(r.precio, 598000); assert.deepEqual(r.mods, ["of"]);
  assert.equal(r.nueva.ext, 0); assert.equal(r.nueva.tot, 599000); assert.deepEqual(r.nueva.al, []);
  assert.equal(r.vieja.ext, 350000, "una cirugía vieja con módulo de plástica no cambia");
  assert.equal(r.anest, null); assert.equal(r.ivaDev, 1, "Dirección no le descuenta IVA a Devoto");
});

test("liqCx(): salto de módulo en plástica (módulo + tiempo llega al siguiente)", async () => {
  await conMov([]);
  const r = await ev(() => liqCx({ esp: "Plástica", mod: "p1", hIni: "10:00", hFin: "12:30", modP: 598000, fac: 0, salto: { mg: 50000, t: { p2: 978000, p3: 1265000, p4: 1438000 } } }));
  // p1 + 2 h extra = 1.298.000 ≥ p2 − margen → p2 (978.000 + 1 h = 1.328.000) ≥ p3 − margen → p3 (1.265.000, sin extra)
  assert.equal(r.mo.id, "p3"); assert.equal(r.mod, 1265000); assert.equal(r.ext, 0); assert.equal(r.tot, 1265000);
  assert.ok(r.al.some(a => /pasó a Módulo III/.test(a)));
});

test("Plástica: el módulo sale solo por la anestesia y el tipo de cirugía (Juan, 17/12/2026)", async () => {
  const r = await ev(() => [["cx", "Local sin apoyo"], ["cx", "Local + NLA"], ["cx", "Sedación asistida"], ["cx", "Peridural"], ["cx", "General"], ["cx", ""],
    ["pm", "General"], ["cap", "Local sin apoyo"], ["cap", "Local + NLA"]].map(([t, a]) => modAutoPl(t, a)));
  assert.deepEqual(r, ["p1", "p2", "p2", "p3", "p3", "", "pm", "pc1", "pc2"]);
  assert.deepEqual(await ev(() => ["p2", "pm", "pc1", "of", ""].map(tipoPl)), ["cx", "pm", "cap", "cx", "cx"]);
});

test("Plástica con arreglo previo: no calcula el módulo hasta que administración lo carga; el ajuste se respeta", async () => {
  await conMov([{ id: "a1", t: "arreglo", med: "Dr. Arreglo U", activo: true, desde: "2026-11-01", pr: { p1: 600000 }, incIns: true, ts: "2026-12-01T10:00:00Z" }]);
  const base = { t: "cx", esp: "Plástica", cirujano: "Dr. Arreglo U", mod: "p1", modP: 598000, fac: 5000, hIni: "10:00", hFin: "11:30", anestTipo: "Local sin apoyo" };
  const r = await ev(b => ({ sin: liqCx({ ...b, fecha: "2026-12-10" }), antes: liqCx({ ...b, fecha: "2026-10-10" }),
    aj: liqCx({ ...b, fecha: "2026-12-10", mod: "p1", modP: 600000, modAj: true, sinExt: true, sinIns: true }),
    otro: liqCx({ ...b, cirujano: "Dra. Otra U", fecha: "2026-12-10", sinExt: true }) }), base);
  assert.equal(r.sin.mod, 0); assert.equal(r.sin.tot, 0); assert.ok(r.sin.al.some(a => /arreglo previo/.test(a)));
  assert.equal(r.antes.mod, 598000, "antes de la fecha del arreglo calcula normal"); assert.equal(r.antes.ext, 350000);
  assert.equal(r.aj.tot, 600000); assert.deepEqual(r.aj.al, []);
  assert.equal(r.otro.ext, 0, "sin tiempo excedido por ajuste"); assert.equal(r.otro.tot, 603000);
});

test("Oftalmología: externos pagan $ 718.000 desde el 22/12/2026; socios $ 598.000; la lista se cambia a mano", async () => {
  await conMov([{ id: "o1", t: "ofsoc", med: "Valenzuela Juan", socio: false, ts: "2026-12-22T10:00:00Z" }]);
  const b = { t: "cx", esp: "Oftalmología", mod: "of", modP: 598000, fac: 0, fecha: "2026-12-22" };
  const r = await ev(x => [liqCx({ ...x, cirujano: "Grippo" }), liqCx({ ...x, cirujano: "Dodds Emilio" }), liqCx({ ...x, cirujano: "Zunino" }),
    liqCx({ ...x, cirujano: "Grippo", fecha: "2026-12-21" }), liqCx({ ...x, cirujano: "Valenzuela Juan" }), liqCx({ ...x, cirujano: "Grippo", cobra: "Fusavi" })].map(y => [y.mod, y.ofx]), b);
  assert.deepEqual(r, [[718000, true], [598000, false], [598000, false], [598000, false], [718000, true], [598000, false]]);
});

test("Recuento al azar: por ronda le toca una vez a cada circulante y nunca dos seguidas a la misma (Juan, 28/12/2026)", async () => {
  const r = await ev(() => { const out = [], seen = new Set(); let t = new Date("2026-12-14T12:00:00Z").getTime();
    for (let i = 0; i < 7 * 60; i++, t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); for (const x of cntDias(d)) if (!seen.has(x)) { seen.add(x); out.push(cntSorteada(x)) } }
    return { out, n: cntCircs().length } });
  for (let i = 0; i + r.n <= r.out.length; i += r.n) assert.equal(new Set(r.out.slice(i, i + r.n)).size, r.n, "ronda " + i / r.n + " completa");
  for (let i = 1; i < r.out.length; i++) assert.notEqual(r.out[i], r.out[i - 1], "dos seguidas en el recuento " + i);
});

test("TST-15: una cirugía que cruza la medianoche debería calcular su duración", { todo: "HALLAZGO TST-15: cxDur da null (\"sin horario\") y no se cobra el tiempo excedido" }, async () => {
  const r = await ev(() => liqCx({ esp: "Plástica", mod: "p1", hIni: "22:00", hFin: "01:00", modP: 598000, fac: 0 }));
  console.log("# 22:00 a 01:00 → duración", r.dur, "| extra", r.ext, "| avisos", r.al.join(", "));
  assert.equal(r.dur, 180);
});

test("cuenta del médico: cirugía cerrada + cargo − pagos; lo anulado no cuenta", async () => {
  await conMov([
    { id: "c1", t: "cx", estado: "cerrada", esp: "Oftalmología", mod: "of", modP: 598000, fac: 12600, cirujano: "Dr. Prueba U", fecha: "2026-12-01", ts: "2026-12-01T10:00:00Z", items: [] },
    { id: "c2", t: "mcargo", med: "Dr. Prueba U", tipo: "ecg", monto: 50000, fecha: "2026-12-02", ts: "2026-12-02T10:00:00Z" },
    { id: "c3", t: "mcobro", med: "Dr. Prueba U", monto: 100000, fecha: "2026-12-03", ts: "2026-12-03T10:00:00Z" },
    { id: "c4", t: "mcobro", med: "Dr. Prueba U", monto: 999999, fecha: "2026-12-04", anul: { motivo: "duplicado" }, ts: "2026-12-04T10:00:00Z" }]);
  const l = await ev(() => ctaLineas("Dr. Prueba U").map(x => [x.v, x.s]));
  assert.equal(l[l.length - 1][1], 598000 + 12600 + 50000 - 100000);
});

test("B-14: pq() lee cantidades como los montos: '1.000' son mil y '10abc' no se entiende", async () => {
  const r = await ev(() => ["1.000", "12", "2,5", "10abc", "", "1.000.000"].map(v => pq(v)));
  assert.deepEqual(r.map(x => Number.isNaN(x) ? "NaN" : x), [1000, 12, 2.5, "NaN", "NaN", 1000000]);
});

test("B-12: nroCmp() reconoce la misma factura escrita de distintas formas", async () => {
  const r = await ev(() => [nroCmp("0001-00000123"), nroCmp("1-123"), nroCmp("00001-00000123"), nroCmp("0001-00000124")]);
  assert.equal(r[0], r[1]); assert.equal(r[0], r[2]); assert.notEqual(r[0], r[3]);
});

test("B-15: Aportes compara por nombre completo, no por pedazos ('Dr. Gómez' no es 'Alejandro Gómez Pérez')", async () => {
  const r = await ev(() => [dEsDe({ cirujano: "Alejandro Gómez Pérez" }, "Dr. Gómez"), dEsDe({ cirujano: "Dr. Alejandro Gómez Pérez" }, "Alejandro Gómez Pérez"), dEsDe({ cirujano: "Dra. Ana Ruiz" }, "Ana Ruiz")]);
  assert.deepEqual(r, [false, true, true]);
});

test("B-12: un pago con forma 'Cuenta corriente' no cuenta como salida de caja", async () => {
  await conMov([{ id: "f1", t: "fac", prov: "Prov X", nro: "1-1", fecha: "2026-11-02", total: 1000, ts: "2026-11-02T10:00:00Z" },
    { id: "p1", t: "pago", fac: "f1", prov: "Prov X", monto: 300, medio: "Cuenta corriente", fecha: "2026-11-03", ts: "2026-11-03T10:00:00Z" },
    { id: "p2", t: "pago", fac: "f1", prov: "Prov X", monto: 200, medio: "Transferencia", fecha: "2026-11-03", ts: "2026-11-03T11:00:00Z" }]);
  const ids = await ev(() => cajaMes("2026-11").map(x => x.m.id));
  assert.deepEqual(ids, ["p2"]);
});

test("E2-6: el costo guarda historia; un ingreso sin precio (estimado) no pisa el costo", async () => {
  await conMov([
    { id: "a", t: "ing", prod: 89, cant: 10, precio: 1210, fecha: "2026-10-05", ts: "2026-10-05T09:00:00Z" },
    { id: "b", t: "ing", prod: 89, cant: 10, precio: 2420, fecha: "2026-12-01", ts: "2026-12-01T09:00:00Z" },
    { id: "c", t: "ing", prod: 89, cant: 10, precio: 99999, est: 1, fecha: "2026-12-05", ts: "2026-12-05T09:00:00Z" }]);
  const r = await ev(() => ({ pr: C.pr[89], antes: costoAl(89, "2026-09-01"), oct: costoAl(89, "2026-11-15"), dic: costoAl(89, "2026-12-10"), p0: P[89].p0 }));
  assert.equal(Math.round(r.pr), 2000, "costo vigente = última compra con precio, sin IVA");
  assert.equal(r.antes, r.p0, "antes de cualquier compra vale el precio base");
  assert.equal(Math.round(r.oct), 1000, "una cirugía de noviembre usa el costo de octubre");
  assert.equal(Math.round(r.dic), 2000);
});

test("E2-6: un ingreso con IVA guardado usa ese IVA y no el del catálogo", async () => {
  await conMov([{ id: "a", t: "ing", prod: 89, cant: 1, precio: 1105, iva: 10.5, fecha: "2026-12-01", ts: "2026-12-01T09:00:00Z" }]);
  assert.equal(Math.round(await ev(() => C.pr[89])), 1000);
});

test("E2-8: la nota de crédito se descuenta de la factura más vieja pendiente del mismo proveedor", async () => {
  await conMov([
    { id: "f1", t: "fac", prov: "Prov X", nro: "A-00001-00000001", fecha: "2026-11-01", total: 1000, ts: "2026-11-01T10:00:00Z" },
    { id: "f2", t: "fac", prov: "Prov X", nro: "A-00001-00000002", fecha: "2026-11-10", total: 500, ts: "2026-11-10T10:00:00Z" },
    { id: "f3", t: "fac", prov: "Prov Y", nro: "A-00001-00000003", fecha: "2026-11-01", total: 700, ts: "2026-11-01T10:00:00Z" },
    { id: "p1", t: "pago", fac: "f1", prov: "Prov X", monto: 800, medio: "Transferencia", fecha: "2026-11-05", ts: "2026-11-05T10:00:00Z" },
    { id: "n1", t: "fac", prov: "Prov X", nro: "A-00001-00000009", fecha: "2026-11-20", total: 300, imp: { tipo: "Nota de crédito" }, ts: "2026-11-20T10:00:00Z" }]);
  const r = await ev(() => Object.fromEntries(["f1", "f2", "f3", "n1"].map(id => { const f = S.mov.find(m => m.id === id); return [id, { nc: esNC(f) ? null : facNC(f), pagado: facPagado(f) }]; })));
  assert.deepEqual(r.f1, { nc: 200, pagado: 1000 }, "f1 debía 200: la nota cubre eso");
  assert.deepEqual(r.f2, { nc: 100, pagado: 100 }, "lo que sobra va a la siguiente");
  assert.deepEqual(r.f3, { nc: 0, pagado: 0 }, "otro proveedor no se toca");
  assert.equal(r.n1.pagado, 300, "la nota en sí no queda como deuda");
  const ids = await ev(() => cajaMes("2026-11").map(x => x.m.id));
  assert.deepEqual(ids, ["p1"], "la nota de crédito no es plata que sale de la caja");
});

test("E2-1: un cheque o e-cheq cuenta en el banco el día de cobro; antes queda por acreditar o por debitar", async () => {
  const hoy = await ev(() => today());
  const mas = d => { const x = new Date(hoy + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
  await conMov([
    { id: "aq", t: "arqueo", cta: "GAL", fecha: mas(-30), contado: 1000, ini: true, ts: "2026-01-01T00:00:00Z" },
    { id: "a", t: "ingr", de: "X", monto: 500, medio: "E-cheq", cheq: { cobro: mas(10) }, fecha: mas(-1), ts: "2026-01-02T00:00:00Z" },
    { id: "b", t: "egr", aquien: "Y", monto: 200, medio: "Cheque", cheq: { cobro: mas(5) }, fecha: mas(-1), ts: "2026-01-02T00:00:00Z" },
    { id: "c", t: "ingr", de: "Z", monto: 300, medio: "E-cheq", cheq: { cobro: mas(-2) }, fecha: mas(-20), ts: "2026-01-02T00:00:00Z" },
    { id: "d", t: "ingr", de: "W", monto: 50, medio: "Transferencia", fecha: mas(-3), ts: "2026-01-02T00:00:00Z" }]);
  const r = await ev(() => { const x = ctaSaldo("GAL"); return { s: x.s, pe: x.pe, ps: x.ps, n: x.pend.length, fc: x.l.find(y => y.m.id === "c").f }; });
  assert.deepEqual({ s: r.s, pe: r.pe, ps: r.ps, n: r.n }, { s: 1350, pe: 500, ps: 200, n: 2 });
  assert.equal(r.fc, mas(-2), "el e-cheq ya cobrado cuenta en su fecha de cobro");
});

test("E2-1: conciliación de fin de mes: el mes queda conciliado con un arqueo del último día", async () => {
  const meses = await ev(() => { const d = new Date(today() + "T12:00:00"); d.setDate(1); d.setMonth(d.getMonth() - 1); const mes = d.toISOString().slice(0, 7); return { mes, f: finMes(mes) }; });
  await conMov([{ id: "q", t: "arqueo", cta: "GAL", fecha: meses.f, contado: 10, esperado: 10, dif: 0, ts: "2026-01-01T00:00:00Z" }]);
  const r = await ev(() => concMeses("GAL", 2).map(x => [x.mes, !!x.a]));
  assert.deepEqual(r[0], [meses.mes, true]); assert.equal(r[1][1], false);
  assert.equal(await ev(() => finMes("2028-02")), "2028-02-29");
});

test("E2-5: cierre de semana: lo que cambia después va como ajuste en la siguiente y se absorbe al cerrarla", async () => {
  const cx = (id, fecha, fac, extra = {}) => ({ id, t: "cx", estado: "cerrada", esp: "Oftalmología", mod: "of", modP: 598000, fac, cirujano: "Dr. Prueba C", fecha, ts: fecha + "T10:00:00Z", items: [], ...extra });
  const base = [cx("a", "2026-11-02", 0), cx("b", "2026-11-03", 1000)];
  await conMov(base);
  const t1 = await ev(() => liqTot("2026-11-02"));
  assert.deepEqual(t1.tot, { "Dr. Prueba C": 1197000 });
  const cierre1 = { id: "k1", t: "cierre", tipo: "sem", per: "2026-11-02", tot: t1.tot, c: t1.c, ts: "2026-11-09T10:00:00Z" };
  // después del cierre: cambia la cirugía b y aparece una nueva en la semana cerrada
  await conMov([cx("a", "2026-11-02", 0), cx("b", "2026-11-03", 3000), cx("n", "2026-11-04", 0), cierre1, cx("s2", "2026-11-10", 0)]);
  const aj = await ev(() => ajustesPend("sem", "2026-11-09"));
  assert.deepEqual(aj, [{ per: "2026-11-02", med: "Dr. Prueba C", v: 600000 }]);
  assert.equal((await ev(() => cierreDe("2026-11-02"))).id, "k1");
  assert.deepEqual(await ev(() => ajustesPend("sem", "2026-11-02")), [], "la semana cerrada no se ajusta a sí misma");
  // al cerrar la siguiente, el ajuste queda absorbido
  const cierre2 = { id: "k2", t: "cierre", tipo: "sem", per: "2026-11-09", tot: { "Dr. Prueba C": 598000 }, c: { s2: 598000 }, aj: { "2026-11-02": { "Dr. Prueba C": 600000 } }, ts: "2026-11-16T10:00:00Z" };
  await conMov([cx("a", "2026-11-02", 0), cx("b", "2026-11-03", 3000), cx("n", "2026-11-04", 0), cierre1, cx("s2", "2026-11-10", 0), cierre2]);
  assert.deepEqual(await ev(() => ajustesPend("sem", "2026-11-16")), []);
  // un cierre anulado (reabierto) no cuenta
  await conMov([...base, { ...cierre1, anul: { motivo: "Reabierta: prueba" } }]);
  assert.equal(await ev(() => cierreDe("2026-11-02")), null);
});

test("E2-4: padrón de proveedores: CUIT válido, lista con los nuevos, reconoce por CUIT y por otro nombre", async () => {
  assert.deepEqual(await ev(() => [cuitOk("30-71111111-1"), cuitOk("20-12345678-6"), cuitOk("30-71111111-2"), cuitOk("123")]), [true, true, false, false]);
  await conMov([
    { id: "p1", t: "prov", nombre: "Ópticas Zeta SA", cuit: "30-71111111-1", alias: ["Zeta Distribuciones"], ts: "2026-12-01T10:00:00Z" },
    { id: "p2", t: "prov", nombre: "Martorani", cuit: "20-12345678-6", alias: [], ts: "2026-12-01T10:00:00Z" },
    { id: "p3", t: "prov", nombre: "Borrado SRL", anul: { motivo: "x" }, ts: "2026-12-01T10:00:00Z" }]);
  const r = await ev(() => ({ l: provsL(), cz: cuitDe("Ópticas Zeta SA"), pc: provPorCuit("30711111111", ""), pa: provPorCuit("", "ZETA DISTRIBUCIONES S.A."), pm: provPorCuit("20-12345678-6", "") }));
  assert.equal(r.l[r.l.length - 1], "Otro"); assert.ok(r.l.includes("Ópticas Zeta SA")); assert.ok(!r.l.includes("Borrado SRL"));
  assert.equal(r.l.filter(x => x === "Martorani").length, 1, "un proveedor de siempre no se repite");
  assert.equal(r.cz, "30-71111111-1"); assert.equal(r.pc, "Ópticas Zeta SA"); assert.equal(r.pa, "Ópticas Zeta SA"); assert.equal(r.pm, "Martorani");
});

test("E2-4: el último proveedor de un producto vuelve a sugerirse (había dos funciones con el mismo nombre)", async () => {
  await conMov([{ id: "o1", t: "oc", prov: "Dnfarma", lines: [[89, 10]], ts: "2026-12-01T10:00:00Z" }]);
  assert.equal(await ev(() => provDe(89)), "Dnfarma");
});
