// Memoria del proceso Node: K aperturas en frío simultáneas y Bk copias /api/backup simultáneas, con sondeo de fondo. Uso: PORT=4111 K=10 BK=2 node mem.js
"use strict";
const L = require("./lib"); const K = +process.env.K || 0, BK = +process.env.BK || 0, MODE = process.env.MODE || "";
(async () => {
  const fq = await L.loginComun(), fd = await L.loginDir(fq); let mx = L.rss(); const r0 = mx; const iv = setInterval(() => { const r = L.rss(); if (r > mx) mx = r; }, 50);
  const lat = []; let stop = false; const sonda = (async () => { while (!stop) { const t = performance.now(); try { await fetch(L.B + "/api/docs?since=99999999", { headers: { cookie: fq } }).then(r => r.text()); lat.push(performance.now() - t); } catch (e) { lat.push(-1); } await new Promise(r => setTimeout(r, 100)); } })();
  const cold = async () => { let seq = "0", more = true, b = 0; const t = performance.now(); while (more) { const r = await fetch(L.B + "/api/docs?since=" + seq, { headers: { cookie: fq } }); const tx = await r.text(); b += tx.length; const j = JSON.parse(tx); seq = j.seq; more = j.more; } return Math.round(performance.now() - t); };
  const bk = async () => { const t = performance.now(); try { const r = await fetch(L.B + "/api/backup", { headers: { cookie: fd } }); const b = await r.arrayBuffer(); return { status: r.status, MB: +(b.byteLength / 1e6).toFixed(1), ms: Math.round(performance.now() - t) }; } catch (e) { return { error: String(e.cause && e.cause.code || e.message) }; } };
  const out = { K, BK, rss_ini_MB: Math.round(r0) };
  if (K) out.frio_ms = await Promise.all(Array.from({ length: K }, cold));
  if (BK) out.backup = await Promise.all(Array.from({ length: BK }, bk));
  stop = true; await sonda; clearInterval(iv);
  out.rss_max_MB = Math.round(mx); out.sondeo_ms = L.stats(lat.filter(x => x >= 0)); out.sondeo_fallos = lat.filter(x => x < 0).length;
  let vivo = true; try { process.kill(+L.pid(), 0); } catch { vivo = false; } out.servidor_vivo = vivo;
  console.log(JSON.stringify(out));
})();
