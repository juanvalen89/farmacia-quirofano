// Apagar la clave del equipo cuando NADIE tiene clave personal todavía (ni Juan). Base aparte: a2_qa_lock.
process.env.QA_DB = 'a2_qa_lock';
const L = require('./lib'); const xff = () => ({ ctx: { extraHTTPHeaders: { 'X-Forwarded-For': '10.7.' + (1 + Math.random() * 250 | 0) + '.9' } }, vp: { width: 1280, height: 900 } });
(async () => {
  const j = await L.open('Juan', xff());
  await L.go(j, 'mas', 'dir'); await j.waitForTimeout(300); await j.fill('#dir-clave', 'dir'); await L.a(j, 'dirlogin', '', { wait: 900 });
  await L.go(j, 'mas', 'users'); await j.waitForTimeout(900); if (await j.locator('[data-a=usrcarga]').count()) { await L.a(j, 'usrcarga'); await j.waitForTimeout(700); }
  L.log('usuarios con clave personal:', L.sql("select count(*) from usuarios where clave_hash is not null"), '| texto:', ((await L.mainText(j)).match(/Faltan claves[^|\n]*/) || [''])[0]);
  await L.a(j, 'usrop', '[data-acc=clave-comun]', { wait: 500 }); L.log('apagar, 1er toque ->', await L.toast(j));
  await L.a(j, 'usrop', '[data-acc=clave-comun]', { wait: 1200 }); L.log('apagar, 2do toque ->', (await L.toast(j)) || '(sin aviso)', '| clave_comun =', L.sql("select v from ajustes where k='clave_comun'"));
  await j.waitForTimeout(6500); L.log('Juan queda en:', j.url().replace(L.BASE, ''), '|', (await j.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 200));
  for (const [u, c] of [['', 'prueba'], ['Juan', 'prueba'], ['Juan', 'dir'], ['Juan', '']]) { const p = await L.open(null, xff()); await p.goto(L.BASE + '/login'); if (u) await p.fill('input[name=usuario]', u).catch(() => { }); await p.evaluate(() => document.querySelectorAll('input[required]').forEach(i => i.required = false)); await p.fill('input[name=clave]', c).catch(() => { }); await p.locator('button[type=submit],form button').first().click(); await p.waitForTimeout(600); L.log(`intento de entrar usuario="${u}" clave="${c ? (c === 'prueba' ? '<clave del equipo>' : c === 'dir' ? '<clave de Dirección>' : c) : ''}" ->`, p.url().replace(L.BASE, ''), '|', (await p.locator('.err').allTextContents()).join(' ')); await p.context().close(); }
  L.log('¿hay alguna sesión o usuario que pueda volver a encenderla desde la app?', 'sesiones:', L.sql("select count(*) from sesiones"), '| usuarios con clave:', L.sql("select count(*) from usuarios where clave_hash is not null"));
  await L.close();
})();
