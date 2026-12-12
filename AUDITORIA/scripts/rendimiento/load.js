// Carga: N clientes con polling cada 5 s (como shim.js) durante DUR s; opcional: K aperturas en frío simultáneas (since=0, todas las páginas)
// y M médicos del portal (/m/api/docs). Mide latencias y RSS del server.
const { execSync } = require("child_process");
const B = "http://127.0.0.1:4011", N = +process.env.N || 20, DUR = +process.env.DUR || 30, K = +process.env.K || 0, M = +process.env.M || 0, W = +process.env.W || 0;
const pid = require("fs").readFileSync("/tmp/server_rendimiento.pid", "utf8").trim();
const rss = () => +execSync("ps -o rss= -p " + pid).toString().trim() / 1024;
const lat = { poll: [], cold: [], med: [], write: [] }, err = { poll: 0, cold: 0, med: 0, write: 0 };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]); };
async function login() { const r = await fetch(B + "/login", { method: "POST", body: "clave=prueba", headers: { "Content-Type": "application/x-www-form-urlencoded" }, redirect: "manual" }); return r.headers.get("set-cookie").split(";")[0]; }
async function timed(kind, url, opts) { const t = performance.now(); try { const r = await fetch(url, opts); const tx = await r.text(); if (!r.ok) throw new Error(r.status); lat[kind].push(performance.now() - t); return tx; } catch (e) { err[kind]++; return null; } }
(async () => {
  const ck = await login(); const H = { headers: { cookie: ck } };
  const top = JSON.parse(await (await fetch(B + "/api/docs?since=999999999", H)).text()).seq;
  const seqMax = execSync("psql -h 127.0.0.1 -p 5433 -U postgres -d " + process.env.DB + " -tAc \"select max(seq) from docs\"").toString().trim();
  // cookies de médicos
  const medCk = [];
  if (M) {
    const dr = await fetch(B + "/api/dir/login", { method: "POST", headers: { cookie: ck, "Content-Type": "application/json" }, body: JSON.stringify({ clave: "dir" }) });
    const dck = dr.headers.get("set-cookie").split(";")[0];
    for (let i = 0; i < M; i++) {
      const nombre = "Dr. Prueba " + String.fromCharCode(65 + (i % 26)) + (i >= 26 ? "2" : "");
      const c = await (await fetch(B + "/api/dir/medico", { method: "POST", headers: { cookie: ck + "; " + dck, "Content-Type": "application/json" }, body: JSON.stringify({ nombre }) })).json();
      const lr = await fetch(B + "/medico", { method: "POST", body: "codigo=" + c.codigo, headers: { "Content-Type": "application/x-www-form-urlencoded" }, redirect: "manual" });
      medCk.push(lr.headers.get("set-cookie").split(";")[0]);
    }
  }
  const end = Date.now() + DUR * 1000; const rs = [rss()]; const iv = setInterval(() => rs.push(rss()), 500);
  const poller = async (i) => { let seq = "999999999"; await new Promise(r => setTimeout(r, Math.random() * 5000)); while (Date.now() < end) { const tx = await timed("poll", B + "/api/docs?since=" + seqMax, H); await new Promise(r => setTimeout(r, 5000)); } };
  const med = async (c) => { await new Promise(r => setTimeout(r, Math.random() * 5000)); let first = true, nk = ""; while (Date.now() < end) { const tx = await timed("med", B + "/m/api/docs?since=" + (first ? 0 : 999999999) + "&nk=" + encodeURIComponent(nk), { headers: { cookie: c } }); if (tx) { const j = JSON.parse(tx); nk = j.nk; first = false; } await new Promise(r => setTimeout(r, 5000)); } };
  const cold = async () => { let seq = "0"; const t = performance.now(); while (true) { const tx = await fetch(B + "/api/docs?since=" + seq, H).then(r => r.text()).catch(() => null); if (!tx) { err.cold++; return; } const j = JSON.parse(tx); seq = j.seq; if (j.docs.length < 5000) break; } lat.cold.push(performance.now() - t); };
  const writer = async () => { let n = 0; while (Date.now() < end) { await timed("write", B + "/api/write", { method: "POST", headers: { cookie: ck, "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ k: "w" + n, op: "set", col: "mov", id: "carga-" + Date.now() + "-" + (n++), data: { t: "aj", prod: 5, delta: -1, tipo: "Rotura", motivo: "carga sintética", por: "Paula", ts: new Date().toISOString() } }] }) }); await new Promise(r => setTimeout(r, 1000 / W)); } };
  const tasks = [];
  for (let i = 0; i < N; i++) tasks.push(poller(i));
  for (const c of medCk) tasks.push(med(c));
  if (W) tasks.push(writer());
  if (K) { await new Promise(r => setTimeout(r, 3000)); const tc = performance.now(); await Promise.all(Array.from({ length: K }, cold)); console.log("aperturas en frío simultáneas", K, "terminaron en", Math.round(performance.now() - tc), "ms"); }
  await Promise.all(tasks); clearInterval(iv);
  const o = { N, M, K, W, DUR };
  for (const k in lat) if (lat[k].length || err[k]) o[k] = { n: lat[k].length, p50: pct(lat[k], .5), p95: pct(lat[k], .95), max: pct(lat[k], 1), err: err[k] };
  o.rss_MB = { ini: Math.round(rs[0]), max: Math.round(Math.max(...rs)), fin: Math.round(rs[rs.length - 1]) };
  console.log(JSON.stringify(o));
})();
