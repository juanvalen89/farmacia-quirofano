// E2E (Playwright, Chromium, celular 420x900): tres flujos críticos completos por la interfaz real.
// Entra por /login con la clave, elige usuario en la app y verifica en el servidor (/api/docs) lo guardado.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
let br, C;
const sfx = Date.now().toString(36).slice(-5);
const MED = "Dr. Prueba E2E " + sfx, PAC = "Paciente Prueba " + sfx;

before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function entrar(usuario) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  const errores = []; pg.on("pageerror", e => { errores.push(e.message); console.log("# error en la página:", (e.stack || "").split("\n").slice(0, 4).join(" | ")); });
  await pg.goto(BASE + "/");
  assert.match(pg.url(), /\/login$/, "sin sesión manda a /login");
  await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button");
  await pg.waitForURL(BASE + "/");
  await pg.click(`[data-a=userpick][data-n="${usuario}"]`);
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 15000 });
  return { ctx, pg, errores };
}
const toast = pg => pg.evaluate(() => document.querySelector("#toast")?.textContent || "");
const sincro = pg => pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
const stock = (pg, id) => pg.evaluate(id => C.st[id], id);

test("E2E 1 · Cirugía completa: entrega del canasto → consumo → cierre con devolución (Brenda)", async () => {
  const { ctx, pg, errores } = await entrar("Brenda");
  const s0 = { j: await stock(pg, 89), e: await stock(pg, 56) };
  await pg.click("[data-a=cxent]");
  await pg.click('[data-a=cxqx][data-v="2"]');
  await pg.fill("#cx-cir", MED); await pg.fill("#cx-pac", PAC);
  await pg.fill("#pk-cx", "Jeringa 10"); await pg.click('[data-a=pick][data-id="89"]');
  await pg.fill("#cxq-89", "5"); await pg.press("#cxq-89", "Tab");
  await pg.fill("#pk-cx", "Equipo oftalmo"); await pg.click('[data-a=pick][data-id="56"]');
  await pg.click("[data-a=cxsave]:not([data-rep])");
  // E2-4: un médico nuevo parecido a otro con cuenta pide confirmar con un segundo toque
  if (/no tiene cuenta/.test(await toast(pg))) await pg.click("[data-a=cxsave]:not([data-rep])");
  assert.match(await toast(pg), /Canasto entregado/);
  await sincro(pg);
  let cx = (await docs(C)).find(d => d.data.t === "cx" && d.data.pac === PAC);
  assert.ok(cx, "la entrega llegó al servidor"); assert.equal(cx.data.estado, "entregada");
  assert.deepEqual(cx.data.ent, [[89, 5], [56, 1]]);
  assert.equal(await stock(pg, 89), s0.j - 5, "con el canasto afuera se descuenta lo entregado");

  await pg.click(`[data-a=cxcons][data-id="${cx.id}"]`);
  await pg.fill("#cxq-89", "3"); await pg.press("#cxq-89", "Tab");
  await pg.click("[data-a=cxsave]:not([data-rep])");
  assert.match(await toast(pg), /Consumo guardado/);
  await pg.click(`[data-a=cxcerrar][data-id="${cx.id}"]`);
  assert.equal(await pg.getAttribute("#dev-89", "placeholder"), "2", "propone que vuelvan 2 jeringas");
  await pg.screenshot({ path: path.join(OUT, "e2e-cirugia-cierre.png") });
  await pg.click(`[data-a=cierreok][data-id="${cx.id}"]`);
  assert.match(await toast(pg), /Cirugía cerrada. Todo coincide/);
  await sincro(pg);
  cx = (await docs(C)).find(d => d.id === cx.id);
  assert.equal(cx.data.estado, "cerrada"); assert.deepEqual(cx.data.dev, [[89, 2]]);
  assert.equal(cx.data.items.find(i => i[0] === 89)[1], 3);
  const vig = await pg.evaluate(() => modPrecio("Oftalmología", "of"));
  const tocado = (await docs(C)).some(d => d.data.t === "modpr" && !d.data.anul);
  assert.equal(cx.data.modP, vig, "la cirugía guarda el valor del módulo vigente");
  if (!tocado) assert.equal(vig, 598000, "base limpia: tarifario $ 598.000");
  assert.equal(cx.data.fac, 0, "jeringas y equipo están incluidos en el módulo: nada extra para facturar");
  assert.equal(await stock(pg, 89), s0.j - 3, "stock final = inicial − usado");
  assert.equal(await stock(pg, 56), s0.e - 1);
  assert.deepEqual(errores, []);
  await ctx.close();
});

