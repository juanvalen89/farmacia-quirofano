// Permisos aplicados en el servidor (auditoría C-01, etapa 1: E1-2).
// Hasta ahora los permisos eran solo de pantalla: cualquiera con la clave podía leer y escribir todo.
// Este módulo dice, para cada perfil, qué tipos de registro puede LEER y cuáles puede ESCRIBIR.
// Es la misma tabla de permisos de public/app.html (PERM): si cambia allá, hay que cambiarla acá.
"use strict";

const TODOS = ["cx", "farm", "stock", "ing", "aj", "uso", "ped", "armaoc", "pedir", "compra", "admin", "fact", "rep", "kits", "precios", "libro", "ctrl", "control", "verctrl", "min", "anultodo", "caja", "cajaver", "carro"];
const PERM = {
  circ: ["cx", "farm", "stock", "ing", "aj", "uso", "ped", "armaoc", "precios", "libro", "kits", "carro"],
  circ2: ["cx", "stock", "uso", "carro", "ing"],   // ven el stock sin precios; "uso" = salida para uso diario (Juan, 2026-12-16); "ing" = reciben mercadería con foto (Juan, 2026-12-17)
  adm: ["stock", "admin", "fact", "rep", "precios", "verctrl", "caja", "cajaver"],
  // Farmacia y administración separadas (Juan, 2026-12-16): la jefa de quirófano ya no ve ni carga lo de administración
  // (facturas y pagos a proveedores, lo que se cobra a los médicos). Esa parte queda en prueba, solo para Agustina y Juan.
  jefa: TODOS.filter(p => !["armaoc", "caja", "cajaver", "admin", "fact"].includes(p)),
  dirv: ["cajaver"],
  dir: TODOS,
};
// "rol:dir" = solo ese perfil (por ejemplo, los precios de los módulos: en la app solo los cambia Juan).
const can = (rol, ...ps) => ps.some(p => p.startsWith("rol:") ? p.slice(4) === rol : (PERM[rol] || []).includes(p));

// Grupos de registros con plata. Lo demás (cirugías, stock, compras, kits, configuración) lo leen todos.
const GRUPOS = {
  caja: { tipos: ["egr", "ingr", "transf", "arqueo", "sueliq"], leer: ["caja", "cajaver"], escribir: ["caja"] },
  medicos: { tipos: ["mcargo", "mcobro", "mhist", "mficha", "mmail", "cierre"], leer: ["fact", "caja", "cajaver"], escribir: ["admin", "caja"] },
  proveedores: { tipos: ["fac", "pago", "xubio"], leer: ["admin", "caja", "cajaver"], escribir: ["admin", "caja"] },
  // Valores que cambian lo que se cobra: solo Dirección (en la app, solo Juan).
  precios: { tipos: ["modpr", "ivapl", "fuspr", "saltomg"], leer: null, escribir: ["rol:dir"] },
  vencidos: { tipos: ["vencd"], leer: null, escribir: ["admin"] },
  // Cirujanos de plástica con arreglo previo (Juan, 2026-12-17): los carga administración; los lee quien liquida.
  arreglos: { tipos: ["arreglo", "ofsoc"], leer: ["fact", "caja", "cajaver"], escribir: ["admin"] },
  // Padrón de proveedores (CUIT y otros nombres): lo leen todos (eligen proveedor en las órdenes); lo cargan Administración y Compras.
  padron: { tipos: ["prov"], leer: null, escribir: ["admin", "compra"] },
  // A quién le toca el recuento al azar y qué medicamento es crítico: lo cambian Paula o Juan.
  conteo: { tipos: ["cntq", "crit"], leer: null, escribir: ["control"] },
  // Carros de paro (Juan, 2026-12-16): stock aparte que controlan las circulantes, Paula y Juan.
  carros: { tipos: ["carro", "carrox"], leer: null, escribir: ["carro"] },
};
const GRUPO_DE = {};
for (const [g, x] of Object.entries(GRUPOS)) for (const t of x.tipos) GRUPO_DE[t] = g;

// Tipos de "mov" que este perfil NO recibe. null = recibe todo (clave común o Dirección).
function ocultos(yo) {
  if (!yo || !yo.nombre) return null;            // clave común: el servidor no sabe quién es (se apaga desde Usuarios y permisos)
  const out = [];
  for (const x of Object.values(GRUPOS)) if (x.leer && !can(yo.rol, ...x.leer)) out.push(...x.tipos);
  return out.length ? out : null;
}
// Versión de lo que ve cada perfil: si cambia (otro usuario en el mismo celular, permisos nuevos), el celular vuelve a leer todo.
const VERSION = "p2";
const vista = yo => VERSION + ":" + (yo && yo.nombre ? yo.rol : "comun");

// ¿Puede escribir un registro de este tipo? Devuelve un texto de error o "".
function puedeEscribir(yo, col, t) {
  if (!yo || !yo.nombre || col !== "mov") return "";
  const g = GRUPO_DE[t];
  if (!g || can(yo.rol, ...GRUPOS[g].escribir)) return "";
  return "Tu usuario no tiene permiso para cargar esto.";
}
// Anular un registro de otra persona necesita "anular registros de otros" (como en la app).
// Los faltantes de la lista y las órdenes las anulan quienes arman las órdenes; lo de plata, quien tiene permiso de escribirlo.
function puedeAnular(yo, antes, anul) {
  if (!yo || !yo.nombre) return "";
  const t = antes.t, por = antes.por;
  // Cancelar una cirugía con el canasto entregado y sin lo usado cargado (Juan, 2026-12-21): cualquiera de farmacia, aunque la haya entregado otra.
  if (t === "cx" && anul && anul.canc && antes.estado === "entregada" && can(yo.rol, "farm")) return "";
  // Pasar una cirugía entregada a canasto de varios pacientes (pedido de Johana, 2026-12-22): quien carga cirugías, antes de cargar lo usado.
  if (t === "cx" && anul && anul.acc && antes.estado === "entregada" && can(yo.rol, "cx", "farm")) return "";
  // Lo de plata lo anula solo quien puede cargarlo, aunque tenga "anular registros de otros" (la jefa no anula lo de administración).
  if (GRUPO_DE[t] && por !== yo.nombre) return puedeEscribir(yo, "mov", t);
  if (can(yo.rol, "anultodo")) return "";
  if (por === yo.nombre) return "";
  if (t === "ped" || t === "oc") return can(yo.rol, "ped", "armaoc", "pedir", "compra") ? "" : "Tu usuario no puede anular este registro.";
  if (GRUPO_DE[t]) return puedeEscribir(yo, "mov", t);
  return "Tu usuario no puede anular registros de otra persona.";
}

module.exports = { PERM, GRUPOS, ocultos, vista, puedeEscribir, puedeAnular, can };
