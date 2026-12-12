const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({extraHTTPHeaders:{'X-Forwarded-For':'14.0.0.1'}}); const p = await ctx.newPage();
  await p.goto('http://localhost:4002/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(), p.press('input[name=clave]','Enter')]);
  console.log('equipo logueado en', p.url());
  const p2 = await ctx.newPage(); await p2.goto('http://localhost:4002/_blob/67b86344e168e09a5d985b668950c425'); await p2.waitForTimeout(1500);
  console.log('Pestaña /_blob (SVG del médico) -> title =', await p2.title());
  const p3 = await ctx.newPage(); await p3.goto('http://localhost:4002/_blob/67b86344e168e09a5d985b668950c425'.replace('/_blob','/m/_blob')); 
  await b.close();
})();
