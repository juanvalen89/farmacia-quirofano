// T06: Caja de punta a punta con los botones reales (A.arqueo, A.cajaegr, A.cajaing, A.transf, A.facsave, A.pagosave, A.cajapf, A.anular) contra el server local.
// Lo esperado se calcula aparte en este mismo archivo (variables E.*) y se compara al centavo.
const { open } = require('./h');
const r2 = v => Math.round(v * 100) / 100;
(async () => { const { browser, page } = await open(); const T = () => page.evaluate(() => document.getElementById('toast').textContent); const W = ms => page.waitForTimeout(ms);
  const out = {};
  // ---------- A) cuentas ----------
  out.A_toasts = await page.evaluate(async () => { const t = [], tt = () => t.push(document.getElementById('toast').textContent); S.view = 'caja'; render(); const K = cajaS(); K.tab = 'usd';
    for (const [c, v] of [['ARS', '500.000'], ['GAL', '2.000.000'], ['USD', '1.000']]) { K.ctaSel = c; render(); document.getElementById('aq-f').value = '2026-11-30'; document.getElementById('aq-v').value = v; await A.arqueo({ dataset: { c } }) }
    S.caja.e = { ...cajaNuevaE(), fecha: '2026-12-02', monto: '85.430,55', aquien: 'Proveedor Prueba 1', concepto: 'Arreglo', cat: 'Mantenimiento', medio: 'Efectivo', fact: 'A' }; await A.cajaegr();
    S.caja.e = { ...cajaNuevaE(), fecha: '2026-12-02', monto: '200', moneda: 'USD', tc: '', aquien: 'Proveedor Prueba 2', concepto: 'Repuesto', cat: 'Mantenimiento', medio: 'Efectivo' }; await A.cajaegr(); tt(); // sin cotización: debe frenar
    S.caja.e = { ...cajaNuevaE(), fecha: '2026-12-02', monto: '200', moneda: 'USD', tc: '1.455,50', aquien: 'Proveedor Prueba 2', concepto: 'Repuesto', cat: 'Mantenimiento', medio: 'Efectivo', fact: 'B' }; await A.cajaegr();
    S.caja.i = { ...cajaNuevaI(), tipo: 'otro', fecha: '2026-12-03', de: 'Socio Prueba', monto: '1.000.000', medio: 'Transferencia', nota: 'Aporte' }; await A.cajaing();
    S.caja.i = { ...cajaNuevaI(), tipo: 'med', fecha: '2026-12-03', med: 'Dr. Prueba C', monto: '300.000', medio: 'Efectivo' }; await A.cajaing();
    S.caja.i = { ...cajaNuevaI(), tipo: 'med', fecha: '2026-12-03', med: 'Dr. Prueba C', monto: '100', moneda: 'USD', tc: '1.450', medio: 'Efectivo' }; await A.cajaing();
    K.tr = { de: 'ARS', a: 'GAL', monto: '50.000', montoA: '', fecha: '2026-12-04', nota: 'Depósito' }; await A.transf();
    K.tr = { de: 'USD', a: 'ARS', monto: '100', montoA: '145.000', fecha: '2026-12-04', nota: 'Cambio' }; await A.transf();
    S.caja.e = { ...cajaNuevaE(), fecha: '2026-12-05', monto: '10.000', aquien: 'Varios Prueba', concepto: 'Sin cuenta', cat: 'Varios', medio: 'Otro' }; await A.cajaegr();  // forma "Otro": no mueve ninguna cuenta
    // arqueo con diferencia SIN nota: debe pedir el motivo
    K.ctaSel = 'ARS'; K.tab = 'usd'; render(); document.getElementById('aq-f').value = '2026-12-06'; document.getElementById('aq-v').value = '900.000'; document.getElementById('aq-n').value = ''; await A.arqueo({ dataset: { c: 'ARS' } }); t.push('arqueo sin nota: ' + (document.querySelector('#aq-n')?.getAttribute('aria-invalid') || '') + ' | ' + document.getElementById('toast').textContent);
    return t });
  await W(2500);
  const E = { ARS: r2(500000 - 85430.55 + 300000 - 50000 + 145000), GAL: 2000000 + 1000000 + 50000, USD: 1000 - 200 + 100 - 100 };
  out.A = await page.evaluate(() => ({ app: Object.fromEntries(['ARS', 'GAL', 'USD'].map(c => [c, ctaSaldo(c).s])), arqueosARS: arqueosDe('ARS').length, dic: (() => { let e = 0, s = 0, eu = 0, su = 0; for (const x of cajaMes('2026-12')) if (!x.m.anul) { if (x.sal) { s += x.ars; su += x.usd } else { e += x.ars; eu += x.usd } } return { entro: e, salio: s, entroUsd: eu, salioUsd: su } })() }));
  out.A.esperado = E; out.A.esperadoMes = { entro: 1300000, salio: r2(85430.55 + 10000), entroUsd: 100, salioUsd: 200 };
  out.A.ok = ['ARS', 'GAL', 'USD'].every(c => out.A.app[c] === E[c]);
  // ---------- B) facturas ----------
  out.B_toasts = await page.evaluate(async () => { const t = [], tt = k => t.push(k + ': ' + document.getElementById('toast').textContent); S.view = 'ped'; 
    const P0 = provsL()[0];
    // F1 con los tres IVA y percepciones: 100.000 + 21.000 + 20.000 + 2.100 + 10.000 + 2.700 + 3.000 + 1.500 = 160.300
    S.fac = { prov: P0, nro: '0001-00000001', fecha: '2026-12-01', total: '160.300', oc: '', i_n21: '100.000', i_iva21: '21.000', i_n105: '20.000', i_iva105: '2.100', i_n27: '10.000', i_iva27: '2.700', i_piva: '3.000', i_piibb: '1.500', i_letra: 'A', i_cuit: '30-71234567-1' }; await A.facsave(); tt('F1');
    S.fac = { prov: P0, nro: '1-1', fecha: '2026-12-01', total: '160.300', oc: '' }; await A.facsave(); tt('F1 repetida (otro formato de número)');
    // F2 en dólares: U$S 1.234,56 a 1.455,50; neto 1.020,30 + IVA 214,26 = 1.234,56
    S.fac = { prov: P0, nro: '0001-00000002', fecha: '2026-12-02', total: '1.234,56', mon: 'USD', tc: '1.455,50', oc: '', i_n21: '1.020,30', i_iva21: '214,26' }; await A.facsave(); tt('F2 USD');
    // NC de 30.000
    S.fac = { prov: P0, nro: '0001-00000009', fecha: '2026-12-03', total: '30.000', oc: '', i_tipo: 'Nota de crédito', i_letra: 'A' }; await A.facsave(); tt('NC');
    // detalle que no suma
    S.fac = { prov: provsL()[1], nro: '0002-00000010', fecha: '2026-12-03', total: '80.000', oc: '', i_n21: '60.000', i_iva21: '12.600' }; await A.facsave(); tt('detalle no suma');
    return t });
  await W(2500);
  const totUsd = r2(1234.56 * 1455.5), nUsd = r2(1020.30 * 1455.5), iUsd = r2(214.26 * 1455.5);
  out.B = await page.evaluate(() => ({ facs: S.mov.filter(m => m.t === 'fac').map(x => ({ nro: x.nro, total: x.total, usd: x.usd, tc: x.tc, imp: x.imp, anul: !!x.anul })), pend: provPend().map(x => [x.f.nro, x.s]) }));
  out.B.esperado = { F1: 160300 - 30000, F2_pesos: totUsd, F2_neto: nUsd, F2_iva: iUsd, F2_sumaDetalle: r2(nUsd + iUsd), F2_difDetalleVsTotal: r2(totUsd - nUsd - iUsd) };
  // pagos: F2 (USD) se paga días después con el dólar a 1.500: en pesos hacen falta 1.234,56 × 1.500 = 1.851.840
  out.B2_toasts = await page.evaluate(async () => { const t = [], tt = k => t.push(k + ': ' + document.getElementById('toast').textContent); const f2 = vivos('fac').find(x => x.usd), f1 = vivos('fac').find(x => x.nro === '00001-00000001');
    openSheet(shFac(f2.id)); t.push('campos de pago en dólares o cotización del pago: ' + !!document.querySelector('#pg-usd,#pg-tc,#pg-mon'));
    document.getElementById('pg-monto').value = '1.851.840'; document.getElementById('pg-fecha').value = '2026-12-10'; await A.pagosave({ dataset: { id: f2.id } }); tt('pago F2 a la cotización nueva (1er toque)'); await A.pagosave({ dataset: { id: f2.id } }); tt('2do toque'); closeSheet();
    return t });
  await W(2500);
  out.B2 = await page.evaluate(() => { const f2 = vivos('fac').find(x => x.usd); return { f2total: f2.total, pagado: facPagado(f2), saldoF2: Math.round((f2.total - facPagado(f2)) * 100) / 100, pend: provPend().map(x => [x.f.nro, x.s]), saldoProveedor: (() => { let f = 0, p = 0; for (const x of vivos('fac')) { if (esNC(x)) continue; f += x.total; p += facPagado(x) } return Math.round((f - p) * 100) / 100 })() } });
  out.B2.esperado = { difDeCambio: r2(1851840 - totUsd), nota: 'el pago a 1.500 supera el total guardado a 1.455,50: la diferencia de cambio queda como "pago de más" (saldo negativo) que se resta de la deuda con el proveedor' };
  // pagar varias desde Caja con e-cheq a 30 días + anular factura con pago
  out.B3 = await page.evaluate(async () => { const t = []; const K = cajaS(); K.pf = { ...pfNuevo(), fecha: '2026-12-11', medio: 'E-cheq', chB: 'Banco Prueba', chN: '123', chF: '2027-01-15' }; for (const x of provPend()) K.pf.sel[x.f.id] = 1; await A.cajapf(); t.push(document.getElementById('toast').textContent);
    await new Promise(r => setTimeout(r, 2500)); const f1 = vivos('fac').find(x => x.nro === '00001-00000001');
    openSheet(shFac(f1.id)); document.getElementById('an-mot').value = 'Prueba'; await A.anular({ dataset: { id: f1.id } }); t.push('anular F1 con pago: ' + document.getElementById('toast').textContent); closeSheet();
    return { t, pagos: vivos('pago').map(p => [p.monto, p.medio, p.fecha, p.cheq && p.cheq.cobro]), GAL: (x => ({ s: x.s, porDebitar: x.ps }))(ctaSaldo('GAL')), pend: provPend().length } });
  out.B3.esperado = { pagoF1: 130300, GAL: r2(3050000 - 1851840), porDebitar: 130300 };
  console.log(JSON.stringify(out, null, 1));
  await browser.close(); })();
