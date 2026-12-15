// Usuarios y claves personales (Más › Usuarios y permisos), ingreso por rol, apagar la clave común. Solo 127.0.0.1, datos sintéticos.
const L = require('./lib'); const fs = require('fs');
const xff = () => ({ ctx: { extraHTTPHeaders: { 'X-Forwarded-For': '10.9.' + (1 + Math.random() * 250 | 0) + '.' + (1 + Math.random() * 250 | 0) } } });
const PC = () => ({ vp: { width: 1280, height: 900 }, ...xff() });
(async () => {
  const j = await L.open('Juan', PC());
  await L.go(j, 'mas', 'users'); await j.waitForTimeout(600);
  L.log('USERS sin clave de dirección:', (await L.mainText(j)).replace(/\n+/g, ' | ').slice(0, 420));
  await L.go(j, 'mas', 'dir'); await j.waitForTimeout(300);
  await j.fill('#dir-clave', 'mala'); await L.a(j, 'dirlogin', '', { wait: 500 }); L.log('dir clave mala ->', ((await L.mainText(j)).match(/[^\n]*(incorrect|No se pudo|clave)[^\n]*/i) || [''])[0].slice(0, 200));
  await j.fill('#dir-clave', 'dir'); await L.a(j, 'dirlogin', '', { wait: 900 }); L.log('dir clave buena -> pantalla:', (await L.mainText(j)).replace(/\n+/g, ' | ').slice(0, 260));
  await L.go(j, 'mas', 'users'); await L.a(j, 'usrcarga').catch(() => { }); await j.waitForTimeout(700);
  L.log('USERS:', (await L.mainText(j)).replace(/\n+/g, ' | ').slice(0, 1500));
  const claves = {};
  // alta
  const crear = async (n, rol) => { await j.fill('#u-nom', n); if (rol) await j.selectOption('#u-rol', rol); await L.a(j, 'usrop', '[data-acc=crear]', { wait: 600 }); const t = await L.toast(j); L.log(`crear "${n}" ${rol || ''} ->`, t, '| en base:', L.sql(`select count(*) from usuarios where nombre='${n.replace(/'/g, "''").trim()}'`)); };
  if (!process.env.SKIP) { await crear('', 'circ'); await crear('Paula', 'circ'); await crear('paula', 'circ'); await crear('Circulante <b>Prueba</b>', 'circ'); await crear('  Circulante   Prueba 9  ', 'circ2');
  if (!process.env.SKIP) L.log('roles ofrecidos:', await j.locator('#u-rol option').allTextContents());
  // claves: doble toque en "Generar clave"
  var gen = async (n, dbl) => { const b = j.locator(`[data-a=usrop][data-acc=clave][data-n="${n}"]`); if (dbl) await b.dblclick(); else await b.click(); await j.waitForTimeout(900); const s = await L.sheetText(j); const m = s.match(/[A-Z0-9]{5}-[A-Z0-9]{3,6}/i); claves[n] = m && m[0]; L.log('clave', n, dbl ? '(doble toque)' : '', '-> hoja:', s.replace(/\n+/g, ' | ').replace(/[A-Z0-9]{5}-[A-Z0-9]{3,6}/i, '<CLAVE>').slice(0, 230), '| historial nueva-clave:', L.sql(`select count(*) from doc_history where col='usuario' and id='${n}' and op='nueva-clave'`)); await j.evaluate(() => closeSheet()); await j.waitForTimeout(500); };
  for (const n of ['Paula', 'Johana', 'Otra circulante', 'Agustina Piccoli', 'Directores (solo ver)']) await gen(n, false);
  await gen('Juan', true);
  fs.writeFileSync('/tmp/audit2/qa/claves.json', JSON.stringify(claves)); } else Object.assign(claves, JSON.parse(fs.readFileSync('/tmp/audit2/qa/claves.json')));
  // ingreso por rol
  const tabs = async (p) => p.evaluate(() => ({ user: S.user, yo: window.FQ_YO || null, pick: document.querySelectorAll('[data-a=userpick]').length, tabs: [...document.querySelectorAll('nav [data-a=go], #tabs [data-a=go], .tabbar [data-a=go]')].map(b => b.dataset.v + ':' + b.innerText.trim()).join(' | '), cambiar: [...document.querySelectorAll('[data-a=user]')].length }));
  const ps = {};
  for (const n of Object.keys(claves)) {
    const p = await L.open({ usuario: n, clave: claves[n] }, PC()); ps[n] = p; await p.waitForTimeout(400);
    const t = await tabs(p); await L.go(p, 'mas'); const mas = await p.evaluate(() => [...document.querySelectorAll('#main [data-a=go]')].map(b => (b.dataset.v || '') + '/' + (b.dataset.s || '')).join(' '));
    L.log('== ENTRA', n, '->', p.url().replace(L.BASE, ''), JSON.stringify(t), '\n   Más:', mas);
    // ¿puede cambiar de usuario desde la consola de la pantalla? (S.user manipulable)
  }
  // clave mal / usuario en otra caja / clave vieja
  const bad = async (u, c, tag) => { const p = await L.open(null, PC()); await p.goto(L.BASE + '/login'); await p.evaluate(() => { const l = [...document.querySelectorAll('a,button')].find(x => /usuario/i.test(x.textContent) && x.offsetParent); if (l && !document.querySelector('input[name=usuario]')?.offsetParent) l.click(); }); await p.fill('input[name=usuario]', u); await p.fill('input[name=clave]', c); await p.locator('button[type=submit],form button').first().click(); await p.waitForTimeout(600); L.log('LOGIN', tag, '->', p.url().replace(L.BASE, ''), '|', (await p.locator('.err').allTextContents()).join(' ')); await p.context().close(); };
  await bad('Paula', 'AAAAA-AAAAA', 'clave mala'); await bad('paula', claves['Paula'].toLowerCase().replace('-', ' '), 'usuario en minúsculas y clave en minúsculas con espacio'); await bad('Paula ', claves['Johana'], 'clave de otra persona');
  // sesiones abiertas con la clave común ANTES de apagarla
  const viejo = await L.open('Brenda', xff());
  // apagar la clave común
  await L.go(j, 'mas', 'users'); await j.waitForTimeout(600);
  await L.a(j, 'usrop', '[data-acc=clave-comun]', { wait: 500 }); L.log('apagar clave común 1er toque ->', await L.toast(j), '| ajuste:', L.sql("select v from ajustes where k='clave_comun'"));
  await L.a(j, 'usrop', '[data-acc=clave-comun]', { wait: 900 }); L.log('apagar 2do toque ->', await L.toast(j), '| ajuste:', L.sql("select v from ajustes where k='clave_comun'"));
  L.log('Juan (que entró con la clave común) después de apagar:', j.url().replace(L.BASE, ''), '|', (await j.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 260));
  await j.waitForTimeout(6000); L.log('  6 s después:', j.url().replace(L.BASE, ''), (await j.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 200));
  // Brenda con sesión de clave común: intenta guardar una cirugía
  L.log('Brenda (clave común, sesión vieja) url:', viejo.url().replace(L.BASE, ''));
  if (!/login/.test(viejo.url())) { const r = await L.entrega(viejo, 'Dr. Prueba A', 'Paciente Prueba 90', [['guantes semper', 68, 1]]).catch(e => ['ERR ' + e.message.slice(0, 120)]); L.log('  entrega con sesión vieja ->', r, '| url', viejo.url().replace(L.BASE, ''), '| cx en base:', L.count('cx')); }
  const c0 = await L.open(null, xff()); await c0.goto(L.BASE + '/login'); L.log('LOGIN con común apagada, pantalla:', (await c0.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 300));
  if (await c0.locator('input[name=clave]').count()) { await c0.fill('input[name=clave]', 'prueba'); if (await c0.locator('input[name=usuario]').count() && await c0.locator('input[name=usuario]').isVisible()) await c0.fill('input[name=usuario]', ''); await c0.locator('button[type=submit],form button').first().click().catch(() => { }); await c0.waitForTimeout(500); L.log('  clave común apagada ->', c0.url().replace(L.BASE, ''), (await c0.locator('.err').allTextContents()).join(' ')); }
  // sesiones personales siguen
  for (const n of Object.keys(ps)) { await ps[n].reload(); await ps[n].waitForTimeout(900); L.log('tras apagar,', n, 'recarga ->', ps[n].url().replace(L.BASE, ''), await ps[n].evaluate(() => typeof S !== 'undefined' ? S.user : 'sin app')); }
  L.log('historial usuario:', L.sql("select op, count(*) from doc_history where col='usuario' group by 1 order by 1").replace(/\n/g, ' ; '));
  await L.close();
})();
