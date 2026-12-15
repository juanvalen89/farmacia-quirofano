// Perfil de CPU (sin frenar) de render() en las pantallas lentas: qué funciones se llevan el tiempo. Uso: PORT=4111 node perfil.js
"use strict";
const { chromium } = require("playwright"); const L = require("./lib"); const B = "http://localhost:" + L.PORT;
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }); const page = await ctx.newPage();
  await page.goto(B + "/login"); await page.fill("input[name=clave]", "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.setItem("fq_user", JSON.stringify("Juan")); });
  await page.evaluate(() => fetch("/api/dir/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave: "dir" }) }));
  await page.goto(B + "/"); await page.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 0, null, { timeout: 600000 }); await page.waitForTimeout(3000);
  const cdp = await ctx.newCDPSession(page); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
  const src = (await page.content()).split("\n");
  for (const [n, v, s] of [["Inicio", "inicio", null], ["Caja", "caja", null], ["Control de stock", "mas", "control"], ["Liquidación", "mas", "liq"]]) {
    await page.evaluate(([v, s]) => { S.view = v; S.sub = s; render(); }, [v, s]);
    await cdp.send("Profiler.start"); const ms = await page.evaluate(() => { const t = performance.now(); render(); render(); return Math.round((performance.now() - t) / 2); }); const { profile } = await cdp.send("Profiler.stop");
    const self = {}; const dt = profile.timeDeltas, byId = new Map(profile.nodes.map(x => [x.id, x])); let tot = 0;
    profile.samples.forEach((id, i) => { const nd = byId.get(id), cf = nd.callFrame; const k = (cf.functionName || "(anónima)") + " @" + (cf.lineNumber + 1); self[k] = (self[k] || 0) + dt[i]; tot += dt[i]; });
    const top = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + " " + Math.round(v / tot * 100) + "%");
    console.log(n + " (" + ms + " ms sin frenar): " + top.join(" | "));
  }
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });
