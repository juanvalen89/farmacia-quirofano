// Comprueba que los payloads se MUESTRAN como texto (escapados) en vistas del equipo y en el portal del médico A.
const { chromium } = require('playwright');
const B = 'http://localhost:4002';
(async () => {
  const b = await chromium.launch();
  // equipo: Juan
  let ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '20.0.0.1' } });
  await ctx.addInitScript(() => { window.__hits = new Set(); window.__x = t => window.__hits.add(t); });
  let p = await ctx.newPage();
  await p.goto(B + '/login'); await p.fill('input[name=clave]', 'prueba');
  await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]);
  await p.waitForTimeout(2000); await p.click('button[data-a="userpick"][data-n="Juan"]'); await p.waitForTimeout(500);
  const vistos = new Set();
  for (const t of ["inicio", "cx", "stock", "pedidos", "caja", "mas"]) {
    const g = await p.$(`button[data-a="go"][data-v="${t}"]`); if (!g) continue; await g.click(); await p.waitForTimeout(300);
    const txt = await p.evaluate(() => document.body.innerText);
    for (const m of txt.matchAll(/onerror=__x\("([\w.]+)"\)/g)) vistos.add(m[1]);
  }
  console.log('Equipo (Juan), payloads visibles como TEXTO en pestañas principales:', [...vistos].sort().join(', '));
  console.log('Equipo (Juan), ejecutados:', (await p.evaluate(() => [...window.__hits])).join(', ') || '(ninguno)');
  await ctx.close();
  // portal médico A
  ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '20.0.0.2' } });
  await ctx.addInitScript(() => { window.__hits = new Set(); window.__x = t => window.__hits.add(t); });
  p = await ctx.newPage();
  await p.goto(B + '/medico'); await p.fill('input[name=codigo]', '47R6S-H27S9');
  await Promise.all([p.waitForNavigation(), p.press('input[name=codigo]', 'Enter')]);
  await p.waitForTimeout(2500);
  const txt = await p.evaluate(() => document.body.innerText); const v2 = new Set(); for (const m of txt.matchAll(/onerror=__x\("([\w.]+)"\)/g)) v2.add(m[1]);
  console.log('Portal médico A, visibles como texto:', [...v2].sort().join(', '));
  console.log('Portal médico A, ejecutados:', (await p.evaluate(() => [...window.__hits])).join(', ') || '(ninguno)');
  const ls = await p.evaluate(() => Object.keys(localStorage).map(k => k + ':' + localStorage.getItem(k).length));
  console.log('localStorage del portal:', ls.join(' | '));
  await b.close();
})();
