// Cliente (auditoría 2): Chromium con CPU frenada x4 y red lenta, contra la app LOCAL con un volumen dado.
// Mide: apertura en frío, copia local en IndexedDB (tamaño, tiempo de escritura, bloqueo del hilo), compute(), render() por pantalla,
// funciones nuevas, costo de UN cambio de otra usuaria (sondeo -> reescritura de la copia -> redibujo), reapertura desde la copia y apertura sin red.
// Uso: PORT=4111 TAG=y2 [RATE=4] [RED=4g|3g|sin] [USUARIO=circ] node cliente.js
"use strict";
const { chromium } = require("playwright");
const L = require("./lib");
const B = "http://localhost:" + L.PORT, RATE = +(process.env.RATE || 4), TAG = process.env.TAG || "", RED = process.env.RED || "4g", USU = process.env.USUARIO || "";
const REDES = { "4g": { latency: 80, downloadThroughput: 4e6 / 8, uploadThroughput: 1.5e6 / 8 }, "3g": { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 } };
const INIT = () => {
  window.__idb = []; window.__get = []; window.__lt = [];
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }); }).observe({ entryTypes: ["longtask"] }); } catch (e) {}
  window.__ev = [];
  setInterval(() => { try { if (typeof S !== "undefined") { if (S.mov.length && !window.__d) { window.__d = 1; window.__ev.push(["datos", Math.round(performance.now()), S.mov.length]); } if (S.synced && !window.__s) { window.__s = 1; window.__ev.push(["synced", Math.round(performance.now()), S.mov.length]); } } } catch (e) {} }, 50);
  const of = window.fetch; window.fetch = function (u, o) { const t = performance.now(); return of.apply(this, arguments).then(r => { window.__ev.push([String(u).replace(/&pv=.*/, "").slice(0, 34), Math.round(t), Math.round(performance.now())]); return r; }); };
  const op = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (v, k) {
    const t = performance.now(); const r = op.call(this, v, k); const dt = performance.now() - t; const tx = this.transaction;
    if (!tx.__h) { tx.__h = { t0: t, sync: 0, keys: [] }; tx.addEventListener("complete", () => window.__idb.push({ keys: tx.__h.keys.join(","), sync_ms: Math.round(tx.__h.sync), total_ms: Math.round(performance.now() - tx.__h.t0), at: Math.round(performance.now()) })); }
    tx.__h.sync += dt; tx.__h.keys.push(String(k).replace(/^fqs_/, "")); return r;
  };
  const og = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (k) { const t = performance.now(); const r = og.call(this, k); r.addEventListener("success", () => window.__get.push({ k: String(k), ms: Math.round(performance.now() - t) })); return r; };
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });
  const out = { tag: TAG, cpu_x: RATE, red: RED, usuario: USU || "clave común + Dirección" };
  let cookieHdr;
  if (USU) { const u = await L.usuario(USU, "Cliente " + USU); const [n, v] = u.cookie.split("="); await ctx.addCookies([{ name: n, value: v, url: B }]); cookieHdr = u.cookie; }
  else {
    await page.goto(B + "/login"); await page.fill("input[name=clave]", "prueba"); await Promise.all([page.waitForNavigation(), page.click("button")]);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem("fq_user", JSON.stringify("Juan")); });
    await page.evaluate(() => fetch("/api/dir/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave: "dir" }) }));
    cookieHdr = (await ctx.cookies(B)).map(c => c.name + "=" + c.value).join("; ");
    await page.goto("about:blank");
  }
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: RATE });
  if (REDES[RED]) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...REDES[RED] });
  let bytes = 0, enc = {}; cdp.on("Network.loadingFinished", e => bytes += e.encodedDataLength);
  cdp.on("Network.responseReceived", e => { const u = new URL(e.response.url).pathname; if (u === "/" || u === "/shim.js" || u === "/api/docs") enc[u] = (e.response.headers["content-encoding"] || e.response.headers["Content-Encoding"] || "sin comprimir") + " / " + (e.response.headers["cache-control"] || e.response.headers["Cache-Control"] || ""); });
  const esperaDatos = () => page.waitForFunction(() => typeof S !== "undefined" && S.mov.length > 0, null, { timeout: 900000, polling: 100 });
  const esperaSync = () => page.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 0, null, { timeout: 900000, polling: 100 });

  // 1) Apertura en frío (celular nuevo o copia borrada)
  let t0 = Date.now();
  await page.goto(B + "/", { waitUntil: "domcontentloaded" }); out.frio_html_ms = Date.now() - t0;
  await esperaSync(); out.frio_usable_ms = Date.now() - t0;
  out.frio_bytes_MB = +(bytes / 1e6).toFixed(2); out.cabeceras = enc;
  out.mov = await page.evaluate(() => S.mov.length);
  await page.waitForFunction(() => window.__idb.some(x => /cache/.test(x.keys) && x.at > 0), null, { timeout: 300000 }).catch(() => {});
  await sleep(3000); // deja terminar autoFalt/fixRepetidos y sus envíos
  await page.waitForFunction(() => !/Enviando|sin enviar/.test(document.getElementById("modo").textContent), null, { timeout: 120000 }).catch(() => {});
  out.frio_idb = await page.evaluate(() => window.__idb.slice());
  out.frio_traza = await page.evaluate(() => ({ ev: window.__ev.slice(0, 60), tareas_largas: window.__lt.filter(x => x.d >= 200).slice(0, 30) }));
  out.modo = await page.evaluate(() => document.getElementById("modo").textContent);
  out.mov_tras_auto = await page.evaluate(() => S.mov.length);
  out.errCalc = await page.evaluate(() => typeof errCalc !== "undefined" && errCalc ? String(errCalc.message) : null);
  await cdp.send("HeapProfiler.collectGarbage"); const h = await cdp.send("Runtime.getHeapUsage"); out.heap_MB = +(h.usedSize / 1e6).toFixed(1);
  out.almacenamiento = await page.evaluate(async () => { const e = await navigator.storage.estimate(); return { usado_MB: +(e.usage / 1e6).toFixed(1), idb_MB: e.usageDetails && e.usageDetails.indexedDB != null ? +(e.usageDetails.indexedDB / 1e6).toFixed(1) : null, cuota_MB: Math.round(e.quota / 1e6) }; });
  out.localStorage_chars = await page.evaluate(() => Object.keys(localStorage).reduce((a, k) => a + k.length + (localStorage.getItem(k) || "").length, 0));

  // 2) compute() y render() por pantalla (el render incluye compute)
  out.compute_ms = await page.evaluate(() => { const a = []; for (let i = 0; i < 3; i++) { const t = performance.now(); compute(); a.push(performance.now() - t); } return Math.round(a.reduce((x, y) => x + y) / 3); });
  const pantallas = [["Inicio", "inicio", null], ["Stock", "stock", null], ["Pedidos", "pedidos", null], ["Movimientos", "mas", "mov"], ["Caja", "caja", null], ["Liquidación", "mas", "liq"], ["Cuenta del médico (lista)", "mas", "cta"], ["Cuenta del médico (un médico)", "mas", "cta", "Dr. Prueba A"], ["Control de stock", "mas", "control"], ["Dirección", "mas", "dir"], ["Stock para el balance", "mas", "bal"], ["Proveedores", "mas", "prov"], ["Reportes", "mas", "rep"]];
  out.render_ms = {};
  for (const [n, v, s, med] of pantallas) {
    try {
      const ok = await page.evaluate(([v, s, med]) => { S.view = v; S.sub = s; if (s === "cta") S.cta = { med: med || null }; const t = performance.now(); render(); document.body.offsetHeight; return { primera: Math.round(performance.now() - t), quedo: S.view + "/" + S.sub }; }, [v, s, med || null]);
      if (ok.quedo !== v + "/" + s) { out.render_ms[n] = { sin_permiso: true }; continue; }
      if (s === "dir") await page.waitForFunction(() => typeof DIR === "undefined" || DIR.st === "ok", null, { timeout: 30000 }).catch(() => {});
      await sleep(200);
      const r = await page.evaluate(() => { const a = []; for (let i = 0; i < 2; i++) { const t = performance.now(); render(); document.body.offsetHeight; a.push(performance.now() - t); } const m = document.getElementById("main"); return { ms: Math.round(Math.min(...a)), html_KB: Math.round(m.innerHTML.length / 1024), nodos: m.querySelectorAll("*").length, fallo: /No se pudo mostrar esta pantalla/.test(m.innerText) }; });
      out.render_ms[n] = { primera_ms: ok.primera, ...r };
    } catch (e) { out.render_ms[n] = { error: String(e.message).slice(0, 120) }; }
  }
  // 3) funciones nuevas (una llamada cada una; las que tienen memoria interna se miden con S.mov "nuevo" para forzar el recálculo)
  out.funciones_ms = await page.evaluate(() => {
    const T = (f, n = 1) => { try { const t = performance.now(); let r; for (let i = 0; i < n; i++) r = f(); return +((performance.now() - t) / n).toFixed(1); } catch (e) { return "error: " + e.message; } };
    const o = {}; const fresco = () => { S.mov = S.mov.slice(); };
    o.ncAplicadas = T(() => ncAplicadas());
    fresco(); o.provsL_frio = T(() => provsL()); o.provsL_memo = T(() => provsL(), 20);
    o.ctaMovs = T(() => ctaMovs()); o.ctaSaldo_ARS = T(() => ctaSaldo("ARS"));
    o.costoAl_x1000 = T(() => { let s = 0; for (let i = 1; i <= 1000; i++) s += costoAl((i % 362) + 1, "2026-06-15"); return s; });
    o.parecidos = T(() => parecidos("Proveedor Prueva 12", provsL()), 5);
    o.anomalos = T(() => anomalos());
    try { const per = new Date().toISOString().slice(0, 7); fresco(); o.ajustesPend_mes_frio = T(() => ajustesPend("mes", "x")); o.ajustesPend_sem_frio = T(() => ajustesPend("sem", "x")); o.ajustesPend_memo = T(() => ajustesPend("mes", "x"), 20); } catch (e) { o.ajustesPend = "error " + e.message; }
    o.vivos_cx = T(() => vivos("cx"), 5);
    return o;
  });
  // 4) UN cambio de otra usuaria: llega por el sondeo (<=5 s), se reescribe la copia entera y se redibuja la pantalla
  out.cambio_ajeno = {};
  for (const [nombre, v, s] of [["en Inicio", "inicio", null], ["en Stock", "stock", null]]) {
    await page.evaluate(([v, s]) => { S.view = v; S.sub = s; render(); window.__lt.length = 0; window.__idb.length = 0; window.__n0 = S.mov.length; window.__t0 = performance.now(); }, [v, s]);
    const id = "cli-" + Date.now().toString(36);
    await fetch("http://127.0.0.1:" + L.PORT + "/api/write", { method: "POST", headers: { cookie: cookieHdr, "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ k: id, op: "set", col: "mov", id, data: { t: "aj", prod: 5, cant: -1, delta: -1, tipo: "Conteo de inventario", motivo: "prueba de rendimiento", por: "Paula", ts: new Date().toISOString() } }] }) });
    await page.waitForFunction(() => S.mov.length > window.__n0 && window.__idb.some(x => /cache/.test(x.keys)), null, { timeout: 300000, polling: 100 }).catch(() => {});
    await sleep(1500);
    out.cambio_ajeno[nombre] = await page.evaluate(() => { const lt = window.__lt.filter(x => x.t >= window.__t0); return { idb: window.__idb.slice(0, 3), tareas_largas: lt.length, bloqueo_total_ms: lt.reduce((a, x) => a + x.d, 0), tarea_mas_larga_ms: Math.max(0, ...lt.map(x => x.d)) }; });
  }
  // 5) Reapertura (segunda vez): datos desde la copia local y después lo nuevo del servidor
  bytes = 0; t0 = Date.now();
  await page.goto(B + "/", { waitUntil: "domcontentloaded" });
  await esperaDatos(); out.reapertura_datos_ms = Date.now() - t0;
  await esperaSync(); out.reapertura_sync_ms = Date.now() - t0;
  out.reapertura_leer_idb = await page.evaluate(() => window.__get.slice(0, 4)); out.reapertura_bytes_MB = +(bytes / 1e6).toFixed(2);
  out.mov_reapertura = await page.evaluate(() => S.mov.length);
  // 6) Reapertura SIN red (service worker + copia local)
  await sleep(1500);
  try {
    out.sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? (r.active ? "activo" : "registrado, no activo") : "sin service worker"; });
    await cdp.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await ctx.setOffline(true);
    t0 = Date.now(); await page.goto(B + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => typeof S !== "undefined" && S.mov.length > 0, null, { timeout: 120000, polling: 100 });
    out.sin_red = { abre_ms: Date.now() - t0, mov: await page.evaluate(() => S.mov.length), modo: await page.evaluate(() => document.getElementById("modo").textContent) };
  } catch (e) { out.sin_red = { error: String(e.message).split("\n")[0].slice(0, 160) }; }
  out.errores = [...new Set(errs)].slice(0, 6);
  console.log(JSON.stringify(out));
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });
