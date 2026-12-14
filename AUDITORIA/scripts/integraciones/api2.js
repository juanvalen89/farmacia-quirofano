// API propia: contrato, idempotencia, versión, sincronización, y estado de los hallazgos INT-01/05/06/09/13 de la auditoría anterior.
const { h, out } = require("./comun");
const W = (ck, ops) => h.req("/api/write", { method: "POST", cookie: ck, body: { ops } });
(async () => {
  const C = (await h.login()).cookie, db = h.db(), ts = new Date().toISOString();
  out("== INT-05 contrato: datos inválidos (modo por defecto VALIDACION=registrar) ==");
  for (const [n, d] of [["factura con total en texto", { t: "fac", prov: "", nro: "", total: "mil pesos", fecha: "no-fecha" }], ["tipo inventado", { t: "cualquiera", monto: -99999999 }], ["pago a factura inexistente", { t: "pago", fac: "no-existe", monto: 5000000, fecha: "2026-12-10" }], ["cierre sin datos", { t: "cierre" }], ["registro xubio falso", { t: "xubio", fac: "no-existe" }], ["proveedor sin CUIT válido", { t: "prov", nombre: "X", cuit: "123" }]]) {
    const id = h.uid("v"); const r = await W(C, [{ k: "1", op: "set", col: "mov", id, data: d }]); const av = (await db.query("select body from doc_history where col='validacion' and id=$1", [id])).rows[0];
    out(n.padEnd(30), "→", r.status, av ? "aviso: " + JSON.stringify(av.body.problemas) : "sin aviso"); }
  out("\n== INT-06 misma factura dos veces por API (mismo proveedor y número) ==");
  const f = { t: "fac", prov: "Proveedor Prueba Dup", nro: "00009-00000001", fecha: "2026-12-10", total: 1000, por: "x", ts };
  out((await W(C, [{ k: "1", op: "set", col: "mov", id: h.uid("d"), data: f }, { k: "2", op: "set", col: "mov", id: h.uid("d"), data: f }])).data, "→ en la base:", (await db.query("select count(*)::int n from docs where data->>'prov'='Proveedor Prueba Dup'")).rows[0].n);
  out("\n== INT-09 set sobre existente / quitar anulación / reenvío idéntico ==");
  const id = h.uid("s"); await W(C, [{ k: "1", op: "set", col: "mov", id, data: f }]);
  out("reenvío idéntico (idempotente):", (await W(C, [{ k: "1", op: "set", col: "mov", id, data: f }])).status, "· set distinto:", (await W(C, [{ k: "1", op: "set", col: "mov", id, data: { ...f, total: 2 } }])).status);
  await W(C, [{ k: "1", op: "update", col: "mov", id, data: { anul: { por: "x", ts } } }]);
  let r = await W(C, [{ k: "1", op: "update", col: "mov", id, data: { anul: null } }]); out("quitar anulación:", r.status, r.data);
  r = await W(C, [{ k: "1", op: "update", col: "mov", id, data: { total: 999999 } }]); out("cambiar el total de una factura anulada (update sin prev):", r.status, "→", (await db.query("select data->>'total' t from docs where id=$1", [id])).rows[0].t);
  out("update con prev viejo:", (await W(C, [{ k: "1", op: "update", col: "mov", id, prev: { total: 1000 }, data: { total: 5 } }])).status);
  out("update sobre un id que no existe (crea un registro a medias):", (await W(C, [{ k: "1", op: "update", col: "mov", id: h.uid("fantasma"), data: { nota: "x" } }])).status);
  out("\n== INT-13 historial: quién, IP y valor anterior ==");
  out((await db.query("select op, usuario, ip, antes is not null tiene_antes from doc_history where id=$1 order by hid", [id])).rows);
  out("\n== INT-01 sincronización: 300 escrituras en paralelo con 3 lectores sondeando; ¿algún lector pierde un registro? ==");
  const seq0 = +(await h.req("/api/docs?since=999999999", { cookie: C })).data.seq || 0; const base = +(await db.query("select last_value v from doc_seq")).rows[0].v;
  let fin = false; const lector = async () => { let s = base; const vistos = new Set(); while (!fin || true) { const d = (await h.req("/api/docs?since=" + s, { cookie: C })).data; for (const x of d.docs) vistos.add(x.id); s = +d.seq; if (fin && !d.docs.length) break; } return vistos; };
  const L = [lector(), lector(), lector()]; const ids = [];
  await Promise.all(Array.from({ length: 300 }, (_, i) => { const x = h.uid("g" + i); ids.push(x); return W(C, [{ k: "1", op: "set", col: "mov", id: x, data: { t: "nota", n: i } }]); }));
  fin = true; const V = await Promise.all(L); out("perdidos por lector:", V.map(v => ids.filter(x => !v.has(x)).length));
  out("\n== Errores y contrato ==");
  out("JSON roto:", (await h.req("/api/write", { method: "POST", cookie: C, body: "{", headers: { "Content-Type": "application/json" } })).status, "· col inválida:", (await W(C, [{ k: "1", op: "set", col: "otra", id: "a", data: {} }])).data, "· op inválida:", (await W(C, [{ k: "1", op: "borrar", col: "mov", id: "a1", data: {} }])).data, "· ruta inexistente:", (await h.req("/api/v2/docs", { cookie: C })).status, "· sin sesión:", (await h.req("/api/docs")).status);
  r = await h.req("/api/docs?since=0", { cookie: C }); out("campos de la respuesta de /api/docs:", Object.keys(r.data), "· ¿trae versión de API o de esquema?", "v" in r.data || "version" in r.data, "· cabeceras:", ["etag", "x-api-version", "cache-control"].map(k => k + "=" + r.headers.get(k)).join(" "));
  out("lote mixto (uno malo en el medio): ", (await W(C, [{ k: "a", op: "set", col: "mov", id: h.uid("l"), data: { t: "nota" } }, { k: "b", op: "set", col: "mov", id: "id invalido", data: {} }, { k: "c", op: "set", col: "mov", id: h.uid("l"), data: { t: "nota" } }])).data);
  out("\n== Identificadores ==");
  out("médico por nombre: 'Dr. Prueba A' y 'DR PRUEBA A ' son dos cuentas →", (await W(C, [{ k: "1", op: "set", col: "mov", id: h.uid("mc"), data: { t: "mcobro", med: "Dr. Prueba A", fecha: "2026-12-10", monto: 10 } }, { k: "2", op: "set", col: "mov", id: h.uid("mc"), data: { t: "mcobro", med: "DR PRUEBA A ", fecha: "2026-12-10", monto: 10 } }])).status);
  out("producto inexistente (prod 999999) en un ingreso →", (await W(C, [{ k: "1", op: "set", col: "mov", id: h.uid("in"), data: { t: "ing", prod: 999999, cant: 5 } }])).status);
  out("dos proveedores del padrón con el mismo CUIT →", (await W(C, [{ k: "1", op: "set", col: "mov", id: h.uid("pv"), data: { t: "prov", nombre: "Prov Uno", cuit: "30-11111111-8" } }, { k: "2", op: "set", col: "mov", id: h.uid("pv"), data: { t: "prov", nombre: "Prov Dos", cuit: "30-11111111-8" } }])).status);
  out("dos cierres vivos de la misma semana →", (await W(C, [{ k: "1", op: "set", col: "mov", id: h.uid("ci"), data: { t: "cierre", tipo: "sem", per: "2026-11-30", tot: { "Dr. Prueba A": 100 }, c: {}, n: 0, fecha: "2026-12-07" } }, { k: "2", op: "set", col: "mov", id: h.uid("ci"), data: { t: "cierre", tipo: "sem", per: "2026-11-30", tot: { "Dr. Prueba A": 999 }, c: {}, n: 0, fecha: "2026-12-07" } }])).status, "· vivos:", (await db.query("select count(*)::int n from docs where data->>'t'='cierre' and data->>'per'='2026-11-30'")).rows[0].n);
  out("OC: número lo pone el servidor →", (await (async () => { const a = h.uid("oc"), b = h.uid("oc"); await W(C, [{ k: "1", op: "set", col: "mov", id: a, data: { t: "oc", nro: "OC-0001", prov: "X", lines: [] } }, { k: "2", op: "set", col: "mov", id: b, data: { t: "oc", nro: "OC-0001", prov: "X", lines: [] } }]); return (await db.query("select data->>'nro' n from docs where id = any($1)", [[a, b]])).rows.map(x => x.n); })()));
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
