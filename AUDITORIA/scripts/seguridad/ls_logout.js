// Datos en localStorage y service worker: ¿qué queda en un celular compartido después de "Salir"?
const { chromium } = require('playwright');
const B = 'http://localhost:4002';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '21.0.0.1' } });
  const p = await ctx.newPage();
  await p.goto(B + '/login'); await p.fill('input[name=clave]', 'prueba');
  await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]);
  await p.waitForTimeout(3000);
  await p.click('button[data-a="userpick"][data-n="Otra circulante"]'); await p.waitForTimeout(500);
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r; });
  const ls = await p.evaluate(() => Object.keys(localStorage).map(k => k + ' (' + localStorage.getItem(k).length + ' bytes)'));
  console.log('SW registrado:', sw, '| localStorage:', ls.join(', '));
  const sens = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('fqs_cache') || '{}'); return Object.values(c).filter(d => ['sueliq', 'mcobro', 'mcargo', 'egr'].includes(d.t)).map(d => d.t + ':' + (d.persona || d.med || d.aquien) + ':' + (d.monto || d.total)).slice(0, 6); });
  console.log('Usuaria "Otra circulante" (sin permiso de caja ni precios) tiene en su celular:', sens.join(' | '));
  await p.reload(); await p.waitForTimeout(2000);
  // Salir
  await p.goto(B + '/salir'); console.log('después de /salir la URL es', p.url());
  const ls2 = await p.evaluate(() => Object.keys(localStorage));
  console.log('localStorage después de Salir:', ls2.join(', '));
  // sin red: abrir la app
  await ctx.setOffline(true);
  try { await p.goto(B + '/', { timeout: 8000 }); await p.waitForTimeout(2000); } catch (e) { console.log('offline goto:', e.message.slice(0, 80)); }
  const body = await p.evaluate(() => document.body ? document.body.innerText.slice(0, 300) : '').catch(() => '');
  console.log('Sin red, tras Salir, abrir "/" muestra:', body.replace(/\n+/g, ' | ').slice(0, 300));
  await p.click('#userchip').catch(()=>{}); await p.waitForTimeout(400); const btn = await p.$('button[data-a="userpick"][data-n="Juan"]');
  if (btn) { await btn.click(); await p.waitForTimeout(500); const g = await p.$('button[data-a="go"][data-v="caja"]'); if (g) { await g.click(); await p.waitForTimeout(500); } console.log('Eligiendo "Juan" sin red, pestaña Caja:', (await p.evaluate(() => document.querySelector('#main').innerText)).replace(/\n+/g, ' | ').slice(0, 400)); }
  await b.close();
})();
