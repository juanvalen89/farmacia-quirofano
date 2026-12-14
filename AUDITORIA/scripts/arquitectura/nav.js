// ARQ2 · Pruebas en navegador (Chromium headless) contra 127.0.0.1:4103. Uso: node nav.js <prueba> [THR=4 para CPU lenta]
const { chromium } = require("playwright");
const B = "http://127.0.0.1:4103", cual = process.argv[2];
async function abrir(b, user = "Juan") {
  const ctx = await b.newContext(), p = await ctx.newPage();
  if (process.env.THR) { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: +process.env.THR }); }
  const errs = []; p.on("pageerror", e => errs.push(e.message.slice(0, 160))); p.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text().slice(0, 160)); });
  await p.goto(B + "/login"); await p.fill("input[name=clave]", "prueba"); await Promise.all([p.waitForNavigation(), p.press("input[name=clave]", "Enter")]);
  await p.evaluate(u => localStorage.setItem("fq_user", JSON.stringify(u)), user);
  return { ctx, p, errs };
}
const listo = p => p.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 180000 });
const escribir = (p, ops) => p.evaluate(async ops => { const x = await fetch("/api/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops }) }); return x.status + " " + (await x.text()).slice(0, 120); }, ops);
const T = {
  // ARQ-08: ¿provDe(id) vuelve a sugerir el último proveedor?
  async provde(b) {
    const { p } = await abrir(b);
    console.log("write", await escribir(p, [{ k: "1", op: "set", col: "mov", id: "arq2-oc1", data: { t: "oc", prov: "Dnfarma", lines: [[12, 10, 22]], paso: "armada", por: "Juan", ts: "2026-12-01T10:00:00Z" } }, { k: "2", op: "set", col: "mov", id: "arq2-ing1", data: { t: "ing", prov: "GF Sur", prod: 13, cant: 5, precio: 30, por: "Johana", ts: "2026-12-02T10:00:00Z", fecha: "2026-12-02" } }]));
    await p.goto(B + "/"); await listo(p); await p.waitForTimeout(1500);
    console.log(JSON.stringify(await p.evaluate(() => ({ args: provDe.length, p12: provDe(12), p13: provDe(13), nroOC: S.mov.find(m => m.id === "arq2-oc1").nro, mesTxt: mesTxt("2026-12") }))));
  },
  // ARQ-03: un registro mal formado (cirugía con items:5)
  async malo(b) {
    const { p, errs } = await abrir(b, "Paula");
    console.log("servidor respondió:", await escribir(p, [{ k: "z", op: "set", col: "mov", id: "arq2-malo", data: { t: "cx", fecha: "2026-12-12", cirujano: "Dr. Prueba A", items: 5, estado: "cerrada", por: "x", ts: new Date().toISOString() } }]));
    await p.goto(B + "/"); await p.waitForTimeout(9000);
    const o = await p.evaluate(() => ({ main: document.getElementById("main").textContent.slice(0, 160).replace(/\s+/g, " "), aviso: document.body.textContent.includes("registro con datos inválidos"), errCalc: String(errCalc), Cdefinido: typeof C !== "undefined" && !!C && !!C.st, stock5: C && C.st ? C.st[5] : null }));
    console.log(JSON.stringify(o)); 
    // recorrer las pantallas y contar las que no se pueden dibujar; comparar el stock mostrado con el real (sin el registro malo)
    const vistas = await p.evaluate(() => { const out = {}; const ver = k => { render(); out[k] = document.getElementById("main").textContent.includes("No se pudo mostrar esta pantalla") ? "NO SE MUESTRA" : "ok"; };
      for (const v of ["inicio", "cx", "stock", "pedidos", "caja", "mas"]) { S.view = v; S.sub = null; ver(v); } for (const s of ["liq", "cta", "control", "mov", "rep", "libro", "venc", "ing"]) { S.view = "mas"; S.sub = s; ver("mas/" + s); }
      const mostrado = { ...C.st }; const guard = S.mov; S.mov = S.mov.filter(m => m.id !== "arq2-malo"); computeRaw(); const real = { ...C.st }; S.mov = guard; compute();
      const dif = Object.keys(real).filter(k => real[k] !== mostrado[k]);
      out.stock = { productosConStockDistintoAlReal: dif.length, ejemplo: dif.slice(0, 3).map(k => "prod " + k + ": muestra " + mostrado[k] + ", real " + real[k]), inicialCatalogo5: PL.find(x => x.id === 5).s0 };
      return out; });
    console.log("pantallas:", JSON.stringify(vistas)); console.log("errores JS:", JSON.stringify(errs.slice(0, 4)));
    await p.screenshot({ path: __dirname + "/../../evidencias/arquitectura/registro_malo.png" });
  },
  // ARQ-14: cuántos compute()/render() dispara un solo cambio remoto
  async cambio(b) {
    const { p } = await abrir(b); await p.goto(B + "/"); await listo(p); await p.waitForTimeout(6000);
    await p.evaluate(() => { window.__c = 0; window.__r = 0; window.__ms = 0; const oc = compute, or = render; window.compute = function () { __c++; const a = performance.now(); oc(); __ms += performance.now() - a; }; window.render = function () { __r++; const a = performance.now(); or(); __ms += performance.now() - a; }; });
    await escribir(p, [{ k: "q", op: "set", col: "mov", id: "arq2-remoto-" + Date.now(), data: { t: "aj", prod: 5, delta: -1, tipo: "Rotura", motivo: "prueba", por: "Brenda", ts: new Date().toISOString() } }]);
    await p.waitForTimeout(12000);
    console.log(JSON.stringify(await p.evaluate(() => ({ computes: __c, renders: __r, msTotal: Math.round(__ms), mov: S.mov.length }))));
  },
  // ARQ-04: tiempos con la base cargada
  async escala(b) {
    const { p } = await abrir(b); let bytes = 0, n = 0; p.on("response", async r => { if (r.url().includes("/api/docs")) { try { bytes += (await r.body()).length; n++; } catch (e) { } } });
    const t0 = Date.now(); await p.goto(B + "/"); await p.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 100, null, { timeout: 180000 }); const tLoad = Date.now() - t0;
    const m = await p.evaluate(() => { const T = f => { const a = performance.now(); f(); return Math.round(performance.now() - a); }; const out = { mov: S.mov.length }; out.compute = T(() => compute());
      for (const [v, s] of [["inicio", null], ["stock", null], ["pedidos", null], ["caja", null], ["mas", "cta"], ["mas", "liq"], ["mas", "control"], ["mas", "mov"]]) { S.view = v; S.sub = s; try { out["render_" + v + (s ? "_" + s : "")] = T(() => render()); } catch (e) { out["render_" + v + (s ? "_" + s : "")] = "ERROR " + e.message.slice(0, 60); } } return out; });
    console.log(JSON.stringify({ tLoadMs: tLoad, apiDocsBytes: bytes, pedidosDocs: n, ...m }));
  },
  // ARQ-01: recargar con la base grande; ¿la copia local (IndexedDB) queda completa? ¿cuánto tarda en guardarse?
  async recarga(b) {
    const { p } = await abrir(b); await p.goto(B + "/"); await p.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 100, null, { timeout: 180000 }); await p.waitForTimeout(4000);
    const idb = () => p.evaluate(() => new Promise(ok => { const r = indexedDB.open("fq_datos", 1); r.onsuccess = () => { const tx = r.result.transaction("kv").objectStore("kv"); const a = tx.get("fqs_cache"), s = tx.get("fqs_seq"); s.onsuccess = () => ok({ registrosEnCopia: a.result ? Object.keys(a.result).length : 0, charsCopia: a.result ? JSON.stringify(a.result).length : 0, seq: s.result }); }; }));
    const a = await p.evaluate(() => ({ mov: S.mov.length, ocSig: ocSigNro(), stock5: C.st[5], ls: Object.keys(localStorage).map(k => k + ":" + localStorage.getItem(k).length).join(" ") }));
    console.log("1ª apertura:", JSON.stringify(a), JSON.stringify(await idb()));
    // costo de reescribir la copia entera (se hace en cada cambio remoto)
    const tIdb = await p.evaluate(async () => { const c = await new Promise(ok => { const r = indexedDB.open("fq_datos", 1); r.onsuccess = () => { r.result.transaction("kv").objectStore("kv").get("fqs_cache").onsuccess = e => ok({ db: r.result, v: e.target.result }); }; }); const t = performance.now(); await new Promise((ok, ko) => { const tx = c.db.transaction("kv", "readwrite"); tx.objectStore("kv").put(c.v, "arq2_medicion"); tx.oncomplete = ok; tx.onerror = ko; }); const ms = Math.round(performance.now() - t); await new Promise(ok => { const tx = c.db.transaction("kv", "readwrite"); tx.objectStore("kv").delete("arq2_medicion"); tx.oncomplete = ok; }); return ms; });
    console.log("ms para reescribir la copia local completa (1 vez por cada cambio recibido):", tIdb);
    let bytes = 0; p.on("response", async r => { if (r.url().includes("/api/docs")) { try { bytes += (await r.body()).length; } catch (e) { } } });
    const t0 = Date.now(); await p.reload(); await p.waitForFunction(() => typeof S !== "undefined" && S.mov.length > 100, null, { timeout: 180000 }); const tCopia = Date.now() - t0; await listo(p); await p.waitForTimeout(3000);
    const c = await p.evaluate(() => ({ mov: S.mov.length, synced: S.synced, ocSig: ocSigNro(), stock5: C.st[5], modo: document.getElementById("modo").textContent }));
    console.log("después de recargar:", JSON.stringify(c), "msHastaVerDatos:", tCopia, "bytes /api/docs en la recarga:", bytes);
  },
  // Red lenta: ¿cuántas descargas completas simultáneas arranca el sondeo de 5 s mientras la primera no terminó?
  async red(b) {
    const { ctx, p } = await abrir(b); const cdp = await ctx.newCDPSession(p); const kbps = +(process.env.KBPS || 1500);
    await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: kbps * 1000 / 8, uploadThroughput: 500 * 1000 / 8 });
    const reqs = []; p.on("request", r => { if (r.url().includes("/api/docs")) reqs.push([Date.now(), r.url().split("?")[1].slice(0, 22)]); });
    const t0 = Date.now(); await p.goto(B + "/", { timeout: 300000 }); let ok = true;
    try { await p.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 100, null, { timeout: +(process.env.ESPERA || 180000) }); } catch (e) { ok = false; }
    const tSync = Date.now() - t0; const desde0 = reqs.filter(r => /since=0(&|$)/.test(r[1])).length;
    console.log(JSON.stringify({ kbps, sincronizo: ok, msHastaSincronizar: tSync, pedidosApiDocs: reqs.length, pedidosDesdeCero: desde0, primeros: reqs.slice(0, 12).map(r => (r[0] - t0) + "ms " + r[1]) }));
  },
  // ARQ-06: una semana CERRADA y un cambio de una constante del código (precio del tiempo excedido): ¿qué pasa con lo cerrado?
  async regla(b) {
    const { ctx, p } = await abrir(b, "Agustina Piccoli"); const id = "arq2-regla-" + Date.now();
    console.log("cirugía:", await escribir(p, [{ k: "1", op: "set", col: "mov", id, data: { t: "cx", fecha: "2026-11-25", qx: "1", esp: "Plástica", mod: "p1", modP: 1000000, cirujano: "Dr. Prueba Regla", proc: "Procedimiento prueba", pac: "Paciente Prueba 1", items: [], inc: 0, exc: 0, fac: 0, hIni: "08:00", hFin: "13:00", estado: "cerrada", por: "x", ts: "2026-11-25T16:00:00.000Z" } }]));
    await p.goto(B + "/"); await listo(p); await p.waitForTimeout(1500);
    const antes = await p.evaluate(() => { S.view = "mas"; S.sub = "liq"; S.liq = { per: "sem", sem: semDe("2026-11-25"), mes: "2026-11", med: null }; render(); const x = liqData(S.liq.sem).find(r => r.m.cirujano === "Dr. Prueba Regla"); return { semana: S.liq.sem, T_EXC, minModulo: x.mo.min, durMin: x.dur, mod: x.mod, ext: x.ext, tot: x.tot, botonCerrar: !!document.querySelector('[data-a="liqcerrar"]') }; });
    console.log("antes de cerrar:", JSON.stringify(antes));
    await p.click('[data-a="liqcerrar"]'); await p.waitForTimeout(400); await p.click('[data-a="liqcerrar"]'); await p.waitForTimeout(7000);
    console.log("cierre guardado:", JSON.stringify(await p.evaluate(() => { const c = cierreDe(S.liq.sem); return c && { t: c.t, per: c.per, totRegla: c.tot["Dr. Prueba Regla"], por: c.por }; })));
    console.log("ajustes pendientes con el código de hoy:", JSON.stringify(await p.evaluate(() => ajustesPend("sem", semDe(today())).filter(a => a.med === "Dr. Prueba Regla"))));
    // "versión nueva" de la app: misma página, pero con el precio del tiempo excedido actualizado (se cambia solo en la respuesta, no en el repo)
    const p2 = await ctx.newPage(); await p2.route(B + "/", async r => { const resp = await r.fetch(); const body = (await resp.text()).replace("const T_EXC=350000;", "const T_EXC=420000;"); await r.fulfill({ response: resp, body }); });
    await p2.goto(B + "/"); await listo(p2); await p2.waitForTimeout(1500);
    console.log("con T_EXC nuevo:", JSON.stringify(await p2.evaluate(() => ({ T_EXC, ajustes: ajustesPend("sem", semDe(today())).filter(a => a.med === "Dr. Prueba Regla"), totalAjustesTodosLosMedicos: ajustesPend("sem", semDe(today())).length }))));
    await p2.evaluate(() => { S.view = "mas"; S.sub = "liq"; S.liq = { per: "sem", sem: semDe(today()), mes: today().slice(0, 7), med: null }; render(); });
    console.log("pantalla Liquidación (semana actual) menciona ajuste:", await p2.evaluate(() => (document.getElementById("main").textContent.match(/[^.]{0,80}juste[^.]{0,120}/) || [""])[0].replace(/\s+/g, " ")));
    await p2.screenshot({ path: __dirname + "/../../evidencias/arquitectura/ajuste_por_cambio_de_regla.png" });
  },
};
(async () => { const b = await chromium.launch(); try { await T[cual](b); } finally { await b.close(); } })().catch(e => { console.error("FALLO", e.message); process.exit(1); });
