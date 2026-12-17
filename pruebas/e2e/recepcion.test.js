// E2E: recepción de mercadería por cualquier circulante o Paula (pedido de Juan, 2026-12-17).
// Quien recibe saca la foto de la factura (obligatoria), confirma que contó lo que llegó y queda a su nombre.
// La factura trae el precio de la caja ("CAJA X 100"): la app lo divide y guarda el precio de cada unidad.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
const sfx = Date.now().toString(36).slice(-5);
const NRO = "88" + String(Date.now()).slice(-6);
const AGUJA = 12; // Aguja Hipodermica 21 G (verde)
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==", "base64");
const LEIDA = {
  es_comprobante: true, tipo: "Factura", proveedor: "GF SUR S.A.", cuit: "", punto_venta: "3", numero: NRO, fecha: "2026-12-17",
  precios_con_iva: false, dudas: "",
  items: [{ descripcion: "AGUJA DESC. 21GX1 (25/8) CAJA X 100 " + sfx, codigo: "AGA 2010", cantidad: 4, precio_unitario: 2400, iva: 21, lote: "20250910", vencimiento: "2030-09-01" }],
};
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function entrar(quien) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const errores = []; pg.on("pageerror", e => errores.push(e.message));
  await pg.route("**/api/factura/leer?detalle=1", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(LEIDA) }));
  await pg.goto(BASE + "/");
  await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button"); await pg.waitForURL(BASE + "/");
  await pg.click(`[data-a=userpick][data-n="${quien}"]`);
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced && assetsApi, null, { timeout: 15000 });
  return { ctx, pg, errores };
}
const toast = pg => pg.evaluate(() => document.querySelector("#toast")?.textContent || "");
const sincro = pg => pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });

test("Caja x 100: Johana elige la aguja y la app pone 100 por caja, 400 unidades y el precio de cada aguja", async () => {
  const { ctx, pg, errores } = await entrar("Johana");
  await pg.evaluate(() => { S.view = "mas"; S.sub = "ifo"; render(); });
  await pg.setInputFiles("#ifo-foto", { name: "factura.png", mimeType: "image/png", buffer: PNG });
  await pg.click("[data-a=ifoleer]"); await pg.waitForSelector("[data-a=ifosave]", { timeout: 15000 });
  await pg.evaluate(id => A.pick({ dataset: { id: String(id), ctx: "ifo_f0" } }), AGUJA);
  assert.equal(await pg.$eval('[data-ifo="fac"][data-k="f0"]', e => e.value), "100", "lee 'caja x 100'");
  assert.equal(await pg.$eval('[data-ifo="q"][data-k="f0"]', e => e.value), "400");
  assert.equal(await pg.$eval('[data-ifo="pu"][data-k="f0"]', e => e.value), "29,04", "2400 + IVA = 2904 la caja ÷ 100");
  const sum = await pg.$eval('[data-ifosum="f0"]', e => e.textContent);
  assert.match(sum, /400 unidades/); assert.match(sum, /cada unidad \$\s?29,04/);
  // Llegaron 3 cajas: corrige la cantidad y queda anotada la diferencia con la factura.
  await pg.fill('[data-ifo="q"][data-k="f0"]', "300");
  assert.match(await pg.$eval('[data-ifosum="f0"]', e => e.textContent), /Llegó distinto/);
  await pg.check("#recok-ifo");
  await pg.screenshot({ path: path.join(OUT, "e2e-recepcion-caja-x100.png"), fullPage: true });
  await pg.click("[data-a=ifosave]");
  assert.match(await toast(pg), /1 producto ingresado/);
  await sincro(pg);
  const D = (await docs(C)).map(d => d.data);
  const i = D.find(d => d.t === "ing" && d.prod === AGUJA && (d.remito || "").includes(NRO));
  assert.ok(i); assert.equal(i.cant, 300); assert.equal(i.fq, 400); assert.equal(i.precio, 29.04); assert.equal(i.ctrl, 1); assert.equal(i.por, "Johana"); assert.ok(i.foto);
  assert.equal(D.find(d => d.t === "palias" && (d.desc || "").includes(sfx)).factor, 100);
  // Recepciones: muestra quién recibió y la diferencia.
  await pg.evaluate(() => { S.view = "mas"; S.sub = "recs"; render(); });
  const txt = await pg.textContent("#main");
  assert.match(txt, /Recibió Johana/); assert.match(txt, /la factura decía 400/); assert.match(txt, /Controlado contra la factura/);
  assert.deepEqual(errores, []);
  await ctx.close();
});

test("Una circulante sin permisos de farmacia (Mariela) recibe con foto; sin foto no deja guardar", async () => {
  const { ctx, pg, errores } = await entrar("Mariela Klug");
  assert.ok(await pg.$('[data-a=recibir]'), "ve Recibir mercadería en Inicio");
  // Llegó sin orden: pide la foto o que vino sin papel.
  await pg.evaluate(() => { S.view = "mas"; S.sub = "ing"; render(); });
  await pg.selectOption("#ing-prov", { index: 1 });
  await pg.evaluate(id => { S.ing.prod = id; render(); }, AGUJA);
  assert.equal(await pg.$("#ing-precio"), null, "no ve precios");
  await pg.fill("#ing-cant", "10");
  await pg.click("[data-a=ingsave]");
  assert.match(await toast(pg), /Falta la foto/);
  await pg.setInputFiles('[data-recfoto="ing"]', { name: "remito.png", mimeType: "image/png", buffer: PNG });
  await pg.waitForFunction(() => /Foto guardada/.test(document.getElementById("recfoto-ing")?.textContent || ""), null, { timeout: 15000 });
  await pg.click("[data-a=ingsave]");
  assert.match(await toast(pg), /Confirmá que contaste/);
  await pg.check("#recok-ing");
  await pg.click("[data-a=ingsave]");
  assert.match(await toast(pg), /Ingreso guardado/);
  await sincro(pg);
  const D = (await docs(C)).map(d => d.data);
  const i = D.filter(d => d.t === "ing" && d.prod === AGUJA && d.por === "Mariela Klug").pop();
  assert.ok(i); assert.equal(i.cant, 10); assert.ok(/^[0-9a-f]{32}$/.test(i.foto)); assert.equal(i.ctrl, 1);
  assert.deepEqual(errores, []);
  await ctx.close();
});
