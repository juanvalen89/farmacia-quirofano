// ¿Qué ve la usuaria al reabrir la app cuando el cache no entró en localStorage?
const { chromium } = require("playwright");
const B = "http://127.0.0.1:4011";
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext(); const page = await ctx.newPage();
  await page.goto(B + "/login"); await page.fill('input[name=clave]', "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Paula")); });
  await page.goto(B + "/"); await page.waitForFunction(() => S.synced && S.mov.length > 0, null, { timeout: 120000 });
  console.log("1ra apertura: S.mov", await page.evaluate(() => S.mov.length), "LS", await page.evaluate(() => JSON.stringify({ cache: (localStorage.getItem("fqs_cache") || "").length, seq: localStorage.getItem("fqs_seq") })));
  await page.reload(); await page.waitForTimeout(8000);
  console.log("tras recargar (8 s): S.mov", await page.evaluate(() => S.mov.length), "synced", await page.evaluate(() => S.synced));
  console.log("texto Inicio:", (await page.evaluate(() => document.getElementById("main").innerText)).slice(0, 300).replace(/\n+/g, " | "));
  await page.screenshot({ path: "recarga_vacia.png" });
  // tamaño máximo que acepta localStorage en este Chromium
  const lim = await page.evaluate(() => { localStorage.clear(); let lo = 0, hi = 20e6; while (hi - lo > 1000) { const m = (lo + hi) >> 1; try { localStorage.setItem("x", "a".repeat(m)); lo = m; } catch (e) { hi = m; } } localStorage.clear(); return lo; });
  console.log("máximo valor aceptado en localStorage (caracteres, clave 'x'):", lim);
  await br.close();
})();
