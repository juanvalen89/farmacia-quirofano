// Portal del médico (/medico, /m/api/*) visto como integración hacia un tercero. Base a2_int_r (clave común apagada).
process.env.DB = "a2_int_r";
const { h, out } = require("./comun");
const W = (ck, ops) => h.req("/api/write", { method: "POST", cookie: ck, body: { ops } });
(async () => {
  const db = h.db(), CD = await h.cookieDir().catch(() => null);
  // con la clave común apagada, Dirección entra con usuario propio + clave de Dirección
  const dir = await (async () => { const { Pool } = require("../../../node_modules/pg"); return null; })();
  const adm = (await db.query("select nombre from usuarios where rol='adm' and clave_hash is not null limit 1")).rows[0];
  out("(usuarios creados en modo2.js; acá se crean por SQL los accesos de prueba)");
  const crypto = require("crypto"), sha = v => crypto.createHash("sha256").update(v).digest("hex");
  const A = "Dr. Portal A", B = "Dr. Portal B", codA = "AAAAABBBBB", codB = "CCCCCDDDDD";
  await db.query("insert into medicos (nombre, code_hash) values ($1,$2),($3,$4) on conflict (nombre) do update set code_hash = excluded.code_hash", [A, sha(codA), B, sha(codB)]);
  const ts = new Date().toISOString(), ins = (id, data) => db.query("insert into docs (col,id,data) values ('mov',$1,$2) on conflict do nothing", [id, data]);
  await ins("pcx1", { t: "cx", cirujano: A, pac: "Paciente Prueba 101", fecha: "2026-12-01", estado: "cerrada", modP: 598000, mod: "o1", esp: "Oftalmología", por: "Brenda", items: [[1, 2, 1500]], nota: "nota interna de quirófano" });
  await ins("pcx2", { t: "cx", cirujano: B, pac: "Paciente Prueba 202", fecha: "2026-12-01", estado: "cerrada", modP: 598000 });
  await ins("pcx3", { t: "cx", cirujano: B, cobra: A, pac: "Paciente Prueba 303", fecha: "2026-12-02", estado: "cerrada", modP: 100 });
  await ins("pco1", { t: "mcobro", med: A, fecha: "2026-12-03", monto: 1000, medio: "Efectivo", fact: "B", nota: "nota interna de caja", por: "Agustina Piccoli" });
  await ins("pci1", { t: "cierre", tipo: "sem", per: "2026-11-30", tot: { [A]: 598100, [B]: 598000 }, c: {}, fecha: "2026-12-07" });
  await ins("pmm1", { t: "mmail", med: A, sem: "2026-11-30", to: "a@prueba.invalid", saldo: 1 });
  const lg = async cod => { const r = await h.req("/medico", { method: "POST", body: new URLSearchParams({ codigo: cod }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false }); return h.cookieFrom(r.setCookie, "fqm"); };
  const MA = await lg(codA);
  let r = await h.req("/m/api/docs?since=0", { cookie: MA }); out("== qué recibe el médico A ==", "campos:", Object.keys(r.data));
  out(r.data.docs.map(d => d.id + ":" + d.data.t + (d.data.pac ? " [" + d.data.pac + "]" : "")).join(" | "));
  out("campos internos que viajan en su cirugía:", Object.keys(r.data.docs.find(d => d.id === "pcx1").data).join(","), "· en su pago:", Object.keys(r.data.docs.find(d => d.id === "pco1").data).join(","));
  out("¿recibe cierres o constancia de mails?", r.data.docs.some(d => ["cierre", "mmail"].includes(d.data.t)));
  out("\n== qué puede escribir ==");
  const wr = d => h.req("/m/api/write", { method: "POST", cookie: MA, body: { ops: [{ k: "1", op: "set", col: "mov", id: h.uid("mf"), data: d }] } });
  out("CUIT inválido en su ficha:", (await wr({ t: "mficha", med: A, campo: "cuit", v: "20-00000000-0" })).status, "· campo inventado:", (await wr({ t: "mficha", med: A, campo: "condIVA", v: "Exento" })).status, "· ficha de otro médico:", (await wr({ t: "mficha", med: B, campo: "mail", v: "x@prueba.invalid" })).status, "· un cobro:", (await wr({ t: "mcobro", med: A, monto: 999999, fecha: "2026-12-01" })).status);
  out("lo guardado:", (await db.query("select data->>'campo' c, data->>'v' v, data->>'por' por from docs where data->>'t'='mficha' and data->>'med'=$1", [A])).rows);
  out("\n== otras rutas con la sesión del médico =="); for (const p of ["/api/docs", "/api/backup", "/api/xubio/estado", "/api/mail/estado", "/api/dir/treelan", "/_blob/00000000000000000000000000000000"]) out(p, "→", (await h.req(p, { cookie: MA })).status);
  out("POST /api/xubio/factura →", (await h.req("/api/xubio/factura", { method: "POST", cookie: MA, body: { id: "x" } })).status, "· POST /api/mail/liq →", (await h.req("/api/mail/liq", { method: "POST", cookie: MA, body: {} })).status);
  out("\n== sincronización del portal =="); r = await h.req("/m/api/docs?since=" + (await h.req("/m/api/docs?since=0", { cookie: MA })).data.seq + "&nk=" + encodeURIComponent(A), { cookie: MA }); out("segundo sondeo con since y nk:", r.data.docs.length, "registros");
  out("código equivocado 12 veces desde una IP:", (await Promise.all(Array.from({ length: 12 }, () => h.req("/medico", { method: "POST", body: new URLSearchParams({ codigo: "ZZZZZ" }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false, xff: "10.4.4.4" })))).map(x => x.status).join(","));
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
