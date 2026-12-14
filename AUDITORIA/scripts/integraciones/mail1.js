// Mail de liquidación contra un SMTP SIMULADO local (TLS). Contrato, duplicados, registro, destinatario.
const { h, SM, out } = require("./comun");
const PDF = (marca = "A") => Buffer.concat([Buffer.from("%PDF-1.4\n" + marca + "\n"), Buffer.alloc(400, 65)]).toString("base64");
const mandar = (cookie, med, extra = {}) => h.req("/api/mail/liq", { method: "POST", cookie, body: { med, periodo: "semana del 07/12 al 13/12", texto: "Hola", pdf: PDF(), ...extra }, xff: "10.7.7." + (1 + Math.floor(Math.random() * 250)) });
const ficha = (ck, med, v, extra = {}) => h.write(ck, [{ id: h.uid("mf"), data: { t: "mficha", med, campo: "mail", v, ts: new Date().toISOString(), ...extra } }]);
(async () => {
  const C = (await h.login()).cookie, db = h.db(); await SM.modo({ reset: true });
  const adm = await h.usuario("adm"), U = {}; for (const r of ["jefa", "circ", "circ2", "dir", "dirv"]) U[r] = await h.usuario(r);
  out("estado:", (await h.req("/api/mail/estado", { cookie: C })).data);

  out("\n== M1 envío normal =="); const med = "Dr. Prueba A"; await ficha(adm.cookie, med, "dr.a@prueba.invalid");
  let r = await mandar(adm.cookie, med); out(r.status, r.data); let L = await SM.log();
  out("llegó al SMTP:", L.mails.length, L.mails[0] && L.mails[0].rcpt, "\ncabeceras:\n" + (L.mails[0] ? L.mails[0].cabeceras.split("\r\n").filter(x => /^(From|To|Subject|Message-ID|Date)/.test(x)).join("\n") : ""));
  out("registro del servidor:", (await db.query("select col,id,op,body,usuario,ip from doc_history where col='mail'")).rows);

  out("\n== M2 mismo mail dos veces (doble toque / reintento) =="); await Promise.all([mandar(adm.cookie, med), mandar(adm.cookie, med)]);
  out("mails al mismo médico, mismo período y mismo PDF:", (await SM.log()).mails.length, "· registros con la misma huella:", (await db.query("select body->>'sha256' s, count(*)::int n from doc_history where col='mail' group by 1")).rows.map(x => x.n));

  out("\n== M3 el SMTP acepta el mail pero no confirma (corte de red) =="); await SM.modo({ cuelgaTrasData: true }); const n0 = (await SM.log()).mails.length; let t0 = Date.now();
  r = await mandar(adm.cookie, med); out(r.status, r.data, "tardó", Math.round((Date.now() - t0) / 1000), "s · mails aceptados por el SMTP en ese intento:", (await SM.log()).mails.length - n0);
  out("en total: mails aceptados por el SMTP", (await SM.log()).mails.length, "· registros \"enviado\" en el servidor", (await db.query("select count(*)::int n from doc_history where col='mail'")).rows[0].n); await SM.modo({});

  out("\n== M4 casilla inexistente / clave SMTP mal =="); await SM.modo({ rcptMal: true }); r = await mandar(adm.cookie, med); out("casilla:", r.status, r.data); await SM.modo({ authMal: true }); r = await mandar(adm.cookie, med); out("clave:", r.status, r.data); await SM.modo({});
  out("registro de los intentos fallidos:", (await db.query("select count(*)::int n from doc_history where col='mail' and op <> 'enviado'")).rows[0].n);

  out("\n== M5 a quién llega: la pantalla y el servidor eligen el mail distinto (médico con dos nombres unidos) ==");
  const D = C + "; " + (await h.dirLogin(C)).cookie;
  await h.write(D, [{ id: h.uid("al"), data: { t: "malias", de: "Prueba B, Dr", a: "Dr. Prueba B", por: "Juan", ts: new Date().toISOString() } }]);
  await ficha(adm.cookie, "Dr. Prueba B", "viejo@prueba.invalid", { ts: "2026-01-01T00:00:00.000Z" });
  await ficha(adm.cookie, "Prueba B, Dr", "nuevo@prueba.invalid");     // la app muestra este (fichaDe usa el nombre unido y el más nuevo)
  r = await mandar(adm.cookie, "Dr. Prueba B"); out("servidor mandó a:", r.status, r.data);
  out("== M5b la fecha del renglón la pone el celular: un renglón con fecha futura gana para siempre ==");
  await ficha(C, "Dr. Prueba C", "futuro@prueba.invalid", { ts: "2099-01-01T00:00:00.000Z", por: "cualquiera" }); await ficha(adm.cookie, "Dr. Prueba C", "correcto@prueba.invalid");
  r = await mandar(adm.cookie, "Dr. Prueba C"); out("servidor mandó a:", r.status, r.data);

  out("\n== M6 el PDF y el texto los arma el navegador: PDF cualquiera y médico cualquiera ==");
  r = await mandar(adm.cookie, med, { pdf: PDF("LIQUIDACION DE OTRO MEDICO"), periodo: "x\r\nBcc: otro@prueba.invalid", texto: "texto libre\r\n.\r\nRCPT TO:<x@y.zz>" }); out(r.status, r.data);
  L = await SM.log(); out("asunto y destinatarios del último:", L.mails.at(-1).rcpt, L.mails.at(-1).cabeceras.split("\r\n").filter(x => /^(Subject|Bcc)/i.test(x)));
  out("mails totales (¿se coló un segundo destinatario?):", L.mails.length, "destinatarios distintos:", [...new Set(L.mails.flatMap(m => m.rcpt))]);

  out("\n== M8 permisos (usuarios propios) ==");
  for (const k of Object.keys(U)) { r = await mandar(U[k].cookie, med); out(k.padEnd(6), "→", r.status, r.data.error || "enviado"); }
  r = await mandar(C, med); out("clave común → ", r.status, r.data.error || "enviado", "· usuario registrado:", (await db.query("select usuario from doc_history where col='mail' order by hid desc limit 1")).rows[0].usuario);
  out("\n== M9 médico inexistente / PDF que no es PDF / sin mail ==");
  out((await mandar(adm.cookie, "Dr. Nadie")).data, (await mandar(adm.cookie, med, { pdf: Buffer.alloc(500, 66).toString("base64") })).data, (await mandar(adm.cookie, "")).data);
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
