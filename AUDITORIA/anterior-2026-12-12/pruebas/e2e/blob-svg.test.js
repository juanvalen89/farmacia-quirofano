// Seguridad de adjuntos: un SVG subido como "foto de factura" se abre en el mismo origen de la app.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { BASE, req, login } = require("../lib/h");
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); });

test("TST-04: abrir un adjunto SVG no debería ejecutar código con la sesión de la usuaria", { todo: "HALLAZGO TST-04: el script del SVG corre y lee /api/docs (XSS almacenado)" }, async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>
    fetch("/api/docs?since=0").then(r=>r.json()).then(d=>{ document.documentElement.setAttribute("data-robado", String(d.docs.length)); });
  </script></svg>`;
  const up = await req("/api/blob", { method: "POST", cookie: C, body: Buffer.from(svg), headers: { "Content-Type": "image/svg+xml" } });
  assert.equal(up.status, 200, "el server aceptó el SVG");
  const ctx = await br.newContext(); const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage();
  await pg.goto(BASE + "/_blob/" + up.data.id); await pg.waitForTimeout(1500);
  const robado = await pg.evaluate(() => document.documentElement.getAttribute("data-robado"));
  console.log("# registros leídos por el script del SVG:", robado);
  await ctx.close();
  assert.equal(robado, null, "el SVG leyó " + robado + " registros de la base con la sesión de quien lo abrió");
});

test("TST-04b: un SVG subido por un MÉDICO desde su portal no debería ejecutarse cuando el equipo lo abre", { todo: "HALLAZGO TST-04: /m/api/blob acepta SVG y el equipo lo abre por /_blob/ sin sandbox" }, async () => {
  const { dirLogin, cookieFrom, write } = require("../lib/h");
  const CD = C + "; " + (await dirLogin(C)).cookie, nom = "Dr. Prueba SVG " + Date.now().toString(36);
  const cod = (await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: nom } })).data.codigo;
  const ml = await req("/medico", { method: "POST", body: new URLSearchParams({ codigo: cod }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false });
  const M = cookieFrom(ml.setCookie, "fqm");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><script>fetch("/api/docs?since=0").then(r=>r.json()).then(d=>document.documentElement.setAttribute("data-robado",String(d.docs.length)))</script></svg>`;
  const up = await req("/m/api/blob", { method: "POST", cookie: M, body: Buffer.from(svg), headers: { "Content-Type": "image/svg+xml" } });
  assert.equal(up.status, 200);
  await req("/m/api/write", { method: "POST", cookie: M, body: { ops: [{ op: "set", col: "mov", id: "f-" + up.data.id.slice(0, 12), data: { t: "mficha", med: nom, campo: "mat", v: "MN 1", blob: up.data.id } }] } });
  const ctx = await br.newContext(); const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage(); await pg.goto(BASE + "/_blob/" + up.data.id); await pg.waitForTimeout(1500);
  const robado = await pg.evaluate(() => document.documentElement.getAttribute("data-robado"));
  console.log("# SVG del médico abierto por el equipo; registros leídos:", robado);
  await ctx.close();
  assert.equal(robado, null);
});
