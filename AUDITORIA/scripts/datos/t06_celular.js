// La cola sin conexión y la copia local del celular, probadas con el shim.js REAL en Chromium (Playwright).
// Base propia (a2_dat_cel). Uso: ./up.sh --nueva a2_dat_cel && DB=a2_dat_cel node t06_celular.js
const { chromium } = require("playwright");
const L = require("./lib");
const B = L.BASE, P = "u" + Date.now().toString(36) + "-";
const sleep = L.sleep;
async function entrar(ctx, B = L.BASE) {
  const p = await ctx.newPage();
  await p.goto(B + "/login"); await p.fill("input[name=clave]", "prueba"); await p.press("input[name=clave]", "Enter");
  await p.waitForLoadState("networkidle"); await p.evaluate(() => localStorage.setItem("fq_user", JSON.stringify("Paula"))); await p.reload(); await p.waitForTimeout(2500);
  return p;
}
const pend = p => p.evaluate(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").map(o => o.op + ":" + o.id.split("-").pop()));
const rech = p => p.evaluate(() => JSON.parse(localStorage.getItem("fqs_rech") || "[]").map(o => o.status + " " + o.op + ":" + o.id.split("-").pop()));
const barra = p => p.evaluate(() => (document.getElementById("syncbar") || {}).textContent || "");
const set = (p, id, data, op = "set") => p.evaluate(async ([id, data, op]) => { const db = await window.claude.use("db"); await db.collection("mov").doc(id)[op](data); }, [id, data, op]);
(async () => {
  const b = await chromium.launch(); let sec = 0;
  const C = (await L.login()).cookie;

  if (!process.env.SOLO || process.env.SOLO.includes("1")) console.log("== 1. Un flujo de varias escrituras seguidas (por ejemplo armar una orden: orden + faltantes): ¿viaja en un solo lote?");
  if (!process.env.SOLO || process.env.SOLO.includes(String(++sec))) { const ctx = await b.newContext(), p = await entrar(ctx); const lotes = [];
    p.on("request", r => { if (r.url().endsWith("/api/write")) lotes.push(JSON.parse(r.postData()).ops.length); });
    await p.evaluate(async P => { const db = await window.claude.use("db"); const c = db.collection("mov");
      c.doc(P + "f1").set({ t: "oc", prov: "Proveedor Prueba SA", items: [[1, 5]], por: "Paula" }); c.doc(P + "f2").set({ t: "ped", prod: 1, cant: 5, por: "Paula" }); c.doc(P + "f3").set({ t: "ped", prod: 2, cant: 5, por: "Paula" }); c.doc(P + "f4").set({ t: "ped", prod: 3, cant: 5, por: "Paula" }); }, P);
    await sleep(1500);
    console.log("4 escrituras del mismo toque → pedidos al servidor:", lotes.length, "con", JSON.stringify(lotes), "registros (cada pedido es una transacción aparte)");
    // corte justo después del primer pedido
    let n = 0; await ctx.route("**/api/write", r => (++n === 1 ? r.continue() : r.abort()));
    await p.evaluate(async P => { const db = await window.claude.use("db"); const c = db.collection("mov");
      c.doc(P + "g1").set({ t: "oc", prov: "Proveedor Prueba SA", items: [[1, 5]], por: "Paula" }); c.doc(P + "g2").set({ t: "ped", prod: 1, cant: 5, oc: P + "g1", estado: "pedido", por: "Paula" }); c.doc(P + "g3").set({ t: "ped", prod: 2, cant: 5, oc: P + "g1", estado: "pedido", por: "Paula" }); }, P);
    await sleep(1200);
    console.log("se corta el wifi después del primer pedido → en el servidor:", L.sql(`select coalesce(string_agg(right(id,2), ',' order by id),'(nada)') from docs where id like '${P}g%'`), "| en la cola del celular:", (await pend(p)).join(", "), "(si ese celular se pierde o se le borran los datos, la orden queda sin sus renglones)");
    await ctx.close(); }

  if (!process.env.SOLO || process.env.SOLO.includes("2")) console.log("== 2. Respuesta perdida: el servidor guardó [alta + cambio] pero el celular no recibió el OK y reenvía");
  if (!process.env.SOLO || process.env.SOLO.includes(String(++sec))) { const ctx = await b.newContext(), p = await entrar(ctx);
    await ctx.route("**/api/write", r => r.abort());
    await set(p, P + "r1", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 1", por: "Paula", ts: "2026-12-10T10:00:00.000Z" });
    await set(p, P + "r1", { items: [[1, 2]], estado: "consumo" }, "update");
    await sleep(300); console.log("en la cola (sin wifi):", (await pend(p)).join(", "));
    await ctx.unroute("**/api/write"); let n = 0;
    await ctx.route("**/api/write", async r => { if (++n === 1) { await r.fetch().catch(() => {}); return r.abort(); } r.continue(); });  // el servidor procesa, la respuesta se pierde
    for (let i = 0; i < 4; i++) { await p.evaluate(() => window.dispatchEvent(new Event("online"))); await sleep(1500); }
    console.log("en el servidor:", L.corto(L.sql(`select data::text from docs where id='${P}r1'`), 150));
    console.log("cola:", JSON.stringify(await pend(p)), "| apartados como 'no se guardó':", JSON.stringify(await rech(p)));
    console.log("aviso:", await barra(p)); await p.click("#syncbar"); await sleep(300);
    console.log("al tocar:", L.corto(await barra(p), 230));
    await p.click("#syncbar"); await sleep(300);
    console.log("segundo toque (cerrar el aviso) → apartados que quedan en el celular:", JSON.stringify(await rech(p)), "| en el servidor queda el aviso:", L.sql(`select count(*)||' fila(s) en doc_history col=rechazo' from doc_history where col='rechazo' and id='${P}r1'`), "| pantalla de la app para verlos: no existe (0 menciones de 'rechazo' en app.html)");
    await ctx.close(); }

  if (!process.env.SOLO || process.env.SOLO.includes("3")) console.log("== 3. Dos pestañas (o la app instalada y el navegador) sin conexión en el mismo celular");
  if (!process.env.SOLO || process.env.SOLO.includes(String(++sec))) { const ctx = await b.newContext(), p1 = await entrar(ctx), p2 = await entrar(ctx);
    await ctx.route("**/api/write", r => r.abort());
    await set(p1, P + "t1", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", por: "Paula" });
    await set(p2, P + "t2", { t: "ing", prod: 1, cant: 5, por: "Paula" });
    await sleep(300);
    console.log("pestaña 1 cargó t1, pestaña 2 cargó t2 → cola guardada en el celular:", JSON.stringify(await pend(p1)), "(la pestaña 2 pisó la cola de la 1)");
    await p1.close(); await p2.close(); await ctx.unroute("**/api/write");
    const p3 = await entrar(ctx); await sleep(1500);
    console.log("se cierran las dos y se vuelve a abrir con wifi → en el servidor:", L.sql(`select coalesce(string_agg(right(id,2), ','),'(nada)') from docs where id like '${P}t%'`), "→ la cirugía t1 SE PERDIÓ sin aviso");
    await ctx.close(); }

  if (!process.env.SOLO || process.env.SOLO.includes("4")) console.log("== 4. Celular con el almacenamiento chico lleno (localStorage) y sin conexión");
  if (!process.env.SOLO || process.env.SOLO.includes(String(++sec))) { const ctx = await b.newContext(), p = await entrar(ctx);
    await ctx.route("**/api/write", r => r.abort());
    await p.evaluate(() => { let s = "x".repeat(1024 * 1024), i = 0; try { for (;;) localStorage.setItem("relleno" + i++, s); } catch (e) {} s = "x".repeat(1024); try { for (;;) localStorage.setItem("rellenito" + i++, s); } catch (e) {} });
    await set(p, P + "q1", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 1", nota: "y".repeat(3000), por: "Paula" });
    await sleep(300);
    console.log("la app muestra:", JSON.stringify(await p.evaluate(() => document.getElementById("modo")?.textContent)), "| franja:", L.corto(await barra(p), 120), "| cola guardada en el celular:", JSON.stringify(await pend(p)));
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("relleno")) localStorage.removeItem(k); });
    await p.close(); await ctx.unroute("**/api/write");   // se cierra la app (o el celular la descarta de memoria) antes de que vuelva el wifi
    const p2 = await entrar(ctx); await sleep(1200);
    console.log("se cierra y se reabre con wifi → en el servidor:", L.sql(`select count(*) from docs where id='${P}q1'`), "(0 = la cirugía se perdió; el celular decía que estaba guardada en el celular)");
    await ctx.close(); }

  if (!process.env.SOLO || process.env.SOLO.includes("5")) console.log("== 5. Copia local (IndexedDB): abrir sin conexión y con muchos datos");
  if (!process.env.SOLO || process.env.SOLO.includes(String(++sec))) { for (let k = 0; k < 16; k++) { const r = await L.raw(C, Array.from({ length: 500 }, (_, i) => L.op(P + "big" + k + "-" + i, { t: "ing", prod: 1 + (i % 50), cant: 1, fecha: "2026-12-10", nota: "z".repeat(2500), por: "Paula" }))); if (r.status !== 200) console.log("siembra:", r.status); }
    const total = +L.sql("select count(*) from docs where col='mov'");
    const ctx = await b.newContext(), p = await entrar(ctx, "http://localhost:" + L.PORT); await sleep(6000); await p.reload(); await sleep(5000);   // localhost: ahí se activa el service worker, como en https
    const idb = () => p.evaluate(() => new Promise(ok => { const r = indexedDB.open("fq_datos", 1); r.onsuccess = () => { const tx = r.result.transaction("kv").objectStore("kv"); const a = tx.get("fqs_cache"), s = tx.get("fqs_seq"); s.onsuccess = () => ok({ docs: Object.keys(a.result || {}).length, mb: +(JSON.stringify(a.result || {}).length / 1e6).toFixed(1), seq: s.result }); }; }));
    console.log("en el servidor:", total, "| copia del celular:", JSON.stringify(await idb()), "| quedó algo en localStorage:", await p.evaluate(() => Object.keys(localStorage).filter(k => /cache|seq/.test(k))));
    await ctx.setOffline(true); await p.reload().catch(e => console.log("recarga:", e.message.split("\n")[0])); await sleep(6000);
    console.log("recarga SIN conexión → movimientos que muestra la app:", await p.evaluate(() => { try { return S.mov.length; } catch (e) { return "error: " + e.message; } }), "de", total, "|", JSON.stringify(await p.evaluate(() => document.getElementById("modo")?.textContent)));
    await ctx.setOffline(false); await ctx.close(); }

  if (!process.env.SOLO || process.env.SOLO.includes("6")) console.log("== 6. Un ingreso sin cantidad (lo que el servidor deja pasar en modo 'registrar') y el stock en pantalla");
  if (!process.env.SOLO || process.env.SOLO.includes(String(++sec))) { await L.raw(C, [L.op(P + "nan", { t: "ing", prod: 1, por: "Paula", fecha: "2026-12-10" })]);
    const ctx = await b.newContext(), p = await entrar(ctx); await sleep(1500);
    console.log("stock del producto 1 en la app:", await p.evaluate(() => { try { return String(C.st[1]) + " (" + (P[1] && P[1].n) + ")"; } catch (e) { return "error: " + e.message; } }));
    await ctx.close(); }

  if (!process.env.SOLO || process.env.SOLO.includes("7")) console.log("== 7. Reloj del celular mal puesto (año 2031): la fecha y la hora del registro las pone el celular");
  if (!process.env.SOLO || process.env.SOLO.includes(String(++sec))) { const ctx = await b.newContext(), p = await entrar(ctx);
    await p.clock.setFixedTime(new Date("2031-05-05T12:00:00Z"));
    const r = await p.evaluate(async () => { try { await addDoc("mov", { t: "ingr", fecha: today(), monto: 1000, medio: "Efectivo", concepto: "reloj" }); return today(); } catch (e) { return "error " + e.message; } });
    await sleep(1500);
    console.log("fecha que puso la app:", r, "→ guardado en el servidor:", L.sql(`select (data->>'fecha')||' ts='||left(data->>'ts',10)||' | hora real del servidor (created_at)='||created_at::date from docs where data->>'concepto'='reloj' order by seq desc limit 1`));
    console.log("avisos de validación por esa fecha:", L.sql(`select count(*) from doc_history h join docs d on d.id=h.id where h.col='validacion' and d.data->>'concepto'='reloj'`), "(0 = el servidor no compara la fecha del celular con la suya)");
    await ctx.close(); }
  await b.close(); await L.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
