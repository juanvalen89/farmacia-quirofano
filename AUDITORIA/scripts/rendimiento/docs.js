// Descarga completa de /api/docs desde seq 0, como shim.js (páginas de 5000). Mide tiempo, bytes, tamaño gzip, y el JSON que quedaría en localStorage.
const zlib = require("zlib");
const B = "http://127.0.0.1:" + (process.env.P || 4011);
(async () => {
  const lr = await fetch(B + "/login", { method: "POST", body: "clave=prueba", headers: { "Content-Type": "application/x-www-form-urlencoded" }, redirect: "manual" });
  const ck = lr.headers.get("set-cookie").split(";")[0];
  let seq = "0", bytes = 0, gz = 0, pages = 0, cache = {}; const t0 = performance.now(); const per = [];
  while (true) {
    const t = performance.now();
    const r = await fetch(B + "/api/docs?since=" + seq, { headers: { cookie: ck } });
    const txt = await r.text(); bytes += Buffer.byteLength(txt); gz += zlib.gzipSync(txt).length; pages++;
    const j = JSON.parse(txt); for (const d of j.docs) cache[d.col + "/" + d.id] = d.data; seq = j.seq;
    per.push(Math.round(performance.now() - t));
    if (j.docs.length < 5000) break;
  }
  const total = performance.now() - t0;
  const ls = JSON.stringify(cache);
  // localStorage de Chromium cuenta caracteres UTF-16 (2 bytes) de clave+valor; el límite es ~5 M caracteres por origen (10 MB)
  console.log(JSON.stringify({ docs: Object.keys(cache).length, pages, ms_total: Math.round(total), ms_per_page: per, MB_wire: +(bytes / 1e6).toFixed(2), MB_gzip_si_hubiera: +(gz / 1e6).toFixed(2), localStorage_chars_M: +(ls.length / 1e6).toFixed(2) }));
  // incremental (sin cambios): lo que cuesta cada poll de 5 s
  const ts = []; for (let i = 0; i < 20; i++) { const t = performance.now(); await (await fetch(B + "/api/docs?since=" + seq, { headers: { cookie: ck } })).text(); ts.push(performance.now() - t); }
  ts.sort((a, b) => a - b); console.log("poll incremental vacío ms p50", ts[10].toFixed(1), "max", ts[19].toFixed(1));
})();
