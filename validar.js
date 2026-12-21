// Validación de datos por tipo de registro (auditoría C-08, etapa 1: E1-4).
// Revisa lo básico de cada registro: fechas con formato de fecha, montos y cantidades que sean números, nombres que no estén vacíos.
// Dos modos (variable VALIDACION):
//   "registrar" (por defecto): guarda igual y anota el problema en el historial (col "validacion"), para ver una semana
//                              qué se rechazaría sin frenar a nadie.
//   "rechazar": no guarda el registro (el celular lo aparta y avisa "no se guardó").
"use strict";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const num = v => typeof v === "number" && isFinite(v);
const txt = v => typeof v === "string" && v.trim().length > 0;
const fecha = v => typeof v === "string" && FECHA.test(v) && !isNaN(Date.parse(v + "T00:00:00Z"));

// Reglas por tipo: [campo, prueba, texto]. Solo se revisan los tipos con plata, cantidades o fechas que traban pantallas.
const R = {
  cx: [["fecha", fecha, "fecha de la cirugía"], ["cirujano", txt, "cirujano"]],
  ing: [["prod", num, "producto"], ["cant", v => num(v) && v > 0, "cantidad mayor que 0"]],
  aj: [["prod", num, "producto"], ["cant", num, "cantidad"]],
  ped: [["prod", num, "producto"], ["cant", v => v == null || v === "" || (num(v) && v > 0), "cantidad mayor que 0 o vacía"]],
  fac: [["prov", txt, "proveedor"], ["total", v => num(v) && v > 0, "total mayor que 0"], ["fecha", v => v == null || v === "" || fecha(v), "fecha"]],
  pago: [["monto", v => num(v) && v > 0, "monto mayor que 0"], ["fecha", fecha, "fecha"]],
  egr: [["fecha", fecha, "fecha"], ["monto", v => num(v) && v >= 0, "monto"]],
  ingr: [["fecha", fecha, "fecha"], ["monto", v => num(v) && v >= 0, "monto"]],
  mcobro: [["med", txt, "médico"], ["fecha", fecha, "fecha"], ["monto", v => num(v) && v >= 0, "monto"]],
  mcargo: [["med", txt, "médico"], ["fecha", fecha, "fecha"], ["monto", num, "monto"]],
  mhist: [["med", txt, "médico"], ["fecha", fecha, "fecha"]],
  arqueo: [["fecha", fecha, "fecha"]],
  transf: [["fecha", fecha, "fecha"]],
  carro: [["carro", v => v === "1" || v === "2", "carro 1 o 2"], ["nom", txt, "medicamento"], ["cant", v => num(v) && v > 0, "cantidad mayor que 0"], ["venc", fecha, "vencimiento"]],
  carrox: [["ref", txt, "medicamento del carro"], ["motivo", txt, "motivo"]],
  prodn: [["pid", v => num(v) && v > 0, "número de producto"], ["n", txt, "nombre del producto"]],
  palias: [["prod", num, "producto"], ["de", txt, "texto de la factura"]],
  ingpend: [["desc", txt, "texto de la factura"]],
  faltent: [["desc", txt, "texto de la factura"], ["cant", v => num(v) && v > 0, "cantidad mayor que 0"]],
};

// Devuelve la lista de problemas (vacía si está bien). completo = registro entero (set/create); si no, solo los campos que vienen.
function problemas(data, completo, tipo) {
  const t = tipo || data.t, reglas = R[t];
  if (!reglas) return [];
  const out = [];
  for (const [k, ok, nombre] of reglas) {
    if (!completo && !(k in data)) continue;
    if (!ok(data[k])) out.push(nombre + (data[k] === undefined ? " (falta)" : " (" + JSON.stringify(data[k]).slice(0, 40) + ")"));
  }
  // Un pago en dólares (usd > 0) lleva la cotización de ese día (E2-1): con ella el monto en pesos queda guardado.
  if ((t === "egr" || t === "ingr" || t === "mcobro") && (completo || "usd" in data) && +data.usd > 0 && !(+data.tc > 0)) out.push("cotización del dólar (falta)");
  return out;
}
const modo = () => (process.env.VALIDACION === "rechazar" ? "rechazar" : "registrar");

module.exports = { problemas, modo, R };
