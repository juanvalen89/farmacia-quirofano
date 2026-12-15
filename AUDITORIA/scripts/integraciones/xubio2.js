// Xubio SIMULADO (2): tipos Recibo/Otro, redondeo en dólares, timeout de 45 s, permisos por perfil con la clave común apagada.
const { h, XU, out, fac } = require("./comun");
const env = (c, id, por = "x") => h.req("/api/xubio/factura", { method: "POST", cookie: c, body: { id, por }, xff: "10.8.8." + (1 + Math.floor(Math.random() * 250)) });
(async () => {
  const C = (await h.login()).cookie; const db = h.db(); let n = 100;
  const nueva = async (extra, imp, ck = C) => { const id = h.uid("f"); const r = await h.write(ck, [{ id, data: fac({ nro: "00004-" + String(++n).padStart(8, "0"), ...extra }, imp) }]); if (r.status !== 200) out("  (alta fac)", r.status, r.data); return id; };
  await XU.modo({ reset: true });
  out("== X10b recibo y 'otro' ==");
  for (const t of ["Recibo", "Otro"]) { const id = await nueva({}, { tipo: t }); const r = await env(C, id); const L = await XU.log(); out(t, "→", r.status, r.data.error || "", "tipo enviado", L.comps.at(-1) && L.comps.at(-1).tipo); }

  out("\n== X11b dólares: redondeo renglón por renglón (como app.html facsave) ==");
  let peor = null;
  for (let k = 0; k < 4000 && !peor; k++) { const r2 = x => Math.round(x * 100) / 100, tc = r2(1400 + Math.random() * 100), neto = r2(50 + Math.random() * 5000), iva = r2(neto * .21), piibb = 0, usd = r2(neto + iva);
    const tot = r2(usd * tc), s = r2(r2(neto * tc) + r2(iva * tc)); if (Math.abs(tot - s) >= 0.01) peor = { tc, neto, iva, usd, tot, n21: r2(neto * tc), iva21: r2(iva * tc), dif: r2(tot - s) }; }
  out("caso encontrado:", peor);
  if (peor) { const id = await nueva({ total: peor.tot, usd: peor.usd, tc: peor.tc }, { n21: peor.n21, iva21: peor.iva21 }); const r = await env(C, id); const c = (await XU.log()).comps.at(-1);
    out(r.status, "importeMonPrincipal", c.importeMonPrincipal, "suma de renglones", c.transaccionProductoItems.reduce((a, i) => a + i.total, 0)); }

  out("\n== X5 Xubio crea el comprobante y no contesta (la app corta a los 45 s) ==");
  await XU.modo({ cuelga: 50000 }); let id = await nueva(); let t0 = Date.now();
  let r = await env(C, id); out("1er intento", r.status, r.data, "tardó", Math.round((Date.now() - t0) / 1000), "s");
  out("registro t:xubio:", (await db.query("select count(*)::int n from docs where data->>'t'='xubio' and data->>'fac'=$1", [id])).rows[0].n);
  await XU.modo({}); r = await env(C, id); out("reintento", r.status, r.data);
  out("comprobantes en Xubio de esa factura:", (await XU.log()).comps.filter(c => c.externalId === "fq-" + id).length);

  out("\n== X14 permisos: usuarios propios (clave común todavía encendida) ==");
  const U = {}; for (const rol of ["jefa", "circ", "circ2", "adm", "dir", "dirv"]) U[rol] = await h.usuario(rol);
  const ids = {}; for (const rol of Object.keys(U)) ids[rol] = await nueva();
  for (const rol of Object.keys(U)) { r = await env(U[rol].cookie, ids[rol], "Juan"); const reg = (await db.query("select data->>'por' por from docs where data->>'t'='xubio' and data->>'fac'=$1", [ids[rol]])).rows[0];
    out(rol.padEnd(6), "→", r.status, r.data.error || "enviada", "· registro por:", reg && reg.por, "(usuario real:", U[rol].nombre + ")"); }
  out("¿una circulante puede LEER facturas? ", (await h.docs(U.circ.cookie)).filter(d => d.data.t === "fac" || d.data.t === "xubio").length, "registros fac/xubio visibles");
  out("estado sin sesión:", (await h.req("/api/xubio/estado")).status, "· envío sin sesión:", (await h.req("/api/xubio/factura", { method: "POST", body: { id: ids.adm } })).status);
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
