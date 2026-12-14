const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({extraHTTPHeaders:{'X-Forwarded-For':'14.0.0.2'}}); const p = await ctx.newPage();
  await p.goto('http://localhost:4002/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(), p.press('input[name=clave]','Enter')]);
  const r = await p.evaluate(()=>fetch('/api/dir/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clave:'dir'})}).then(r=>r.status));
  console.log('Juan entra a Dirección:', r);
  const p2 = await ctx.newPage(); await p2.goto('http://localhost:4002/_blob/bb358fb1f25a1a8655a755288cdaa5ca'); await p2.waitForTimeout(1500);
  console.log('SVG del médico abierto por Juan -> title =', await p2.title());
  await b.close();
})();
