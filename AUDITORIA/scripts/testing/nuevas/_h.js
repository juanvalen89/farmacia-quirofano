// Ayuda común de las pruebas NUEVAS propuestas por la auditoría 2 (agente de testing).
// Usan las utilidades de la batería oficial (pruebas/lib/h.js) contra un servidor LOCAL: por defecto :4108 y base a2_tst_new.
// Para sumarlas al repo: copiar cada archivo a pruebas/<grupo>/ y cambiar require("./_h") por require("../lib/h").
"use strict";
const path = require("path");
process.env.BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4108";
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgres://postgres@127.0.0.1:5433/a2_tst_new";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(process.env.BASE_URL)) { console.error("BASE_URL tiene que ser local"); process.exit(2); }
const REPO = process.env.REPO || path.join(__dirname, "..", "..", "..", "..");
process.env.REPO = REPO;
const h = require(path.join(REPO, "pruebas", "lib", "h.js"));
// OJO: h.docs() de la batería oficial lee UNA sola tanda (hasta 5.000 registros) y no sigue aunque el servidor diga more:true.
// Con una base de más de 5.000 registros "no encuentra" lo recién cargado (hallazgo TST2-11). Acá se lee hasta el final.
async function docs(cookie, since = 0) {
  const out = []; let s = since;
  for (let i = 0; i < 50; i++) { const r = (await h.req("/api/docs?since=" + s, { cookie })).data; out.push(...(r.docs || [])); if (!r.more) break; s = r.seq; }
  return out;
}
async function doc(cookie, id, col = "mov") { return (await docs(cookie)).find(d => d.col === col && d.id === id); }
module.exports = { ...h, docs, doc };
