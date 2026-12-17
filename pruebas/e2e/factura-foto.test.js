// E2E: ingreso de mercadería desde la foto de la factura (pedido de Juan, 2026-12-16).
// La lectura con IA se simula interceptando /api/factura/leer?detalle=1 (en la prueba no hay clave de API):
// se prueba lo que hace la app con lo leído. Producto conocido → se carga solo; desconocido → se vincula
// (y la próxima factura lo reconoce), queda pendiente para la encargada de farmacia o se agrega como nuevo.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, APP_PASSWORD, login, docs } = require("../lib/h");
const OUT = path.join(__dirname, "..", "salida");
const sfx = Date.now().toString(36).slice(-5);
const NRO = "77" + String(Date.now()).slice(-6);
const NITRILO = "GUANTE NITRILO TALLE M CAJA X 100 " + sfx;
// PNG de 1x1: la app la achica y la manda; el contenido no importa porque la lectura está simulada.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==", "base64");
const LEIDA = {
  es_comprobante: true, tipo: "Factura", proveedor: "GF SUR S.A.", cuit: "", punto_venta: "3", numero: NRO, fecha: "2026-12-16",
  precios_con_iva: false, dudas: "",
  items: [
    { descripcion: "Jeringa 10 cc pico comun", codigo: "", cantidad: 50, precio_unitario: 400, iva: 21, lote: "L-" + sfx, vencimiento: "2028-05-31" },
    { descripcion: "JER. DESC. 5ML PICO ROSCA BD X100 " + sfx, codigo: "", cantidad: 2, precio_unitario: 1000, iva: 21, lote: "", vencimiento: "" },
    { descripcion: NITRILO, codigo: "", cantidad: 3, precio_unitario: 9000, iva: 21, lote: "", vencimiento: "" },
    { descripcion: "FLETE", codigo: "", cantidad: 1, precio_unitario: 5000, iva: 21, lote: "", vencimiento: "" },
  ],
};
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function entrar(usuario) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  const errores = []; pg.on("pageerror", e => errores.push(e.message));
  let lecturas = 0;
  await pg.route("**/api/factura/leer?detalle=1", r => { lecturas++; r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(LEIDA) }); });
  await pg.goto(BASE + "/");
  await pg.fill("input[name=clave]", APP_PASSWORD); await pg.click("form button");
  await pg.waitForURL(BASE + "/");
  await pg.click(`[data-a=userpick][data-n="${usuario}"]`);
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced && assetsApi, null, { timeout: 15000 });
  return { ctx, pg, errores, lecturas: () => lecturas };
}
const toast = pg => pg.evaluate(() => document.querySelector("#toast")?.textContent || "");
const sincro = pg => pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0, null, { timeout: 15000 });
async function leer(pg) {
  await pg.click('[data-a=go][data-v=mas]:not([data-s])').catch(() => {});
  await pg.evaluate(() => { S.view = "mas"; S.sub = "ifo"; render(); });
  await pg.setInputFiles("#ifo-foto", { name: "factura.png", mimeType: "image/png", buffer: PNG });
  await pg.click("[data-a=ifoleer]");
  await pg.waitForSelector("[data-a=ifosave]", { timeout: 15000 });
}

