// T07b: el portal del médico (/medico) contra la cuenta que ve Administración (misma base que T07, correr después de t07_medicos.js).
const { open, cookie, BASE } = require('./h'); const { chromium } = require('playwright');
(async () => { const { browser, page } = await open();
  const adm = await page.evaluate(() => { const l = ctaLineas('Dr. Prueba B'); return { saldo: Math.round(l[l.length - 1].s * 100) / 100, renglones: l.length } });
  const ck = await cookie(); const d = await fetch(BASE + '/api/dir/login', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ck }, body: JSON.stringify({ clave: 'dir' }) });
  const ckd = ck + '; ' + (d.headers.getSetCookie().find(x => x.startsWith('fqd=')) || '').split(';')[0];
  const cod = await (await fetch(BASE + '/api/dir/medico', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ckd }, body: JSON.stringify({ nombre: 'Dr. Prueba B' }) })).json();
  const b2 = await chromium.launch(), pg = await (await b2.newContext({ timezoneId: 'America/Argentina/Buenos_Aires' })).newPage(); await pg.goto(BASE + '/medico'); await pg.fill('input[name=codigo]', cod.codigo || ''); await Promise.all([pg.waitForNavigation(), pg.press('input[name=codigo]', 'Enter')]); await pg.waitForTimeout(3500);
  const portal = await pg.evaluate(() => { const n = MED.nombre, l = ctaLineas(n); return { med: n, saldo: l.length ? Math.round(l[l.length - 1].s * 100) / 100 : null, renglones: l.length, tipos: [...new Set(S.mov.map(m => m.t))], veCierres: S.mov.some(m => m.t === 'cierre') } });
  console.log(JSON.stringify({ administracion: adm, portal, coincide: adm.saldo === portal.saldo }));
  await b2.close(); await browser.close(); })();
