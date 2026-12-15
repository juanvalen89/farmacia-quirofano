// Mide el servidor con un volumen: /api/docs completo (clave común, circulante, administración), sondeo incremental, /api/backup, /api/dir, portal médico, blobs.
// Uso: PORT=4111 DB=a2_perf_y2 node serv.js
"use strict";
const L = require("./lib"), zlib = require("zlib");
const DB = process.env.DB;
async function full(cookie, tag) {
  let seq = "0", bytes = 0, gz = 0, br = 0, n = 0, pages = 0, pageMs = [], more = true; const t0 = performance.now(); let enc = "";
  while (more) { const t = performance.now(); const r = await fetch(L.B + "/api/docs?since=" + seq, { headers: { cookie, "Accept-Encoding": "gzip, br" } }); enc = r.headers.get("content-encoding") || "ninguna"; const buf = Buffer.from(await r.arrayBuffer()); pageMs.push(performance.now() - t);
    const j = JSON.parse(buf); bytes += buf.length; gz += zlib.gzipSync(buf, { level: 6 }).length; n += j.docs.length; pages++; seq = j.seq; more = j.more != null ? j.more : j.docs.length >= 5000; }
  return { tag, docs: n, paginas: pages, MB: +(bytes / 1e6).toFixed(2), MB_si_gzip: +(gz / 1e6).toFixed(2), content_encoding: enc, total_ms: Math.round(performance.now() - t0), pagina_ms: L.stats(pageMs), seq };
}
async function rep(n, f) { const a = []; for (let i = 0; i < n; i++) { const t = performance.now(); await f(); a.push(performance.now() - t); } return L.stats(a); }
(async () => {
  const out = { db: DB, rss_ini_MB: Math.round(L.rss()) };
  const fq = await L.loginComun(), fd = await L.loginDir(fq);
  const circ = await L.usuario("circ", "Circ Prueba"), adm = await L.usuario("adm", "Adm Prueba");
  out.completo = [];
  for (const [c, t] of [[fq, "clave común"], [circ.cookie, "circulante (filtrado)"], [adm.cookie, "administración"], [fq, "clave común (2.ª vez)"]]) { out.completo.push(await full(c, t)); out.rss_tras_completo_MB = Math.round(L.rss()); }
  const seq = out.completo[0].seq;
  out.sondeo_comun = await rep(200, () => fetch(L.B + "/api/docs?since=" + seq + "&pv=p1:comun", { headers: { cookie: fq } }).then(r => r.text()));
  out.sondeo_circ = await rep(200, () => fetch(L.B + "/api/docs?since=" + seq + "&pv=p1:circ", { headers: { cookie: circ.cookie } }).then(r => r.text()));
  // escritura simple
  let k = 0; const w = ck => fetch(L.B + "/api/write", { method: "POST", headers: { cookie: ck, "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ k: "k" + k, op: "set", col: "mov", id: "perf-" + Date.now().toString(36) + "-" + (k++), data: { t: "aj", prod: 5, cant: -1, delta: -1, tipo: "Rotura", motivo: "medición", por: "Paula", ts: new Date().toISOString() } }] }) }).then(r => r.text());
  out.write_serie_comun = await rep(100, () => w(fq)); out.write_serie_usuario = await rep(100, () => w(circ.cookie));
  // dirección
  out.api_dir = await rep(30, () => fetch(L.B + "/api/dir", { headers: { cookie: fd } }).then(r => r.text()));
  out.api_dir_usuarios = await rep(30, () => fetch(L.B + "/api/dir/usuarios", { headers: { cookie: fd } }).then(r => r.text()));
  out.api_dir_medicos = await rep(30, () => fetch(L.B + "/api/dir/medicos", { headers: { cookie: fd } }).then(r => r.text()));
  // backup
  const r0 = L.rss(); let mx = r0; const iv = setInterval(() => mx = Math.max(mx, L.rss()), 50);
  const t = performance.now(); const bk = await fetch(L.B + "/api/backup", { headers: { cookie: fd } }); const bb = Buffer.from(await bk.arrayBuffer()); clearInterval(iv);
  out.backup = { status: bk.status, MB: +(bb.length / 1e6).toFixed(1), ms: Math.round(performance.now() - t), rss_antes_MB: Math.round(r0), rss_max_MB: Math.round(mx), incluye: Object.keys(JSON.parse(bb)) };
  // portal del médico
  const c = await (await fetch(L.B + "/api/dir/medico", { method: "POST", headers: { cookie: fd, "Content-Type": "application/json" }, body: JSON.stringify({ nombre: "Dr. Prueba A" }) })).json();
  const lr = await fetch(L.B + "/medico", { method: "POST", body: "codigo=" + c.codigo, headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Forwarded-For": L.rip() }, redirect: "manual" }); const fm = L.ck(lr, "fqm");
  let t1 = performance.now(); const m0 = await (await fetch(L.B + "/m/api/docs?since=0&nk=", { headers: { cookie: fm } })).text(); const mj = JSON.parse(m0);
  out.medico_completo = { ms: Math.round(performance.now() - t1), docs: mj.docs.length, MB: +(m0.length / 1e6).toFixed(2), tope_5000: mj.docs.length >= 5000 };
  out.medico_sondeo = await rep(100, () => fetch(L.B + "/m/api/docs?since=" + mj.seq + "&nk=" + encodeURIComponent(mj.nk), { headers: { cookie: fm } }).then(r => r.text()));
  // blobs: subir y bajar 1 foto de 250 KB y 1 PDF de 8 MB
  const up = async kb => { const body = require("crypto").randomBytes(kb * 1024); const t = performance.now(); const r = await fetch(L.B + "/api/blob", { method: "POST", headers: { cookie: fq, "Content-Type": "image/jpeg" }, body }); const j = await r.json(); const tu = performance.now() - t; const t2 = performance.now(); const d = await fetch(L.B + "/_blob/" + j.id, { headers: { cookie: fq } }); await d.arrayBuffer(); return { kb, subir_ms: Math.round(tu), bajar_ms: Math.round(performance.now() - t2), status: r.status, cache: d.headers.get("cache-control") }; };
  out.blob = [await up(250), await up(250), await up(7800)];
  out.rss_fin_MB = Math.round(L.rss());
  console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
