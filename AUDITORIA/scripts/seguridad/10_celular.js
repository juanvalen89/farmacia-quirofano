// SEC2: qué queda en el celular (IndexedDB, localStorage, service worker) al cerrar sesión y al cambiar de usuario,
// qué pasa con un registro pendiente cuando entra otra persona, y si un archivo "PDF"/"PNG" con HTML adentro ejecuta código.
// Requiere 01, 02, 04 y 11 corridos (clave común apagada, /tmp/a2sec_users.json). Usa http://localhost:4102.
const { chromium } = require('playwright');
const fs = require('fs');
const B = 'http://localhost:4102';
const { U } = JSON.parse(fs.readFileSync('/tmp/a2sec_users.json'));
const idb = p => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('fq_datos'); r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) return ok({ vacio: true }); const tx = d.transaction('kv'), st = tx.objectStore('kv'); const out = {}; const q = st.openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out[c.key] = c.value; c.continue(); } else { const cache = out.fqs_cache || {}; const t = {}; for (const k in cache) { const x = cache[k].t || '(kits)'; t[x] = (t[x] || 0) + 1; } ok({ claves: Object.keys(out), pv: out.fqs_pv, seq: out.fqs_seq, registros: Object.keys(cache).length, sensibles: ['sueliq', 'egr', 'mcobro', 'mcargo', 'fac'].map(x => x + ':' + (t[x] || 0)).join(' '), pacientes: Object.values(cache).filter(x => x.t === 'cx' && x.pac).length }); } }; }; r.onerror = () => ok({ error: 1 }); }));
const nav = async (p, u) => { for (let i = 0; i < 4; i++) { try { await p.goto(B + u, { timeout: 8000 }); return true; } catch (e) { await p.waitForTimeout(700); } } return false; };
const entrar = async (p, u) => { await nav(p, '/login'); await p.fill('input[name=usuario]', u.nombre); await p.fill('input[name=clave]', u.clave); await Promise.all([p.waitForNavigation().catch(() => { }), p.press('input[name=clave]', 'Enter')]); };
const cookies = async ctx => (await ctx.cookies()).map(c => c.name).join(',') || '(ninguna)';
const plata = p => p.evaluate(async () => { const db = await window.claude.use('db'); return new Promise(ok => db.collection('mov').onSnapshot(s => ok(s.docs.map(d => d.data()).filter(x => ['sueliq', 'egr', 'mcobro', 'fac'].includes(x.t)).map(x => x.t + ':' + (x.monto || x.total)).slice(0, 5).join(' ')))); }).catch(e => 'error ' + e.message.slice(0, 60));
const pendTxt = p => p.evaluate(() => (JSON.parse(localStorage.getItem('fqs_pend') || '[]')).map(o => o.id + ' (por ' + o.data.por + ')').join(',') || '(vacía)');
const rechTxt = p => p.evaluate(() => (JSON.parse(localStorage.getItem('fqs_rech') || '[]')).map(o => JSON.stringify(o).slice(0, 160)).join(' ; ') || '(vacío)');
const { Pool } = require('/home/user/farmacia-quirofano/node_modules/pg'); const pool = new Pool({ connectionString: 'postgres://postgres@127.0.0.1:5433/a2_sec', max: 1 });
const enBase = async id => { const r = await pool.query("SELECT d.data->>'por' por, (SELECT string_agg(h.op||' por usuario '||coalesce(h.usuario,'?'), ' ; ') FROM doc_history h WHERE h.id=$1) hist FROM docs d WHERE d.id=$1", [id]); const h = await pool.query("SELECT col, op, usuario FROM doc_history WHERE id=$1", [id]); return r.rows.length ? 'GUARDADO con por=' + r.rows[0].por + ' | historial: ' + r.rows[0].hist : 'NO está en docs | historial: ' + (h.rows.map(x => x.col + '/' + x.op + ' por ' + x.usuario).join(' ; ') || '(nada)'); };
const RUN = Date.now().toString(36), P1 = "pend-adm-1-" + RUN, P2 = "pend-adm-2-" + RUN;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '21.0.0.9' } });
  const p = await ctx.newPage(); let avisos = 0; p.on('dialog', d => { if (d.type() === 'beforeunload') { avisos++; d.accept().catch(() => { }); } else d.dismiss().catch(() => { }); }); // el navegador pregunta "¿salir del sitio?" si hay pendientes: se acepta (la persona sale igual)
  // 1) Administración entra
  await entrar(p, U.adm); await p.waitForTimeout(3500);
  console.log('1) Entra', U.adm.nombre, '(adm). SW registrado:', await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())));
  console.log('   IndexedDB:', JSON.stringify(await idb(p)));
  console.log('   localStorage:', await p.evaluate(() => Object.keys(localStorage).join(',')), '| cookies visibles para JavaScript:', JSON.stringify(await p.evaluate(() => document.cookie)));
  await p.reload().catch(() => { }); await p.waitForTimeout(2500); // para que el service worker guarde la pantalla
  // 2) Un registro que no llega a enviarse (se corta /api/write: simula wifi caído o servidor que no contesta) y después "Salir"
  await ctx.route('**/api/write', r => r.abort());
  await p.evaluate(async P1 => { const db = await window.claude.use('db'); db.collection('mov').doc(P1).set({ t: 'egr', fecha: '2026-12-12', monto: 123456, concepto: 'Pendiente de Administracion', cat: 'Otros', medio: 'Efectivo', por: 'Prueba adm', ts: new Date().toISOString() }); }, P1);
  await p.waitForTimeout(800);
  console.log('2) adm carga un egreso que no llega a enviarse. Cola pendiente en el celular:', await pendTxt(p));
  const ok = await nav(p, '/salir'); await p.waitForTimeout(800);
  console.log('3) "Salir" (' + (ok ? 'hecho' : 'FALLÓ') + '; avisos del navegador por pendientes sin enviar: ' + avisos + '): URL', p.url(), '| cookies:', await cookies(ctx));
  console.log('   IndexedDB sigue teniendo:', JSON.stringify(await idb(p)));
  console.log('   localStorage sigue teniendo:', await p.evaluate(() => Object.keys(localStorage).map(k => k + '(' + localStorage.getItem(k).length + ' car.)').join(',')), '| cola:', await pendTxt(p));
  console.log('   caché del service worker:', await p.evaluate(async () => { const out = []; for (const k of await caches.keys()) { const c = await caches.open(k); out.push(k.slice(0, 10) + '…: ' + (await c.keys()).map(r => new URL(r.url).pathname).join(' ')); } return out.join(' | ') || '(vacía)'; }));
  // 4) Sin red y sin sesión, abrir la app
  await ctx.setOffline(true);
  let vis = ''; if (await nav(p, '/')) { await p.waitForTimeout(2500); vis = await p.evaluate(() => document.body.innerText.slice(0, 300)); } else vis = 'no abre';
  console.log('4) Sin sesión y sin red, abrir "/" muestra:', vis.replace(/\n+/g, ' | ').slice(0, 220));
  console.log('   la pantalla guardada trae el usuario:', await p.evaluate(() => window.FQ_YO ? JSON.stringify(window.FQ_YO) : 'sin FQ_YO').catch(() => '?'));
  console.log('   datos de plata disponibles en esa pantalla (sin sesión):', await plata(p));
  const caja = await p.evaluate(() => { const g = document.querySelector('button[data-a="go"][data-v="caja"]'); if (!g) return 'sin pestaña Caja'; g.click(); return new Promise(ok => setTimeout(() => { const m = [...document.querySelectorAll('[data-a]')].find(e => /Sueldos/.test(e.innerText)); if (m) m.click(); setTimeout(() => ok(document.querySelector('#main').innerText.replace(/\n+/g, ' | ').slice(0, 420)), 700); }, 600)); }).catch(e => 'error ' + e.message.slice(0, 80));
  console.log('   Caja › Sueldos, sin sesión y sin red:', caja);
  await p.screenshot({ path: __dirname + '/../../evidencias/seguridad/10_sin_sesion_sin_red.png', clip: { x: 0, y: 0, width: 760, height: 480 } }).catch(() => { });
  await ctx.setOffline(false);
  // 5) Entra una circulante en el mismo celular (cada lectura del servidor tarda 4 s: wifi lento)
  await nav(p, '/login');
  await ctx.route('**/api/docs**', async r => { await new Promise(x => setTimeout(x, 4000)); r.continue().catch(() => { }); });
  await entrar(p, U.circ2); await p.waitForTimeout(1500);
  console.log('5) Entra', U.circ2.nombre, '(circ2) en el mismo celular. Cookies:', await cookies(ctx), '| antes de la primera lectura, IndexedDB:', JSON.stringify(await idb(p)));
  console.log('   datos de plata que la app de la circulante tiene en ese momento:', await plata(p));
  await p.waitForTimeout(9000);
  console.log('   después de sincronizar, IndexedDB:', JSON.stringify(await idb(p)), '| plata en la app:', (await plata(p)) || '(ninguna)');
  // 6) El pendiente de Administración sale con la sesión de la circulante
  await ctx.unroute('**/api/write'); await p.waitForTimeout(9000);
  console.log('6) Se restablece el envío. Cola pendiente:', await pendTxt(p), '| apartados por rechazo:', await rechTxt(p));
  console.log('   el egreso de adm en el servidor:', await enBase(P1));
  await ctx.unroute('**/api/docs**');
  // 7) Lo mismo, pero quien entra después es Dirección
  await nav(p, '/salir'); await entrar(p, U.adm); await p.waitForTimeout(3000);
  await ctx.route('**/api/write', r => r.abort());
  await p.evaluate(async P2 => { const db = await window.claude.use('db'); db.collection('mov').doc(P2).set({ t: 'egr', fecha: '2026-12-12', monto: 654321, concepto: 'Pendiente 2', cat: 'Otros', medio: 'Efectivo', por: 'Prueba adm', ts: new Date().toISOString() }); }, P2);
  await p.waitForTimeout(800); await nav(p, '/salir'); await entrar(p, U.dir); await p.waitForTimeout(1500); await ctx.unroute('**/api/write'); await p.waitForTimeout(9000);
  console.log('7) adm deja otro pendiente, sale, y entra', U.dir.nombre, '(dir). Cola:', await pendTxt(p), '| en el servidor:', await enBase(P2));
  await ctx.close();
  // 8) "PDF" con HTML adentro y "PNG" con HTML adentro: ¿se ejecuta?
  const c2 = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '21.0.0.10' } }); const p2 = await c2.newPage();
  await entrar(p2, U.dir); await p2.waitForTimeout(1500);
  for (const [n, f] of [['PDF', '/tmp/a2sec_pdfhtml.id'], ['PNG', '/tmp/a2sec_pnghtml.id']]) {
    if (!fs.existsSync(f)) continue; const id = fs.readFileSync(f, 'utf8'); let t = '';
    try { await p2.goto(B + '/_blob/' + id, { timeout: 6000 }); await p2.waitForTimeout(1500); t = 'título de la página = ' + JSON.stringify(await p2.title()); } catch (e) { t = '(no navega: ' + e.message.split('\n')[0].slice(0, 70) + ')'; }
    await nav(p2, '/'); await p2.waitForTimeout(800);
    const fr = await p2.evaluate(id => new Promise(ok => { const i = document.createElement('iframe'); i.src = '/_blob/' + id; i.onload = () => setTimeout(() => { let x; try { x = i.contentDocument ? i.contentDocument.title : '(sin acceso al documento)'; } catch (e) { x = '(bloqueado: ' + e.name + ')'; } ok(x); }, 1200); document.body.appendChild(i); setTimeout(() => ok('(no cargó)'), 5000); }), id);
    console.log('8) Archivo HTML declarado como ' + n + ', abierto por Dirección: ' + t + ' | dentro de un marco de la app: ' + JSON.stringify(fr) + '  (si dijera EJECUTADO o ROBADO, el código corrió)');
  }
  await b.close(); await pool.end();
})().catch(e => { console.error(e); process.exit(1); });
