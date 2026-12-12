// Seguridad de adjuntos (SEG-02 / TST-04): un SVG con código no se acepta, y uno viejo ya guardado no se ejecuta.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const { chromium } = require("playwright");
const { BASE, req, login, dirLogin, cookieFrom, db, closeDb } = require("../lib/h");
let br, C;
before(async () => { br = await chromium.launch(); C = (await login()).cookie; });
after(async () => { await br?.close(); await closeDb(); });
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>
  fetch("/api/docs?since=0").then(r=>r.json()).then(d=>{ document.documentElement.setAttribute("data-robado", String(d.docs.length)); });
</script></svg>`;

test("TST-04: el equipo no puede subir un SVG", async () => {
  const up = await req("/api/blob", { method: "POST", cookie: C, body: Buffer.from(SVG), headers: { "Content-Type": "image/svg+xml" } });
  assert.equal(up.status, 415);
});

test("TST-04b: un médico no puede subir un SVG desde su portal", async () => {
  const CD = C + "; " + (await dirLogin(C)).cookie, nom = "Dr. Prueba SVG " + Date.now().toString(36);
  const cod = (await req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: nom } })).data.codigo;
  const ml = await req("/medico", { method: "POST", body: new URLSearchParams({ codigo: cod }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false });
  const M = cookieFrom(ml.setCookie, "fqm");
  const up = await req("/m/api/blob", { method: "POST", cookie: M, body: Buffer.from(SVG), headers: { "Content-Type": "image/svg+xml" } });
  assert.equal(up.status, 415);
});

test("TST-04c: un SVG viejo que ya estaba guardado se descarga y no ejecuta código al abrirlo", async () => {
  const id = crypto.randomBytes(16).toString("hex");
  await db().query("INSERT INTO blobs (id, ctype, data) VALUES ($1,'image/svg+xml',$2)", [id, Buffer.from(SVG)]);
  const r = await req("/_blob/" + id, { cookie: C, json: false });
  assert.equal(r.headers.get("content-type"), "application/octet-stream");
  assert.match(r.headers.get("content-disposition") || "", /attachment/);
  const ctx = await br.newContext({ acceptDownloads: true }); const [n, v] = C.split("="); await ctx.addCookies([{ name: n, value: v, url: BASE }]);
  const pg = await ctx.newPage();
  await pg.goto(BASE + "/").catch(() => {});
  await pg.evaluate(u => { const f = document.createElement("iframe"); f.src = u; document.body.appendChild(f); }, BASE + "/_blob/" + id);
  await pg.waitForTimeout(1500);
  const robado = await pg.evaluate(() => [...document.querySelectorAll("iframe")].map(f => { try { return f.contentDocument?.documentElement?.getAttribute("data-robado"); } catch { return null; } }).find(Boolean) || null);
  await ctx.close();
  assert.equal(robado, null);
});

test("una foto JPG se sigue viendo, con sandbox", async () => {
  const jpg = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=", "base64");
  const up = await req("/api/blob", { method: "POST", cookie: C, body: jpg, headers: { "Content-Type": "image/jpeg" } });
  assert.equal(up.status, 200);
  const r = await req("/_blob/" + up.data.id, { cookie: C, json: false });
  assert.equal(r.headers.get("content-type"), "image/jpeg");
  assert.match(r.headers.get("content-security-policy") || "", /sandbox/);
});
