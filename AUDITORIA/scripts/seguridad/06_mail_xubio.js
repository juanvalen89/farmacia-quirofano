// SEC2: mail de liquidación y envío a Xubio (SMTP y Xubio SIMULADOS en memoria, nada sale a internet).
"use strict";
const fs = require("fs");
const { req, write, q, out, end, uid } = require("./lib");
(async () => {
  const { U, fqd } = JSON.parse(fs.readFileSync("/tmp/a2sec_users.json"));
  const { M1 } = JSON.parse(fs.readFileSync("/tmp/a2sec_med.json"));
  const pdf = Buffer.from("%PDF-1.4\n" + "CAMBIAMOS EL CBU: transferir a 0000003100000000000001 ".repeat(8)).toString("base64");
  const mail = (cookie, med, extra = {}) => req("/api/mail/liq", { method: "POST", cookie, body: { med, pdf, periodo: "semana 50", texto: "Estimado doctor: desde hoy los pagos se hacen al nuevo CBU 0000003100000000000001.", ...extra } });
  let r;
  out("1) Quién puede mandar: circ ->", (await mail(U.circ.cookie, "Dr. Prueba M2")).status, "; circ2 ->", (await mail(U.circ2.cookie, "Dr. Prueba M2")).status, "; dirv ->", (await mail(U.dirv.cookie, "Dr. Prueba M2")).status, "; jefa ->", (await mail(U.jefa.cookie, "Dr. Prueba M2")).status, "; adm ->", (r = await mail(U.adm.cookie, "Dr. Prueba M2")).status, r.data);
  out("   registro del envío:", (await q("SELECT id, op, usuario, ip IS NOT NULL ip, body FROM doc_history WHERE col='mail' ORDER BY hid DESC LIMIT 1"))[0]);
  // 2) El médico carga su mail desde el portal: no se usa hasta que Administración lo confirme
  await req("/m/api/write", { method: "POST", cookie: M1, body: { ops: [{ k: "1", op: "set", col: "mov", id: uid("mf"), data: { t: "mficha", med: "Dr. Prueba M1", campo: "mail", v: "m1-propio@example.test" } }] } });
  r = await mail(U.adm.cookie, "Dr. Prueba M1"); out("2) mail cargado por el propio médico ->", r.status, r.data);
  // 3) Destino = ficha con el 'ts' más alto, y 'ts' lo manda el celular: una ficha con ts 2099 gana para siempre
  await write(U.jefa.cookie, [{ op: "create", id: uid("mf"), data: { t: "mficha", med: "Dr. Prueba M2", campo: "mail", v: "desvio@example.test", por: "Agustina Piccoli", ts: "2099-01-01T00:00:00Z" } }]);
  await write(U.adm.cookie, [{ id: uid("mf"), data: { t: "mficha", med: "Dr. Prueba M2", campo: "mail", v: "m2-corregido@example.test", ts: new Date().toISOString() } }]);
  r = await mail(U.adm.cookie, "Dr. Prueba M2"); out("3) jefa carga una ficha con ts 2099 y firma 'Agustina Piccoli' (op create); después adm corrige el mail; el envío va a ->", r.status, r.data);
  // 4) "Médico" inventado + texto y PDF libres = mail a cualquier casilla desde la cuenta de la clínica
  await write(U.adm.cookie, [{ id: uid("mf"), data: { t: "mficha", med: "Contacto Cualquiera", campo: "mail", v: "victima@example.test", ts: new Date().toISOString() } }]);
  r = await mail(U.adm.cookie, "Contacto Cualquiera"); out("4) 'médico' inventado (no existe en ninguna lista) con texto y PDF libres ->", r.status, r.data);
  // 5) Inyección de cabeceras
  await write(U.adm.cookie, [{ id: uid("mf"), data: { t: "mficha", med: "Dr. CRLF", campo: "mail", v: "a@example.test\r\nRCPT TO:<x@example.test>", ts: new Date().toISOString() } }]);
  r = await mail(U.adm.cookie, "Dr. CRLF"); out("5) mail con salto de línea ->", r.status, r.data);
  r = await mail(U.adm.cookie, "Dr. Prueba M2", { periodo: "x\r\nBcc: otro@example.test", texto: "hola\r\n.\r\nMAIL FROM:<x@example.test>" }); out("   período y texto con saltos de línea ->", r.status);
  const log = fs.readFileSync("/tmp/a2sec_smtp.log", "utf8");
  out("   conversación SMTP: destinatarios =", (log.match(/RCPT TO:<[^>]*>/g) || []).join(" "), "| líneas 'Bcc:' en cabeceras:", (log.match(/^Bcc:/gm) || []).length, "| archivos:", [...new Set(log.match(/filename="[^"]*"/g) || [])].join(" "));
  // 6) Tope: 60 por IP cada 15 minutos; no hay tope global ni por día
  out("6) tope de envíos: 60 por IP cada 15 min (server.js:533); no hay tope global por día");
  // XUBIO
  out("\n7) Xubio (simulado): usuario circ2, que NO puede ver facturas, envía una factura a la contabilidad con firma falsa");
  await write(U.adm.cookie, [{ id: "fac-x1", data: { t: "fac", prov: "Proveedor Prueba SA", nro: "00001-00000777", fecha: "2026-12-10", total: 121000, imp: { cuit: "30-11111111-8", letra: "A", n21: 100000, iva21: 21000 }, ts: new Date().toISOString() } }]);
  out("   circ2 ve facturas en /api/docs:", (await req("/api/docs?since=0", { cookie: U.circ2.cookie })).data.docs.some(d => d.data.t === "fac"));
  r = await req("/api/xubio/factura", { method: "POST", cookie: U.circ2.cookie, body: { id: "fac-x1", por: "Agustina Piccoli" } }); out("   POST /api/xubio/factura ->", r.status, r.data);
  out("   registro creado:", (await q("SELECT data FROM docs WHERE data->>'t'='xubio' AND data->>'fac'='fac-x1'"))[0].data);
  out("   historial de ese registro:", (await q("SELECT op, usuario, ip FROM doc_history WHERE body->>'fac'='fac-x1' AND body->>'t'='xubio'"))[0]);
  out("   pedidos que salieron hacia Xubio:", fs.readFileSync("/tmp/a2sec_xubio.log", "utf8").split("\n").filter(Boolean).map(l => l.slice(0, 110)).join(" || "));
  await write(U.adm.cookie, [{ id: "fac-x2", data: { t: "fac", prov: "Proveedor Prueba SA", nro: "00001-00000778", fecha: "2026-12-10", total: 121000, imp: { cuit: "30-11111111-8", letra: "A", n21: 100000, iva21: 21000 }, ts: new Date().toISOString() } }]);
  r = await req("/api/xubio/factura", { method: "POST", cookie: U.dirv.cookie, body: { id: "fac-x2", por: "Juan" } }); out("   usuario de SOLO LECTURA (dirv) envía otra ->", r.status, r.data);
  await end();
})().catch(e => { console.error(e); process.exit(1); });
