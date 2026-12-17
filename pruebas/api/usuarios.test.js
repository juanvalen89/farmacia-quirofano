// Usuario y clave por persona (pedido de Juan 2026-12-12; auditoría SEG-01/04/06, TST-14).
"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { req, login, dirLogin, write, docs, uid, cookieFrom, db } = require("../lib/h");
let C, CD;
before(async () => { C = (await login()).cookie; CD = C + "; " + (await dirLogin(C)).cookie; });

const adm = body => req("/api/dir/usuario", { method: "POST", cookie: CD, body });
async function entrar(usuario, clave) {
  const r = await req("/login", { method: "POST", body: new URLSearchParams({ usuario, clave }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false });
  return { ...r, cookie: cookieFrom(r.setCookie, "fqu") };
}
async function nuevo(rol = "circ") {
  const nombre = "Prueba " + uid("u").slice(2);
  assert.equal((await adm({ accion: "crear", nombre, rol })).status, 200);
  const { clave } = (await adm({ accion: "clave", nombre })).data;
  assert.match(clave, /^[A-Z0-9]{5}-[A-Z0-9]{5}$/);
  // Con la clave generada solo se puede poner una propia (Juan 2026-12-17): se pone una y se devuelve esa.
  const propia = "PROPIA" + clave.replace("-", "");
  assert.equal((await req("/api/mi-clave", { method: "POST", cookie: (await entrar(nombre, clave)).cookie, body: { nueva: propia } })).status, 200);
  return { nombre, clave: propia, generada: clave };
}

test("los usuarios de siempre ya existen, sin clave; sin Dirección no se pueden administrar", async () => {
  const r = await req("/api/dir/usuarios", { cookie: CD });
  assert.equal(r.status, 200);
  for (const n of ["Paula", "Johana", "Brenda", "Agustina Piccoli", "Juan"]) assert.ok(r.data.usuarios.some(u => u.nombre === n), n);
  assert.equal((await req("/api/dir/usuarios", { cookie: C })).status, 403);
  assert.equal((await req("/api/dir/usuario", { method: "POST", cookie: C, body: { accion: "crear", nombre: "X", rol: "circ" } })).status, 403);
});

test("cada persona entra con su usuario y su clave; la app abre con su nombre", async () => {
  const u = await nuevo("circ");
  assert.equal((await entrar(u.nombre, "MALA-CLAVE")).status, 401);
  const ok = await entrar(u.nombre.toLowerCase(), u.clave.toLowerCase()); // en minúsculas también entra
  assert.equal(ok.status, 303); assert.ok(ok.cookie);
  const app = await req("/", { cookie: ok.cookie, json: false });
  assert.equal(app.status, 200); assert.match(app.text, new RegExp("FQ_YO=.*" + u.nombre));
  assert.equal((await req("/api/docs", { cookie: ok.cookie })).status, 200);
});

test("lo que carga queda firmado por la persona real, aunque el celular diga otro nombre (SEG-06)", async () => {
  const u = await nuevo("circ"), U = (await entrar(u.nombre, u.clave)).cookie, id = uid("firma");
  assert.equal((await write(U, [{ id, data: { t: "ped", prod: 56, cant: 1, estado: "pendiente", por: "Juan", ts: new Date().toISOString() } }])).status, 200);
  const d = (await docs(U)).find(x => x.id === id);
  assert.equal(d.data.por, u.nombre);
  const h = await db().query("SELECT usuario FROM doc_history WHERE id = $1", [id]);
  assert.equal(h.rows[0].usuario, u.nombre);
});

test("TST-14: salir corta la sesión en el servidor; una cookie copiada deja de servir", async () => {
  const u = await nuevo("circ"), U = (await entrar(u.nombre, u.clave)).cookie;
  assert.equal((await req("/api/docs", { cookie: U })).status, 200);
  assert.equal((await req("/salir", { cookie: U, json: false })).status, 303);
  assert.equal((await req("/api/docs", { cookie: U })).status, 401);
});

test("una clave nueva o desactivar al usuario cierra sus sesiones", async () => {
  const u = await nuevo("circ"), U = (await entrar(u.nombre, u.clave)).cookie;
  await adm({ accion: "clave", nombre: u.nombre });
  assert.equal((await req("/api/docs", { cookie: U })).status, 401);
  assert.equal((await entrar(u.nombre, u.clave)).status, 401, "la clave vieja ya no sirve");
  const v = await nuevo("circ"), V = (await entrar(v.nombre, v.clave)).cookie;
  await adm({ accion: "desactivar", nombre: v.nombre });
  assert.equal((await req("/api/docs", { cookie: V })).status, 401);
  assert.equal((await entrar(v.nombre, v.clave)).status, 401);
});

test("el usuario de directores 'solo ver' no puede grabar (FUN-06)", async () => {
  const u = await nuevo("dirv"), U = (await entrar(u.nombre, u.clave)).cookie;
  const w = await write(U, [{ id: uid("dirv"), data: { t: "egr", monto: 1000, por: u.nombre, ts: new Date().toISOString() } }]);
  assert.equal(w.status, 403);
});

test("no se pueden crear dos usuarios con el mismo nombre ni perfiles inventados", async () => {
  const u = await nuevo("circ2");
  assert.equal((await adm({ accion: "crear", nombre: u.nombre, rol: "circ" })).status, 409);
  assert.equal((await adm({ accion: "crear", nombre: "Otro " + uid(), rol: "superusuario" })).status, 400);
});

test("apagar la clave del equipo deja entrar solo con usuario propio (y se puede volver a encender)", async () => {
  const u = await nuevo("circ"), U = (await entrar(u.nombre, u.clave)).cookie;
  // Para volver a encenderla hace falta Juan con su usuario (perfil 'dir') y la clave de Dirección: se prepara antes.
  const j = await nuevo("dir"), J = (await entrar(j.nombre, j.clave)).cookie, JD = J + "; " + (await dirLogin(J)).cookie;
  assert.equal((await adm({ accion: "clave-comun", activa: false })).status, 200);
  try {
    assert.equal((await req("/api/docs", { cookie: C })).status, 401, "la sesión con la clave del equipo queda afuera");
    assert.equal((await login()).status, 401);
    assert.equal((await req("/api/docs", { cookie: U })).status, 200, "con usuario propio sigue entrando");
  } finally {
    assert.equal((await req("/api/dir/usuario", { method: "POST", cookie: JD, body: { accion: "clave-comun", activa: true } })).status, 200);
  }
  assert.equal((await req("/api/docs", { cookie: C })).status, 200);
});

test("cambiar el perfil de un usuario: queda guardado, cierra su sesión y no se puede con Juan", async () => {
  const u = await nuevo("circ2");
  const e = await entrar(u.nombre, u.clave); assert.ok(e.cookie);
  assert.equal((await adm({ accion: "rol", nombre: u.nombre, rol: "circ" })).status, 200);
  const l = (await req("/api/dir/usuarios", { cookie: CD })).data.usuarios.find(x => x.nombre === u.nombre);
  assert.equal(l.rol, "circ"); assert.equal(l.sesiones, 0);
  assert.equal((await adm({ accion: "rol", nombre: u.nombre, rol: "xx" })).status, 400);
  assert.equal((await adm({ accion: "rol", nombre: "Juan", rol: "circ" })).status, 400);
});

test("clave inicial Golf2026: circulantes y administración la reciben al crearse y no pueden hacer nada hasta cambiarla (Juan 2026-12-17)", async () => {
  for (const rol of ["circ", "circ2", "adm"]) {
    const nombre = "Prueba " + uid("g").slice(2);
    const c = await adm({ accion: "crear", nombre, rol });
    assert.equal(c.status, 200); assert.equal(c.data.claveInicial, "Golf2026");
    const e = await entrar(nombre, "golf 2026"); assert.equal(e.status, 303, rol);
    const U = e.cookie;
    assert.match((await req("/", { cookie: U, json: false })).text, /"temp":true/);
    assert.equal((await req("/api/docs", { cookie: U })).status, 403, "no lee nada");
    assert.equal((await write(U, [{ id: uid("g"), data: { t: "ped", prod: 56, cant: 1, estado: "pendiente" } }])).status, 403, "no graba nada");
    assert.equal((await req("/api/mi-clave", { method: "POST", cookie: U, body: { nueva: "Golf2026" } })).status, 400, "no puede quedarse con la misma");
    assert.equal((await req("/api/mi-clave", { method: "POST", cookie: U, body: { nueva: "MiClave" + rol } })).status, 200);
    assert.equal((await req("/api/docs", { cookie: U })).status, 200, "con su clave ya usa la app");
    assert.equal((await entrar(nombre, "Golf2026")).status, 401, "Golf2026 ya no sirve para ella");
    // Si se la olvida, Juan la vuelve a Golf2026 y tiene que cambiarla otra vez.
    assert.equal((await adm({ accion: "inicial", nombre })).status, 200);
    assert.equal((await req("/api/docs", { cookie: U })).status, 401, "se cerró su sesión");
    const V = (await entrar(nombre, "Golf2026")).cookie;
    assert.equal((await req("/api/docs", { cookie: V })).status, 403);
  }
  const j = "Prueba " + uid("g").slice(2);
  assert.equal((await adm({ accion: "crear", nombre: j, rol: "jefa" })).data.claveInicial, "Golf2026", "la jefa también (Juan 2026-12-17)");
  const d = "Prueba " + uid("g").slice(2);
  assert.equal((await adm({ accion: "crear", nombre: d, rol: "dirv" })).data.claveInicial, null, "directores no");
  assert.equal((await entrar(d, "Golf2026")).status, 401);
});

test("al arrancar, las circulantes, farmacia y administración de siempre ya tienen Golf2026 (una sola vez)", async () => {
  const a = await db().query("SELECT v FROM ajustes WHERE k = 'clave_inicial_2026'");
  assert.ok(a.rows.length);
  for (const n of ["Johana", "Brenda", "Otra circulante", "Silvana García", "Mariela Klug", "María Turienzo", "Agustina Piccoli"]) assert.ok(a.rows[0].v.usuarios.includes(n), n);
  for (const n of ["Paula", "Juan", "Directores (solo ver)"]) assert.ok(!a.rows[0].v.usuarios.includes(n), n);
  const j = await db().query("SELECT v FROM ajustes WHERE k = 'clave_inicial_2026_jefa'");
  assert.deepEqual(j.rows[0].v.usuarios, ["Paula"]);
  assert.equal((await entrar("Paula", "Golf2026")).status, 303);
});
