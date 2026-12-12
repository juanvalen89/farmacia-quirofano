// Concurrencia y cola sin conexión en el navegador real (Playwright + shim.js).
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { BASE, login, write, doc, docs, uid } = require("../lib/h");
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function abrir(usuario) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 } });
  await ctx.addInitScript(u => { if (!localStorage.getItem("fq_user")) localStorage.setItem("fq_user", JSON.stringify(u)); }, usuario);
  const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); await pg.goto(BASE + "/");
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced && S.user, null, { timeout: 15000 });
  return { ctx, pg };
}
const encolar = (pg, id, data) => pg.evaluate(async ([id, data]) => { const db = await window.claude.use("db"); await db.collection("mov").doc(id).set(data); }, [id, data]);
const pend = pg => pg.evaluate(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length);
const rech = pg => pg.evaluate(() => JSON.parse(localStorage.getItem("fqs_rech") || "[]").map(r => r.id));
const esperar = async (fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 500)); } return false; };

test("cola sin conexión: lo cargado sin wifi queda en el celular y se envía UNA vez al volver", async () => {
  const { ctx, pg } = await abrir("Brenda");
  // Al abrir, la app puede encolar sola faltantes automáticos: se espera a que se envíen y se mide desde ahí.
  await esperar(async () => (await pend(pg)) === 0);
  await ctx.setOffline(true);
  const id = uid("off");
  const antes = await pend(pg);
  await encolar(pg, id, { t: "ped", prod: 89, cant: 3, estado: "pendiente", por: "Brenda", ts: new Date().toISOString() });
  await pg.waitForTimeout(1000);
  const n0 = await pend(pg);
  assert.equal(n0, antes + 1);
  const aviso = await pg.textContent("#modo");
  console.log("# aviso sin conexión:", aviso);
  assert.match(aviso, new RegExp("Sin conexión · " + n0 + " sin enviar"));
  assert.equal(await doc(C, id), undefined, "todavía no llegó al servidor");
  await ctx.setOffline(false);
  await pg.evaluate(() => window.dispatchEvent(new Event("online")));
  assert.ok(await esperar(async () => (await pend(pg)) === 0), "la cola se vació");
  const n = (await docs(C)).filter(d => d.id === id).length;
  assert.equal(n, 1);
  await ctx.close();
});

test("dos celulares arman una OC a la vez: el número se repite y luego se corrige solo (fixRepetidos)", async () => {
  const A = await abrir("Johana"), B = await abrir("Brenda");
  const nA = await A.pg.evaluate(() => ocSigNro()), nB = await B.pg.evaluate(() => ocSigNro());
  console.log("# número calculado en cada celular:", nA, nB);
  assert.equal(nA, nB, "con el mismo estado, los dos calculan el mismo número");
  const ia = uid("ocA"), ib = uid("ocB");
  await Promise.all([
    encolar(A.pg, ia, { t: "oc", nro: nA, prov: "Proveedor Prueba 1", lines: [[89, 10, 400]], paso: "armada", por: "Johana", ts: new Date().toISOString() }),
    encolar(B.pg, ib, { t: "oc", nro: nB, prov: "Proveedor Prueba 2", lines: [[56, 2, 16000]], paso: "armada", por: "Brenda", ts: new Date(Date.now() + 5).toISOString() })]);
  const ok = await esperar(async () => { const a = await doc(C, ia), b = await doc(C, ib); return a && b && a.data.nro !== b.data.nro; }, 25000);
  const a = await doc(C, ia), b = await doc(C, ib);
  console.log("# después de sincronizar:", a?.data.nro, b?.data.nro, b?.data.renum ? "renum=" + JSON.stringify(b.data.renum) : "");
  assert.ok(ok, "los números quedaron distintos");
  await A.ctx.close(); await B.ctx.close();
});

