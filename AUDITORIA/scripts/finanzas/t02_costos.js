// T02: costo de insumos con historia (costoAl), ingresos estimados, IVA guardado, orden con/sin IVA. Funciones reales, estado sintético.
const { local } = require('./h');
(async () => { const { browser, page } = await local();
  const r = await page.evaluate(() => { const out = {}; const X = 89, p0 = P[X].p0;
    out.prod = [P[X].n, 'p0=' + p0, 'ivaDef=' + ivaDe(X)];
    const set = m => { S.mov = m; compute(); };
    const base = [
      { id: 'a', t: 'ing', prod: X, cant: 10, precio: 1210, iva: 21, ts: '2026-10-05T15:00:00Z', por: 'x' },          // suelto, con IVA 21 -> costo 1000
      { id: 'b', t: 'ing', prod: X, cant: 10, precio: 9999, est: 1, iva: 21, ts: '2026-11-05T15:00:00Z', por: 'x' },   // estimado: no cambia
      { id: 'c', t: 'ing', prod: X, cant: 10, precio: 1500, oc: 'oc1', ts: '2026-12-01T15:00:00Z', por: 'x' },         // por orden: sin IVA -> 1500
    ];
    set(base); out.A = { pr: C.pr[X], prF: C.prF[X], prH: C.prH[X], al0930: costoAl(X, '2026-09-30'), al1015: costoAl(X, '2026-10-15'), al1110: costoAl(X, '2026-11-10'), al1201: costoAl(X, '2026-12-01'), stock: C.st[X] - P[X].s0 };
    // cambio de IVA del producto después: el ingreso con iva guardado no cambia
    set([...base, { id: 'i', t: 'iva', prod: X, v: 10.5, ts: '2026-12-05T10:00:00Z' }]); out.B_ivaNuevo = { al1015: costoAl(X, '2026-10-15'), pr: C.pr[X], cIva: cIva(X) };
    // ingreso viejo SIN campo iva (cargado antes del PR): toma el IVA de hoy
    const leg = [{ id: 'a', t: 'ing', prod: X, cant: 10, precio: 1210, ts: '2026-10-05T15:00:00Z' }];
    set(leg); const l1 = C.pr[X]; set([...leg, { id: 'i', t: 'iva', prod: X, v: 10.5, ts: '2026-12-05T10:00:00Z' }]); out.C_legado = { antes: l1, despuesDeCambiarIVA: C.pr[X] };
    // ingreso suelto cargado a las 21:30 hora argentina del 10/12 (ts UTC = 11/12 00:30)
    set([{ id: 'n', t: 'ing', prod: X, cant: 1, precio: 2420, iva: 21, ts: '2026-12-11T00:30:00Z' }]); out.D_noche = { prF: C.prF[X], costoAl_10dic: costoAl(X, '2026-12-10'), costoAl_11dic: costoAl(X, '2026-12-11') };
    // dos ingresos el mismo día con distinto precio: ¿último o promedio?
    set([{ id: 'p', t: 'ing', prod: X, cant: 100, precio: 1210, iva: 21, ts: '2026-12-01T10:00:00Z' }, { id: 'q', t: 'ing', prod: X, cant: 1, precio: 2420, iva: 21, ts: '2026-12-01T11:00:00Z' }]);
    out.E_ultimo_vs_promedio = { costoApp: C.pr[X], promedioPonderadoAparte: (100 * 1000 + 1 * 2000) / 101 };
    // precio por orden cargado CON IVA por error (el cartel dice sin IVA): queda 21 % arriba y no hay tope
    set([{ id: 'p', t: 'ing', prod: X, cant: 10, precio: 1210, oc: 'oc1', ts: '2026-12-01T10:00:00Z' }]); out.F_ocConIva = { costo: C.pr[X], cobro26: C.pr[X] * 1.26 };
    // anular el ingreso con precio: el costo vigente vuelve atrás
    set([{ id: 'a', t: 'ing', prod: X, cant: 10, precio: 1210, iva: 21, ts: '2026-10-05T15:00:00Z', anul: { por: 'x' } }]); out.G_anulado = { pr: C.pr[X], p0: P[X].p0 };
    // deriva de float
    set([{ id: 'f', t: 'ing', prod: X, cant: 1, precio: 3000, iva: 21, ts: '2026-12-01T10:00:00Z' }]); out.H_float = { pr: C.pr[X], cIva: cIva(X), esperado: 3000 / 1.21 };
    return out; });
  console.log(JSON.stringify(r, null, 1));
  await browser.close(); })();
