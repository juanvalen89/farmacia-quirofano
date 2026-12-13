// Robustez de la interfaz ante datos que el servidor acepta sin validar.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { chromium } = require("playwright");
const { BASE, login, write, uid } = require("../lib/h");
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

async function inicio(usuario) {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 } });
  const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
  await pg.goto(BASE + "/"); await pg.click(`[data-a=userpick][data-n="${usuario}"]`); await pg.waitForTimeout(1500);
  const main = (await pg.textContent("main")).replace(/\s+/g, " ");
  await pg.screenshot({ path: path.join(__dirname, "..", "salida", "robustez-" + usuario.split(" ")[0] + ".png") });
  await ctx.close(); return { main, errs };
}

test("TST-12: un pago de médico con fecha en formato dd/mm/aaaa no debería trabar la app de Administración y Dirección", { todo: "HALLAZGO TST-12: vencidos()/semFin() tira RangeError y la pantalla queda en '¿Quién sos?'" }, async () => {
  const id = uid("fecha");
  // Así lo guardaría la importación de historial (histimp, app.html:1745) si la planilla trae la fecha como 15/11/2026.
  await write(C, [{ id, data: { t: "mcobro", med: "Dr. Prueba Fecha", fecha: "15/11/2026", monto: 1000, medio: "Transferencia", por: "Juan", ts: new Date().toISOString() } },
    { id: uid("cg"), data: { t: "mcargo", med: "Dr. Prueba Fecha", tipo: "otro", fecha: "2026-11-01", monto: 5000, nota: "prueba", ts: new Date().toISOString() } }]);
  const res = {};
  for (const u of ["Agustina Piccoli", "Juan", "Paula"]) res[u] = await inicio(u);
  for (const [u, r] of Object.entries(res)) console.log("#", u, "| errores:", r.errs.join(";") || "-", "| pantalla:", r.main.slice(0, 70));
  // Limpieza: anular el registro devuelve la app a la normalidad (también lo verificamos).
  await write(C, [{ op: "update", id, data: { anul: { por: "prueba", motivo: "limpieza", ts: new Date().toISOString() } } }]);
  const despues = await inicio("Agustina Piccoli");
  console.log("# Agustina después de anular el registro:", despues.errs.join(";") || "sin errores", "|", despues.main.slice(0, 50));
  assert.deepEqual(res["Agustina Piccoli"].errs, [], "Administración no puede entrar a Inicio");
  assert.deepEqual(res["Juan"].errs, [], "Dirección no puede entrar a Inicio");
});

test("TST-12 (por la interfaz): una cirugía guardada con la fecha borrada no debería trabar Inicio de Administración", { todo: "HALLAZGO TST-12: cxsave no valida la fecha; con fecha vacía Agustina y Juan quedan en '¿Quién sos?'" }, async () => {
  const ctx = await br.newContext({ viewport: { width: 420, height: 900 } });
  const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); await pg.goto(BASE + "/"); await pg.click('[data-a=userpick][data-n="Brenda"]');
  await pg.waitForFunction(() => typeof S !== "undefined" && S.synced);
  const pac = "Paciente Prueba " + uid("sf");
  await pg.click("nav [data-a=go][data-v=cx]"); await pg.click("[data-a=cxdir]");
  await pg.fill("#cx-fecha", "");               // la circulante borra la fecha sin querer
  await pg.fill("#cx-cir", "Dr. Prueba Sin Fecha"); await pg.fill("#cx-pac", pac);
  await pg.fill("#pk-cx", "Jeringa 10"); await pg.click('[data-a=pick][data-id="89"]');
  await pg.click("[data-a=cxsave]:not([data-rep])");
  const t = await pg.evaluate(() => document.querySelector("#toast")?.textContent || "");
  console.log("# aviso al guardar sin fecha:", t);
  await pg.waitForFunction(() => JSON.parse(localStorage.getItem("fqs_pend") || "[]").length === 0);
  const cx = await pg.evaluate(p => S.mov.find(m => m.pac === p), pac);
  await ctx.close();
  const r = cx ? await inicio("Agustina Piccoli") : { errs: [], main: "" };
  console.log("# cirugía guardada:", !!cx, "fecha:", JSON.stringify(cx?.fecha), "estado:", cx?.estado, "| Agustina:", r.errs.join(";") || "-", "|", r.main.slice(0, 40));
  if (cx) await write(C, [{ op: "update", id: cx.id, data: { anul: { por: "prueba", motivo: "limpieza", ts: new Date().toISOString() } } }]);
  assert.deepEqual(r.errs, [], "Administración no puede entrar a Inicio");
});
