// Playwright: carga en frío desde seq 0, localStorage, y tiempo de render de pantallas pesadas con CPU x4 (CDP).
const { chromium } = require("playwright");
const B = "http://127.0.0.1:4011", RATE = +(process.env.RATE || 4), TAG = process.env.TAG || "";
(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  await page.goto(B + "/login"); await page.fill('input[name=clave]', "prueba");
  await Promise.all([page.waitForNavigation(), page.click("button")]);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Juan")); });
  await page.evaluate(() => fetch("/api/dir/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave: "dir" }) }));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: RATE });
  const out = { tag: TAG, rate: RATE };
  // 1) carga en frío (localStorage vacío): desde goto hasta que la app tiene los datos del servidor y dibujó
  let t0 = Date.now();
  await page.goto(B + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 0, null, { timeout: 600000, polling: 200 });
  out.frio_ms = Date.now() - t0;
  out.mov = await page.evaluate(() => S.mov.length);
  out.ls = await page.evaluate(() => ({ cache_chars: (localStorage.getItem("fqs_cache") || "").length, seq: localStorage.getItem("fqs_seq"), total_chars: Object.keys(localStorage).reduce((a, k) => a + k.length + (localStorage.getItem(k) || "").length, 0) }));
  const h = await cdp.send("Runtime.getHeapUsage"); out.heap_MB = +(h.usedSize / 1e6).toFixed(1);
  // 3) compute() y render() por pantalla (promedio de 3)
  out.compute_ms = await page.evaluate(() => { const a = []; for (let i = 0; i < 3; i++) { const t = performance.now(); compute(); a.push(performance.now() - t); } return Math.round(a.reduce((x, y) => x + y) / 3); });
  const pantallas = [["Inicio", "inicio", null], ["Stock", "stock", null], ["Movimientos", "mas", "mov"], ["Cuenta del médico (lista)", "mas", "cta"], ["Cuenta del médico (un médico)", "mas", "cta", "Dr. Prueba A"], ["Liquidación", "mas", "liq"], ["Dirección", "mas", "dir"], ["Stock para el balance", "mas", "bal"], ["Caja", "caja", null], ["Control de stock", "mas", "control"], ["Reportes", "mas", "rep"]];
  out.render_ms = {};
  for (const [n, v, s, med] of pantallas) {
    await page.evaluate(([v, s, med]) => { S.view = v; S.sub = s; if (s === "cta") S.cta = { med: med || null }; render(); }, [v, s, med || null]);
    if (s === "dir") await page.waitForFunction(() => DIR.st === "ok", null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const a = []; for (let i = 0; i < 3; i++) { const t = performance.now(); render(); document.body.offsetHeight; a.push(performance.now() - t); } return { ms: Math.round(a.reduce((x, y) => x + y) / 3), html_KB: Math.round(document.getElementById("main").innerHTML.length / 1024), nodos: document.getElementById("main").querySelectorAll("*").length }; });
    out.render_ms[n] = r;
  }
  // 2) recarga (segunda apertura): si el cache se guardó, solo baja lo nuevo
  t0 = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 0, null, { timeout: 600000, polling: 200 });
  out.recarga_ms = Date.now() - t0; out.mov_tras_recarga = await page.evaluate(() => S.mov.length);
  out.errores = errs.slice(0, 5);
  console.log(JSON.stringify(out));
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });
