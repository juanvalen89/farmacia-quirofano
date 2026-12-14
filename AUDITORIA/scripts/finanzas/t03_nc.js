// T03: notas de crédito y saldo por proveedor. Funciones reales (ncAplicadas, facPagado, provPend, "Saldo con cada proveedor"), estado sintético.
// El resultado esperado está calculado aparte, a mano, en cada caso (campo "esp").
const { local } = require('./h');
(async () => { const { browser, page } = await local();
  const r = await page.evaluate(() => { const out = [];
    const F = (id, prov, fecha, total, x = {}) => ({ id, t: 'fac', prov, nro: '0001-' + id, fecha, total, ts: fecha + 'T12:00:00Z', por: 'x', ...x });
    const NC = (id, prov, fecha, total, x = {}) => F(id, prov, fecha, total, { imp: { tipo: 'Nota de crédito' }, ...x });
    const PG = (id, fac, monto, fecha, x = {}) => ({ id, t: 'pago', fac, prov: 'A', monto, fecha, medio: 'Transferencia', ts: fecha + 'T13:00:00Z', ...x });
    const caso = (n, mov, esp) => { S.mov = mov; compute();
      const pend = provPend().map(x => [x.f.id, x.s]); const tPend = Math.round(pend.reduce((a, x) => a + x[1], 0) * 100) / 100;
      const cc = {}; for (const f of vivos('fac')) { if (esNC(f)) continue; const c = cc[f.prov] = cc[f.prov] || { f: 0, p: 0 }; c.f += f.total; c.p += facPagado(f) }  // igual que vFacturas (app.html:930)
      const saldoProv = Object.fromEntries(Object.entries(cc).map(([k, v]) => [k, Math.round((v.f - v.p) * 100) / 100]));
      // deuda real independiente: facturas − notas de crédito − pagos (por proveedor)
      const real = {}; for (const m of mov) { if (m.anul) continue; if (m.t === 'fac') real[m.prov] = (real[m.prov] || 0) + (m.imp && m.imp.tipo === 'Nota de crédito' ? -m.total : m.total); if (m.t === 'pago') { const f = mov.find(x => x.id === m.fac); real[f.prov] = (real[f.prov] || 0) - m.monto } }
      out.push({ caso: n, pagarFacturas: pend, totalPagarFacturas: tPend, saldoConCadaProveedor: saldoProv, deudaRealAparte: real, esperado: esp }) };
    caso('1 NC simple', [F('F1', 'A', '2026-12-01', 100000), F('F2', 'A', '2026-12-05', 50000), NC('N1', 'A', '2026-12-06', 30000)], 'F1 70.000 + F2 50.000 = 120.000');
    caso('2 NC mayor que la deuda', [F('F1', 'A', '2026-12-01', 100000), NC('N1', 'A', '2026-12-06', 150000)], 'deuda 0 y saldo A FAVOR 50.000');
    caso('2b ... y después llega otra factura', [F('F1', 'A', '2026-12-01', 100000), NC('N1', 'A', '2026-12-06', 150000), F('F3', 'A', '2026-12-20', 80000)], 'F3 30.000');
    caso('3 NC anulada', [F('F1', 'A', '2026-12-01', 100000), NC('N1', 'A', '2026-12-06', 30000, { anul: { por: 'x' } })], 'F1 100.000');
    caso('4 factura anulada con NC aplicada', [F('F1', 'A', '2026-12-01', 100000, { anul: { por: 'x' } }), F('F2', 'A', '2026-12-05', 50000), NC('N1', 'A', '2026-12-06', 30000)], 'la NC pasa a F2: 20.000 (¿correcto? la NC era de F1)');
    caso('5 pago total posterior de F1 (con NC ya aplicada)', [F('F1', 'A', '2026-12-01', 100000), F('F2', 'A', '2026-12-05', 50000), NC('N1', 'A', '2026-12-06', 30000), PG('P1', 'F1', 100000, '2026-12-10')], 'deuda real 20.000 (F2 20.000)');
    caso('6 dos NC', [F('F1', 'A', '2026-12-01', 100000), NC('N1', 'A', '2026-12-06', 30000), NC('N2', 'A', '2026-12-07', 40000)], 'F1 30.000');
    caso('7a misma fecha, orden F1,F2', [F('F1', 'A', '2026-12-01', 100000), F('F2', 'A', '2026-12-01', 50000), NC('N1', 'A', '2026-12-06', 30000)], 'total 120.000; ¿a cuál se aplica?');
    caso('7b misma fecha, orden F2,F1', [F('F2', 'A', '2026-12-01', 50000), F('F1', 'A', '2026-12-01', 100000), NC('N1', 'A', '2026-12-06', 30000)], 'igual que 7a');
    caso('8 otra empresa', [F('F1', 'A', '2026-12-01', 100000), NC('N1', 'B', '2026-12-06', 30000)], 'A 100.000; B a favor 30.000');
    caso('9 factura pagada de más + otra pendiente', [F('F1', 'A', '2026-12-01', 100000), F('F2', 'A', '2026-12-05', 80000), PG('P1', 'F1', 150000, '2026-12-10')], 'deuda real 30.000 (F2 80.000 − 50.000 pagados de más)');
    caso('10 dólares: factura U$S 100 a 1.000 y NC U$S 10 a 1.500', [F('F1', 'A', '2026-12-01', 100000, { usd: 100, tc: 1000 }), NC('N1', 'A', '2026-12-15', 15000, { usd: 10, tc: 1500 })], 'en dólares quedan U$S 90; en pesos la app resta 15.000');
    caso('11 NC anterior a la factura y factura vieja ya pagada', [F('F0', 'A', '2026-11-01', 60000), PG('P0', 'F0', 60000, '2026-11-10'), NC('N1', 'A', '2026-11-15', 20000), F('F1', 'A', '2026-12-01', 100000)], 'F1 80.000');
    caso('12 pago con forma "Otro"', [F('F1', 'A', '2026-12-01', 100000), PG('P1', 'F1', 100000, '2026-12-10', { medio: 'Otro' })], 'factura pagada; ¿de qué cuenta salió?');
    const M = ctaMovs(); out.push({ caso: '12 cuentas', movimientosEnCuentas: M.length, cajaMesSalidas: cajaMes('2026-12').filter(x => x.sal).map(x => [x.txt, x.ars]) });
    return out; });
  for (const x of r) console.log(JSON.stringify(x));
  await browser.close(); })();
