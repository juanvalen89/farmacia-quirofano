// T08: reprueba de hallazgos anteriores (FIN-01, 02, 07, 09, 10, 13, 17, 18, 20, 21) y de la exportación/importación de Caja. Server local, base propia.
const { open, cookie, write } = require('./h');
(async () => { const { browser, page } = await open(); const W = ms => page.waitForTimeout(ms); const out = {};
  // FIN-01: doble clic real con la subida del comprobante demorada 2,5 s
  await page.route('**/api/blob', async route => { await new Promise(r => setTimeout(r, 2500)); await route.continue() });
  await page.evaluate(() => { S.view = 'caja'; cajaS().tab = 'egr'; render() });
  await page.fill('[data-caja="e.monto"]', '123.456'); await page.fill('[data-caja="e.aquien"]', 'Proveedor Doble Clic'); await page.fill('[data-caja="e.concepto"]', 'Prueba doble clic');
  await page.setInputFiles('#cj-comp', '/tmp/fin/comp.png'); await page.dblclick('[data-a="cajaegr"]'); await W(6500);
  out.FIN01_egreso = await page.evaluate(() => S.mov.filter(m => m.t === 'egr' && m.aquien === 'Proveedor Doble Clic' && !m.anul).length);
  await page.evaluate(() => { S.view = 'mas'; S.sub = 'cta'; S.cta = { med: 'Dr. Prueba B' }; render() });
  await page.fill('#cp-monto', '200.000'); await page.setInputFiles('#cp-comp', '/tmp/fin/comp.png'); await page.dblclick('[data-a="ctapago"]'); await W(6500);
  out.FIN01_pagoMedico = await page.evaluate(() => S.mov.filter(m => m.t === 'mcobro' && m.monto === 200000 && !m.anul).length);
  await page.unroute('**/api/blob');
  // FIN-02: registro con carácter nulo por la API
  const ck = await cookie(); out.FIN02 = (await write([{ k: 'n1', op: 'set', col: 'mov', id: 'nul-1', data: { t: 'egr', fecha: '2026-12-01', monto: 1000, aquien: 'Proveedor\u0000Nulo', concepto: 'x', medio: 'Efectivo', por: 'x', ts: new Date().toISOString() } }], ck)).map(x => String(x).slice(0, 160));
  // FIN-10: sueldos
  out.FIN10 = await page.evaluate(async () => { const K = cajaS(), t = []; S.view = 'caja'; K.tab = 'sue'; render();
    K.s = { ...sueNuevo(), persona: 'Empleada Prueba 1', tipo: 'Adelanto', periodo: '2026-12', fecha: '2026-12-06', dir: '300.000', cuotas: '3', medio: 'Efectivo' }; await A.suesave();
    K.s = { ...sueNuevo(), persona: 'Empleado Prueba 2', tipo: 'Adelanto', periodo: '2026-12', fecha: '2026-12-06', dir: '100.000', sobre: '50.000', cuotas: '2', medio: 'Efectivo' }; await A.suesave(); t.push(document.getElementById('toast').textContent);
    K.s = { ...sueNuevo(), persona: 'Empleada Prueba 1', tipo: 'Sueldo', periodo: '2026-12', fecha: '2027-01-05', dir: '', sobre: '900.000', desc: '100.000', medio: 'Efectivo' }; await A.suesave(); await A.suesave();
    await new Promise(r => setTimeout(r, 2500));
    return { avisoAdelantoConSobre: t[0], adelantoEmpleado2Guardado: S.mov.filter(m => m.t === 'egr' && m.aquien === 'Empleado Prueba 2' && !m.anul).map(m => m.monto), adelantoPendienteEmpleada1: adelDe('Empleada Prueba 1').pend, esperadoPendiente: 200000, sueldoSoloSobre: sueDocs().filter(m => m.sue.tipo === 'Sueldo').map(m => [m.monto, m.sue.parte, m.sue.descAdel || 0]) } });
  // FIN-07: ¿qué pantallas avisan del arqueo? (arqueo de caja en pesos del 10/12; después se cargan cosas con fecha 09/12)
  out.FIN07 = await page.evaluate(async () => { const K = cajaS(), t = {}; S.view = 'caja'; K.tab = 'usd'; K.ctaSel = 'ARS'; render(); document.getElementById('aq-f').value = '2026-12-10'; document.getElementById('aq-v').value = '100.000'; await A.arqueo({ dataset: { c: 'ARS' } }); await new Promise(r => setTimeout(r, 1500));
    const s0 = ctaSaldo('ARS').s; dosOk = null;
    S.caja.e = { ...cajaNuevaE(), fecha: '2026-12-09', monto: '5.000', aquien: 'Kiosco Prueba', concepto: 'Café', cat: 'Cafetería', medio: 'Efectivo' }; await A.cajaegr(); t.salidaCaja = document.getElementById('toast').textContent.slice(0, 60);
    K.tr = { de: 'ARS', a: 'GAL', monto: '20.000', montoA: '', fecha: '2026-12-09', nota: 'Depósito' }; await A.transf(); t.pase = document.getElementById('toast').textContent.slice(0, 60);
    S.view = 'mas'; S.sub = 'cta'; S.cta = { med: 'Dr. Prueba B' }; render(); document.getElementById('cp-monto').value = '30.000'; document.getElementById('cp-fecha').value = '2026-12-09'; document.getElementById('cp-medio').value = 'Efectivo'; await A.ctapago(); await A.ctapago(); t.pagoMedicoDesdeSuCuenta = document.getElementById('toast').textContent.slice(0, 60);
    S.view = 'caja'; K.tab = 'sue'; render(); K.s = { ...sueNuevo(), persona: 'Empleada Prueba 3', tipo: 'Sueldo', periodo: '2026-11', fecha: '2026-12-09', dir: '40.000', medio: 'Efectivo' }; await A.suesave(); t.sueldo = document.getElementById('toast').textContent.slice(0, 60);
    await new Promise(r => setTimeout(r, 2500)); return { toasts: t, saldoAntes: s0, saldoDespues: ctaSaldo('ARS').s, nota: 'la salida de caja avisó y NO se guardó; el pase (-20.000), el pago del médico (+30.000) y el sueldo (-40.000) se guardaron sin aviso y no mueven el saldo', realDeberiaSer: s0 - 20000 + 30000 - 40000 } });
  // FIN-09 / FIN-20 + exportación: ida y vuelta por Excel
  out.Excel = await page.evaluate(async () => { const K = cajaS(); cajaS();
    S.caja.i = { ...cajaNuevaI(), tipo: 'med', fecha: '2026-11-05', med: 'Dr. Prueba B', monto: '100', moneda: 'USD', tc: '1.450,50', medio: 'Efectivo' }; await A.cajaing();
    S.caja.e = { ...cajaNuevaE(), fecha: '2026-11-06', monto: '85.430,55', aquien: 'Proveedor Prueba 1', concepto: 'Arreglo', cat: 'Mantenimiento', medio: 'Transferencia' }; await A.cajaegr();
    S.caja.e = { ...cajaNuevaE(), fecha: '2026-11-07', monto: '50.000', aquien: 'Proveedor Prueba 9', concepto: 'Cargado por error', cat: 'Varios', medio: 'Transferencia' }; await A.cajaegr();
    await new Promise(r => setTimeout(r, 2000)); const err = S.mov.find(m => m.concepto === 'Cargado por error'); await updDoc('mov', err.id, { anul: { por: S.user, ts: new Date().toISOString(), motivo: 'error de carga' } }); await new Promise(r => setTimeout(r, 2000));
    // capturar el CSV que baja "Bajar a Excel"
    let csv = ''; const oc = URL.createObjectURL; URL.createObjectURL = b => { b.text().then(t => csv = t); return oc(b) }; S.caja.mes = '2026-11'; A.cajacsv(); await new Promise(r => setTimeout(r, 500)); URL.createObjectURL = oc;
    const rows = csvFilas(csv), iP = rows[0].indexOf('Pesos'); const sumaExcelSalidas = rows.slice(1).filter(r => r[1] === 'Salida').reduce((a, r) => a + pm(r[iP]), 0);
    const pant = cajaMes('2026-11').filter(x => !x.m.anul && x.sal).reduce((a, x) => a + x.ars, 0);
    const I = impParse(rows).rows.map(x => ({ t: x.doc.t, quien: x.doc.aquien || x.doc.med, monto: x.doc.monto, usd: x.doc.usd || 0, errs: x.errs, dup: x.dup, cuenta: ctaDe(x.doc) }));
    // dos renglones iguales el mismo día (dos cafés) en un archivo nuevo
    const dos = impParse([['Fecha', 'Entrada o salida', 'Categoría', 'Concepto', 'A quién / de quién', 'Forma de pago', 'Pesos'], ['02/11/26', 'Salida', 'Cafetería', 'Café', 'Kiosco Prueba', 'Efectivo', '1.500'], ['02/11/26', 'Salida', 'Cafetería', 'Café', 'Kiosco Prueba', 'Efectivo', '1.500']]);
    K.imp = { name: 'dos.csv', ...dos }; await A.impok(); await new Promise(r => setTimeout(r, 2500));
    return { csv: rows.map(r => [...r.slice(0, 10), r[14]].join(' | ')), salidasEnPantalla: pant, sumaColumnaPesosSalidasExcel: sumaExcelSalidas, alReimportarElMismoExcel: I, dosCafesIgualesCargados: S.mov.filter(m => m.t === 'egr' && m.aquien === 'Kiosco Prueba' && m.monto === 1500 && !m.anul).length } });
  // FIN-21: pago del historial (origen planilla) en Caja y en el banco
  out.FIN21 = await page.evaluate(async () => { await db.collection('mov').doc('h-pago-prueba-1').set({ t: 'mcobro', med: 'Dr. Prueba E', fecha: '2025-06-10', monto: 700000, medio: 'Transferencia', origen: 'Planilla diaria', por: 'Juan', ts: new Date().toISOString() }); await new Promise(r => setTimeout(r, 2500));
    return { cajaJunio2025: cajaMes('2025-06').map(x => [x.f, x.txt, x.ars]), cuenta: ctaDe(S.mov.find(x => x.id === 'h-pago-prueba-1')), GAL: ctaSaldo('GAL').s } });
  // FIN-13 / 17 / 18
  out.FIN13 = await page.evaluate(() => { const id = PL.find(p => !(p.p0 > 0))?.id; if (id == null) return 'no hay productos con costo 0 en la lista'; const c = calcMod([{ id, q: 2, pr: C.pr[id] }], 'of'); return { prod: P[id].n, costo: C.pr[id], cobro: c.fac, marcaRevisar: prViejo(id, today()) } });
  out.FIN18 = await page.evaluate(() => ({ dur_23a01: cxDur({ hIni: '23:00', hFin: '01:00' }), tiempoExcedido: liqCx({ t: 'cx', esp: 'Plástica', mod: 'p1', modP: 598000, hIni: '23:00', hFin: '01:30', fac: 0 }).ext, alertas: liqCx({ t: 'cx', esp: 'Plástica', mod: 'p1', modP: 598000, hIni: '23:00', hFin: '01:30', fac: 0 }).al }));
  await browser.close();
  { const { browser: b, page: p } = await open('Agustina Piccoli', { tz: 'Pacific/Auckland' }); out.FIN17 = await p.evaluate(() => ({ hoyEnEsteCelular: today(), utc: new Date().toISOString() })); await b.close() }
  console.log(JSON.stringify(out, null, 1)); })();
