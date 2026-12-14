// SEC2: control del recorrido XSS. (a) ¿los payloads sembrados llegan a la pantalla como TEXTO (escapados)? (b) ¿el detector funciona si
// el mismo payload se inserta sin escapar? Base a2_sec_xss ya sembrada con 09_xss_seed.js. Uso: node 09_xss_control.js
const { chromium } = require('playwright');
const B = 'http://localhost:4102';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '18.9.9.1' } });
  await ctx.addInitScript(() => { window.__hits = new Set(); window.__x = t => window.__hits.add(t); });
  const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => { }));
  await p.goto(B + '/login'); await p.fill('input[name=clave]', 'prueba');
  await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]); await p.waitForTimeout(2500);
  await p.click('button[data-a="userpick"][data-n="Juan"]'); await p.waitForTimeout(800);
  const tabs = await p.$$eval('button[data-a="go"][data-v]', els => [...new Set(els.map(e => e.dataset.v))]);
  const vistos = new Set(); let nodosPeligrosos = 0;
  for (const t of tabs) {
    const g = await p.$(`button[data-a="go"][data-v="${t}"]`); if (g) await g.click().catch(() => { }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ txt: document.body.innerText, malos: document.querySelectorAll('img[src="x"], svg[onload], [onerror]').length }));
    nodosPeligrosos += r.malos;
    for (const m of r.txt.matchAll(/__x\("([^"]+)"\)/g)) vistos.add(m[1]);
  }
  console.log('a) pestañas vistas:', tabs.join(','), '| payloads que aparecen en pantalla como texto (escapados):', vistos.size, '->', [...vistos].sort().slice(0, 25).join(', '));
  console.log('   nodos <img src=x>, <svg onload> o [onerror] creados en la página:', nodosPeligrosos, '| ejecutados:', (await p.evaluate(() => [...window.__hits])).join(',') || '(ninguno)');
  await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = '"><img src=x onerror=__x("control")>'; document.body.appendChild(d); }); await p.waitForTimeout(700);
  console.log('b) control positivo (mismo payload insertado SIN escapar a propósito): detector ->', (await p.evaluate(() => [...window.__hits])).join(',') || 'NO DETECTA');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
