const { chromium } = require("playwright"); const { execSync } = require("child_process");
const B = "http://127.0.0.1:4011";
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext(); const page = await ctx.newPage();
  await page.goto(B + "/login"); await page.fill('input[name=clave]', "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Johana")); });
  await page.goto(B + "/"); await page.waitForFunction(() => S.synced && S.mov.length > 1000, null, { timeout: 120000 });
  execSync("kill $(cat /tmp/server_rendimiento.pid)"); const t0 = Date.now();
  await page.evaluate(async () => { const db = await window.claude.use("db"); await db.collection("mov").doc("auditoria-reinicio-1").set({ t: "aj", prod: 5, delta: -1, tipo: "Rotura", motivo: "prueba reinicio", por: "Johana", ts: new Date().toISOString() }); });
  await page.waitForTimeout(6000);
  console.log("server caído:", await page.evaluate(() => document.getElementById("modo").textContent), "|", await page.evaluate(() => (document.getElementById("syncbar") || {}).textContent));
  execSync("DB=audit_rendimiento_m05 /home/user/audit/work/rendimiento/srv.sh audit_rendimiento_m05");
  await page.waitForFunction(() => document.getElementById("modo").textContent.includes("todo guardado"), null, { timeout: 60000 });
  console.log("recuperado en", Date.now() - t0, "ms desde el corte:", await page.evaluate(() => document.getElementById("modo").textContent));
  console.log("en la base:", execSync("psql -h 127.0.0.1 -p 5433 -U postgres -d audit_rendimiento_m05 -tAc \"select count(*) from docs where id='auditoria-reinicio-1'\"").toString().trim());
  await br.close();
})();
