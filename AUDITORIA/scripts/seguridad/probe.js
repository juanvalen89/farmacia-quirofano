// Lista los data-a visibles en cada pestaña para una usuaria.
const { chromium } = require('playwright');
const B = 'http://localhost:4002';
(async () => {
  const u = process.argv[2] || 'Juan';
  const b = await chromium.launch();
  const ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '17.0.0.' + Math.floor(Math.random() * 250) } });
  await ctx.addInitScript(() => { window.__hits = new Set(); window.__x = t => window.__hits.add(t); });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.goto(B + '/login'); await p.fill('input[name=clave]', 'prueba');
  await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]);
  await p.waitForTimeout(2500);
  await p.click(`button[data-a="userpick"][data-n="${u}"]`); await p.waitForTimeout(800);
  for (const t of ["inicio", "cx", "stock", "pedidos", "caja", "mas"]) {
    const g = await p.$(`button[data-a="go"][data-v="${t}"]`); if (!g) { console.log(t, 'sin pestaña'); continue; }
    await g.click(); await p.waitForTimeout(400);
    const a = await p.$$eval('[data-a]', els => { const m = {}; for (const e of els) if (e.offsetParent !== null) m[e.dataset.a] = (m[e.dataset.a] || 0) + 1; return m; });
    console.log(t, JSON.stringify(a));
  }
  console.log('hits', await p.evaluate(() => [...window.__hits]));
  await b.close();
})();