test("TST-08: un número de OC repetido debería corregirse aunque su autora no abra la app", { todo: "HALLAZGO TST-08: solo renumera la autora de la orden más nueva; si no abre la app, queda repetido" }, async () => {
  const J = await abrir("Johana");
  const nro = await J.pg.evaluate(() => ocSigNro());
  const ia = uid("ocJ"), ib = uid("ocO");
  await write(C, [{ id: ia, data: { t: "oc", nro, prov: "Proveedor Prueba 1", por: "Johana", ts: "2026-12-12T08:00:00.000Z" } },
    { id: ib, data: { t: "oc", nro, prov: "Proveedor Prueba 2", por: "Paula", ts: "2026-12-12T08:00:01.000Z" } }]);
  await J.pg.waitForTimeout(12000);
  await J.ctx.close();
  const a = await doc(C, ia), b = await doc(C, ib);
  assert.notEqual(a.data.nro, b.data.nro, "siguen las dos como " + a.data.nro);
});

test("TST-06: un lote con un registro inválido no debería descartar los registros válidos que van antes", { todo: "HALLAZGO TST-06: shim.js descarta pend[0] ante cualquier 400 del lote" }, async () => {
  const { ctx, pg } = await abrir("Brenda");
  await ctx.setOffline(true);
  const a = uid("okA"), c = uid("okC");
  await encolar(pg, a, { t: "ped", prod: 89, cant: 1, por: "Brenda", ts: new Date().toISOString() });
  await encolar(pg, "id con espacios", { t: "ped", prod: 56, cant: 1 });
  await encolar(pg, c, { t: "ped", prod: 4, cant: 1, por: "Brenda", ts: new Date().toISOString() });
  await ctx.setOffline(false); await pg.evaluate(() => window.dispatchEvent(new Event("online")));
  await esperar(async () => (await pend(pg)) === 0, 25000);
  const r = await rech(pg), A = await doc(C, a), Cc = await doc(C, c);
  console.log("# rechazados en el celular:", JSON.stringify(r), "| A en servidor:", !!A, "| C en servidor:", !!Cc);
  const barra = await pg.textContent("#syncbar");
  console.log("# aviso:", barra);
  await ctx.close();
  assert.ok(A, "el faltante válido A se perdió (quedó como 'no se guardó')");
});

test("TST-05: un registro que el servidor no puede guardar (500) no debería trabar la cola de todo lo demás", { todo: "HALLAZGO TST-05: la cola reintenta para siempre y nada de lo posterior se envía" }, async () => {
  const { ctx, pg } = await abrir("Brenda");
  const malo = uid("nul"), bueno = uid("desp");
  await encolar(pg, malo, { t: "ped", prod: 89, cant: 1, nota: "texto con \u0000 pegado", por: "Brenda", ts: new Date().toISOString() });
  await encolar(pg, bueno, { t: "cx", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 004", fecha: "2026-12-12", por: "Brenda", ts: new Date().toISOString() });
  await pg.waitForTimeout(15000);
  const p = await pend(pg), modo = await pg.textContent("#modo"), B = await doc(C, bueno);
  console.log("# a los 15 s: pendientes", p, "| encabezado:", modo, "| la cirugía llegó:", !!B);
  await pg.evaluate(() => localStorage.removeItem("fqs_pend")); // limpiar para no afectar otras pruebas
  await ctx.close();
  assert.ok(B, "la cirugía cargada después nunca llegó al servidor");
});

test("DAT-07: un celular que quedó 'adelantado' tras restaurar una copia vuelve a leer todo y no queda ciego", async () => {
  const id = uid("rest");
  await write(C, [{ id, data: { t: "ped", prod: 56, cant: 1, estado: "pendiente", por: "Brenda", ts: new Date().toISOString() } }]);
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 } });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem("ya")) { sessionStorage.setItem("ya", "1"); localStorage.setItem("fq_user", JSON.stringify("Brenda")); localStorage.setItem("fqs_seq", JSON.stringify("999999999999")); localStorage.setItem("fqs_cache", "{}"); } });
  const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); await pg.goto(BASE + "/");
  const ok = await esperar(() => pg.evaluate(i => !!(JSON.parse(localStorage.getItem("fqs_cache") || "{}")["mov/" + i]), id), 15000);
  assert.ok(ok, "el celular recibió el registro después del reinicio de la secuencia");
  await ctx.close();
});
