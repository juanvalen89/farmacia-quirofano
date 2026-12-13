// Etapa 1, PR-G: mails seguros (E1-8) y cuota de archivos (E1-9).
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, write, uid, db, closeDb, usuario } = require("../lib/h");
let C;
before(async () => { C = (await login()).cookie; });
after(closeDb);
const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(400, 65)]).toString("base64");
const mandar = (cookie, med) => req("/api/mail/liq", { method: "POST", cookie, body: { med, periodo: "semana de prueba", pdf: PDF } });

test("E1-8: un mail que cargó el propio médico no se usa hasta que Administración lo confirme", async () => {
  const med = "Dr. Mail " + uid("m");
  await write(C, [{ id: uid("mf"), data: { t: "mficha", med, campo: "mail", v: "atacante@example.com", por: med, ts: new Date().toISOString() } }]);
  const r = await mandar(C, med);
  assert.equal(r.status, 409); assert.equal(r.data.error, "mail-sin-aprobar");
  // Administración lo guarda de nuevo en la ficha: ahora sí (acá no hay cuenta de mail configurada, así que contesta 503).
  const adm = await usuario("adm");
  await write(adm.cookie, [{ id: uid("mf"), data: { t: "mficha", med, campo: "mail", v: "medico@example.com", ts: new Date(Date.now() + 1000).toISOString() } }]);
  assert.equal((await mandar(adm.cookie, med)).status, 503);
});

test("E1-8: una circulante no puede mandar liquidaciones", async () => {
  const u = await usuario("circ");
  assert.equal((await mandar(u.cookie, "Dr. X")).status, 403);
});

test("E1-9: cuota de archivos por día (el portal del médico, más estricta)", async () => {
  const u = await usuario("circ");
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5d3e2b00000000049454e44ae426082", "hex");
  // Simula que ya subió 150 archivos hoy.
  await db().query("INSERT INTO blobs (id, ctype, data, dueno) SELECT md5(random()::text), 'image/png', '\\x00', $1 FROM generate_series(1,150)", [u.nombre]);
  const r = await req("/api/blob", { method: "POST", cookie: u.cookie, body: png, headers: { "Content-Type": "image/png" } });
  assert.equal(r.status, 429); assert.match(r.data.error, /límite/);
  const otro = await usuario("circ");
  assert.equal((await req("/api/blob", { method: "POST", cookie: otro.cookie, body: png, headers: { "Content-Type": "image/png" } })).status, 200, "a otra persona no le afecta");
});
