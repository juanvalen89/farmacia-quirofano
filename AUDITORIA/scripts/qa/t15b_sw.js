// Recarga sin conexión: ¿abre la app con la copia local? (service worker + IndexedDB)
const Q = require('./lib2'); const { L, flat } = Q;
(async () => {
  const p = await Q.per('Johana', false); const ctx = p.context();
  for (const ms of [1000, 4000, 8000]) { await p.waitForTimeout(ms); L.log('a los', ms, 'ms más: registros de SW:', await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistrations(); return r.map(x => (x.active ? 'activo' : x.installing ? 'instalando' : x.waiting ? 'esperando' : '?') + ' ' + x.scope).join(',') || 'ninguno' }), '| controla la página:', await p.evaluate(() => !!navigator.serviceWorker.controller)); }
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.synced); await p.waitForTimeout(1500); L.log('tras una recarga con conexión, controla la página:', await p.evaluate(() => !!navigator.serviceWorker.controller));
  const mov0 = await p.evaluate(() => S.mov.length);
  await ctx.setOffline(true);
  await p.reload({ waitUntil: 'domcontentloaded' }).catch(e => L.log('recarga sin conexión falló:', e.message.split('\n')[0])); await p.waitForTimeout(3500);
  L.log('RECARGA SIN CONEXIÓN ->', JSON.stringify(await p.evaluate(() => typeof S === 'undefined' ? 'no cargó la app' : ({ user: S.user, registros: S.mov.length, pantalla: document.querySelector('#main')?.innerText.slice(0, 200).replace(/\n+/g, ' | '), franja: document.querySelector('#syncbar')?.textContent })).catch(e => 'ERR ' + e.message.slice(0, 100))), '| registros con conexión:', mov0);
  if (await p.evaluate(() => typeof S !== 'undefined').catch(() => false)) { const r = await Q.cxDir(p, { fecha: '2026-12-12', cir: 'Dr. Prueba A', pac: 'Paciente Offline 4', prods: [[68, 1]] }).catch(e => ({ t: 'ERR ' + e.message.slice(0, 100) })); L.log('  cargar una cirugía tras recargar sin conexión ->', r.t);
    await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => { }); await p.waitForTimeout(3000); L.log('  segunda recarga sin conexión: ¿sigue la cirugía pendiente en pantalla?', await p.evaluate(() => S.mov.some(m => m.pac === 'Paciente Offline 4')).catch(e => 'no cargó'), '| franja:', await p.evaluate(() => document.querySelector('#syncbar')?.textContent).catch(() => ''));
    await ctx.setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event('online'))).catch(() => { }); await p.waitForTimeout(5000); L.log('  vuelve el wifi -> en base:', L.sql("select count(*) from docs where data->>'pac'='Paciente Offline 4'")); }
  await L.close();
})();
