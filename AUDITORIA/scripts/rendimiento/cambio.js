// Costo en el celular (CPU x4) de UN registro nuevo cargado por otra usuaria: tareas largas (longtask) en los 7 s siguientes.
const { chromium } = require("playwright");
const B = "http://127.0.0.1:4011";
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
  await page.goto(B + "/login"); await page.fill('input[name=clave]', "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Paula")); });
  await page.goto(B + "/"); await page.waitForFunction(() => S.synced && S.mov.length > 1000, null, { timeout: 600000 });
  const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.waitForTimeout(12000);
  const out = {};
  for (const [n, v, s] of [["Inicio", "inicio", null], ["Stock", "stock", null]]) {
    await page.evaluate(([v, s]) => { S.view = v; S.sub = s; render(); }, [v, s]); await page.waitForTimeout(8000);
    await page.evaluate(() => { window.__lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: "longtask" }); });
    const lr = await fetch(B + "/login", { method: "POST", body: "clave=prueba", headers: { "Content-Type": "application/x-www-form-urlencoded" }, redirect: "manual" });
    const ck = lr.headers.get("set-cookie").split(";")[0];
    await fetch(B + "/api/write", { method: "POST", headers: { cookie: ck, "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ k: "c", op: "set", col: "mov", id: "otra-" + Date.now(), data: { t: "aj", prod: 7, delta: -1, tipo: "Rotura", motivo: "otra usuaria", por: "Johana", ts: new Date().toISOString() } }] }) });
    await page.waitForTimeout(7000);
    out[n] = await page.evaluate(() => window.__lt);
  }
  console.log(JSON.stringify(out));
  await br.close();
})();
