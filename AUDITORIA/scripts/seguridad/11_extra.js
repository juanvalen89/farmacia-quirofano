// SEC2: pruebas complementarias (inyección SQL, tipos raros, usuarios duplicados por mayúsculas, métodos HTTP, portal).
// Requiere 01, 02 y 04 corridos (clave común apagada, /tmp/a2sec_users.json y /tmp/a2sec_med.json). Solo 127.0.0.1:4102.
"use strict";
const fs = require("fs");
const { req, write, docs, q, out, end, entrar, uid } = require("./lib");
(async () => {
  const { U, fqd } = JSON.parse(fs.readFileSync("/tmp/a2sec_users.json"));
  const { M1 } = JSON.parse(fs.readFileSync("/tmp/a2sec_med.json"));
  const cnt = async () => (await q("SELECT (SELECT count(*) FROM docs)::int d, (SELECT count(*) FROM usuarios)::int u, (SELECT count(*) FROM doc_history)::int h"))[0];
  // 1) Inyección SQL
  const antes = await cnt(); const inj = ["' OR '1'='1", "'; DROP TABLE docs;--", "1) OR (1=1", "x' UNION SELECT clave_hash FROM usuarios--"];
  out("1) Inyección SQL (sondas en cada entrada que llega a una consulta):");
  for (const s of inj) {
    const r = [];
    r.push((await req("/api/docs?since=" + encodeURIComponent(s), { cookie: U.circ2.cookie })).status + "/" + ((await docs(U.circ2.cookie, encodeURIComponent(s))).length));
    r.push((await req("/login", { method: "POST", body: new URLSearchParams({ usuario: s, clave: s }) })).status);
    r.push((await req("/medico", { method: "POST", body: new URLSearchParams({ codigo: s }) })).status);
    r.push((await write(U.circ2.cookie, [{ id: s, data: { t: "cx" } }])).status);
    r.push((await write(U.circ2.cookie, [{ id: uid("inj"), data: { t: "cx", pac: s, cirujano: s, por: s } }])).status);
    r.push((await req("/api/xubio/factura", { method: "POST", cookie: U.adm.cookie, body: { id: s } })).status);
    r.push((await req("/api/mail/liq", { method: "POST", cookie: U.adm.cookie, body: { med: s, pdf: Buffer.from("%PDF-" + "x".repeat(300)).toString("base64") } })).status);
    r.push((await req("/m/api/docs?since=" + encodeURIComponent(s) + "&nk=" + encodeURIComponent(s), { cookie: M1 })).status);
    r.push((await req("/api/dir/usuario", { method: "POST", cookie: U.dir.cookie + "; " + fqd, body: { accion: "cerrar", nombre: s } })).status);
    r.push((await req("/_blob/" + encodeURIComponent(s), { cookie: U.circ2.cookie })).status);
    out("   " + JSON.stringify(s).padEnd(46), "docs,login,medico,write(id),write(dato),xubio,mail,m/docs,dir/usuario,blob ->", r.join(" "));
  }
  const des = await cnt();
  out("   tablas después: docs " + antes.d + " -> " + des.d + " (solo los registros de prueba agregados), usuarios " + antes.u + " -> " + des.u + " ; la tabla docs sigue existiendo");
  // 2) Tipos y cuerpos raros
  out("2) Cuerpos raros en /api/write (usuario circ2):");
  for (const [n, ops] of [["t:'__proto__'", [{ k: "a", op: "set", col: "mov", id: uid("p"), data: { t: "__proto__" } }]], ["t:'constructor'", [{ k: "a", op: "set", col: "mov", id: uid("p"), data: { t: "constructor" } }]], ["t:['egr'] (lista)", [{ k: "a", op: "set", col: "mov", id: uid("p"), data: { t: ["egr"], monto: 1 } }]], ["t:'egr ' (con espacio)", [{ k: "a", op: "set", col: "mov", id: uid("p"), data: { t: "egr ", monto: 1 } }]], ["t:'EGR'", [{ k: "a", op: "set", col: "mov", id: uid("p"), data: { t: "EGR", monto: 1 } }]], ["ops:[null]", [null]], ["ops:'texto'", "texto"], ["col:'usuarios'", [{ k: "a", op: "set", col: "usuarios", id: "x", data: { rol: "dir" } }]], ["col:'kits' con t:'egr'", [{ k: "a", op: "set", col: "kits", id: uid("k"), data: { t: "egr", monto: 9 } }]]]) {
    const r = await req("/api/write", { method: "POST", cookie: U.circ2.cookie, body: { ops } }); out("   " + n.padEnd(26), "->", r.status, JSON.stringify(r.data).slice(0, 90));
  }
  // 3) Rutas y métodos
  out("3) Rutas y métodos (usuario circ2, sin clave de Dirección):");
  for (const [m, p] of [["GET", "/api/backup/"], ["GET", "//api/backup"], ["GET", "/API/BACKUP"], ["GET", "/api/backup?x=1"], ["POST", "/api/backup"], ["GET", "/api/dir/usuarios/"], ["GET", "/api/dir/usuariosX"], ["GET", "/_blob/../api/backup"], ["GET", "/api/dir/medicos"], ["GET", "/api/dir/treelan"], ["POST", "/api/dir/treelan/leer"], ["GET", "/m/api/docs?since=0"], ["GET", "/shim.js"], ["GET", "/api/mail/estado"], ["GET", "/api/xubio/estado"], ["GET", "/api/factura/estado"]]) {
    const r = await req(p, { method: m, cookie: U.circ2.cookie }); out("   " + (m + " " + p).padEnd(30), "->", r.status, JSON.stringify(r.data).slice(0, 80));
  }
  const b = (await q("SELECT id FROM blobs LIMIT 1"))[0];
  if (b) { const r = await req("/_blob/" + b.id, { method: "DELETE", cookie: U.circ2.cookie, raw: true }); out("   DELETE /_blob/<id real> ->", r.status, "| el archivo sigue en la base:", (await q("SELECT count(*)::int n FROM blobs WHERE id=$1", [b.id]))[0].n === 1, "(el servidor no mira el método: lo trata como una lectura)"); }
  // 4) Usuarios duplicados por mayúsculas
  out("4) Dos usuarios que se diferencian solo por mayúsculas (los crea Dirección):");
  const D = U.dir.cookie + "; " + fqd, nom = "Dup " + uid("").slice(-5);
  const mk = async (n, rol) => { const a = await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "crear", nombre: n, rol } }); const c = await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "clave", nombre: n } }); return { st: a.status, clave: c.data.clave }; };
  const a = await mk(nom, "circ2"), bb = await mk(nom.toUpperCase(), "dir");
  out("   crear '" + nom + "' (circ2) -> " + a.st + " ; crear '" + nom.toUpperCase() + "' (dir) -> " + bb.st);
  for (const [quien, n, c] of [["la circulante con su clave", nom, a.clave], ["el director con su clave", nom.toUpperCase(), bb.clave]]) { const r = await entrar(n, c); let yo = "-"; if (r.cookie) { const h = await req("/", { cookie: r.cookie }); yo = (/FQ_YO=(\{[^<]*\})/.exec(h.text) || [])[1]; } out("   entra " + quien + " -> " + r.status + " sesión de: " + yo); }
  // 5) Portal del médico: volumen
  const ops = []; for (let i = 0; i < 300; i++) ops.push({ k: "k" + i, op: "set", col: "mov", id: uid("fl") + i, data: { t: "mficha", med: "Dr. Prueba M1", campo: "nota", v: "x".repeat(40) } });
  const t0 = Date.now(), fl = await req("/m/api/write", { method: "POST", cookie: M1, body: { ops } });
  out("5) Portal: un médico manda 300 renglones de ficha en un pedido (tope: 100 KB por pedido) ->", fl.status, "guardados:", (fl.data.done || []).length, "en", Date.now() - t0, "ms (sin tope por día; cada renglón lo recibe todo el equipo con permiso de médicos)");
  // 6) Archivos con contenido HTML declarados como PDF / PNG (para 10_celular.js punto 8)
  const html = Buffer.from('<!doctype html><html><head><title>EJECUTADO</title></head><body><script>document.title="EJECUTADO:"+document.cookie.length;fetch("/api/docs?since=0").then(r=>r.json()).then(j=>document.title="ROBADO:"+j.docs.length)</script></body></html>');
  for (const [ct, f] of [["application/pdf", "/tmp/a2sec_pdfhtml.id"], ["image/png", "/tmp/a2sec_pnghtml.id"]]) { const r = await req("/api/blob", { method: "POST", cookie: U.adm.cookie, body: html, headers: { "Content-Type": ct } }); if (r.data.id) fs.writeFileSync(f, r.data.id); out("6) HTML subido como " + ct + " ->", r.status); }
  // 7) Página de login: caracteres $ en el usuario
  for (const u of ["$`", "$&$&$&", "$'"]) { const r = await req("/login", { method: "POST", body: new URLSearchParams({ usuario: u, clave: "x" }) }); out("7) login con usuario " + JSON.stringify(u) + " -> " + r.status + ", largo de la página " + r.text.length + " (normal: ~16800), etiquetas <script> en la respuesta: " + (r.text.match(/<script/g) || []).length + ", <form>: " + (r.text.match(/<form/g) || []).length); }
  await end();
})().catch(e => { console.error(e); process.exit(1); });
