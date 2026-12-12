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

test("TST-06: un lote con un registro inválido no debería descartar los registros válidos que van antes", async () => {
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

test("TST-05: un registro que el servidor no puede guardar (500) no debería trabar la cola de todo lo demás", async () => {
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

const idb = (pg, op, k, v) => pg.evaluate(([op, k, v]) => new Promise((ok, ko) => {
  const r = indexedDB.open("fq_datos", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onsuccess = () => { const tx = r.result.transaction("kv", op === "get" ? "readonly" : "readwrite"), st = tx.objectStore("kv");
    if (op === "get") { const q = st.get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); } else { for (const x in v) st.put(v[x], x); tx.oncomplete = () => ok(true); tx.onerror = () => ko(tx.error); } };
  r.onerror = () => ko(r.error);
}), [op, k, v]);

test("DAT-07: un celular que quedó 'adelantado' tras restaurar una copia vuelve a leer todo y no queda ciego", async () => {
  const { ctx, pg } = await abrir("Brenda");
  const id = uid("rest");
  await write(C, [{ id, data: { t: "ped", prod: 56, cant: 1, estado: "pendiente", por: "Brenda", ts: new Date().toISOString() } }]);
  await esperar(async () => (await pend(pg)) === 0);
  // Simula una base restaurada: el celular cree que ya leyó hasta un número que el servidor no tiene.
  await idb(pg, "put", null, { fqs_seq: "999999999999", fqs_cache: {} });
  await pg.reload();
  const ok = await esperar(async () => !!((await idb(pg, "get", "fqs_cache")) || {})["mov/" + id], 15000);
  await ctx.close();
  assert.ok(ok, "el celular recibió el registro después del reinicio de la secuencia");
});

test("C-03: una copia local de más de 5 MB se guarda y la app abre con todos los datos (antes abría casi vacía)", async () => {
  const { ctx, pg } = await abrir("Brenda");
  await esperar(async () => (await pend(pg)) === 0);
  const sq = await idb(pg, "get", "fqs_seq"), cache = await idb(pg, "get", "fqs_cache");
  assert.ok(sq && cache, "la copia local está en IndexedDB");
  // 8 MB de registros extra (más de lo que entra en localStorage) con el mismo número de secuencia.
  const extra = {}; for (let i = 0; i < 4000; i++) extra["mov/relleno_" + i] = { t: "nota", texto: "x".repeat(2000), ts: "2026-01-01T00:00:00Z" };
  await idb(pg, "put", null, { fqs_cache: Object.assign({}, cache, extra), fqs_seq: sq });
  await pg.route("**/api/docs**", r => r.abort());   // sin lectura del servidor: lo que se ve sale solo de la copia del celular
  await pg.reload(); await pg.waitForTimeout(1500);
  const n = await pg.evaluate(async () => { const db = await window.claude.use("db"); return new Promise(ok => { const off = db.collection("mov").onSnapshot(s => { off && off(); ok(s.docs.length); }); }); }).catch(e => "error " + e.message);
  const ls = await pg.evaluate(() => localStorage.getItem("fqs_cache"));
  console.log("# registros en la copia local tras reabrir sin wifi:", n);
  await ctx.close();
  assert.ok(typeof n === "number" && n >= 4000, "la copia grande no se leyó (" + n + ")");
  assert.equal(ls, null, "la copia ya no ocupa localStorage");
});
