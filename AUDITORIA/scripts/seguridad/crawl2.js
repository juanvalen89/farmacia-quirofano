// Recorrido más simple: por cada pestaña, clic en cada botón (por índice), y dentro de lo que se abre, otro nivel de clics.
const { chromium } = require('playwright');
const B = 'http://localhost:4002';
const BAD = /^(user|userpick|anular|subirlocal|close|salir)$|del$|save$|ok$|all$|auto$|^pedx$|mail/;
(async () => {
  const users = process.argv.slice(2).length ? process.argv.slice(2) : ["Paula", "Agustina Piccoli", "Juan", "Otra circulante"];
  const b = await chromium.launch();
  for (const u of users) {
    const ctx = await b.newContext({ extraHTTPHeaders: { 'X-Forwarded-For': '18.0.' + Math.floor(Math.random() * 250) + '.1' } });
    await ctx.addInitScript(() => { window.__hits = new Set(); window.__x = t => window.__hits.add(t); window.confirm = () => false; window.prompt = () => null; });
    const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => { }));
    await p.goto(B + '/login'); await p.fill('input[name=clave]', 'prueba');
    await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]);
    await p.waitForTimeout(2500);
    await p.click(`button[data-a="userpick"][data-n="${u}"]`); await p.waitForTimeout(600);
    const tabs = await p.$$eval('button[data-a="go"][data-v]', els => [...new Set(els.map(e => e.dataset.v))]);
    let clicks = 0;
    const visibleActs = () => p.$$eval('[data-a]', els => els.map((e, i) => ({ i, a: e.dataset.a, vis: e.offsetParent !== null })).filter(x => x.vis));
    const closeAll = async () => { for (let k = 0; k < 3; k++) { const c = await p.$('#sheet:not([hidden]) [data-a="close"]'); if (!c) break; try { await c.click({ timeout: 500 }); } catch (e) { break; } } };
    const goTab = async t => { await closeAll(); const g = await p.$(`nav button[data-a="go"][data-v="${t}"], #tabs button[data-v="${t}"]`); if (g) { await g.click({ timeout: 1000 }).catch(() => { }); await p.waitForTimeout(250); } };
    for (const t of tabs) {
      await goTab(t);
      const lvl1 = (await visibleActs()).filter(x => !BAD.test(x.a)).slice(0, 60);
      for (const x1 of lvl1) {
        await goTab(t);
        const all = await p.$$('[data-a]'); const h = all[x1.i]; if (!h) continue;
        try { await h.click({ timeout: 800 }); clicks++; await p.waitForTimeout(250); } catch (e) { continue; }
        const lvl2 = (await visibleActs()).filter(x => !BAD.test(x.a) && x.a !== 'go').slice(0, 25);
        for (const x2 of lvl2) {
          const all2 = await p.$$('[data-a]'); const h2 = all2[x2.i]; if (!h2) continue;
          try { await h2.click({ timeout: 600 }); clicks++; await p.waitForTimeout(150); } catch (e) { }
          await closeAll();
        }
      }
    }
    const hits = await p.evaluate(() => [...window.__hits].sort());
    console.log(u, '| clics', clicks, '| payloads ejecutados:', hits.join(', ') || '(ninguno)');
    await ctx.close();
  }
  await b.close();
})();
