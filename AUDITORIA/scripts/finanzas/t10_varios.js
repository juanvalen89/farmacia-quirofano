// T10: controles varios con funciones reales y estado sintético (app sola).
const { local } = require('./h');
(async () => { const { browser, page } = await local();
  const r = await page.evaluate(async () => { const out = {}; S.user = 'Agustina Piccoli'; localStorage.clear(); S.mov = []; compute();
    // a) detalle de impuestos incoherente: neto 100.000 con "IVA 21 %" de 5.000 (debería ser 21.000): ¿lo acepta?
    S.fac = { prov: provsL()[0], nro: '0001-00000077', fecha: '2026-12-01', total: '105.000', oc: '', i_n21: '100.000', i_iva21: '5.000', i_letra: 'A' }; await A.facsave(); out.a_ivaIncoherente = { toast: document.getElementById('toast').textContent, guardada: vivos('fac').map(f => f.imp) };
    // a2) factura con letra pero sin CUIT; CUIT inválido
    S.fac = { prov: provsL()[0], nro: '0001-00000078', fecha: '2026-12-01', total: '121.000', oc: '', i_n21: '100.000', i_iva21: '21.000', i_letra: 'A', i_cuit: '30-11111111-1' }; await A.facsave(); out.a2_cuitInvalido = { toast: document.getElementById('toast').textContent, cuitOk: cuitOk('30-11111111-1'), guardadas: vivos('fac').length };
    // a3) nota de crédito por más de lo facturado y sin factura asociada
    out.a3_camposNC = Object.keys(vivos('fac')[0]).join(',');
    // b) acumulación de centavos en la cuenta de un médico: 300 cargos de 1.234,56 y 300 pagos de 1.234,56
    S.mov = []; for (let i = 0; i < 300; i++) { S.mov.push({ id: 'c' + i, t: 'mcargo', med: 'Dr. Prueba A', tipo: 'otro', nota: 'x', fecha: '2026-11-01', monto: 1234.56, ts: '2026-11-01T10:00:00Z' }); S.mov.push({ id: 'p' + i, t: 'mcobro', med: 'Dr. Prueba A', fecha: '2026-11-02', monto: 1234.56, medio: 'Efectivo', ts: '2026-11-02T10:00:00Z' }) } compute();
    const l = ctaLineas('Dr. Prueba A'); out.b_centavos = { saldoFinal: l[l.length - 1].s, picoCargos: l[299].s, esperadoPico: 370368, cajaARS: ctaSaldo('ARS').s, esperadoCaja: 370368, vencidos: vencidos().length };
    // c) cobro de un médico en dólares por transferencia: ¿a qué cuenta va?
    out.c_usdTransferencia = ctaDe({ t: 'mcobro', usd: 500, tc: 1450, monto: 725000, medio: 'Transferencia' });
    // d) movimiento común (no cheque) con fecha futura por error de tipeo: queda "por debitar" con título de cheques
    S.mov = [{ id: 'e1', t: 'egr', fecha: '2027-12-01', monto: 50000, aquien: 'P', concepto: 'x', medio: 'Transferencia', ts: '2026-12-01T10:00:00Z' }]; compute(); out.d_fechaFutura = (x => ({ saldo: x.s, porDebitar: x.ps }))(ctaSaldo('GAL'));
    // e) pagos viejos con forma "Cuenta corriente" (anteriores al arreglo): ¿siguen dando la factura por pagada?
    S.mov = [{ id: 'f1', t: 'fac', prov: 'A', nro: '1-1', fecha: '2026-11-01', total: 100000, ts: '2026-11-01T10:00:00Z' }, { id: 'p1', t: 'pago', fac: 'f1', prov: 'A', monto: 100000, fecha: '2026-11-05', medio: 'Cuenta corriente', ts: '2026-11-05T10:00:00Z' }]; compute(); out.e_ctaCteViejo = { pendiente: provPend().length, cajaNov: cajaMes('2026-11').length };
    // f) orden de compra: el total "con IVA" usa el IVA de hoy
    S.mov = [{ id: 'o1', t: 'oc', nro: 'OC-1', prov: 'A', lines: [[89, 10, 1000]], ts: '2026-11-01T10:00:00Z' }]; compute(); const t1 = ocTotal(S.mov[0]); S.mov = [...S.mov, { id: 'i1', t: 'iva', prod: 89, v: 10.5, ts: '2026-12-01T10:00:00Z' }]; compute(); out.f_ocIva = { antes: t1, despuesDeCambiarElIvaDelProducto: ocTotal(S.mov[0]) };
    // g) tiempo excedido: el valor (350.000) no queda guardado en la cirugía
    out.g_tExc = { guardaValorHora: 'no: constante T_EXC=' + T_EXC, ejemplo: liqCx({ t: 'cx', esp: 'Plástica', mod: 'p1', modP: 546107, hIni: '08:00', hFin: '09:01', fac: 0 }).ext };
    // h) repetir un gasto fijo en un mes que no tiene ese día
    S.mov = [{ id: 'g1', t: 'egr', fecha: '2027-01-31', monto: 85430.5, aquien: 'Alquiler Prueba', concepto: 'Alquiler', cat: 'Alquiler', medio: 'Transferencia', fijo: true, ts: '2027-01-31T10:00:00Z' }]; compute(); S.view = 'caja'; cajaS().mes = '2027-02'; A.cajafijo({ dataset: { id: 'g1' } }); out.h_fijo = { fechaPropuesta: cajaS().e.fecha, montoPropuesto: cajaS().e.monto, seLee: pm(cajaS().e.monto) };
    return out });
  console.log(JSON.stringify(r, null, 1)); await browser.close(); })();
