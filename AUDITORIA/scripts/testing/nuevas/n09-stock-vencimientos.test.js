// N09 · Stock: propiedades que tienen que valer SIEMPRE (pruebas con datos al azar pero repetibles), y vencimientos.
// La batería oficial tiene un solo caso de stock con un producto. Acá: 200 historias al azar, en cualquier orden de llegada.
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
// Generador con semilla (mulberry32): la misma corrida da siempre los mismos datos.
const rng = seed => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test("N09a: 200 historias al azar — el stock es inicial + ingresos ± ajustes − salidas, sin importar el orden en que llegan los registros", async () => {
  const R = rng(20261214), prods = [89, 56, 183], ent = n => Math.floor(R() * n);
  const mal = [];
  for (let caso = 0; caso < 200; caso++) {
    const mov = [], esp = { 89: 0, 56: 0, 183: 0 };
    for (let i = 0, n = 3 + ent(10); i < n; i++) {
      const p = prods[ent(3)], ts = "2026-0" + (1 + ent(9)) + "-1" + ent(9) + "T1" + ent(9) + ":00:0" + ent(9) + "Z", anul = R() < 0.2 ? { motivo: "x" } : undefined, k = ent(5), id = "m" + i;
      if (k === 0) { const c = 1 + ent(50); mov.push({ id, t: "ing", prod: p, cant: c, ts, anul }); if (!anul) esp[p] += c; }
      else if (k === 1) { const d = ent(11) - 5; mov.push({ id, t: "aj", prod: p, delta: d, ts, anul }); if (!anul) esp[p] += d; }
      else if (k === 2) { const e = 1 + ent(10); mov.push({ id, t: "cx", estado: "entregada", ent: [[p, e]], ts, anul }); if (!anul) esp[p] -= e; }
      else if (k === 3) { const e = 2 + ent(10), u = ent(e + 1), d = e - u; mov.push({ id, t: "cx", estado: "cerrada", ent: [[p, e]], items: [[p, u]], dev: d ? [[p, d]] : [], ts, anul }); if (!anul) esp[p] -= u; }
      else { const u = 1 + ent(5); mov.push({ id, t: "cx", estado: "cerrada", items: [[p, u]], ts, anul }); if (!anul) esp[p] -= u; }
    }
    const perm = mov.slice().sort(() => R() - 0.5);
    const r = await ev(({ a, b, prods }) => { const f = m => { S.mov = m; compute(); return Object.fromEntries(prods.map(p => [p, C.st[p] - P[p].s0])); }; return [f(a), f(b)]; }, { a: mov, b: perm, prods });
    for (const p of prods) { if (r[0][p] !== esp[p]) mal.push(`caso ${caso} prod ${p}: esperado ${esp[p]}, dio ${r[0][p]}`); if (r[1][p] !== r[0][p]) mal.push(`caso ${caso} prod ${p}: cambia con el orden de llegada (${r[0][p]} vs ${r[1][p]})`); }
  }
  assert.deepEqual(mal.slice(0, 5), [], mal.length + " diferencias");
});

test("N09b: anular cualquier movimiento deja el stock como si nunca hubiera existido", async () => {
  const base = [{ id: "a", t: "ing", prod: 89, cant: 10, ts: "2026-06-01T10:00:00Z" }];
  const extra = [{ id: "x1", t: "ing", prod: 89, cant: 7, ts: "2026-06-02T10:00:00Z" }, { id: "x2", t: "aj", prod: 89, delta: -3, ts: "2026-06-02T10:00:00Z" },
    { id: "x3", t: "cx", estado: "cerrada", ent: [[89, 5]], items: [[89, 4]], dev: [[89, 1]], ts: "2026-06-02T10:00:00Z" }, { id: "x4", t: "cxc", estado: "cerrada", ent: [[89, 6]], dev: [[89, 2]], ts: "2026-06-02T10:00:00Z" }];
  const r = await ev(({ base, extra }) => { const f = m => { S.mov = m; compute(); return C.st[89]; }; const s = f(base); return extra.map(x => [x.id, f([...base, x]) !== s, f([...base, { ...x, anul: { motivo: "prueba" } }]) === s]); }, { base, extra });
  for (const [id, mueve, vuelve] of r) { assert.ok(mueve, id + " tendría que mover el stock"); assert.ok(vuelve, id + " anulado no devuelve el stock"); }
});

test("N09c: vencimientos — un lote vencido marca crítico, uno a menos de 60 días avisa, y solo cuentan productos con stock", async () => {
  const r = await ev(() => {
    const d = n => { const x = new Date(today() + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
    const ing = (id, prod, venc) => ({ id, t: "ing", prod, cant: 5, venc, lote: "L" + id, ts: "2026-01-01T10:00:00Z" });
    S.mov = [ing("a", 89, d(-3)), ing("b", 56, d(30)), ing("c", 183, d(400)), { id: "z", t: "aj", prod: 183, delta: -(P[183].s0 + 5), ts: "2026-01-02T10:00:00Z" }]; compute();
    return { v89: vencProd(89), v56: vencProd(56), v183: vencProd(183), en7: vencen(7).map(l => l.prod), en45: vencen(45).map(l => l.prod).sort() };
  });
  assert.equal(r.v89.c, "crit"); assert.ok(r.v89.d < 0); assert.equal(r.v56.c, "warn"); assert.equal(r.v183, null, "sin stock no hay nada que venza");
  assert.deepEqual(r.en7, [89]); assert.deepEqual(r.en45, [56, 89]);
});

test("N09d: el costo de un producto no cambia por un ingreso anulado ni por uno sin precio", async () => {
  const r = await ev(() => { S.mov = [{ id: "a", t: "ing", prod: 89, cant: 1, precio: 1210, iva: 21, fecha: "2026-05-01", ts: "2026-05-01T10:00:00Z" },
    { id: "b", t: "ing", prod: 89, cant: 1, precio: 999999, iva: 21, fecha: "2026-06-01", ts: "2026-06-01T10:00:00Z", anul: { motivo: "x" } }, { id: "c", t: "ing", prod: 89, cant: 1, fecha: "2026-06-02", ts: "2026-06-02T10:00:00Z" }]; compute(); return [Math.round(C.pr[89]), Math.round(costoAl(89, "2026-12-31"))]; });
  assert.deepEqual(r, [1000, 1000]);
});
