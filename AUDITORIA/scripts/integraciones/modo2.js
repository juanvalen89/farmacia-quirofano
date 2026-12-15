// Segundo modo: usuarios personales, clave común APAGADA, VALIDACION=rechazar, percepciones de Xubio configuradas. Base a2_int_r.
process.env.DB = "a2_int_r";
const { h, XU, out, fac } = require("./comun");
const W = (ck, ops) => h.req("/api/write", { method: "POST", cookie: ck, body: { ops } });
const env = (c, id, por = "x") => h.req("/api/xubio/factura", { method: "POST", cookie: c, body: { id, por }, xff: "10.5.5." + (1 + Math.floor(Math.random() * 250)) });
(async () => {
  const db = h.db(), CD = await h.cookieDir(); const U = {}; for (const rol of ["jefa", "circ", "circ2", "adm", "dir", "dirv"]) U[rol] = await h.usuario(rol);
  const C0 = (await h.login()).cookie;
  out("apagar clave común:", (await h.req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "clave-comun", activa: false } })).status, "· la cookie vieja de clave común ahora:", (await h.req("/api/docs", { cookie: C0 })).status);
  await XU.modo({ reset: true }); let n = 0; const ts = new Date().toISOString();
  const nueva = async (extra, imp) => { const id = h.uid("f"); const r = await W(U.adm.cookie, [{ k: "1", op: "set", col: "mov", id, data: fac({ nro: "00005-" + String(++n).padStart(8, "0"), ...extra }, imp) }]); if (r.status !== 200) out("  (alta fac)", r.status, r.data); return id; };
  out("\n== VALIDACION=rechazar ==");
  for (const [nm, d] of [["factura con total en texto", { t: "fac", prov: "", nro: "", total: "mil pesos", fecha: "no-fecha" }], ["pago a factura inexistente", { t: "pago", fac: "no-existe", monto: 5000000, fecha: "2026-12-10" }], ["factura con CUIT de 3 dígitos y total que no suma", { t: "fac", prov: "P", nro: "1", total: 5, fecha: "2026-12-10", imp: { cuit: "123", n21: 999999 } }], ["cobro de médico inexistente", { t: "mcobro", med: "Dr. Que No Existe", fecha: "2026-12-10", monto: 10 }]]) {
    const r = await W(U.adm.cookie, [{ k: "1", op: "set", col: "mov", id: h.uid("v"), data: d }]); out(nm.padEnd(48), "→", r.status, r.data.error || ""); }
  out("\n== Xubio con la clave común apagada: quién puede enviar ==");
  for (const rol of Object.keys(U)) { const id = await nueva(); const r = await env(U[rol].cookie, id, "Juan"); out(rol.padEnd(6), "→", r.status, r.data.error || "enviada"); }
  out("comprobantes creados en Xubio:", (await XU.log()).comps.length);
  out("historial de los registros xubio (usuario/ip):", (await db.query("select distinct usuario, ip from doc_history where body->>'t'='xubio'")).rows);
  out("== registro t:xubio escrito a mano (marca 'enviada' sin enviar) por perfil ==");
  for (const rol of ["circ", "jefa", "adm"]) { const r = await W(U[rol].cookie, [{ k: "1", op: "set", col: "mov", id: h.uid("xbf"), data: { t: "xubio", fac: "cualquiera", nro: "A-1", por: "x", ts } }]); out(rol.padEnd(6), "→", r.status); }
  out("\n== Xubio con percepciones, 10,5 % y exento configurados ==");
  let id = await nueva({ total: 100000 + 21000 + 50000 + 5250 + 8000 + 3000 + 2500 }, { n21: 100000, iva21: 21000, n105: 50000, iva105: 5250, exe: 8000, piva: 3000, piibb: 2500 }); let r = await env(U.adm.cookie, id); out(r.status, r.data);
  let c = (await XU.log()).comps.at(-1); out("renglones:", c.transaccionProductoItems.map(i => [i.producto.codigo, i.precio, i.iva, i.total, "exento " + i.montoExento]), "percepciones:", c.transaccionPercepcionItems, "importeMonPrincipal", c.importeMonPrincipal);
  out("== otros impuestos (impuestos internos) =="); id = await nueva({ total: 121500 }, { otros: 500 }); r = await env(U.adm.cookie, id); out(r.status, r.data);
  out("== factura B/C sin IVA discriminado (solo total) =="); id = await nueva({ total: 50000 }, { letra: "C", n21: undefined, iva21: undefined }); r = await env(U.adm.cookie, id); out(r.status, r.data);
  out("== factura C cargada como exento =="); id = await nueva({ total: 50000 }, { letra: "C", n21: undefined, iva21: undefined, exe: 50000 }); r = await env(U.adm.cookie, id); c = (await XU.log()).comps.at(-1); out(r.status, "categoría fiscal del proveedor creado:", (await XU.log()).provs.at(-1).categoriaFiscal, "renglón:", c.transaccionProductoItems.map(i => [i.producto.codigo, i.precio, i.total, i.montoExento]));
  out("\n== factura modificada después de enviada =="); id = await nueva(); await env(U.adm.cookie, id); const n0 = (await XU.log()).log.length;
  r = await W(U.adm.cookie, [{ k: "1", op: "update", col: "mov", id, data: { total: 555555, imp: { cuit: "30-11111111-8", letra: "A", n21: 459136.36, iva21: 96418.64 } } }]); out("cambiar total e impuestos:", r.status, "· pedidos nuevos a Xubio:", (await XU.log()).log.length - n0, "· reenvío:", (await env(U.adm.cookie, id)).data.error);
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
