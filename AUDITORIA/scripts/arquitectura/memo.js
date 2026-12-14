// ARQ2 · Las 3 memorias que se renuevan "cuando cambia S.mov" (provsL, facNC, ajustesPend): ¿se renuevan con un cambio remoto?
// ¿y si alguien modifica un registro de S.mov en el lugar (sin reemplazar la lista)?  Solo 127.0.0.1:4103.
const { chromium } = require("playwright"); const B = "http://127.0.0.1:4103";
(async () => { const b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage();
  await p.goto(B + "/login"); await p.fill("input[name=clave]", "prueba"); await Promise.all([p.waitForNavigation(), p.press("input[name=clave]", "Enter")]);
  await p.evaluate(() => localStorage.setItem("fq_user", JSON.stringify("Agustina Piccoli")));
  await p.goto(B + "/"); await p.waitForFunction(() => typeof S !== "undefined" && S.synced && S.mov.length > 100, null, { timeout: 180000 }); await p.waitForTimeout(1500);
  const nom = "Proveedor Prueba Memo " + Date.now().toString(36);
  const antes = await p.evaluate(n => ({ estaba: provsL().includes(n), ref: S.mov }) && provsL().includes(n), nom);
  await p.evaluate(async n => { await fetch("/api/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ k: "m1", op: "set", col: "mov", id: "arq2-memo-" + Date.now(), data: { t: "prov", nombre: n, cuit: "30-12345678-9", alias: [], por: "x", ts: new Date().toISOString() } }] }) }); }, nom);
  await p.waitForTimeout(8000);
  const despues = await p.evaluate(n => provsL().includes(n), nom);
  // cambio "en el lugar": se agrega un proveedor a la lista existente sin reemplazarla (lo que haría un S.mov.push futuro)
  const enLugar = await p.evaluate(() => { const n = "Proveedor Prueba En Lugar"; provsL(); S.mov.push({ id: "arq2-local", t: "prov", nombre: n, por: "x", ts: new Date().toISOString() }); const visto = provsL().includes(n); S.mov.pop(); return visto; });
  console.log(JSON.stringify({ proveedorNuevoAntes: antes, proveedorNuevoDespuesDeCambioRemoto: despues, proveedorAgregadoEnElLugarSeVe: enLugar }));
  await b.close();
})().catch(e => { console.error("FALLO", e.message); process.exit(1); });
