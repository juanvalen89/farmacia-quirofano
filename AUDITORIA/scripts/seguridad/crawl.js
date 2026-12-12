// Recorre la app como cada usuaria y detecta qué payloads XSS almacenados se ejecutan (window.__x).
const { chromium } = require('playwright');
const B = 'http://localhost:4002';
const SAFE = new Set(["go", "mov", "ctamed", "prod", "ccver", "facopen", "ocopen", "cajaver", "pedtab", "dirtab", "vermas", "aliassh", "fstock", "movf", "minf", "liqmed", "liqcx", "dirper", "medcod", "cxcir"]);
(async () => {
  const users = process.argv.slice(2).length ? process.argv.slice(2) : ["Paula", "Agustina Piccoli", "Juan", "Otra circulante"];
  const b = await chromium.launch();
  for (const u of users) {
    const ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '16.0.' + Math.floor(Math.random() * 250) + '.1' } });
    await ctx.addInitScript(() => { window.__hits = new Set(); window.__x = t => window.__hits.add(t); });
    const p = await ctx.newPage(); p.on('dialog', d => d.dismiss());
    await p.goto(B + '/login'); await p.fill('input[name=clave]', 'prueba');
    await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]);
    await p.waitForTimeout(2500);
    await p.click(`button[data-a="userpick"][data-n="${u}"]`); await p.waitForTimeout(800);
    const seen = new Set(); let clicks = 0;
    const keyOf = e => e.dataset.a + '|' + JSON.stringify(e.dataset) + '|' + e.textContent.trim().slice(0, 30);
    async function sweep(depth) {
      if (depth > 4 || clicks > 700) return;
      const keys = await p.$$eval('[data-a]', (els) => els.filter(e => e.offsetParent !== null).map(e => ({ a: e.dataset.a, key: e.dataset.a + '|' + JSON.stringify(e.dataset) + '|' + e.textContent.trim().slice(0, 30) })));
      for (const bt of keys) {
        if (/^(user|userpick|anular|subirlocal|close)$|del|save|ok$|all$|auto$|x$/.test(bt.a) || seen.has(bt.key)) continue; seen.add(bt.key);
        const handles = await p.$$(`[data-a="${bt.a}"]`);
        for (const h of handles) {
          let k; try { k = await h.evaluate(e => e.dataset.a + '|' + JSON.stringify(e.dataset) + '|' + e.textContent.trim().slice(0, 30)); } catch (e) { continue; }
          if (k === bt.key) { try { await h.click({ timeout: 1000 }); clicks++; await p.waitForTimeout(120); await sweep(depth + 1); } catch (e) { } break; }
        }
        const c = await p.$('#sheet:not([hidden]) [data-a="close"]'); if (c) { try { await c.click({ timeout: 500 }); } catch (e) { } }
      }
    }
    await sweep(0);
    const hits = await p.evaluate(() => [...window.__hits].sort());
    console.log(u, '| clics', clicks, '| payloads ejecutados:', hits.join(', ') || '(ninguno)');
    await ctx.close();
  }
  await b.close();
})();
