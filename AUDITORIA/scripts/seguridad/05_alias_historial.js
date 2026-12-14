// SEC2: (a) cambiar un alias de médicos existente sin clave de Dirección; (b) historial: qué guarda y qué no; (c) tamaño y cantidad sin tope.
"use strict";
const fs = require("fs");
const { req, write, q, out, end, ck, uid } = require("./lib");
(async () => {
  const { U, fqd } = JSON.parse(fs.readFileSync("/tmp/a2sec_users.json"));
  const { M1 } = JSON.parse(fs.readFileSync("/tmp/a2sec_med.json"));
  const D = U.dir.cookie + "; " + fqd;
  // (a) Dirección une legítimamente "Dr. Prueba M1 (otro nombre)" a M1. Después una circulante (circ2) lo cambia.
  let r = await write(D, [{ id: "alias-legit", data: { t: "malias", de: "Dr Prueba M1 (mal escrito)", a: "Dr. Prueba M1", por: "Prueba dir", ts: new Date().toISOString() } }]);
  out("a) Dirección crea un alias legítimo ->", r.status);
  r = await write(U.circ2.cookie, [{ id: "alias-nuevo", data: { t: "malias", de: "Dr. Prueba B", a: "Dr. Prueba M1" } }]); out("   circ2 crea alias nuevo ->", r.status, r.data);
  let antes = (await req("/m/api/docs?since=0", { cookie: M1 })).data;
  out("   M1 ve antes:", antes.docs.filter(d => d.data.t !== "mficha" && d.data.t !== "malias").map(d => d.id).join(","));
  r = await write(U.circ2.cookie, [{ op: "update", id: "alias-legit", data: { de: "Dr. Prueba B" } }]);
  out("   circ2 CAMBIA el alias existente (update sin 't': de -> 'Dr. Prueba B') ->", r.status, r.data, (await q("SELECT data FROM docs WHERE id='alias-legit'"))[0].data);
  const des = (await req("/m/api/docs?since=0", { cookie: M1 })).data;
  out("   M1 ve después (nk=" + des.nk + "):", des.docs.filter(d => d.data.t !== "mficha" && d.data.t !== "malias").map(d => d.id + ":" + d.data.t + (d.data.pac ? "[" + d.data.pac + "]" : "") + (d.data.monto != null ? "[$" + d.data.monto + "]" : "")).join(", "));
  // (b) Historial
  out("\nb) doc_history: columnas =", (await q("SELECT column_name FROM information_schema.columns WHERE table_name='doc_history' ORDER BY ordinal_position")).map(x => x.column_name).join(","));
  out("   ejemplo de un cambio:", (await q("SELECT op, usuario, ip, at IS NOT NULL AS fecha, body, antes->>'cant' AS cant_antes FROM doc_history WHERE id='s-ing' AND op='update' ORDER BY hid DESC LIMIT 1"))[0]);
  out("   operaciones registradas por tipo:", (await q("SELECT col, op, count(*)::int n, count(usuario)::int con_usuario, count(ip)::int con_ip FROM doc_history GROUP BY 1,2 ORDER BY 1,2")).map(x => x.col + "/" + x.op + " n=" + x.n + " usuario=" + x.con_usuario + " ip=" + x.con_ip).join(" ; "));
  for (const [m, p] of [["GET", "/api/history"], ["GET", "/api/historial"], ["GET", "/api/doc_history"], ["DELETE", "/api/docs"], ["DELETE", "/api/write"], ["PUT", "/api/docs"], ["POST", "/api/docs"], ["DELETE", "/_blob/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"]]) out("   " + m + " " + p + " ->", (await req(p, { method: m, cookie: D })).status);
  r = await write(D, [{ col: "doc_history", id: "x", data: { a: 1 } }]); out("   escribir en col 'doc_history' ->", r.status, r.data);
  r = await write(D, [{ op: "delete", id: "s-cx", data: {} }]); out("   op 'delete' ->", r.status, r.data);
  out("   permisos del usuario de la base sobre doc_history:", (await q("SELECT has_table_privilege(current_user,'doc_history','DELETE') del, has_table_privilege(current_user,'doc_history','UPDATE') upd, current_user u"))[0], "(la app se conecta como dueño: quien tenga la URL de la base puede borrar el historial)");
  out("   accesos registrados: entrada con usuario =", (await q("SELECT count(*)::int n FROM doc_history WHERE col='usuario' AND op='entrada'"))[0].n, "; intentos fallidos = no se guardan; bajada de /api/backup = no se guarda; lecturas = no se guardan; entradas con clave de Dirección o de médicos = no se guardan");
  // (c) Tamaño: un registro de 1,9 MB y filas de rechazo de 90 KB sin tope de cantidad
  const big = "A".repeat(1.9e6);
  r = await write(U.circ2.cookie, [{ id: uid("big"), data: { t: "ped", prod: 1, cant: 1, nota: big } }]); out("\nc) circ2 guarda un registro de 1,9 MB ->", r.status, "(lo bajan todos los celulares y queda además en el historial)");
  const t0 = Date.now(); let ok = 0; for (let i = 0; i < 30; i++) { const x = await req("/api/rechazo", { method: "POST", cookie: U.dirv.cookie, body: { status: 400, op: { col: "mov", id: "r" + i, op: "set", data: { n: "B".repeat(90000) } } } }); if (x.status === 200) ok++; }
  out("   30 llamadas a /api/rechazo de 90 KB con usuario de solo lectura ->", ok, "aceptadas en", Date.now() - t0, "ms; tamaño de doc_history ahora:", (await q("SELECT pg_size_pretty(pg_total_relation_size('doc_history')) s"))[0].s, "; base:", (await q("SELECT pg_size_pretty(pg_database_size(current_database())) s"))[0].s);
  await end();
})().catch(e => { console.error(e); process.exit(1); });
