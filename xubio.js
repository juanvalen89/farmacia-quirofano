// Envío de facturas de compra a Xubio (pedido de Juan, 2026-12-12).
// La app manda a Xubio la factura que ya está cargada y revisada: proveedor (lo busca por CUIT o lo crea),
// tipo, letra, número, fechas, netos por alícuota, IVA, exento y percepciones. Nada se manda solo: lo hace
// alguien con el botón "Enviar a Xubio" de la ficha de la factura, y queda registrado quién y cuándo.
// Claves en Render: XUBIO_CLIENT_ID y XUBIO_CLIENT_SECRET (se crean en Xubio > Configuración > Integraciones >
// API de Xubio > Nuevo App Cliente). Cambiando esas claves se apunta a otra cuenta de Xubio sin tocar el código.
"use strict";

const BASE = (process.env.XUBIO_URL || "https://xubio.com/API/1.1/").replace(/\/?$/, "/");
const ID = process.env.XUBIO_CLIENT_ID || "";
const SECRET = process.env.XUBIO_CLIENT_SECRET || "";
const configurado = () => !!(ID && SECRET);

// Códigos de la cuenta de Xubio. Los de la cuenta de prueba vienen por defecto; la cuenta de la clínica puede tener otros.
const COD = {
  deposito: process.env.XUBIO_DEPOSITO || "DEPOSITO_UNIVERSAL",
  provincia: process.env.XUBIO_PROVINCIA || "CIUDAD_AUTONOMA_DE_BUENOS_AIRES",
  p21: process.env.XUBIO_PRODUCTO_21 || "PRODUCTO_AL_21",
  p105: process.env.XUBIO_PRODUCTO_105 || "",
  p27: process.env.XUBIO_PRODUCTO_27 || "",
  pexe: process.env.XUBIO_PRODUCTO_EXENTO || "",
  piva: process.env.XUBIO_PERCEPCION_IVA || "",
  piibb: process.env.XUBIO_PERCEPCION_IIBB || "",
};
const TIPO = { "Factura": 1, "Nota de débito": 2, "Nota de crédito": 3, "Recibo": 6, "Otro": 99 };

class XubioError extends Error {}
const r2 = n => Math.round((+n || 0) * 100) / 100;
const dig = s => String(s || "").replace(/\D/g, "");

