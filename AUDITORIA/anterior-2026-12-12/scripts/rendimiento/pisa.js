// Reproduce: con el cache fuera de localStorage, al reabrir la app reescribe (set) faltantes automáticos ya anulados/pedidos.
const { chromium } = require("playwright");
const B = "http://127.0.0.1:4011", ID = process.argv[2];
(async () => {
  const lr = await fetch(B + "/login", { method: "POST", body: "clave=prueba", headers: { "Content-Type": "application/x-www-form-urlencoded" }, redirect: "manual" });
  const ck = lr.headers.get("set-cookie").split(";")[0];
  const w = await fetch(B + "/api/write", { method: "POST", headers: { cookie: ck, "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ k: "t1", op: "update", col: "mov", id: ID, data: { estado: "pedido", anul: { por: "Paula", ts: new Date().toISOString(), motivo: "prueba auditoría: ya no hace falta" } } }] }) });
  console.log("anulado por API:", w.status, await w.text());
  const br = await chromium.launch(); const ctx = await br.newContext(); const page = await ctx.newPage();
  await page.goto(B + "/login"); await page.fill('input[name=clave]', "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Brenda")); });
  await page.goto(B + "/"); await page.waitForFunction(() => S.synced && S.mov.length > 1000, null, { timeout: 120000 }); await page.waitForTimeout(3000);
  console.log("1ra apertura OK, S.mov =", await page.evaluate(() => S.mov.length));
  await page.reload(); await page.waitForTimeout(10000);
  console.log("reapertura: S.mov =", await page.evaluate(() => S.mov.length));
  await br.close();
})();
