// N10 · E2E con USUARIOS PERSONALES (el modo que va a regir cuando se apague la clave común).
// Toda la batería E2E oficial entra con la clave común y elige el nombre de una lista; ninguna recorre las pantallas con
// los datos FILTRADOS por perfil que manda el servidor. Acá: (a) cada perfil abre todas sus pantallas con datos de todo tipo
// cargados y ninguna se rompe; (b) cirugía completa con la clave común APAGADA y firma real.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { BASE, req, write, docs, uid, usuario, cookieDir, dirLogin, closeDb } = require("./_h");
let br, DIR;
const sfx = Date.now().toString(36).slice(-5), F = new Date().toISOString().slice(0, 10), T = new Date().toISOString();
before(async () => {
  br = await chromium.launch(); DIR = await usuario("dir");
  const M = "Dr. Prueba N10 " + sfx, ops = [
    { t: "cx", cirujano: M, pac: "Paciente Prueba A", fecha: F, estado: "entregada", qx: 1, esp: "Oftalmología", mod: "of", ent: [[89, 5], [56, 1]], items: [] },
    { t: "cx", cirujano: M, pac: "Paciente Prueba B", fecha: F, estado: "consumo", qx: 2, esp: "Oftalmología", mod: "of", ent: [[89, 5]], items: [[89, 3, 400]] },
    { t: "cx", cirujano: M, pac: "Paciente Prueba C", fecha: F, estado: "cerrada", qx: 2, esp: "Plástica", mod: "p1", modP: 598000, fac: 12600, hIni: "10:00", hFin: "12:30", ent: [[89, 5]], items: [[89, 3, 400]], dev: [[89, 2]] },
    { t: "ing", prod: 183, cant: 24, precio: 12345.5, lote: "L-" + sfx, venc: "2027-01-31", prov: "Proveedor Prueba", fecha: F },
    { t: "aj", prod: 89, cant: -1, delta: -1, motivo: "Prueba" }, { t: "ped", prod: 56, cant: 2, estado: "pendiente" },
    { t: "oc", prov: "Proveedor Prueba", lines: [[89, 100]], estado: "enviada", fecha: F },
    { t: "prov", nombre: "Proveedor Prueba " + sfx, cuit: "30-71111111-1", alias: [] },
    { t: "fac", prov: "Proveedor Prueba", nro: "A-0001-0000" + sfx, total: 121000, fecha: F, venc: F }, { t: "pago", prov: "Proveedor Prueba", monto: 1000, medio: "Transferencia", fecha: F },
    { t: "mcargo", med: M, tipo: "otro", nota: "Prueba", monto: 5000, fecha: F }, { t: "mcobro", med: M, monto: 100000, medio: "Efectivo", fecha: F },
    { t: "mcobro", med: M, monto: 150000, usd: 100, tc: 1500, medio: "Efectivo", fecha: F }, { t: "mhist", med: M, pac: "Paciente Prueba H", fecha: F, mod: 598000 },
    { t: "egr", aquien: "Proveedor Prueba", concepto: "Prueba", monto: 2500, medio: "Efectivo", fecha: F }, { t: "ingr", de: "Prueba", monto: 9000, medio: "E-cheq", cheq: { cobro: "2027-03-01" }, fecha: F },
    { t: "transf", de: "ARS", a: "GAL", monto: 100, fecha: F }, { t: "arqueo", cta: "ARS", fecha: "2026-01-31", contado: 0, ini: true },
    { t: "sueliq", persona: "Empleada Prueba", periodo: F.slice(0, 7), monto: 100000 }, { t: "cierre", tipo: "sem", per: "2026-01-05", tot: {}, c: {}, fecha: F },
  ].map((d, i) => ({ id: uid("n10"), data: { ...d, por: "x", ts: new Date(Date.now() + i).toISOString() } }));
  assert.equal((await write(DIR.cookie, ops)).status, 200, "siembra");
});
after(async () => { await br?.close(); await closeDb(); });

async function entrar(u) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(), errores = [];
  pg.on("pageerror", e => errores.push(e.message));
  pg.on("console", m => { if (m.type() === "error" && /^pantalla|^compute/.test(m.text())) console.log("#   error de pantalla: " + m.text().split("\n").slice(0, 3).join(" ").slice(0, 260)); });
  await pg.goto(BASE + "/login");
  await pg.fill("input[name=usuario]", u.nombre); await pg.fill("input[name=clave]", u.clave); await pg.click("form button");
  await pg.waitForURL(BASE + "/"); await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  return { ctx, pg, errores };
}
const rota = pg => pg.evaluate(() => [...document.querySelectorAll("h2")].some(h => /No se pudo mostrar esta pantalla/.test(h.textContent)) || (typeof errCalc !== "undefined" && !!errCalc));

