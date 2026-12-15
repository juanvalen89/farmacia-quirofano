// N01 · Matriz COMPLETA de permisos del servidor: cada perfil × cada tipo de registro con plata (leer y escribir),
// más los tipos de stock y configuración. La batería oficial prueba 7 de los 20 tipos protegidos; acá van todos.
// La tabla "esperado" está escrita a mano a partir de lo que la app muestra a cada perfil (PERM de app.html),
// NO se calcula con permisos.js: así, si alguien cambia permisos.js por error, esta prueba lo nota.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { write, docs, uid, usuario, closeDb, req } = require("./_h");
const ROLES = ["circ", "circ2", "adm", "jefa", "dir", "dirv"];
const U = {};
before(async () => { for (const r of ROLES) U[r] = await usuario(r); });
after(closeDb);
// Datos mínimos válidos por tipo (sintéticos).
const F = "2026-12-10";
const DATO = {
  egr: { fecha: F, monto: 10, aquien: "Proveedor Prueba", concepto: "Prueba" }, ingr: { fecha: F, monto: 10, de: "Prueba" },
  transf: { fecha: F, monto: 10, de: "ARS", a: "GAL" }, arqueo: { fecha: F, cta: "ARS", contado: 10 }, sueliq: { persona: "Empleada Prueba", periodo: "2026-11", monto: 10 },
  mcargo: { med: "Dr. Prueba A", fecha: F, monto: 10, tipo: "otro" }, mcobro: { med: "Dr. Prueba A", fecha: F, monto: 10 }, mhist: { med: "Dr. Prueba A", fecha: F },
  mficha: { med: "Dr. Prueba A", campo: "tel", v: "000" }, mmail: { med: "Dr. Prueba A", periodo: "2026-11" }, cierre: { tipo: "sem", per: "2026-11-02", tot: {}, c: {} },
  fac: { prov: "Proveedor Prueba", nro: "1-1", total: 10, fecha: F }, pago: { monto: 10, fecha: F, prov: "Proveedor Prueba" }, xubio: { fac: "x", prov: "Proveedor Prueba" },
  modpr: { esp: "Plástica", mod: "p1", precio: 1 }, ivapl: { pct: 50 }, fuspr: { precio: 1 }, saltomg: { mg: 1 }, vencd: { dias: 7 }, prov: { nombre: "Proveedor Prueba " + uid("p") },
};
// Quién LEE cada grupo (los que no figuran no lo reciben) y quién lo ESCRIBE.
const LEE = { caja: ["adm", "dir", "dirv"], medicos: ["adm", "jefa", "dir", "dirv"], proveedores: ["adm", "jefa", "dir", "dirv"] };
const ESCRIBE = { caja: ["adm", "dir"], medicos: ["adm", "jefa", "dir"], proveedores: ["adm", "jefa", "dir"], precios: ["dir"], vencidos: ["adm", "jefa", "dir"], padron: ["adm", "jefa", "dir"] };
const GRUPO = { egr: "caja", ingr: "caja", transf: "caja", arqueo: "caja", sueliq: "caja", mcargo: "medicos", mcobro: "medicos", mhist: "medicos", mficha: "medicos", mmail: "medicos", cierre: "medicos",
  fac: "proveedores", pago: "proveedores", xubio: "proveedores", modpr: "precios", ivapl: "precios", fuspr: "precios", saltomg: "precios", vencd: "vencidos", prov: "padron" };

test("N01a: ESCRITURA — cada perfil solo puede cargar los tipos con plata que le corresponden (20 tipos × 6 perfiles)", async () => {
  const mal = [];
  for (const [t, g] of Object.entries(GRUPO)) for (const r of ROLES) {
    const esperado = r !== "dirv" && ESCRIBE[g].includes(r) ? 200 : 403;
    const st = (await write(U[r].cookie, [{ id: uid("n1"), data: { t, ...DATO[t], ts: new Date().toISOString() } }])).status;
    if (st !== esperado) mal.push(`${r} escribe ${t}: esperado ${esperado}, dio ${st}`);
  }
  assert.deepEqual(mal, []);
});

test("N01b: LECTURA — cada perfil recibe solo los tipos con plata que puede ver (14 tipos × 6 perfiles)", async () => {
  const ids = {};
  for (const t of Object.keys(GRUPO)) { ids[t] = uid("n1r"); assert.equal((await write(U.dir.cookie, [{ id: ids[t], data: { t, ...DATO[t], ts: new Date().toISOString() } }])).status, 200, t); }
  const mal = [];
  for (const r of ROLES) {
    const visto = new Set((await docs(U[r].cookie)).map(d => d.id));
    for (const [t, g] of Object.entries(GRUPO)) { const esperado = !LEE[g] || LEE[g].includes(r); if (visto.has(ids[t]) !== esperado) mal.push(`${r} ${esperado ? "NO recibe" : "RECIBE"} ${t}`); }
  }
  assert.deepEqual(mal, []);
});

test("N01c: STOCK — ajuste de stock e ingreso de mercadería solo para quien tiene ese permiso en la app (no 'Otra circulante' ni Administración)", async () => {
  // En la app (PERM): 'aj' e 'ing' los tienen circ, jefa y dir. circ2 solo carga cirugías; adm solo mira el stock.
  const mal = [];
  for (const [t, d] of [["aj", { prod: 89, cant: -5, delta: -5, motivo: "prueba" }], ["ing", { prod: 89, cant: 5 }]]) for (const r of ROLES) {
    const esperado = ["circ", "jefa", "dir"].includes(r) ? 200 : 403;
    const id = uid("n1s"), st = (await write(U[r].cookie, [{ id, data: { t, ...d, ts: new Date().toISOString() } }])).status;
    if (st === 200) await write(U.dir.cookie, [{ op: "update", id, data: { anul: { motivo: "limpieza de prueba", ts: new Date().toISOString() } } }]);
    if (st !== esperado) mal.push(`${r} escribe ${t}: esperado ${esperado}, dio ${st}`);
  }
  assert.deepEqual(mal, []);
});

test("N01d: CONFIGURACIÓN — mínimos, IVA de un producto, libro de psicotrópicos y kits no los cambia 'Otra circulante'", async () => {
  const mal = [];
  for (const [t, d] of [["min", { mins: {} }], ["iva", { prod: 89, v: 21 }], ["libro", { prod: 89, hasta: "2026-01-01" }], ["ctrl", { prod: 89, v: "" }]]) {
    const st = (await write(U.circ2.cookie, [{ id: uid("n1c"), data: { t, ...d, ts: new Date().toISOString() } }])).status;
    if (st !== 403) mal.push(`circ2 escribe ${t}: esperado 403, dio ${st}`);
  }
  const k = await req("/api/write", { method: "POST", cookie: U.circ2.cookie, body: { ops: [{ k: "a", op: "set", col: "kits", id: uid("n1k"), data: { nombre: "Kit Prueba " + uid("k"), items: [], anul: { motivo: "prueba" } } }] } });
  if (k.status !== 403) mal.push("circ2 escribe en la colección kits: esperado 403, dio " + k.status);
  assert.deepEqual(mal, []);
});
