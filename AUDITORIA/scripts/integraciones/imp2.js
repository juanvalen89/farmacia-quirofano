// Importación y exportación de Caja y Facturas en el navegador real (Playwright): duplicados, ida y vuelta, fórmulas en CSV, formato argentino.
const { chromium } = require("playwright"); const fs = require("fs"); const { h, out } = require("./comun");
const B = "http://127.0.0.1:4110";
async function abrir(b) { const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage(); p.on("pageerror", e => out("PAGEERR", e.message));
  await p.goto(B + "/login"); await p.fill("input[name=clave]", "prueba"); await Promise.all([p.waitForNavigation(), p.press("input[name=clave]", "Enter")]);
  await p.evaluate(() => localStorage.setItem("fq_user", JSON.stringify("Agustina Piccoli"))); await p.reload(); await p.waitForTimeout(3000); return { ctx, p }; }
async function previa(p, file) { await p.evaluate(() => { S.view = "caja"; cajaS().tab = "imp"; render(); }); await p.setInputFiles("#imp-file", file); await p.click("[data-a=impleer]"); await p.waitForTimeout(700);
  return p.evaluate(() => { const I = cajaS().imp; return I.err || I.rows.map(x => ({ fila: x.fila, t: x.doc.t, quien: x.doc.aquien || x.doc.med || x.doc.de, monto: x.doc.monto, usd: x.doc.usd, tc: x.doc.tc, concepto: x.doc.concepto, errs: x.errs, dup: x.dup })); }); }
const cargar = async p => { await p.click("[data-a=impok]"); await p.waitForTimeout(1500); return p.evaluate(() => (document.querySelector("#toast,.toast") || {}).textContent || ""); };
(async () => {
  const b = await chromium.launch(), db = h.db(); const A = await abrir(b);
  out("usuario en pantalla:", await A.p.evaluate(() => S.user), "· puede caja:", await A.p.evaluate(() => can("caja")));
  out("== F parser de montos =="); out(await A.p.evaluate(() => ["1000.33", "1.234,56", "1,5", "12.5", "1.455", "1455.5", "1,234.56", "5.000", "0,5"].map(x => x + " → " + pm(x)).join("   ")));
  out("\n== A importar caja.csv (4 filas; la 2 y la 3 son iguales y legítimas) =="); let pv = await previa(A.p, "caja.csv"); out("vista previa:", pv.map(x => [x.fila, x.t, x.quien, x.monto, "errs:" + x.errs.join("/"), "dup:" + x.dup].join(" ")));
  out("aviso:", await cargar(A.p)); out("en la base:", (await db.query("select data->>'t' t, coalesce(data->>'aquien',data->>'med') q, data->>'monto' m, count(*)::int n from docs where data->>'imp'='caja.csv' group by 1,2,3 order by 2")).rows.map(x => [x.t, x.q, x.m, "×" + x.n].join(" ")));
  await A.p.waitForTimeout(5500);
  out("\n== B reimportar el mismo archivo en el mismo celular =="); pv = await previa(A.p, "caja.csv"); out("vista previa dup:", pv.map(x => x.dup).join(","), "· ¿hay botón de cargar?", !!(await A.p.$("[data-a=impok]")));
  out("\n== C dos celulares importan caja2.csv; el segundo sin señal =="); const C2 = await abrir(b);
  out("A dup:", (await previa(A.p, "caja2.csv")).map(x => x.dup).join(","), "· B dup:", (await previa(C2.p, "caja2.csv")).map(x => x.dup).join(","));
  await C2.ctx.setOffline(true); out("A:", await cargar(A.p)); out("B (sin señal):", await cargar(C2.p)); await C2.ctx.setOffline(false); await C2.p.waitForTimeout(9000);
  out("en la base:", (await db.query("select data->>'t' t, coalesce(data->>'aquien',data->>'med') q, data->>'monto' m, count(*)::int n from docs where data->>'imp'='caja2.csv' group by 1,2,3 order by 2")).rows.map(x => [x.t, x.q, x.m, "×" + x.n].join(" ")));
  await C2.ctx.close();

  out("\n== D exportar Caja a CSV: fórmulas, centavos y dólares; y volver a importar ese mismo archivo ==");
  const C = (await h.login()).cookie, ts = new Date().toISOString();
  await h.write(C, [{ id: h.uid("e"), data: { t: "egr", fecha: "2026-11-03", monto: 1234.56, aquien: "=HYPERLINK(\"http://sitio.invalid/?d=\"&A2;\"Ver comprobante\")", concepto: "+5491100000000", cat: "Varios", medio: "Efectivo", fact: "B", nota: "@SUM(1+1)", por: "Agustina Piccoli", ts } },
    { id: h.uid("e"), data: { t: "egr", fecha: "2026-11-04", usd: 1000.33, tc: 1455.5, monto: 1455980.32, aquien: "Proveedor Prueba USD", concepto: "Repuesto", cat: "Varios", medio: "Efectivo", fact: "A", por: "Agustina Piccoli", ts } },
    { id: h.uid("f"), data: { t: "fac", prov: "=cmd|' /C calc'!A0", nro: "00001-00000012", fecha: "2026-11-05", total: 12.5, imp: { cuit: "30-11111111-8", letra: "A", n21: 10.33, iva21: 2.17 }, por: "Agustina Piccoli", ts } }]);
  await A.p.waitForTimeout(6000);
  await A.p.evaluate(() => { S.view = "caja"; cajaS().tab = "mov"; S.caja.mes = "2026-11"; render(); });
  let [dl] = await Promise.all([A.p.waitForEvent("download"), A.p.evaluate(() => A.cajacsv ? A.cajacsv() : ACT.cajacsv())]).catch(e => [null, out("no pude disparar cajacsv:", e.message)]);
  if (dl) { const f = "/tmp/int2/caja-2026-11.csv"; await dl.saveAs(f); const txt = fs.readFileSync(f, "utf8"); out("CSV de caja:\n" + txt.replace(/^﻿/, ""));
    await h.req("/x"); // nada
    pv = await previa(A.p, f); out("reimportar ese CSV → vista previa:", Array.isArray(pv) ? pv.map(x => [x.fila, x.t, "monto " + x.monto, "usd " + x.usd, "tc " + x.tc, "errs:" + x.errs.join("/"), "dup:" + x.dup].join(" ")) : pv); }
  out("\n== E exportar Facturas a CSV ==");
  await A.p.evaluate(() => { S.view = "fac"; render(); });
  [dl] = await Promise.all([A.p.waitForEvent("download"), A.p.evaluate(() => (typeof ACT !== "undefined" ? ACT : A).faccsv())]).catch(e => [null, out("no pude disparar faccsv:", e.message)]);
  if (dl) { const f = "/tmp/int2/facturas.csv"; await dl.saveAs(f); const l = fs.readFileSync(f, "utf8").replace(/^﻿/, "").split("\r\n"); out(l[0]); out(l.filter(x => /cmd|00000012/.test(x)).join("\n")); }
  await b.close(); await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
