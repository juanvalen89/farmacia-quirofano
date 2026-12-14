// Ayudas comunes: usa pruebas/lib/h.js contra el servidor del auditor (4110, base a2_int).
process.env.BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4110";
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgres://postgres@127.0.0.1:5433/" + (process.env.DB || "a2_int");
const h = require("../../../pruebas/lib/h");
const sim = (port, ruta, body) => fetch("http://127.0.0.1:" + port + ruta, body ? { method: "POST", body: JSON.stringify(body) } : {}).then(r => r.json());
const XU = { modo: m => sim(41101, "/__modo", m), log: () => sim(41101, "/__log") };
const TR = { modo: m => sim(41102, "/__modo", m), log: () => sim(41102, "/__log") };
const SM = { modo: m => sim(41105, "/__modo", m), log: () => sim(41105, "/__log") };
const IA = { modo: m => sim(41104, "/__modo", m), log: () => sim(41104, "/__log") };
const out = (...a) => console.log(...a.map(x => typeof x === "string" ? x : JSON.stringify(x)));
const fac = (extra = {}, imp = {}) => ({ t: "fac", prov: "Proveedor Prueba SA", nro: "00003-00001234", fecha: "2026-12-10", total: 121000, oc: "", foto: "", por: "Agustina Piccoli", ts: new Date().toISOString(),
  imp: { cuit: "30-11111111-8", letra: "A", n21: 100000, iva21: 21000, ...imp }, ...extra });
module.exports = { h, XU, TR, SM, IA, out, fac };