test("E2E 2 · Ingreso de mercadería con lote, vencimiento y precio en formato argentino (Brenda)", async () => {
  const { ctx, pg, errores } = await entrar("Brenda");
  const s0 = await stock(pg, 183);
  await pg.click('nav [data-a=go][data-v=mas]');
  await pg.click('[data-a=go]:has-text("Ingreso de mercadería")');
  await pg.selectOption("#ing-prov", { index: 1 });
  await pg.fill("#ing-rem", "R-" + sfx);
  await pg.fill("#pk-ing", "Vicryl 5-0"); await pg.click('[data-a=pick][data-id="183"]');
  await pg.fill("#ing-cant", "24");
  await pg.fill("#ing-precio", "12.345,50");
  await pg.fill("#ing-lote", "L-" + sfx);
  await pg.fill("#ing-venc", "2028-06-30");
  await pg.check("[data-ingsp]"); // vino sin papel (la foto se prueba en recepcion.test.js)
  await pg.check("#recok-ing");
  await pg.click("[data-a=ingsave]");
  let t = await toast(pg);
  if (/muy distinto/.test(t)) { await pg.click("[data-a=ingsave]"); t = await toast(pg); } // confirma precio fuera de rango
  assert.match(t, /Ingreso guardado/);
  await sincro(pg);
  const ing = (await docs(C)).find(d => d.data.t === "ing" && d.data.remito === "R-" + sfx);
  assert.ok(ing); assert.equal(ing.data.cant, 24); assert.equal(ing.data.precio, 12345.5, "'12.345,50' se guarda como 12345.5");
  assert.equal(ing.data.lote, "L-" + sfx); assert.equal(ing.data.venc, "2028-06-30");
  assert.equal(await stock(pg, 183), s0 + 24);
  const venc = await pg.evaluate(() => vencProd(183));
  assert.ok(venc && venc.v <= "2028-06-30", "el lote aparece en vencimientos");
  await pg.screenshot({ path: path.join(OUT, "e2e-ingreso.png") });
  assert.deepEqual(errores, []);
  await ctx.close();
});

test("E2E 3 · Cobro a un médico: Administración registra un pago y baja el saldo (Agustina)", async () => {
  const { ctx, pg, errores } = await entrar("Agustina Piccoli");
  await pg.click('nav [data-a=go][data-v=mas]');
  await pg.click('[data-a=go]:has-text("Cuenta de cada médico")');
  await pg.click(`[data-a=ctamed][data-n="${MED}"]`);
  const cx = (await docs(C)).find(d => d.data.t === "cx" && d.data.cirujano === MED);
  assert.ok(cx, "necesita la cirugía del E2E 1");
  // lo que calcula la app (desde el 22/12/2026 un oftalmólogo externo paga $ 718.000 aunque modP diga 598.000)
  const deuda0 = await pg.evaluate(i => liqCx(S.mov.find(m => m.id === i)).tot, cx.id);
  const fmt = n => n.toLocaleString("es-AR", { maximumFractionDigits: 2 });
  assert.ok((await pg.textContent("body")).includes(fmt(deuda0)), "la cirugía aparece en la cuenta con $ " + fmt(deuda0));
  await pg.fill("#cp-monto", "150.000,50");
  const lectura = await pg.evaluate(() => document.querySelector("#cp-monto").parentElement.textContent);
  assert.match(lectura, /Se guarda: \$ 150\.000,5/, "lectura en vivo del monto");
  await pg.click("[data-a=ctapago]");
  // Si el pago supera la deuda (depende de los precios de módulo de la base), la app pide confirmar (B-12): se confirma.
  if (/mayor que lo que debe/.test(await toast(pg))) { console.log("# pide confirmar el pago mayor que la deuda"); await pg.click("[data-a=ctapago]"); await pg.waitForFunction(() => /Pago registrado/.test(document.querySelector("#toast")?.textContent || ""), null, { timeout: 5000 }).catch(() => {}); }
  assert.match(await toast(pg), /Pago registrado/);
  await sincro(pg);
  const p = (await docs(C)).find(d => d.data.t === "mcobro" && d.data.med === MED);
  assert.ok(p); assert.equal(p.data.monto, 150000.5); assert.equal(p.data.por, "Agustina Piccoli");
  await pg.waitForTimeout(500);
  const txt1 = await pg.textContent("body");
  const esp = deuda0 - 150000.5;
  assert.ok(txt1.includes("saldo $ " + fmt(Math.round(esp))) || txt1.includes("saldo $ " + fmt(esp)), "saldo esperado $ " + fmt(esp));
  // Monto "chico" (posible error de miles): pide confirmación.
  await pg.fill("#cp-monto", "500"); await pg.click("[data-a=ctapago]");
  assert.match(await toast(pg), /Es un monto chico/);
  await pg.screenshot({ path: path.join(OUT, "e2e-cobro.png") });
  assert.deepEqual(errores, []);
  await ctx.close();
});