/* ---------- llamadas a la API ---------- */
let tok = null;
async function token() {
  if (tok && tok.hasta > Date.now()) return tok.v;
  const res = await fetch(BASE + "TokenEndpoint", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(ID + ":" + SECRET).toString("base64"), "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: "grant_type=client_credentials", signal: AbortSignal.timeout(30000),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) throw new XubioError("Xubio no aceptó las claves de la App Cliente. Revisá XUBIO_CLIENT_ID y XUBIO_CLIENT_SECRET en Render.");
  tok = { v: j.access_token, hasta: Date.now() + Math.max(60, (+j.expires_in || 3600) - 120) * 1000 };
  return tok.v;
}
async function api(metodo, ruta, body, reintento) {
  const res = await fetch(BASE + ruta, {
    method: metodo,
    headers: { Authorization: "Bearer " + await token(), Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(45000),
  });
  const j = await res.json().catch(() => null);
  if (res.ok) return j;
  if (!reintento && j && /invalid_token/i.test(String(j.error || ""))) { tok = null; return api(metodo, ruta, body, true); }
  const msg = j && (j.localizedMessage || j.message || j.description || j.error);
  throw new XubioError("Xubio respondió: " + (msg && !/NullPointer/.test(msg) ? msg : "error " + res.status + (msg ? " (" + msg + ")" : "")));
}

/* ---------- armado de la factura ---------- */
// Qué le falta a una factura de la app para poder mandarla. Lo usa también la pantalla para avisar antes.
function faltantes(f) {
  const i = f.imp || {}, out = [];
  if (dig(i.cuit).length !== 11) out.push("CUIT del proveedor");
  if (!i.letra) out.push("letra");
  if (!/^\d{5}-\d{8}$/.test(f.nro || "")) out.push("número con punto de venta (00001-00000123)");
  if (!["n21", "n105", "n27", "exe"].some(k => +i[k] > 0)) out.push("detalle de netos e IVA");
  if (+i.n105 > 0 && !COD.p105) out.push("producto de Xubio para 10,5 % (XUBIO_PRODUCTO_105)");
  if (+i.n27 > 0 && !COD.p27) out.push("producto de Xubio para 27 % (XUBIO_PRODUCTO_27)");
  if (+i.exe > 0 && !COD.pexe) out.push("producto de Xubio para exento (XUBIO_PRODUCTO_EXENTO)");
  if (+i.piva > 0 && !COD.piva) out.push("percepción de IVA en Xubio (XUBIO_PERCEPCION_IVA)");
  if (+i.piibb > 0 && !COD.piibb) out.push("percepción de IIBB en Xubio (XUBIO_PERCEPCION_IIBB)");
  if (+i.otros > 0) out.push("los otros impuestos no se mandan solos: cargá esa factura a mano en Xubio");
  return out;
}

async function proveedorId(f) {
  const cuit = dig(f.imp.cuit);
  const lista = await api("GET", "ProveedorBean");
  const p = (Array.isArray(lista) ? lista : []).find(x => dig(x.cuit) === cuit);
  if (p) return { id: p.proveedorid || p.id || p.ID, nuevo: false };
  const cuitF = cuit.slice(0, 2) + "-" + cuit.slice(2, 10) + "-" + cuit.slice(10);
  const nombre = String(f.prov || "Proveedor " + cuitF).slice(0, 100);
  try {
    const n = await api("POST", "ProveedorBean", {
      nombre, razonSocial: nombre, cuit: cuitF, identificacionTributaria: { codigo: "CUIT" },
      categoriaFiscal: { codigo: f.imp.letra === "C" ? "MT" : "RI" },
      observaciones: "Creado por la app de farmacia de quirófano.",
    });
    return { id: n.proveedorid, nuevo: true };
  } catch (e) {
    throw new XubioError("No se pudo crear el proveedor " + nombre + " en Xubio (" + e.message + "). Crealo a mano en Xubio con el CUIT " + cuitF + " y volvé a enviar.");
  }
}

function comprobante(f, provId) {
  const i = f.imp, items = [], dep = { codigo: COD.deposito };
  const linea = (cod, neto, iva, exento) => items.push({
    producto: { codigo: cod }, deposito: dep, descripcion: "Insumos de farmacia de quirófano",
    cantidad: 1, precio: r2(neto), iva: r2(iva), importe: r2(neto), total: r2(neto + iva), montoExento: r2(exento || 0), porcentajeDescuento: 0,
  });
  if (+i.n21 > 0) linea(COD.p21, +i.n21, +i.iva21 || 0);
  if (+i.n105 > 0) linea(COD.p105, +i.n105, +i.iva105 || 0);
  if (+i.n27 > 0) linea(COD.p27, +i.n27, +i.iva27 || 0);
  if (+i.exe > 0) linea(COD.pexe, +i.exe, 0, +i.exe);
  const perc = [];
  if (+i.piva > 0) perc.push({ percepcionImpuesto: { codigo: COD.piva }, descripcion: "Percepción de IVA", importe: r2(i.piva) });
  if (+i.piibb > 0) perc.push({ percepcionImpuesto: { codigo: COD.piibb }, descripcion: "Percepción de Ingresos Brutos", importe: r2(i.piibb) });
  const [pv] = f.nro.split("-");
  return {
    externalId: "fq-" + f.id, tipo: TIPO[i.tipo || "Factura"] || 1, nombre: String(f.prov || "").slice(0, 100),
    puntoVenta: pv, numeroDocumento: i.letra + "-" + f.nro,
    fecha: f.fecha, fechaComprobante: f.fecha, fechaVto: i.vto || f.fecha,
    proveedor: { id: provId }, condicionDePago: 1, deposito: dep, provincia: { codigo: COD.provincia },
    cotizacion: 1, cotizacionListaDePrecio: 1, importeMonPrincipal: r2(f.total),
    descripcion: "Cargada desde la app de farmacia de quirófano" + (f.por ? " por " + f.por : "") + ".", cbuinformada: false,
    transaccionProductoItems: items, transaccionPercepcionItems: perc, transaccionOrdenPagoItems: [],
  };
}

async function enviarFactura(f) {
  if (!configurado()) throw new XubioError("Falta configurar Xubio en Render (XUBIO_CLIENT_ID y XUBIO_CLIENT_SECRET).");
  const falta = faltantes(f);
  if (falta.length) throw new XubioError("Le falta: " + falta.join(", ") + ".");
  const pr = await proveedorId(f);
  const c = await api("POST", "comprobanteCompraBean", comprobante(f, pr.id));
  return { tx: c && (c.transaccionid || c.transaccionId) || null, numero: f.imp.letra + "-" + f.nro, proveedorNuevo: pr.nuevo };
}

module.exports = { configurado, faltantes, enviarFactura, comprobante, XubioError, COD };