test("Foto de factura: lo conocido entra solo, lo nuevo se vincula o queda pendiente (Brenda)", async () => {
  const { ctx, pg, errores, lecturas } = await entrar("Brenda");
  const s89 = await pg.evaluate(() => C.st[89]), s94 = await pg.evaluate(() => C.st[94]);
  await leer(pg);
  assert.equal(lecturas(), 1);
  assert.equal(await pg.$eval('[data-ifo="prov"]', e => e.value), "GF Sur", "reconoce el proveedor por el nombre");
  assert.match(await pg.$eval('[data-ifo="nro"]', e => e.value), new RegExp("00003-" + NRO));
  // 1: conocido por nombre, cantidad y precio con IVA
  assert.equal(await pg.$eval('[data-ifo="q"][data-k="f0"]', e => e.value), "50");
  assert.equal(await pg.$eval('[data-ifo="pu"][data-k="f0"]', e => e.value), "484");
  // 2: no lo conoce; lo busca en la lista y dice que cada caja trae 100
  await pg.fill("#pk-ifo_f1", "jeringa 5 rosca bd");
  await pg.click('#res-ifo_f1 [data-a=pick][data-id="94"]');
  await pg.fill('[data-ifo="fac"][data-k="f1"]', "100");
  assert.equal(await pg.$eval('[data-ifo="q"][data-k="f1"]', e => e.value), "200");
  assert.equal(await pg.$eval('[data-ifo="pu"][data-k="f1"]', e => e.value), "12,1");
  // 4: el flete no va al stock
  await pg.click('[data-a=ifoskip][data-k="f3"]');
  await pg.screenshot({ path: path.join(OUT, "e2e-factura-foto.png"), fullPage: true });
  await pg.click("[data-a=ifosave]");
  assert.match(await toast(pg), /Confirmá que contaste/, "sin la confirmación de quien recibe no guarda");
  await pg.check("#recok-ifo");
  await pg.click("[data-a=ifosave]");
  assert.match(await toast(pg), /2 productos ingresados al stock\. 1 quedaron para identificar/);
  await sincro(pg);
  const D = (await docs(C)).map(d => d.data);
  const i89 = D.find(d => d.t === "ing" && d.prod === 89 && (d.remito || "").includes(NRO));
  assert.ok(i89, "ingreso del conocido"); assert.equal(i89.cant, 50); assert.equal(i89.precio, 484); assert.equal(i89.lote, "L-" + sfx); assert.equal(i89.venc, "2028-05-31"); assert.ok(i89.foto, "guarda la foto"); assert.equal(i89.ctrl, 1, "queda controlado por quien recibió"); assert.equal(i89.por, "Brenda");
  const i94 = D.find(d => d.t === "ing" && d.prod === 94 && (d.remito || "").includes(NRO));
  assert.ok(i94); assert.equal(i94.cant, 200); assert.equal(i94.precio, 12.1);
  const al = D.find(d => d.t === "palias" && d.prod === 94 && (d.desc || "").includes(sfx));
  assert.ok(al, "queda vinculado"); assert.equal(al.factor, 100); assert.equal(al.prov, "GF Sur");
  assert.ok(D.find(d => d.t === "ingpend" && d.desc === NITRILO && !d.hecho), "el desconocido queda pendiente");
  assert.ok(!D.some(d => d.t === "ingpend" && d.desc === "FLETE"), "lo salteado no queda pendiente");
  assert.equal(await pg.evaluate(() => C.st[89]), s89 + 50);
  assert.equal(await pg.evaluate(() => C.st[94]), s94 + 200);

  // La próxima factura con el mismo texto lo reconoce sola, con el mismo factor.
  await leer(pg);
  assert.equal(await pg.$eval('[data-ifo="q"][data-k="f1"]', e => e.value), "200", "segunda vez: conocido con factor 100");
  await pg.click("[data-a=ifoborrar]");

  // Pendiente: aparece en Inicio y la encargada lo agrega como producto nuevo.
  await pg.evaluate(() => { S.view = "inicio"; S.sub = null; render(); });
  assert.ok(await pg.$('[data-a=go][data-s=ifo]'), "Inicio avisa los productos sin identificar");
  await pg.click('[data-a=go][data-s=ifo]');
  const k = await pg.$eval(`[data-a=ifonuevo]`, e => e.dataset.k);
  await pg.click(`[data-a=ifonuevo][data-k="${k}"]`);
  await pg.fill(`[data-ifo="nn"][data-k="${k}"]`, "Guante nitrilo M " + sfx);
  await pg.click(`[data-a=ifonew][data-k="${k}"]`);
  assert.match(await toast(pg), /Producto agregado/);
  await pg.fill(`[data-ifo="fac"][data-k="${k}"]`, "100");
  await pg.click(`[data-a=ifopok][data-k="${k}"]`);
  assert.match(await toast(pg), /Ingresado al stock/);
  await sincro(pg);
  const D2 = (await docs(C)).map(d => d.data);
  const pn = D2.find(d => d.t === "prodn" && d.n === "Guante nitrilo M " + sfx);
  assert.ok(pn, "producto nuevo guardado");
  assert.ok(D2.find(d => d.t === "ingpend" && d.desc === NITRILO).hecho, "pendiente resuelto");
  const ip = D2.find(d => d.t === "ing" && d.prod === pn.pid);
  assert.equal(ip.cant, 300);
  // Otro celular ve el producto nuevo con su stock.
  const b = await entrar("Johana");
  assert.equal(await b.pg.evaluate(id => P[id] && C.st[id], pn.pid), 300);
  await b.ctx.close();
  assert.deepEqual(errores, []);
  await ctx.close();
});
