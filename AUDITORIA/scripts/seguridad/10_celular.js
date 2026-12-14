// SEC2: qué queda en el celular (IndexedDB, localStorage, service worker) al cerrar sesión y al cambiar de usuario,
// y si un archivo "PDF" con HTML adentro ejecuta código. Requiere 02_roles.js (clave común apagada). Usa http://localhost:4102.
const { chromium } = require('playwright');
const fs = require('fs');
const B = 'http://localhost:4102';
const { U } = JSON.parse(fs.readFileSync('/tmp/a2sec_users.json'));
const idb = p => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('fq_datos'); r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) return ok({ vacio: true }); const tx = d.transaction('kv'), st = tx.objectStore('kv'); const out = {}; const q = st.openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out[c.key] = c.value; c.continue(); } else { const cache = out.fqs_cache || {}; const t = {}; for (const k in cache) { const x = cache[k].t || '(kits)'; t[x] = (t[x] || 0) + 1; } ok({ claves: Object.keys(out), pv: out.fqs_pv, seq: out.fqs_seq, registros: Object.keys(cache).length, sensibles: ['sueliq', 'egr', 'mcobro', 'mcargo', 'fac'].map(x => x + ':' + (t[x] || 0)).join(' '), pacientes: Object.values(cache).filter(x => x.t === 'cx' && x.pac).length }); } }; }; r.onerror = () => ok({ error: 1 }); }));
const entrar = async (p, u) => { await p.goto(B + '/login'); await p.fill('input[name=usuario]', u.nombre); await p.fill('input[name=clave]', u.clave); await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]); await p.waitForTimeout(3500); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '21.0.0.9' } });
  const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => { }));
  // 1) Administración entra
  await entrar(p, U.adm);
  console.log('1) Entra', U.adm.nombre, '(adm). URL:', p.url(), '| SW registrado:', await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())));
  console.log('   IndexedDB:', JSON.stringify(await idb(p)));
  console.log('   localStorage:', await p.evaluate(() => Object.keys(localStorage).join(',')), '| cookies visibles para JS:', JSON.stringify(await p.evaluate(() => document.cookie)));
  await p.reload(); await p.waitForTimeout(2500); // para que el service worker guarde la pantalla
  // 2) Deja un registro pendiente sin conexión
  await ctx.setOffline(true);
  await p.evaluate(async () => { const db = await window.claude.use('db'); db.collection('mov').doc('pend-adm-1').set({ t: 'egr', fecha: '2026-12-12', monto: 123456, concepto: 'Pendiente de Administracion', por: 'Prueba adm', ts: new Date().toISOString() }); });
  await p.waitForTimeout(500);
  console.log('2) Sin conexión, adm carga un egreso. Cola pendiente en localStorage:', await p.evaluate(() => (JSON.parse(localStorage.getItem('fqs_pend') || '[]')).map(o => o.id + ' por ' + o.data.por).join(',')));
  await ctx.setOffline(false);
  // 3) Salir (se bloquea /api/write un instante para que el pendiente no salga antes: simula que salió sin wifi)
  await ctx.route('**/api/write', r => r.abort()); 
  await p.goto(B + '/salir').catch(() => { }); await p.waitForTimeout(800);
  console.log('3) Después de "Salir": URL', p.url(), '| cookies:', (await ctx.cookies()).map(c => c.name).join(',') || '(ninguna)');
  console.log('   IndexedDB sigue teniendo:', JSON.stringify(await idb(p)));
  console.log('   localStorage sigue teniendo:', await p.evaluate(() => Object.keys(localStorage).map(k => k + '(' + localStorage.getItem(k).length + ')').join(',')));
  // 4) Sin red, abrir la app: ¿qué se ve?
  await ctx.setOffline(true);
  let vis = '';
  try { await p.goto(B + '/', { timeout: 8000 }); await p.waitForTimeout(2500); vis = await p.evaluate(() => document.body.innerText.slice(0, 400)); } catch (e) { vis = 'no abre: ' + e.message.slice(0, 80); }
  console.log('4) Sin red y sin sesión, abrir "/" muestra:', vis.replace(/\n+/g, ' | ').slice(0, 330));
  const yo = await p.evaluate(() => window.FQ_YO ? JSON.stringify(window.FQ_YO) : 'sin FQ_YO').catch(() => '?');
  console.log('   la pantalla guardada por el service worker trae el usuario:', yo);
  const caja = await p.evaluate(() => { const g = document.querySelector('button[data-a="go"][data-v="caja"]'); if (!g) return 'sin pestaña Caja'; g.click(); return new Promise(ok => setTimeout(() => ok(document.querySelector('#main').innerText.replace(/\n+/g, ' | ').slice(0, 400)), 700)); }).catch(e => 'error ' + e.message.slice(0, 60));
  console.log('   pestaña Caja sin red y sin sesión:', caja);
  await p.screenshot({ path: __dirname + '/../../evidencias/seguridad/10_sin_sesion_sin_red.png', clip: { x: 0, y: 0, width: 800, height: 520 } }).catch(() => { });
  await ctx.setOffline(false); await ctx.unroute('**/api/write');
  // 5) Entra otra persona (circulante) en el mismo celular
  let primero = null;
  await ctx.route('**/api/docs**', async r => { if (!primero) { primero = 1; await new Promise(x => setTimeout(x, 2500)); } r.continue(); }); // demora la primera lectura: wifi lento
  await p.goto(B + '/login'); await p.fill('input[name=usuario]', U.circ2.nombre); await p.fill('input[name=clave]', U.circ2.clave);
  await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]); await p.waitForTimeout(1200);
  console.log('5) Entra', U.circ2.nombre, '(circ2) en el mismo celular. Antes de la primera lectura del servidor, IndexedDB:', JSON.stringify(await idb(p)));
  const mem = await p.evaluate(async () => { const db = await window.claude.use('db'); return new Promise(ok => db.collection('mov').onSnapshot(s => ok(s.docs.map(d => d.data()).filter(x => ['sueliq', 'egr', 'mcobro', 'fac'].includes(x.t)).map(x => x.t + ':' + (x.monto || x.total)).slice(0, 5).join(' ')))); });
  console.log('   datos de plata que la app de la circulante tiene en memoria en ese momento:', mem || '(ninguno)');
  await p.waitForTimeout(6000);
  console.log('   después de sincronizar, IndexedDB:', JSON.stringify(await idb(p)));
  // 6) El pendiente de Administración se envía con la sesión de la circulante
  await p.waitForTimeout(3000);
  console.log('6) Cola pendiente ahora:', await p.evaluate(() => localStorage.getItem('fqs_pend')), '| rechazados:', await p.evaluate(() => (JSON.parse(localStorage.getItem('fqs_rech') || '[]')).map(o => o.id + ' status ' + o.status).join(',')));
  await ctx.unroute('**/api/docs**');
  // 7) Lo mismo pero entra Dirección: el pendiente de adm queda firmado por Dirección
  await p.goto(B + '/salir'); 
  await entrar(p, U.adm); await ctx.setOffline(true);
  await p.evaluate(async () => { const db = await window.claude.use('db'); db.collection('mov').doc('pend-adm-2').set({ t: 'egr', fecha: '2026-12-12', monto: 654321, concepto: 'Pendiente 2', por: 'Prueba adm', ts: new Date().toISOString() }); });
  await p.waitForTimeout(300); await ctx.clearCookies(); await ctx.setOffline(false);
  await entrar(p, U.dir); await p.waitForTimeout(4000);
  await ctx.close();
  // 8) "PDF" con HTML adentro y "PNG" con HTML adentro: ¿se ejecuta?
  const c2 = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '21.0.0.10' } }); const p2 = await c2.newPage();
  await entrar(p2, U.dir);
  for (const [n, f] of [['PDF', '/tmp/a2sec_pdfhtml.id'], ['PNG', '/tmp/a2sec_pnghtml.id']]) { if (!fs.existsSync(f)) continue; const id = fs.readFileSync(f, 'utf8'); let t = ''; try { await p2.goto(B + '/_blob/' + id, { timeout: 6000 }); await p2.waitForTimeout(1200); t = await p2.title(); } catch (e) { t = '(no navega: ' + e.message.slice(0, 50) + ')'; } console.log('8) abrir archivo', n, 'con HTML adentro -> título de la página:', JSON.stringify(t), t.includes('XSS') ? '*** SE EJECUTÓ ***' : '(no se ejecutó)'); }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
