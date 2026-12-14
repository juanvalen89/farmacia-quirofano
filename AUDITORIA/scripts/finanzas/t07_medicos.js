// T07: liquidación y cuenta corriente de médicos de punta a punta (server local, base propia). Lo esperado se calcula aparte (función esp* de este archivo, sin usar código de la app).
const { open, cookie, BASE } = require('./h'); const fs = require('fs'); const { chromium } = require('playwright');
const T_EXC = 350000, MG = 50000, PL = { p1: [598000, 60], p2: [978000, 120], p3: [1265000, 180], p4: [1438000, 240] }, ORD = ['p1', 'p2', 'p3', 'p4'];
const modPl = (id, pct) => Math.round(PL[id][0] / 1.21 * (1 + 0.21 * pct / 100));
const tex = (dur, id) => dur > PL[id][1] ? Math.ceil((dur - PL[id][1]) / 60) * T_EXC : 0;
function espPl(id, dur, pct, insPorMod) { let i = ORD.indexOf(id), mod = modPl(id, pct), ext = tex(dur, id); while (i < 3 && ext > 0) { const nx = modPl(ORD[i + 1], pct); if (mod + ext < nx - MG) break; i++; mod = nx; ext = tex(dur, ORD[i]) } return { modFinal: ORD[i], mod, ext, ins: insPorMod, tot: mod + ext + insPorMod } }
(async () => { const { browser, page } = await open(); await page.addScriptTag({ content: fs.readFileSync(__dirname + '/lib.js', 'utf8') }); const W = ms => page.waitForTimeout(ms); const out = {};
  const p = await page.evaluate(() => ({ nar: P[312].p0, eq: P[56].p0, jer: P[89].p0, ECG }));
  out.params = p;
  await page.evaluate(async () => { await addDoc('mov', { t: 'ivapl', pct: 50, antes: 100, motivo: 'prueba' }); await addDoc('mov', { t: 'fuspr', precio: 400000, antes: 0, motivo: 'prueba' }) }); await W(1500);
  await page.evaluate(async () => {
    await addDoc('mov', mkCx({ fecha: '2026-11-24', esp: 'Plástica', mod: 'p1', cir: 'Dr. Prueba A', pac: 'Paciente Prueba 001', hIni: '08:00', hFin: '09:30', anest: 'Local sin apoyo', items: [[312, 1]] }));
    await addDoc('mov', mkCx({ fecha: '2026-11-25', esp: 'Plástica', mod: 'p1', cir: 'Dr. Prueba A', pac: 'Paciente Prueba 002', hIni: '08:00', hFin: '10:10', anest: 'Sedación', items: [[312, 2]] }));
    await addDoc('mov', mkCx({ fecha: '2026-11-25', esp: 'Plástica', mod: 'p1', cir: 'Dr. Prueba A', pac: 'Paciente Prueba 003', hIni: '11:00', hFin: '11:50', items: [] }));
    await addDoc('mov', mkCx({ fecha: '2026-11-26', esp: 'Oculoplástica', mod: 'p1', cir: 'Dr. Prueba D', pac: 'Paciente Prueba 004', hIni: '08:00', hFin: '09:01', items: [] }));
    for (const [f, pc] of [['2026-11-24', '010'], ['2026-11-26', '011']]) await addDoc('mov', mkCx({ fecha: f, esp: 'Oftalmología', mod: 'of', cir: 'Dr. Prueba B', pac: 'Paciente Prueba ' + pc, items: [[56, 2], [312, 1], [89, 3]] }));
  }); await W(2500);
  // pagos y cargos con los botones reales
  out.toasts = await page.evaluate(async () => { const t = [], tt = k => t.push(k + ': ' + document.getElementById('toast').textContent);
    S.view = 'mas'; S.sub = 'cta'; S.cta = { med: 'Dr. Prueba B' }; render();
    document.getElementById('cg-tipo').value = 'ecg'; document.getElementById('cg-fecha').value = '2026-11-26'; document.getElementById('cg-pac').value = 'Paciente Prueba 011'; await A.ctacargo(); tt('ECG');
    document.getElementById('cp-monto').value = '500.000'; document.getElementById('cp-fecha').value = '2026-12-01'; await A.ctapago(); tt('pago 500.000');
    document.getElementById('cp-monto').value = '500.000'; document.getElementById('cp-fecha').value = '2026-12-01'; await A.ctapago(); tt('MISMO pago otra vez (duplicado)');
    S.view = 'caja'; render(); cajaS();
    S.caja.i = { ...cajaNuevaI(), tipo: 'med', fecha: '2026-12-02', med: 'Dr. Prueba B', monto: '100', moneda: 'USD', tc: '1.450,50', medio: 'Efectivo' }; await A.cajaing(); tt('U$S 100 a 1.450,50');
    S.caja.i = { ...cajaNuevaI(), tipo: 'med', fecha: '2026-12-02', med: 'dr prueba b', monto: '100.000', medio: 'Efectivo' }; await A.cajaing(); tt('nombre distinto 1er toque'); await A.cajaing(); tt('nombre distinto 2do toque');
    S.caja.i = { ...cajaNuevaI(), tipo: 'med', fecha: '2026-12-02', med: 'Prueba Be', monto: '70.000', medio: 'Efectivo' }; await A.cajaing(); tt('nombre "Prueba Be" 1er toque');
    return t }); await W(2500);
  const insOf = Math.round((p.eq + p.nar) * 1.26), totOf = 598000 + insOf;
  const A1 = espPl('p1', 90, 50, Math.round(p.nar * 1.26)), A2 = espPl('p1', 130, 50, Math.round(2 * p.nar * 1.26)), A3 = espPl('p1', 50, 50, 0);
  const D1 = { mod: 598000, ext: T_EXC, tot: 598000 + T_EXC };
  const E = { A: A1.tot + A2.tot + A3.tot, B: Math.round((2 * totOf + p.ECG - 500000 - 500000 - 145050) * 100) / 100, D: D1.tot, A1, A2, A3, insOf };
  out.esperado = E;
  out.app = await page.evaluate(() => { const sal = n => { const l = ctaLineas(n); return l.length ? Math.round(l[l.length - 1].s * 100) / 100 : null };
    return { A: sal('Dr. Prueba A'), B: sal('Dr. Prueba B'), D: sal('Dr. Prueba D'), otras: ctaMeds(), cuentaMinuscula: sal('dr prueba b'), liqA: S.mov.filter(m => m.t === 'cx' && pagaDe(m) === 'Dr. Prueba A').map(m => { const x = liqCx(m); return [x.mo.id, x.mod, x.ext, x.ins, x.tot, x.al.join('|')] }),
      liqSemana: (() => { const g = {}; for (const x of liqData('2026-11-23')) g[pagaDe(x.m)] = (g[pagaDe(x.m)] || 0) + x.tot; return g })(), debePDF_B: debeDatos('Dr. Prueba B').cierre, semPDF_B: (d => [d.ant, d.cargos, d.pagos, d.cierre])(semDatos('Dr. Prueba B', '2026-11-23')),
      vencidos: vencidos().map(v => [v.med, v.v]), cajaDic: cajaMes('2026-12').filter(x => !x.m.anul && !x.sal).reduce((a, x) => [a[0] + x.ars, a[1] + x.usd], [0, 0]) } });
  out.coincide = { A: out.app.A === E.A, B: out.app.B === E.B, D: out.app.D === E.D };
  // cerrar la semana, y después pasar una cirugía de Dr. Prueba B (ya pagada) a Fusavi
  out.cierre = await page.evaluate(async () => { S.liq = { per: 'sem', sem: '2026-11-23', mes: '2026-11', med: null }; dosOk = null; await A.liqcerrar(); await A.liqcerrar(); await new Promise(r => setTimeout(r, 2000));
    const m = S.mov.find(x => x.t === 'cx' && x.pac === 'Paciente Prueba 010'); openSheet(shCobra(m.id)); document.getElementById('cb-a').value = 'Fusavi'; document.getElementById('cb-mot').value = 'Paciente de la fundación (prueba)'; await A.cobrasave({ dataset: { id: m.id } }); const t = document.getElementById('toast').textContent;
    await new Promise(r => setTimeout(r, 2000)); const sal = n => { const l = ctaLineas(n); return l.length ? Math.round(l[l.length - 1].s * 100) / 100 : null };
    return { toast: t, cerrado: cierreDe('2026-11-23').tot, B: sal('Dr. Prueba B'), Fusavi: sal('Fusavi'), ajustes: ajustesPend('sem', '2026-11-30'), semPDF_B_semanaCerrada: (d => [d.ant, d.cargos, d.pagos, d.cierre])(semDatos('Dr. Prueba B', '2026-11-23')) } });
  out.cierre.esperado = { B: Math.round((E.B - totOf) * 100) / 100, Fusavi: 400000 + insOf, nota: 'sin aviso de que la semana estaba cerrada ni de que la cirugía ya estaba pagada' };
  // portal del médico: ¿ve el mismo saldo?
  const ck = await cookie(); const d = await fetch(BASE + '/api/dir/login', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ck }, body: JSON.stringify({ clave: 'dir' }) });
  const ckd = ck + '; ' + (d.headers.getSetCookie().find(x => x.startsWith('fqd=')) || '').split(';')[0];
  const cod = await (await fetch(BASE + '/api/dir/medico', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ckd }, body: JSON.stringify({ nombre: 'Dr. Prueba B' }) })).json();
  const b2 = await chromium.launch(), pg = await (await b2.newContext({ timezoneId: 'America/Argentina/Buenos_Aires' })).newPage(); await pg.goto(BASE + '/medico'); await pg.fill('input[name=codigo]', cod.codigo || ''); await Promise.all([pg.waitForNavigation(), pg.press('input[name=codigo]', 'Enter')]); await pg.waitForTimeout(3000);
  out.portal = await pg.evaluate(() => { try { const l = ctaLineas(MED); return { med: MED, saldo: l.length ? Math.round(l[l.length - 1].s * 100) / 100 : null, renglones: l.length } } catch (e) { return String(e) } });
  await b2.close();
  console.log(JSON.stringify(out, null, 1)); await browser.close(); })();
