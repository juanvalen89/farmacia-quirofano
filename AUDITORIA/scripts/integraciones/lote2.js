// INT-04: cola sin conexión con un registro inválido en el medio. ¿Se pierden los buenos?
const { chromium } = require("playwright"); const { h, out } = require("./comun");
(async () => { const b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage();
  await p.goto("http://127.0.0.1:4110/login"); await p.fill("input[name=clave]", "prueba"); await Promise.all([p.waitForNavigation(), p.press("input[name=clave]", "Enter")]);
  await p.waitForTimeout(2500); await ctx.setOffline(true); const s = Date.now().toString(36);
  await p.evaluate(async s => { const db = await window.claude.use("db");
    await db.collection("mov").doc("lote_ok_1" + s).set({ t: "egr", monto: 111, fecha: "2026-12-12", aquien: "Prueba 1" });
    await db.collection("mov").doc("lote_ok_2" + s).set({ t: "egr", monto: 222, fecha: "2026-12-12", aquien: "Prueba 2" });
    await db.collection("mov").doc("lote invalido" + s).set({ t: "egr", monto: 333 });
    await db.collection("mov").doc("lote_ok_3" + s).set({ t: "egr", monto: 444, fecha: "2026-12-12", aquien: "Prueba 3" }); }, s);
  out("en cola sin señal:", await p.evaluate(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").map(o => o.id).join(",")));
  await ctx.setOffline(false); await p.waitForTimeout(14000);
  out("cola después:", await p.evaluate(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").map(o => o.id).join(",")) || "(vacía)");
  out("apartados:", await p.evaluate(() => JSON.parse(localStorage.getItem("fqs_rech") || "[]").map(o => o.id + " (" + o.status + ")").join(",")));
  out("en la base:", (await h.db().query("select id from docs where id like 'lote%' and id like $1 order by id", ["%" + s])).rows.map(x => x.id));
  out("historial de rechazos en el servidor:", (await h.db().query("select id, body->>'status' st, usuario from doc_history where col='rechazo' and id like $1", ["%" + s])).rows);
  await b.close(); await h.closeDb(); })().catch(e => { console.error(e); process.exit(1); });
