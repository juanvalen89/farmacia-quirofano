// U subidas simultáneas de 8 MB a /api/blob y después U descargas simultáneas; mientras, 20 clientes hacen polling. Mide RSS y latencias.
const { execSync } = require("child_process"); const crypto = require("crypto");
const B = "http://127.0.0.1:4011", U = +process.env.U || 10, SZ = +process.env.SZ || 7.9e6;
const pid = require("fs").readFileSync("/tmp/server_rendimiento.pid", "utf8").trim();
const rss = () => { try { return +execSync("ps -o rss= -p " + pid).toString().trim() / 1024; } catch (e) { return -1; } };
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]); };
(async () => {
  const lr = await fetch(B + "/login", { method: "POST", body: "clave=prueba", headers: { "Content-Type": "application/x-www-form-urlencoded" }, redirect: "manual" });
  const ck = lr.headers.get("set-cookie").split(";")[0];
  const buf = Buffer.concat([Buffer.from("%PDF-1.4\n"), crypto.randomBytes(SZ)]);
  const rs = []; const iv = setInterval(() => rs.push(rss()), 200);
  let stop = false; const pl = []; let perr = 0;
  const pollers = Array.from({ length: 20 }, async () => { while (!stop) { const t = performance.now(); try { const r = await fetch(B + "/api/docs?since=999999999", { headers: { cookie: ck } }); await r.text(); if (!r.ok) perr++; pl.push(performance.now() - t); } catch (e) { perr++; } await new Promise(r => setTimeout(r, 500)); } });
  let t = performance.now(); const up = await Promise.all(Array.from({ length: U }, async () => { const t0 = performance.now(); try { const r = await fetch(B + "/api/blob", { method: "POST", headers: { cookie: ck, "Content-Type": "application/pdf" }, body: buf }); const j = await r.json(); return { ms: performance.now() - t0, id: j.id, st: r.status }; } catch (e) { return { ms: performance.now() - t0, err: e.message }; } }));
  const tup = performance.now() - t; const rsUp = Math.max(...rs);
  t = performance.now(); const dn = await Promise.all(up.filter(x => x.id).map(async x => { const t0 = performance.now(); try { const r = await fetch(B + "/_blob/" + x.id, { headers: { cookie: ck } }); const b = await r.arrayBuffer(); return { ms: performance.now() - t0, n: b.byteLength }; } catch (e) { return { err: e.message }; } }));
  const tdn = performance.now() - t; stop = true; await Promise.all(pollers); clearInterval(iv);
  console.log(JSON.stringify({ U, MB: +(buf.length / 1e6).toFixed(1), subida_total_ms: Math.round(tup), subidas_ok: up.filter(x => x.st === 200).length, subidas_err: up.filter(x => x.err || x.st !== 200).map(x => x.err || x.st), descarga_total_ms: Math.round(tdn), descargas_ok: dn.filter(x => x.n).length, rss_max_subida_MB: Math.round(rsUp), rss_max_MB: Math.round(Math.max(...rs)), poll_p50: pct(pl, .5), poll_p95: pct(pl, .95), poll_max: pct(pl, 1), poll_err: perr }));
})();
