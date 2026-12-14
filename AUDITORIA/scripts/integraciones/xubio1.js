// Xubio SIMULADO: idempotencia, errores, token, proveedor, tipos, dólares, registro. Modo clave común.
const { h, XU, out, fac } = require("./comun");
const env = (c, id, por = "Agustina Piccoli") => h.req("/api/xubio/factura", { method: "POST", cookie: c, body: { id, por }, xff: "10.9.9." + (1 + Math.floor(Math.random() * 250)) });
(async () => {
  const C = (await h.login()).cookie; const db = h.db();
  const nueva = async (extra, imp) => { const id = h.uid("f"); const r = await h.write(C, [{ id, data: fac(extra, imp) }]); if (r.status !== 200) out("  (alta fac)", r.status, r.data); return id; };
  await XU.modo({ reset: true });

  out("\n== X1 envío normal ==");
  let id = await nueva(); let r = await env(C, id);
  out("respuesta", r.status, r.data); let L = await XU.log();
  out("pedidos a Xubio:", L.log.map(x => x.m + " " + x.u).join(" | "));
  out("proveedor creado:", L.provs[0]); out("comprobante enviado:", L.comps[0]);
  out("registro t:xubio:", (await db.query("select id, data from docs where data->>'t'='xubio' and data->>'fac'=$1", [id])).rows);
  out("historial del registro:", (await db.query("select col,id,op,usuario,ip from doc_history where body->>'t'='xubio' and body->>'fac'=$1", [id])).rows);

  out("\n== X2 segundo toque (después de terminado el primero) =="); r = await env(C, id); out(r.status, r.data);

  out("\n== X3 dos toques a la vez (Xubio tarda 1,5 s) ==");
  await XU.modo({ lento: 1500 }); id = await nueva({ nro: "00003-00000002" });
  const [a, b] = await Promise.all([env(C, id), env(C, id)]); out("A", a.status, a.data, "B", b.status, b.data);
  L = await XU.log(); out("comprobantes en Xubio con externalId fq-" + id + ":", L.comps.filter(c => c.externalId === "fq-" + id).length);
  out("registros t:xubio vivos de esa factura:", (await db.query("select count(*)::int n from docs where data->>'t'='xubio' and data->>'fac'=$1", [id])).rows[0].n);

  out("\n== X4 Xubio crea el comprobante y contesta 500 ==");
  await XU.modo({ error500DespuesDeCrear: true }); id = await nueva({ nro: "00003-00000003" });
  r = await env(C, id); out("1er intento", r.status, r.data);
  out("registro t:xubio:", (await db.query("select count(*)::int n from docs where data->>'t'='xubio' and data->>'fac'=$1", [id])).rows[0].n);
  await XU.modo({}); r = await env(C, id); out("reintento", r.status, r.data);
  L = await XU.log(); out("comprobantes en Xubio con ese externalId:", L.comps.filter(c => c.externalId === "fq-" + id).length);

  out("\n== X6 token vencido en medio ==");
  id = await nueva({ nro: "00003-00000004" }); await XU.modo({ vencerToken: true });
  r = await env(C, id); out(r.status, r.data); L = await XU.log(); out("tokens pedidos hasta acá:", L.tokens);

  out("\n== X8 proveedor repetido en Xubio con el mismo CUIT (2 fichas) ==");
  await XU.modo({ provs: [{ proveedorid: 501, nombre: "Prov viejo", cuit: "30-22222222-2" }, { proveedorid: 502, nombre: "Prov duplicado", cuit: "30222222222" }] });
  id = await nueva({ nro: "00003-00000005", prov: "Otro Proveedor" }, { cuit: "30-22222222-2" }); r = await env(C, id); out(r.status, r.data);
  L = await XU.log(); out("proveedor usado:", L.comps.at(-1).proveedor);
  out("== X8b no se puede crear el proveedor =="); await XU.modo({ provFalla: true });
  id = await nueva({ nro: "00003-00000006", prov: "Prov Nuevo" }, { cuit: "30-33333333-3" }); r = await env(C, id); out(r.status, r.data); await XU.modo({});
  out("== X8c CUIT con dígito verificador inválido (30-11111111-1) =="); id = await nueva({ nro: "00003-00000016", prov: "Prov CUIT Malo" }, { cuit: "30-11111111-1" }); r = await env(C, id); out(r.status, r.data);

  out("\n== X9 factura sin datos fiscales =="); id = h.uid("f"); await h.write(C, [{ id, data: { t: "fac", prov: "Proveedor Prueba SA", nro: "123", fecha: "2026-12-10", total: 5000, por: "x", ts: new Date().toISOString() } }]);
  r = await env(C, id); out(r.status, r.data);

  out("\n== X10 nota de crédito ==");
  id = await nueva({ nro: "00003-00000007", total: 12100 }, { tipo: "Nota de crédito", n21: 10000, iva21: 2100 }); r = await env(C, id); out(r.status, r.data);
  L = await XU.log(); let c = L.comps.at(-1); out("enviado: tipo", c.tipo, "importeMonPrincipal", c.importeMonPrincipal, "items", c.transaccionProductoItems.map(i => [i.precio, i.iva, i.total]));
  out("== X10b nota de débito, recibo y 'otro' ==");
  for (const t of ["Nota de débito", "Recibo", "Otro"]) { id = await nueva({ nro: "00003-000001" + t.length }, { tipo: t }); r = await env(C, id); L = await XU.log(); out(t, "→", r.status, "tipo enviado", L.comps.at(-1).tipo); }

  out("\n== X11 factura en dólares (USD 1.000,33 a $ 1.455,50; guardada en pesos como hace la app) ==");
  { const tc = 1455.5, usd = 1000.33, r2 = n => Math.round(n * 100) / 100, n = 826.72, iv = 173.61;
    id = await nueva({ nro: "00003-00000008", total: r2(usd * tc), usd, tc }, { n21: r2(n * tc), iva21: r2(iv * tc) }); r = await env(C, id); out(r.status, r.data);
    L = await XU.log(); c = L.comps.at(-1); out("enviado: cotizacion", c.cotizacion, "moneda", c.moneda, "importeMonPrincipal", c.importeMonPrincipal, "suma de renglones", c.transaccionProductoItems.reduce((a, i) => a + i.total, 0), "¿algún campo dice dólares?", /usd|dol|U\$S/i.test(JSON.stringify(c))); }

  out("\n== X12 percepciones sin configurar =="); id = await nueva({ nro: "00003-00000009", total: 124000 }, { piva: 3000 }); r = await env(C, id); out(r.status, r.data);

  out("\n== X23 el total no coincide con el detalle (cargada por API, el servidor no lo revisa) ==");
  id = await nueva({ nro: "00003-00000010", total: 999 }); r = await env(C, id); L = await XU.log(); c = L.comps.at(-1); out(r.status, "importeMonPrincipal", c.importeMonPrincipal, "renglón", c.transaccionProductoItems[0].total);

  out("\n== X13 factura anulada después de enviada ==");
  id = await nueva({ nro: "00003-00000011" }); r = await env(C, id); const n0 = (await XU.log()).log.length;
  r = await h.req("/api/write", { method: "POST", cookie: C, body: { ops: [{ k: "a", op: "update", col: "mov", id, data: { anul: { por: "Agustina Piccoli", ts: new Date().toISOString(), motivo: "error" } } }] } }); out("anular factura:", r.status, r.data);
  out("pedidos nuevos a Xubio tras anular:", (await XU.log()).log.length - n0, "· registro xubio sigue vivo:", (await db.query("select data->'anul' a from docs where data->>'t'='xubio' and data->>'fac'=$1", [id])).rows);
  out("== X13b anular el REGISTRO de envío y volver a mandar ==");
  id = await nueva({ nro: "00003-00000012" }); await env(C, id);
  const xb = (await db.query("select id from docs where data->>'t'='xubio' and data->>'fac'=$1", [id])).rows[0].id;
  r = await h.req("/api/write", { method: "POST", cookie: C, body: { ops: [{ k: "a", op: "update", col: "mov", id: xb, data: { anul: { por: "x", ts: new Date().toISOString() } } }] } }); out("anular registro xubio:", r.status);
  r = await env(C, id); out("reenvío:", r.status, r.data); L = await XU.log(); out("comprobantes en Xubio de esa factura:", L.comps.filter(c => c.externalId === "fq-" + id).length);

  out("\n== X15 marcar 'enviada' sin enviar (registro t:xubio escrito a mano) ==");
  id = await nueva({ nro: "00003-00000013" }); r = await h.write(C, [{ id: h.uid("xbfalso"), data: { t: "xubio", fac: id, nro: "A-00003-00000013", tx: 1, por: "Juan", ts: new Date().toISOString() } }]); out("alta:", r.status);
  r = await env(C, id); out("envío real:", r.status, r.data);

  out("\n== X16 cuerpo roto / id inválido / factura inexistente / 'por' falso ==");
  r = await h.req("/api/xubio/factura", { method: "POST", cookie: C, body: "{roto", headers: { "Content-Type": "application/json" } }); out("JSON roto:", r.status, r.data);
  r = await env(C, "no existe!"); out("id inválido:", r.status, r.data); r = await env(C, "noexiste"); out("inexistente:", r.status, r.data);
  id = await nueva({ nro: "00003-00000014" }); r = await env(C, id, "Juan (falso)"); out("por falso:", (await db.query("select data->>'por' por from docs where data->>'t'='xubio' and data->>'fac'=$1", [id])).rows);

  out("\n== X19 Xubio contesta 200 pero no JSON =="); await XU.modo({ htmlNoJson: true }); id = await nueva({ nro: "00003-00000015" }); r = await env(C, id); out(r.status, r.data); await XU.modo({});

  out("\n== X7 claves mal =="); // el token está en memoria: hay que vencerlo
  await XU.modo({ vencerToken: true, tokenMal: true }); id = await nueva({ nro: "00003-00000017" }); r = await env(C, id); out(r.status, r.data); await XU.modo({});
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
