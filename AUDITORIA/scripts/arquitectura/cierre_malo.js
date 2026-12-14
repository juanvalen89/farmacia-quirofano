// ARQ2 · Después de guardar cierres con totales sin sentido (dir2.js), ¿qué muestran Liquidación y Cuenta de cada médico?
const { chromium } = require("playwright"); const B = "http://127.0.0.1:4103";
(async () => { const b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage(); const errs = [];
  p.on("pageerror", e => errs.push(e.message.slice(0, 140))); p.on("console", m => { if (m.type() === "error") errs.push(m.text().slice(0, 140)); });
  await p.goto(B + "/login"); await p.fill("input[name=clave]", "prueba"); await Promise.all([p.waitForNavigation(), p.press("input[name=clave]", "Enter")]);
  await p.evaluate(() => localStorage.setItem("fq_user", JSON.stringify("Agustina Piccoli")));
  await p.goto(B + "/"); await p.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 100, null, { timeout: 180000 }); await p.waitForTimeout(1500);
  const o = await p.evaluate(() => { const out = { cierresVivos: cierres().length, cierresDePrueba: S.mov.filter(m => m.t === "cierre" && m.id.startsWith("arq2-cierre")).map(m => ({ per: m.per, tot: m.tot === undefined ? "(sin totales)" : m.tot })) };
    const ver = (k, f) => { try { f(); render(); const t = document.getElementById("main").textContent; out[k] = t.includes("No se pudo mostrar esta pantalla") ? "NO SE MUESTRA" : "ok"; } catch (e) { out[k] = "ERROR " + e.message.slice(0, 80); } };
    ver("liquidacion_semana_actual", () => { S.view = "mas"; S.sub = "liq"; S.liq = { per: "sem", sem: semDe(today()), mes: today().slice(0, 7), med: null }; });
    ver("liquidacion_semana_cerrada", () => { S.liq = { per: "sem", sem: "2026-11-30", mes: "2026-11", med: null }; });
    ver("cuenta_medicos", () => { S.sub = "cta"; });
    try { out.ajustesPendientes = ajustesPend("sem", semDe(today())).filter(a => a.per === "2026-11-30").slice(0, 3); } catch (e) { out.ajustesPendientes = "ERROR " + e.message.slice(0, 80); }
    out.errCalc = String(errCalc); return out; });
  console.log(JSON.stringify(o)); console.log("errores JS:", JSON.stringify(errs.slice(0, 3))); await b.close();
})().catch(e => { console.error("FALLO", e.message); process.exit(1); });
