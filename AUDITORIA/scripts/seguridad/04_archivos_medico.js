// SEC2: archivos (blobs) y portal del médico: tipos aceptados, cabeceras, cuota, IDOR entre médicos, alias.
"use strict";
const fs = require("fs");
const { req, write, q, out, end, ck, uid } = require("./lib");
(async () => {
  const { U, fqd } = JSON.parse(fs.readFileSync("/tmp/a2sec_users.json"));
  const D = U.dir.cookie + "; " + fqd;
  const up = (cookie, type, body, path = "/api/blob") => req(path, { method: "POST", cookie, headers: { "Content-Type": type }, body: Buffer.from(body) });
  const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><script>document.title="XSS"</script></svg>';
  const HTML = '<html><body><script>document.title="XSS-HTML";fetch("/api/docs?since=0")</script>hola</body></html>';
  out("1) Tipos al subir (/api/blob, usuario adm):");
  for (const [t, b] of [["image/svg+xml", SVG], ["IMAGE/SVG+XML", SVG], ["image/svg+xml; charset=utf-8", SVG], ["text/html", HTML], ["application/xhtml+xml", HTML], ["text/xml", SVG], ["application/octet-stream", "x"], ["image/png", HTML], ["application/pdf", HTML], ["image/gif", "GIF89a" + HTML]]) {
    const r = await up(U.adm.cookie, t, b);
    let extra = "";
    if (r.status === 200) { const g = await req("/_blob/" + r.data.id, { cookie: U.adm.cookie }); extra = " -> se sirve como " + g.headers.get("content-type") + " | CSP: " + g.headers.get("content-security-policy") + " | nosniff: " + g.headers.get("x-content-type-options") + " | disposition: " + g.headers.get("content-disposition") + " | cache: " + g.headers.get("cache-control"); if (t === "application/pdf") fs.writeFileSync("/tmp/a2sec_pdfhtml.id", r.data.id); if (t === "image/png") fs.writeFileSync("/tmp/a2sec_pnghtml.id", r.data.id); }
    out("   " + t.padEnd(30), r.status, r.status === 200 ? "(contenido HTML/SVG aceptado sin mirar los primeros bytes)" : JSON.stringify(r.data), extra);
  }
  // SVG viejo que ya estuviera en la base (anterior al arreglo)
  await q("INSERT INTO blobs (id, ctype, data, dueno) VALUES ('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','image/svg+xml',$1,'viejo') ON CONFLICT DO NOTHING", [Buffer.from(SVG)]);
  let g = await req("/_blob/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", { cookie: U.adm.cookie });
  out("2) SVG viejo ya guardado ->", g.status, g.headers.get("content-type"), "|", g.headers.get("content-disposition"), "|", g.headers.get("content-security-policy"));
  out("3) /_blob sin sesión ->", (await req("/_blob/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")).status, "; con usuario circ2 (cualquier rol lee cualquier archivo si conoce el id) ->", (await req("/_blob/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", { cookie: U.circ2.cookie })).status);
  out("   cuota configurada: equipo 150 archivos / 300 MB por persona y día; médico 20 / 40 MB; disco de la base en render.yaml: 1 GB");

  // Portal del médico
  const cod = async n => (await req("/api/dir/medico", { method: "POST", cookie: D, body: { nombre: n } })).data.codigo;
  const mlogin = async c => { const r = await req("/medico", { method: "POST", body: new URLSearchParams({ codigo: c }) }); return { r, cookie: ck(r.setCookie, "fqm") }; };
  await write(U.adm.cookie, [
    { id: "m1-cx", data: { t: "cx", fecha: "2026-12-07", cirujano: "Dr. Prueba M1", pac: "Paciente Prueba 11" } }, { id: "m2-cx", data: { t: "cx", fecha: "2026-12-07", cirujano: "Dr. Prueba M2", pac: "Paciente Prueba 22" } },
    { id: "m1-cob", data: { t: "mcobro", med: "Dr. Prueba M1", fecha: "2026-12-07", monto: 111 } }, { id: "m2-cob", data: { t: "mcobro", med: "Dr. Prueba M2", fecha: "2026-12-07", monto: 222 } },
    { id: "m2-mail", data: { t: "mficha", med: "Dr. Prueba M2", campo: "mail", v: "m2@example.test", ts: "2026-12-07T10:00:00Z" } }]);
  const c1 = await cod("Dr. Prueba M1"), c2 = await cod("Dr. Prueba M2");
  const M1 = await mlogin(c1), M2 = await mlogin(c2);
  out("\n4) Portal: cookie del médico:", M1.r.setCookie.map(x => x.replace(/fqm=[^;]+/, "fqm=<...>")).join(" | "), "| formato del código:", c1.replace(/[A-Z0-9]/g, "X"), "| en base:", (await q("SELECT length(code_hash) l FROM medicos WHERE nombre='Dr. Prueba M1'"))[0]);
  let r = await req("/m/api/docs?since=0", { cookie: M1.cookie });
  out("5) M1 lee /m/api/docs ->", r.data.docs.map(d => d.id).join(","), "| nk:", r.data.nk);
  for (const extra of ["&nk=Dr. Prueba M2", "&nk=Dr. Prueba M1|Dr. Prueba M2", "&med=Dr. Prueba M2", "&since=-5"]) { r = await req("/m/api/docs?since=0" + encodeURI(extra), { cookie: M1.cookie }); out("   con '" + extra + "' ->", r.data.docs.map(d => d.id).join(",")); }
  out("   M1 en /api/docs ->", (await req("/api/docs?since=0", { cookie: M1.cookie })).status, "; /api/backup ->", (await req("/api/backup", { cookie: M1.cookie })).status, "; /api/write ->", (await write(M1.cookie, [{ id: "z", data: { t: "cx" } }])).status, "; /_blob ->", (await req("/_blob/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", { cookie: M1.cookie })).status);
  const mw = (cookie, ops) => req("/m/api/write", { method: "POST", cookie, body: { ops } });
  r = await mw(M1.cookie, [{ k: "1", op: "set", col: "mov", id: uid("mf"), data: { t: "mficha", med: "Dr. Prueba M2", campo: "mail", v: "atacante@example.test" } }]); out("6) M1 escribe ficha de M2 ->", r.status, r.data);
  r = await mw(M1.cookie, [{ k: "1", op: "set", col: "mov", id: "m2-mail", data: { t: "mficha", med: "Dr. Prueba M1", campo: "mail", v: "pisado@example.test" } }]); out("   M1 intenta pisar un id existente de M2 ->", r.status, r.data, (await q("SELECT data->>'v' v, data->>'med' med FROM docs WHERE id='m2-mail'"))[0]);
  r = await mw(M1.cookie, [{ k: "1", op: "set", col: "mov", id: uid("mf"), data: { t: "mcobro", med: "Dr. Prueba M1", monto: 999999 } }]); out("   M1 se carga un pago a sí mismo ->", r.status, r.data);
  r = await mw(M1.cookie, [{ k: "1", op: "update", col: "mov", id: "m1-cob", data: { monto: 999999 } }]); out("   M1 cambia su cobro ->", r.status, r.data);
  // Archivos del médico
  const b2 = (await up(M2.cookie, "image/png", "PNG-de-M2", "/m/api/blob")).data.id;
  await mw(M2.cookie, [{ k: "1", op: "set", col: "mov", id: uid("mf"), data: { t: "mficha", med: "Dr. Prueba M2", campo: "seguro", blob: b2 } }]);
  out("7) archivo de M2: lo lee M2 ->", (await req("/m/_blob/" + b2, { cookie: M2.cookie })).status, "; lo lee M1 ->", (await req("/m/_blob/" + b2, { cookie: M1.cookie })).status);
  const idf = uid("mf"); r = await mw(M1.cookie, [{ k: "1", op: "set", col: "mov", id: idf, data: { t: "mficha", med: "Dr. Prueba M1", campo: "tmed", blob: b2 } }]);
  out("   M1 apunta su ficha al archivo de M2 ->", r.status, "blob guardado:", JSON.stringify((await q("SELECT data->>'blob' b FROM docs WHERE id=$1", [idf]))[0].b), "; M1 lo lee ->", (await req("/m/_blob/" + b2, { cookie: M1.cookie })).status);
  r = await up(M1.cookie, "image/svg+xml", SVG, "/m/api/blob"); out("   M1 sube SVG ->", r.status);
  // Alias sin Dirección
  r = await write(U.adm.cookie, [{ id: uid("al"), data: { t: "malias", de: "Dr. Prueba M2", a: "Dr. Prueba M1" } }]); out("8) adm une M2 a M1 sin clave de Dirección ->", r.status, r.data);
  r = await write(U.adm.cookie, [{ op: "update", id: "m2-cx", data: { cobra: "Dr. Prueba M1" } }]);
  r = await req("/m/api/docs?since=0", { cookie: M1.cookie }); out("   pero adm puede poner 'cobra: M1' en una cirugía de M2 (uso previsto) y M1 la ve:", r.data.docs.map(d => d.id).join(","));
  // Código regenerado corta la sesión del médico; /m/salir no la revoca
  r = await req("/m/salir", { cookie: M2.cookie }); out("9) /m/salir -> la cookie copiada del médico después ->", (await req("/m/api/docs?since=0", { cookie: M2.cookie })).status, "(no se revoca en el servidor; dura 180 días)");
  await cod("Dr. Prueba M2"); out("   código nuevo: la cookie vieja ->", (await req("/m/api/docs?since=0", { cookie: M2.cookie })).status);
  // Historial de códigos de médico: sin usuario
  out("10) historial de 'nuevo-codigo':", (await q("SELECT col, id, op, usuario, ip FROM doc_history WHERE col='medico' ORDER BY hid DESC LIMIT 1"))[0], "| dir_log columnas:", (await q("SELECT column_name FROM information_schema.columns WHERE table_name='dir_log'")).map(x => x.column_name).join(","));
  fs.writeFileSync("/tmp/a2sec_med.json", JSON.stringify({ M1: M1.cookie }));
  await end();
})().catch(e => { console.error(e); process.exit(1); });