for (const rol of ["circ", "circ2", "adm", "jefa", "dir", "dirv"]) {
  test("N10a · perfil '" + rol + "': abre todas sus pestañas y todas las entradas de 'Más' sin que ninguna pantalla se rompa", async () => {
    const u = await usuario(rol), { ctx, pg, errores } = await entrar(u), mal = [];
    assert.equal(await pg.evaluate(() => YO && YO.nombre), u.nombre, "la app abre con el usuario real, sin lista para elegir");
    const tabs = await pg.evaluate(() => [...document.querySelectorAll("nav [data-a=go]")].map(x => x.dataset.v));
    let n = 0;
    for (const t of tabs) {
      if (tabs.length > 1) await pg.click(`nav [data-a=go][data-v="${t}"]`); n++;
      if (await rota(pg)) mal.push("pestaña " + t);
      if (t !== "mas") continue;
      const subs = await pg.evaluate(() => [...document.querySelectorAll("[data-a=go][data-s]")].filter(x => !x.closest("nav")).map(x => x.dataset.s));
      for (const s of subs) { await pg.click('nav [data-a=go][data-v="mas"]'); await pg.click(`[data-a=go][data-s="${s}"]`); n++; if (await rota(pg)) mal.push("Más › " + s); }
    }
    console.log("# " + rol + ": " + tabs.join(",") + " · pantallas abiertas: " + n + (mal.length ? " · ROTAS: " + mal.join(", ") : "") + (errores.length ? " · errores: " + errores.slice(0, 2).join(" | ") : ""));
    await ctx.close();
    assert.deepEqual(mal, []); assert.deepEqual(errores, []);
  });
}

test("N10b · con la clave común APAGADA: una circulante con usuario propio hace la cirugía completa y todo queda firmado con su nombre", async () => {
  const circ = await usuario("circ"), CD = await cookieDir(), JD = DIR.cookie + "; " + (await dirLogin(DIR.cookie)).cookie;
  const MED = "Dr. Prueba N10b " + sfx, PAC = "Paciente Prueba N10b " + sfx;
  assert.equal((await req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "clave-comun", activa: false } })).status, 200);
  try {
    const { ctx, pg, errores } = await entrar(circ);
    const toast = () => pg.evaluate(() => document.querySelector("#toast")?.textContent || "");
    const sincro = () => pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
    const s0 = await pg.evaluate(() => C.st[89]);
    await pg.click("[data-a=cxent]"); await pg.click('[data-a=cxqx][data-v="2"]');
    await pg.fill("#cx-cir", MED); await pg.fill("#cx-pac", PAC);
    await pg.fill("#pk-cx", "Jeringa 10"); await pg.click('[data-a=pick][data-id="89"]'); await pg.fill("#cxq-89", "5"); await pg.press("#cxq-89", "Tab");
    await pg.click("[data-a=cxsave]:not([data-rep])");
    if (/no tiene cuenta/.test(await toast())) await pg.click("[data-a=cxsave]:not([data-rep])");
    assert.match(await toast(), /Canasto entregado/); await sincro();
    let cx = (await docs(DIR.cookie)).find(d => d.data.t === "cx" && d.data.pac === PAC);
    assert.ok(cx, "la entrega llegó al servidor"); assert.equal(cx.data.por, circ.nombre, "firma de la entrega");
    await pg.click(`[data-a=cxcons][data-id="${cx.id}"]`); await pg.fill("#cxq-89", "3"); await pg.press("#cxq-89", "Tab"); await pg.click("[data-a=cxsave]:not([data-rep])");
    assert.match(await toast(), /Consumo guardado/);
    await pg.click(`[data-a=cxcerrar][data-id="${cx.id}"]`); await pg.click(`[data-a=cierreok][data-id="${cx.id}"]`);
    assert.match(await toast(), /Cirugía cerrada/); await sincro();
    cx = (await docs(DIR.cookie)).find(d => d.id === cx.id);
    assert.equal(cx.data.estado, "cerrada"); assert.deepEqual(cx.data.dev, [[89, 2]]);
    assert.equal(await pg.evaluate(() => C.st[89]), s0 - 3, "stock final = inicial − usado");
    const h = (await require("./_h").db().query("SELECT DISTINCT usuario FROM doc_history WHERE id=$1", [cx.id])).rows.map(x => x.usuario);
    assert.deepEqual(h, [circ.nombre], "el historial del servidor tiene que nombrar a la persona real en cada paso");
    assert.equal(await pg.evaluate(() => S.mov.some(m => ["egr", "ingr", "mcobro", "sueliq", "fac"].includes(m.t))), false, "en el celular de la circulante hay registros de plata");
    assert.deepEqual(errores, []);
    await ctx.close();
  } finally {
    assert.equal((await req("/api/dir/usuario", { method: "POST", cookie: JD, body: { accion: "clave-comun", activa: true } })).status, 200, "volver a encender la clave común para las demás pruebas");
  }
});
