// Perfil de CPU (CDP Profiler) de render() en Inicio, Caja y Control de stock, sin throttling. Lista funciones con más tiempo propio.
const { chromium } = require("playwright");
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext(); const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:4011/login"); await page.fill('input[name=clave]', "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Juan")); });
  await page.goto("http://127.0.0.1:4011/"); await page.waitForFunction(() => S.synced && S.mov.length > 1000, null, { timeout: 300000 });
  const cdp = await ctx.newCDPSession(page); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
  for (const [n, v, s] of [["Inicio", "inicio", null], ["Caja", "caja", null], ["Control", "mas", "control"]]) {
    await page.evaluate(([v, s]) => { S.view = v; S.sub = s; render(); }, [v, s]);
    await cdp.send("Profiler.start");
    const ms = await page.evaluate(() => { const t = performance.now(); render(); return performance.now() - t; });
    const { profile } = await cdp.send("Profiler.stop");
    const self = {}; const byId = {}; for (const nd of profile.nodes) byId[nd.id] = nd;
    const dt = {}; profile.samples.forEach((id, i) => { dt[id] = (dt[id] || 0) + (profile.timeDeltas[i] || 0); });
    for (const id in dt) { const cf = byId[id].callFrame; const k = (cf.functionName || "(anon)") + ":" + (cf.lineNumber + 1); self[k] = (self[k] || 0) + dt[id] / 1000; }
    const top = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + " " + v.toFixed(0) + "ms");
    console.log(n, Math.round(ms) + "ms", top.join(" | "));
  }
  await br.close();
})();
