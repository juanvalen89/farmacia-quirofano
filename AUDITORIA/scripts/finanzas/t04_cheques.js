// T04: cheques y e-cheq por fecha de cobro, arqueos y "movimientos del mes" contra "saldo". Funciones reales, estado sintético. Hoy = fecha real del sistema.
const { local } = require('./h');
(async () => { const { browser, page } = await local();
  const r = await page.evaluate(() => { const out = {}; const hoy = today(); out.hoy = hoy;
    const d = n => { const x = new Date(hoy + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) };
    const set = m => { S.mov = m.map((x, i) => ({ id: 'm' + i, ts: (x.fecha || hoy) + 'T12:00:0' + (i % 10) + 'Z', por: 'x', ...x })); compute() };
    const sal = () => { const x = ctaSaldo('GAL'); return { saldo: x.s, porAcreditar: x.pe, porDebitar: x.ps } };
    const base = [{ t: 'arqueo', cta: 'GAL', fecha: d(-14), contado: 1000000, ini: true }];
    // a) cheque recibido de un médico, se cobra en 6 días: no suma todavía
    set([...base, { t: 'mcobro', med: 'Dr. Prueba A', fecha: d(-12), monto: 200000, medio: 'Cheque', cheq: { banco: 'B', nro: '1', cobro: d(6) } }]); out.a = [sal(), 'esperado: saldo 1.000.000 · por acreditar 200.000'];
    // b) e-cheq propio que ya se debitó hace 4 días
    const b = [...base, { t: 'mcobro', med: 'Dr. Prueba A', fecha: d(-12), monto: 200000, medio: 'Cheque', cheq: { banco: 'B', nro: '1', cobro: d(6) } }, { t: 'egr', fecha: d(-11), monto: 50000, aquien: 'Proveedor Prueba', concepto: 'x', medio: 'E-cheq', cheq: { banco: 'G', nro: '2', cobro: d(-4) } }];
    set(b); out.b = [sal(), 'esperado: saldo 950.000 · por acreditar 200.000'];
    // c) arqueo hace 2 días que coincide (950.000)
    const c = [...b, { t: 'arqueo', cta: 'GAL', fecha: d(-2), contado: 950000, esperado: 950000, dif: 0 }]; set(c); out.c = [sal(), 'esperado: 950.000'];
    // d) hoy se carga un pago con cheque cuya fecha de cobro es anterior al arqueo (ya debitado hace 3 días): ¿avisa? ¿baja el saldo?
    const dd = { t: 'egr', fecha: d(-1), monto: 70000, aquien: 'Proveedor Prueba', concepto: 'y', medio: 'Cheque', cheq: { banco: 'G', nro: '3', cobro: d(-3) } };
    dosOk = null; const avisa_d = !avArqueo(dd, 'egr'); set([...c, dd]); out.d = [sal(), 'avisoAntesDeGuardar=' + avisa_d, 'real: el banco tiene 880.000 (el débito de 70.000 ocurrió); la app sigue en 950.000'];
    // e) cheque cargado con fecha anterior al arqueo pero que se cobra en el futuro: el aviso dice que "no cambia el saldo", y sí lo va a cambiar
    const ee = { t: 'egr', fecha: d(-5), monto: 30000, aquien: 'Proveedor Prueba', concepto: 'z', medio: 'E-cheq', cheq: { banco: 'G', nro: '4', cobro: d(10) } };
    dosOk = null; const avisa_e = !avArqueo(ee, 'egr'); set([...c, ee]); out.e = [sal(), 'avisoAntesDeGuardar=' + avisa_e, 'esperado: saldo 950.000 · por debitar 30.000 (cuenta el día de cobro): el aviso es falso'];
    // f) cheque sin fecha de cobro: cuenta el día de carga
    set([...c, { t: 'egr', fecha: d(-1), monto: 10000, aquien: 'P', concepto: 'w', medio: 'Cheque', cheq: { banco: 'G', nro: '5', cobro: '' } }]); out.f = [sal(), 'esperado 940.000'];
    // g) cheque anulado
    set([...c, { t: 'egr', fecha: d(-1), monto: 10000, aquien: 'P', concepto: 'w', medio: 'Cheque', cheq: { banco: 'G', nro: '5', cobro: d(-1) }, anul: { por: 'x' } }]); out.g = [sal(), 'esperado 950.000'];
    // h) "Movimientos del mes" contra saldo: e-cheq cargado este mes que se debita el mes que viene
    const mesHoy = hoy.slice(0, 7), prox = new Date(hoy + 'T12:00:00Z'); prox.setUTCMonth(prox.getUTCMonth() + 1); const fProx = prox.toISOString().slice(0, 8) + '10';
    set([{ t: 'arqueo', cta: 'GAL', fecha: d(-14), contado: 1000000, ini: true }, { t: 'egr', fecha: d(-1), monto: 300000, aquien: 'P', concepto: 'alquiler', medio: 'E-cheq', cheq: { banco: 'G', nro: '9', cobro: fProx } }]);
    const cm = cajaMes(mesHoy).filter(x => !x.m.anul && x.sal).reduce((a, x) => a + x.ars, 0), cmP = cajaMes(fProx.slice(0, 7)).filter(x => !x.m.anul && x.sal).reduce((a, x) => a + x.ars, 0);
    out.h = { salioEsteMesSegunCaja: cm, salioMesQueVieneSegunCaja: cmP, ...sal(), nota: 'Caja del mes dice que salieron 300.000 este mes; el banco los debita el mes que viene' };
    // i) cheque de tercero recibido: va directo al banco (no hay "cartera de cheques" ni endoso)
    set([...base, { t: 'mcobro', med: 'Dr. Prueba A', fecha: d(-3), monto: 100000, medio: 'Cheque', cheq: { banco: 'B', nro: '7', cobro: d(-2) } }]); out.i = [sal(), ctaSaldo('ARS').s, 'el cheque en mano figura como plata en Banco Galicia aunque no se haya depositado'];
    // j) pase con fecha igual al arqueo y pago de médico desde su cuenta sin aviso de arqueo
    set([...base, { t: 'transf', de: 'GAL', a: 'ARS', monto: 40000, montoA: 40000, fecha: d(-14) }]); out.j = [sal(), 'pase del mismo día del arqueo: queda afuera (sin aviso: transf no llama a avArqueo)'];
    return out; });
  console.log(JSON.stringify(r, null, 1));
  await browser.close(); })();
