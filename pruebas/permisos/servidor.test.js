// Permisos: el servidor NO conoce usuarios ni roles. Los permisos (can(...)) existen solo en el navegador.
// Estas pruebas afirman el comportamiento ESPERADO (seguro); las marcadas TODO fallan hoy y documentan TST-02.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, write, doc, uid, db, closeDb } = require("../lib/h");
let C;
before(async () => { C = (await login()).cookie; });
after(closeDb);
const T = { todo: "HALLAZGO TST-02: el servidor no aplica roles" };

test("la petición no lleva identidad: la única credencial es la clave común (cookie fq)", async () => {
  const { cookie } = await login();
  assert.match(cookie, /^fq=\d+\.[0-9a-f]{64}$/, "la cookie solo tiene vencimiento y firma: no hay usuario");
});

test("TST-02a: un pago de médico (mcobro, solo Administración) no debería aceptarse sin rol", T, async () => {
  const r = await write(C, [{ id: uid("perm"), data: { t: "mcobro", med: "Dr. Prueba A", monto: 1000000, fecha: "2026-12-12", por: "Otra circulante" } }]);
  assert.equal(r.status, 403, "aceptado con status " + r.status);
});

test("TST-02b: cambiar el valor de un módulo (modpr, solo Juan) no debería aceptarse sin rol", T, async () => {
  const r = await write(C, [{ id: uid("perm"), data: { t: "modpr", esp: "Oftalmología", mod: "of", precio: 1, por: "Johana" } }]);
  assert.equal(r.status, 403, "aceptado con status " + r.status);
});

test("TST-02c: el campo 'por' (quién lo cargó) no debería poder falsificarse", T, async () => {
  const id = uid("perm");
  await write(C, [{ id, data: { t: "pago", monto: 5, por: "Juan" } }]);
  assert.notEqual((await doc(C, id)).data.por, "Juan", "quedó firmado como 'Juan' sin serlo");
});

test("TST-02d: anular un registro ajeno debería requerir permiso", T, async () => {
  const id = uid("perm");
  await write(C, [{ id, data: { t: "fac", total: 250000, por: "Agustina Piccoli" } }]);
  const r = await write(C, [{ op: "update", id, data: { anul: { por: "Brenda", motivo: "prueba", ts: new Date().toISOString() } } }]);
  assert.equal(r.status, 403, "una factura de Administración quedó anulada por cualquier sesión (status " + r.status + ")");
});

test("TST-02e: un 'set' no debería poder reemplazar entero un registro existente (borrado lógico de datos)", T, async () => {
  const id = uid("perm");
  await write(C, [{ id, data: { t: "mcobro", med: "Dr. Prueba A", monto: 300000, fecha: "2026-12-01" } }]);
  await write(C, [{ id, data: { t: "nota" } }]); // pisa todo el contenido
  const d = await doc(C, id);
  assert.equal(d.data.monto, 300000, "el pago quedó reemplazado por {t:'nota'}: desaparece de la cuenta del médico");
});

test("el historial (doc_history) guarda la versión anterior? -> solo el cuerpo enviado, sin usuario ni IP", async () => {
  const cols = (await db().query("SELECT column_name FROM information_schema.columns WHERE table_name='doc_history' ORDER BY ordinal_position")).rows.map(r => r.column_name);
  assert.deepEqual(cols, ["hid", "col", "id", "op", "body", "at"]);
  // No hay columna de usuario/IP: la autoría depende de lo que el navegador escriba en 'por'.
});
