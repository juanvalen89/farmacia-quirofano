// Modo sin conexión: cola de envío, recarga sin conexión (copia local en IndexedDB + service worker), vuelta del wifi, cierre de la app con pendientes.
const Q = require('./lib2'); const { L, T, flat } = Q;
(async () => {
  const p = await Q.per('Johana', false); const ctx = p.context();
  const bar = async p => p.evaluate(() => { const e = document.querySelector('#syncbar'); return (e && !e.hidden ? '[' + e.className + '] ' + e.textContent : '(franja oculta)') + ' || encabezado: ' + (document.querySelector('#modo')?.textContent || '') }).catch(e => 'sin pantalla: ' + e.message.slice(0, 80));
  await p.waitForTimeout(2500); L.log('service worker activo:', await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active), '| copia local (IndexedDB):', await p.evaluate(async () => (await indexedDB.databases()).map(d => d.name).join(',')));
  const n0 = L.count('cx'), mov0 = await p.evaluate(() => S.mov.length), st0 = await Q.stock(p, 68);
  await ctx.setOffline(true); await p.waitForTimeout(600);
  const r1 = await Q.cxDir(p, { fecha: '2026-12-12', cir: 'Dr. Prueba A', pac: 'Paciente Offline 1', prods: [[68, 2]] }).catch(e => ({ t: 'ERR ' + e.message.slice(0, 100) }));
  L.log('SIN CONEXIÓN · cirugía 1 ->', r1.t, '| franja:', await bar(p), '| en base:', L.count('cx') - n0, '| stock en pantalla:', st0, '->', await Q.stock(p, 68));
  // un ingreso y un faltante también sin conexión
  await p.evaluate(() => { S.cx = nuevoCx(); saveCx(); }); await L.go(p, 'cx'); await L.a(p, 'cxdir'); await L.fill(p, '#cx-fecha', '2026-12-12'); await L.fill(p, '#cx-cir', 'Dr. Prueba A'); await L.fill(p, '#cx-pac', 'Paciente Offline 2'); await p.evaluate(() => { cxAdd(68, 1); render(); });
  await p.locator('[data-a=cxsave]:not([data-rep])').dblclick(); await p.waitForTimeout(600); L.log('SIN CONEXIÓN · cirugía 2 (doble toque) ->', await T(p), '| franja:', await bar(p));
  // recargar sin conexión
  await p.reload({ waitUntil: 'domcontentloaded' }).catch(e => L.log('recarga sin conexión falló:', e.message.slice(0, 100))); await p.waitForTimeout(2500);
  const st = await p.evaluate(() => typeof S === 'undefined' ? null : ({ user: S.user, mov: S.mov.length, off: S.mov.filter(m => /Offline/.test(m.pac || '')).length, vista: document.querySelector('#main')?.innerText.slice(0, 160) })).catch(e => 'ERR ' + e.message.slice(0, 100));
  L.log('RECARGA SIN CONEXIÓN -> app:', JSON.stringify(st), '| registros antes:', mov0, '| franja:', await bar(p));
  if (st && st.user !== undefined) { await L.go(p, 'stock'); L.log('  stock de guantes sin conexión tras recargar:', await Q.stock(p, 68), '(antes de las 2 cirugías:', st0, ')'); }
  // cerrar la pestaña con pendientes y volver con wifi
  await p.close({ runBeforeUnload: false }); await ctx.setOffline(false);
  const p2 = await ctx.newPage(); p2.on('dialog', d => d.accept()); await p2.goto(L.BASE + '/'); await p2.waitForFunction(() => typeof S !== 'undefined' && S.synced, null, { timeout: 15000 }).catch(() => L.log('no sincronizó')); await p2.waitForTimeout(3000);
  L.log('VUELVE EL WIFI (app reabierta) -> franja:', await bar(p2), '| cirugías nuevas en base:', L.count('cx') - n0, '|', L.sql("select data->>'pac', data->>'por', data->>'fecha', (data->'items')::text from docs where data->>'pac' like 'Paciente Offline%' order by seq").replace(/\n/g, ' ; '));
  L.log('  historial de esas cirugías (¿una sola escritura cada una?):', L.sql("select id, count(*) from doc_history where id in (select id from docs where data->>'pac' like 'Paciente Offline%') group by 1").replace(/\n/g, ' ; '));
  // conflicto sin conexión: Johana anota sin wifi una baja mayor; mientras, otra persona anula la cirugía 1; al volver, ¿qué pasa con una edición sin conexión sobre algo que cambió?
  const pa = await Q.per('Paula', false); const idc = L.sql("select id from docs where data->>'pac'='Paciente Offline 1'");
  await ctx.setOffline(true); await p2.waitForTimeout(400);
  await p2.evaluate(id => openSheet(shMov(id)), idc); await p2.waitForTimeout(300); const puede = await p2.locator('#sheet #an-mot').count();
  if (puede) { await p2.fill('#an-mot', 'Prueba QA: anulada sin conexión'); await L.a(p2, 'anular'); L.log('Johana anula SIN CONEXIÓN su cirugía ->', await T(p2), '| franja:', (await bar(p2)).slice(0, 120)); }
  await pa.waitForTimeout(5500); await pa.evaluate(id => openSheet(shMov(id)), idc); await pa.waitForTimeout(300); await pa.fill('#an-mot', 'Prueba QA: anulada por Paula con conexión'); await L.a(pa, 'anular'); L.log('Paula la anula CON conexión ->', await T(pa)); await L.settle(pa);
  await ctx.setOffline(false); await p2.evaluate(() => window.dispatchEvent(new Event('online'))); await p2.waitForTimeout(4000);
  L.log('vuelve el wifi de Johana -> franja:', (await bar(p2)).slice(0, 260), '| en base, anulada por:', L.sql(`select data->'anul'->>'por', data->'anul'->>'motivo' from docs where id='${idc}'`), '| stock 68 Johana/Paula:', await Q.stock(p2, 68), await Q.stock(pa, 68));
  // sesión vencida estando sin conexión: se cierran las sesiones de Johana mientras tiene pendientes
  await ctx.setOffline(true); await p2.waitForTimeout(300);
  const r3 = await Q.cxDir(p2, { fecha: '2026-12-12', cir: 'Dr. Prueba A', pac: 'Paciente Offline 3', prods: [[68, 1]] }).catch(e => ({ t: 'ERR ' + e.message.slice(0, 100) })); L.log('SIN CONEXIÓN · cirugía 3 ->', r3.t);
  L.sql("delete from sesiones where nombre='Johana'");   // equivale a "Cerrar sesiones" o "Clave nueva" desde Usuarios y permisos
  await ctx.setOffline(false); await p2.evaluate(() => window.dispatchEvent(new Event('online'))); await p2.waitForTimeout(4000);
  L.log('vuelve el wifi con la sesión cerrada por Dirección -> url:', p2.url().replace(L.BASE, ''), '| en base Offline 3:', L.sql("select count(*) from docs where data->>'pac'='Paciente Offline 3'"));
  // vuelve a entrar en el mismo celular: ¿se envía lo pendiente?
  if (/login/.test(p2.url())) { const k = JSON.parse(require('fs').readFileSync('/tmp/audit2/qa/claves.json')).Johana; await p2.fill('input[name=usuario]', 'Johana'); await p2.fill('input[name=clave]', k); await Promise.all([p2.waitForNavigation(), p2.locator('button[type=submit],form button').first().click()]); await p2.waitForFunction(() => typeof S !== 'undefined' && S.synced, null, { timeout: 15000 }).catch(() => { }); await p2.waitForTimeout(3500);
    L.log('  vuelve a entrar -> franja:', (await bar(p2)).slice(0, 200), '| en base Offline 3:', L.sql("select count(*) from docs where data->>'pac'='Paciente Offline 3'")); }
  // lo mismo pero entra OTRA persona en ese celular con pendientes de Johana
  await L.close();
})();
