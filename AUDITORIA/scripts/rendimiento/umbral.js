const { chromium } = require("playwright");
const B = "http://127.0.0.1:4011";
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext(); const page = await ctx.newPage();
  await page.goto(B + "/login"); await page.fill('input[name=clave]', "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Johana")); });
  await page.goto(B + "/"); await page.waitForFunction(() => S.synced && S.mov.length > 1000, null, { timeout: 120000 }); await page.waitForTimeout(2000);
  const a = await page.evaluate(() => ({ mov: S.mov.length, cache: (localStorage.getItem("fqs_cache") || "").length, total: Object.keys(localStorage).reduce((a, k) => a + k.length + (localStorage.getItem(k) || "").length, 0) }));
  let t = Date.now(); await page.reload(); await page.waitForFunction(() => S.synced && S.mov.length > 0, null, { timeout: 120000 });
  console.log(JSON.stringify({ ...a, chars_por_doc: Math.round(a.cache / a.mov), reapertura_ms: Date.now() - t, mov_tras_reabrir: await page.evaluate(() => S.mov.length) }));
  // Cola sin conexión cuando localStorage está casi lleno: ¿se guarda el pendiente?
  if (process.env.PEND) {
    await page.evaluate(() => { const used = Object.keys(localStorage).reduce((a, k) => a + k.length + (localStorage.getItem(k) || "").length, 0); try { localStorage.setItem("relleno", "x".repeat(5242880 - used - 200)); } catch (e) {} });
    await ctx.setOffline(true);
    await page.evaluate(async () => { const db = await window.claude.use("db"); await db.collection("mov").doc("auditoria-offline-1").set({ t: "aj", prod: 5, delta: -2, tipo: "Rotura", motivo: "prueba offline auditoría", por: "Johana", ts: new Date().toISOString() }); });
    await page.waitForTimeout(500);
    console.log("pendiente en memoria:", await page.evaluate(() => document.getElementById("modo").textContent), "| fqs_pend en localStorage:", await page.evaluate(() => localStorage.getItem("fqs_pend")));
  }
  await br.close();
})();
