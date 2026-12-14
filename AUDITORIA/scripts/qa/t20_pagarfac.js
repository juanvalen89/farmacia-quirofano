// Caja › Pagar facturas (varias a la vez, doble toque), pago con cheque sin datos, y qué ve Directores (solo ver).
const Q = require('./lib2'); const { L, T, flat } = Q;
(async () => {
  const ag = await Q.per('Agustina Piccoli'); const C = await Q.cookieComun();
  // dos facturas pendientes más (cargadas por API para ir rápido; el pago se hace por pantalla)
  for (const [nro, total] of [['00007-00000001', 100000], ['00007-00000002', 250000.5]]) await L.api('/api/write', { method: 'POST', cookie: C, body: { ops: [{ k: 'f' + nro, op: 'set', col: 'mov', id: 'qa2f' + nro.slice(-1) + Date.now().toString(36), data: { t: 'fac', prov: 'Martorani', nro, total, fecha: '2026-12-10', por: 'Agustina Piccoli', ts: new Date().toISOString() } }] } });
  await ag.waitForTimeout(6000); await L.go(ag, 'caja'); await ag.evaluate(() => { cajaS().tab = 'pfac'; render() }); await ag.waitForTimeout(200);
  L.log('PAGAR FACTURAS:', flat(await L.mainText(ag), 0, 3000).replace(/^.*?Gastos fijos/, '').slice(0, 800));
  const chk = ag.locator('[data-pfsel]'); L.log('facturas pendientes listadas:', await chk.count(), '| botón pagar antes de marcar:', await ag.locator('[data-a=cajapf]').count());
  const n = await chk.count(); for (let i = 0; i < Math.min(2, n); i++) { await ag.locator('[data-pfsel]').nth(i).check(); await ag.waitForTimeout(150); }
  L.log('botón:', await ag.locator('[data-a=cajapf]').innerText().catch(() => '(no hay)'));
  await ag.selectOption('[data-caja="pf.medio"]', 'Cheque').catch(() => { }); await ag.waitForTimeout(200); L.log('campos al elegir Cheque:', (await L.inspect(ag)).split('\n').filter(x => /pf\./.test(x)).join(' ; ').slice(0, 400));
  const p0 = L.count('pago'); await ag.locator('[data-a=cajapf]').dblclick(); await ag.waitForTimeout(1200); let t = await T(ag); if (/de nuevo/.test(t)) { await ag.locator('[data-a=cajapf]').click(); await ag.waitForTimeout(900); t += ' || ' + await T(ag); } await L.settle(ag);
  L.log('pagar 2 facturas con CHEQUE SIN DATOS (doble toque) ->', t, '| pagos nuevos:', L.count('pago') - p0, '|', L.sql("select data->>'prov', data->>'monto', data->>'medio', coalesce((data->'cheq')::text,'sin datos de cheque'), data->>'fecha' from docs where data->>'t'='pago' order by seq desc limit " + Math.max(1, L.count('pago') - p0)).replace(/\n/g, ' ; '));
  await ag.evaluate(() => { cajaS().tab = 'usd'; render() }); L.log('¿cómo cuenta en el banco un cheque sin fecha de cobro?', flat(((await L.mainText(ag)).match(/CHEQUES Y E-CHEQ[\s\S]{0,300}/) || ['(no aparece en "cheques que todavía no se cobran")'])[0], 0, 300));
  // Directores (solo ver)
  const dv = await Q.per('Directores (solo ver)'); await L.go(dv, 'caja'); L.log('DIRV pestañas de Caja:', await dv.evaluate(() => [...document.querySelectorAll('[data-a=cajatab]')].map(b => b.innerText).join(' | ')), '| botones que graban:', await dv.evaluate(() => [...document.querySelectorAll('#main [data-a]')].map(b => b.dataset.a).filter(a => /save|egr|ing$|arqueo|transf|pf$|impok|anular/.test(a)).join(',') || 'ninguno'));
  const eid = L.sql("select id from docs where data->>'t'='egr' and data->'anul' is null order by seq desc limit 1"); await dv.evaluate(id => openSheet(shCaja(id)), eid); await dv.waitForTimeout(300); L.log('DIRV abre una salida: ¿puede anular?', await dv.locator('#sheet [data-a=anular]').count(), '| ¿puede subir comprobante?', await dv.locator('#sheet input[type=file]').count());
  await L.close();
})();
