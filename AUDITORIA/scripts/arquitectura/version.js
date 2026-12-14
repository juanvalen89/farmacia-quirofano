const { chromium } = require("playwright");
(async () => {
  const B = "http://localhost:4103", b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage();
  await p.goto(B + "/login"); await p.fill("input[name=clave]", "prueba"); await Promise.all([p.waitForNavigation(), p.press("input[name=clave]", "Enter")]);
  await p.evaluate(() => localStorage.setItem("fq_user", JSON.stringify("Agustina Piccoli")));
  let navs = 0; p.on("framenavigated", f => { if (f === p.mainFrame()) navs++; });
  await p.goto(B + "/"); await p.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 60000 }); navs = 0;
  const ver = () => p.evaluate(async () => ({ T_EXC, sw: !!(navigator.serviceWorker && (await navigator.serviceWorker.getRegistration())), modo: document.getElementById("modo").textContent, aviso: (document.getElementById("syncbar") || {}).textContent || "" }));
  console.log("[t=0s  antes del despliegue]", JSON.stringify(await ver()));
  await p.waitForTimeout(40000);   // el despliegue ocurre a los ~12 s
  console.log("[t=40s después del despliegue, sin tocar nada]", JSON.stringify(await ver()), "recargas automáticas:", navs);
  // el celular con la versión vieja sigue calculando y guardando con sus reglas viejas
  const w = await p.evaluate(async () => { const id = "arq2-ver-" + Date.now(); const ok = await addDoc("mov", { t: "mcargo", med: "Dr. Prueba Regla", tipo: "otro", fecha: today(), pac: "", monto: T_EXC, nota: "tiempo excedido calculado por el celular con versión vieja" }); await new Promise(r => setTimeout(r, 7000)); const m = S.mov.filter(x => x.t === "mcargo" && x.nota && x.nota.startsWith("tiempo excedido calculado")).pop(); return { guardado: ok, montoGuardado: m && m.monto, pendientes: document.getElementById("modo").textContent }; });
  console.log("[versión vieja escribe contra servidor nuevo]", JSON.stringify(w));
  const html = await (await ctx.request.get(B + "/")).text();
  console.log("[lo que sirve el servidor ahora] T_EXC=" + (html.match(/const T_EXC=(\d+)/) || [])[1], "| el pedido /api/docs o /api/write lleva versión del cliente:", /FQ_VER|appver|X-App-Version/i.test(html));
  await p.reload(); await p.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 60000 });
  console.log("[después de recargar a mano]", JSON.stringify(await ver()));
  await b.close();
})().catch(e => { console.error("FALLO", e.message); process.exit(1); });
