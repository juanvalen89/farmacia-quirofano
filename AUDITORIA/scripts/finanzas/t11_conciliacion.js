// T11: conciliación de fin de mes, Excel de facturas (Libro IVA Compras), cierre MENSUAL contra cuenta corriente, y cobro repetido. App sola, funciones reales, estado sintético.
const { local } = require('./h');
(async () => { const { browser, page } = await local();
  const r = await page.evaluate(async () => { const out = {}; S.user = 'Agustina Piccoli'; localStorage.clear();
    const hoy = today(), d0 = new Date(hoy + 'T12:00:00'); d0.setDate(1); d0.setMonth(d0.getMonth() - 1); const mesAnt = d0.toISOString().slice(0, 7), fin = finMes(mesAnt); d0.setMonth(d0.getMonth() - 1); const fin0 = finMes(d0.toISOString().slice(0, 7));
    const dia = n => mesAnt + '-' + String(n).padStart(2, '0'); let n = 0;
    const set = m => { S.mov = m.map(x => ({ id: 'm' + (n++), por: 'x', ts: (x.fecha || hoy) + 'T12:00:00Z', ...x })); compute() };
    const conc = () => concMeses('GAL', 1).map(r => ({ mes: r.mes, estado: r.a ? (r.a.ini || Math.abs(r.a.dif) < 0.005 ? 'Conciliado' : 'Diferencia ' + r.a.dif) : 'Sin conciliar', contado: r.a && r.a.contado }))[0];
    // esperado de un arqueo cargado HOY con fecha de fin del mes anterior: misma cuenta que A.arqueo (app.html:2428)
    const esp = (c, f) => { const M = ctaMovs(), a = arqueosDe(c).find(x => (x.fecha || '') <= f); return Math.round(((a ? a.contado : 0) + M.filter(x => x.c === c && (!a || x.f > (a.fecha || '')) && x.f <= f).reduce((t, x) => t + x.v, 0)) * 100) / 100 };
    const base = [{ t: 'arqueo', cta: 'GAL', fecha: fin0, contado: 1000000, ini: true },
      { t: 'egr', fecha: dia(5), monto: 100000.55, aquien: 'Proveedor Prueba 1', concepto: 'x', medio: 'Transferencia' },
      { t: 'mcobro', med: 'Dr. Prueba A', fecha: dia(10), monto: 300000, medio: 'Transferencia' },
      { t: 'egr', fecha: dia(20), monto: 200000, aquien: 'Proveedor Prueba 2', concepto: 'e-cheq que se debita el mes siguiente', medio: 'E-cheq', cheq: { banco: 'G', nro: '1', cobro: hoy.slice(0, 8) + '01' } }];
    // a) lo que la app espera al último día del mes; aparte: 1.000.000 − 100.000,55 + 300.000 = 1.199.999,45 (el e-cheq todavía no se debitó)
    set(base); out.a = { esperadoApp: esp('GAL', fin), esperadoAparte: 1199999.45, antes: conc() };
    // b) se carga el arqueo de fin de mes que coincide
    const conArq = [...base, { t: 'arqueo', cta: 'GAL', fecha: fin, contado: 1199999.45, esperado: 1199999.45, dif: 0 }]; set(conArq); out.b = { conc: conc(), saldoHoy: ctaSaldo('GAL').s, saldoAparte: 999999.45 };
    // c) DESPUÉS de conciliar se carga un pase (no avisa) con fecha dentro del mes conciliado: ¿sigue "Conciliado"? ¿cambia algo?
    set([...conArq, { t: 'transf', de: 'GAL', a: 'ARS', monto: 80000, montoA: 80000, fecha: dia(28) }]); out.c = { conc: conc(), saldoHoy: ctaSaldo('GAL').s, movimientosDelMesSalidas: cajaMes(mesAnt).filter(x => x.sal && !x.m.anul).reduce((a, x) => a + x.ars, 0), nota: 'el pase de 80.000 del día 28 no baja el saldo (queda antes del arqueo) y el mes sigue Conciliado con dif 0' };
    // d) después de conciliar se ANULA un movimiento del mes conciliado: el saldo no cambia y sigue "Conciliado"
    const an = conArq.map((x, i) => i === 1 ? { ...x, anul: { por: 'x', motivo: 'prueba' } } : x); set(an); out.d = { conc: conc(), saldoHoy: ctaSaldo('GAL').s, esperadoRecalculadoAlFinDeMes: (() => { const M = ctaMovs(); return Math.round((1000000 + M.filter(x => x.c === 'GAL' && x.f > fin0 && x.f <= fin).reduce((t, x) => t + x.v, 0)) * 100) / 100 })(), nota: 'el arqueo guardó esperado y dif del día que se cargó; no se recalculan' };
    // e) arqueo con diferencia y, después, otro de la misma fecha corregido
    set([...base, { t: 'arqueo', cta: 'GAL', fecha: fin, contado: 1190000, esperado: 1199999.45, dif: -9999.45, nota: 'falta', ts: fin + 'T20:00:00Z' }]); const e1 = conc();
    set([...base, { t: 'arqueo', cta: 'GAL', fecha: fin, contado: 1190000, esperado: 1199999.45, dif: -9999.45, nota: 'falta', ts: fin + 'T20:00:00Z' }, { t: 'arqueo', cta: 'GAL', fecha: fin, contado: 1199999.45, esperado: 1199999.45, dif: 0, ts: fin + 'T21:00:00Z' }]); out.e = [e1, conc()];
    // f) Excel de facturas: NC, dólares, anulada
    set([{ t: 'fac', prov: 'GF Sur', nro: '00001-00000001', fecha: dia(1), total: 160300.5, imp: { n21: 100000, iva21: 21000, n105: 20000, iva105: 2100, n27: 10000, iva27: 2700, piva: 3000, piibb: 1500.5, letra: 'A', cuit: '30-71234567-1' } },
      { t: 'fac', prov: 'GF Sur', nro: '00001-00000002', fecha: dia(2), total: 1796902.08, usd: 1234.56, tc: 1455.5, imp: { n21: 1485046.65, iva21: 311855.43, letra: 'A' } },
      { t: 'fac', prov: 'GF Sur', nro: '00001-00000009', fecha: dia(3), total: 30000, imp: { tipo: 'Nota de crédito', letra: 'A', n21: 24793.39, iva21: 5206.61 } },
      { t: 'fac', prov: 'GF Sur', nro: '00001-00000010', fecha: dia(4), total: 50000, anul: { por: 'x', motivo: 'error' } }]);
    let csv = ''; const oc = URL.createObjectURL; URL.createObjectURL = b => { b.text().then(t => csv = t); return oc(b) }; A.faccsv(); await new Promise(r => setTimeout(r, 400)); URL.createObjectURL = oc;
    const rows = csvFilas(csv), H = rows[0], iT = H.indexOf('Total'), iI = H.indexOf('IVA 21 %');
    out.f = { columnas: H.join(' | '), filas: rows.slice(1).map(r => [r[3], r[6], r[iI], r[iT], r[iT + 1], r[iT + 2]].join(' | ')), sumaColumnaTotal: rows.slice(1).reduce((a, r) => a + parseFloat(r[iT]), 0), sumaColumnaIva21: rows.slice(1).reduce((a, r) => a + (parseFloat(r[iI]) || 0), 0), comprasNetasAparte: 160300.5 + 1796902.08 - 30000, iva21NetoAparte: 21000 + 311855.43 - 5206.61, textoCrudoDeUnTotal: (csv.match(/1796902[^;]*/) || [''])[0], hayColumnaDolares: H.some(x => /lar|USD|Cotiz/i.test(x)) };
    // g) cierre MENSUAL y cuenta corriente / PDF "Lo que debe"
    const CX = (id, fecha, cir, fac) => ({ id, t: 'cx', fecha, qx: '1', esp: 'Oftalmología', cirujano: cir, pac: 'Paciente Prueba ' + id, mod: 'of', modP: 598000, inc: 0, exc: 0, fac, estado: 'cerrada', items: [] });
    S.mov = [{ ...CX('c1', dia(10), 'Dr. Prueba A', 10000), por: 'x', ts: dia(10) + 'T12:00:00Z' }]; compute();
    S.liq = { per: 'mes', sem: semDe(dia(10)), mes: mesAnt, med: null }; dosOk = null; await A.liqcerrar(); await A.liqcerrar(); compute();
    S.mov = S.mov.map(m => m.id === 'c1' ? { ...m, fac: 25000 } : m); compute();
    const l = ctaLineas('Dr. Prueba A'); out.g = { cerradoMes: cierreDe(mesAnt).tot, cuentaCorrienteHoy: l[l.length - 1].s, debePDF: debeDatos('Dr. Prueba A').cierre, ajusteProximoMes: ajustesPend('mes', hoy.slice(0, 7)), nota: 'la cuenta y el PDF ya muestran 623.000; la liquidación cerrada dice 608.000 + ajuste 15.000 el mes que viene' };
    return out });
  console.log(JSON.stringify(r, null, 1)); await browser.close(); })();
