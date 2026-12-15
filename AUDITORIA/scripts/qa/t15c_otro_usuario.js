// Celular compartido: Johana deja registros sin enviar (sin conexión), se le cierra la sesión y en ese mismo celular entra Otra circulante.
const Q = require('./lib2'); const { L, T } = Q; const fs = require('fs');
(async () => {
  const p = await Q.per('Johana', false); const ctx = p.context(); await p.waitForTimeout(1500);
  await ctx.setOffline(true); await p.waitForTimeout(300);
  const r = await Q.cxDir(p, { fecha: '2026-12-12', cir: 'Dr. Prueba A', pac: 'Paciente Offline 5', prods: [[68, 1]] }).catch(e => ({ t: 'ERR' })); L.log('Johana sin conexión, cirugía ->', r.t);
  await p.evaluate(() => addDoc('mov', { t: 'ing', prod: 68, cant: 7, fecha: '2026-12-12', lote: 'LOFF5', prov: 'Atramat' })); await p.waitForTimeout(300);   // equivale a un ingreso cargado por pantalla
  L.sql("delete from sesiones where nombre='Johana'"); await ctx.setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(4000);
  L.log('vuelve el wifi, sesión cerrada -> url', p.url().replace(L.BASE, ''));
  const k = JSON.parse(fs.readFileSync('/tmp/audit2/qa/claves.json'))['Otra circulante']; await p.fill('input[name=usuario]', 'Otra circulante'); await p.fill('input[name=clave]', k); await Promise.all([p.waitForNavigation(), p.locator('button[type=submit],form button').first().click()]); await p.waitForFunction(() => typeof S !== 'undefined' && S.synced, null, { timeout: 15000 }).catch(() => { }); await p.waitForTimeout(4000);
  L.log('entra Otra circulante en ese celular -> franja:', await p.evaluate(() => document.querySelector('#syncbar')?.textContent || '(oculta)'));
  L.log('en base:', L.sql("select data->>'t', data->>'pac', data->>'por', data->>'lote' from docs where data->>'pac'='Paciente Offline 5' or data->>'lote'='LOFF5'").replace(/\n/g, ' ; ') || '(nada)');
  L.log('historial:', L.sql("select op, usuario, left(body::text,80) from doc_history where body::text like '%Offline 5%' or body::text like '%LOFF5%' order by at").replace(/\n/g, ' ; '));
  await L.close();
})();
