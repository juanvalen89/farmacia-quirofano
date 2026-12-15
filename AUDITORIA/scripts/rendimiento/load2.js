// Carga: N usuarios con sesión personal (mezcla de perfiles) que sondean cada 5 s (como shim.js, con su propio "since") y escriben una cirugía de 20 renglones
// + un cambio cada WS segundos (por defecto 10 s, más que lo real). A los 20 s y 80 s, K aperturas en frío simultáneas (bajan todo). Mide p50/p95/p99, errores, CPU y RSS de Node.
// Uso: PORT=4111 N=15 DUR=150 K=3 WS=10 node load2.js
"use strict";
const L = require("./lib"); const N = +process.env.N || 15, DUR = +process.env.DUR || 150, K = +process.env.K || 0, WS = +process.env.WS || 10;
const ROLES = ["circ", "circ", "jefa", "circ", "adm", "circ", "circ2", "dir", "circ", "dirv"];
const lat = { sondeo: [], escritura: [], frio: [] }, err = { sondeo: {}, escritura: {}, frio: {} };
const T = async (kind, url, opts) => { const t = performance.now(); try { const r = await fetch(url, opts); const tx = await r.text(); if (!r.ok) { err[kind][r.status] = (err[kind][r.status] || 0) + 1; return null; } lat[kind].push(performance.now() - t); return tx; } catch (e) { err[kind].red = (err[kind].red || 0) + 1; return null; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const us = []; for (let i = 0; i < N; i++) { const rol = ROLES[i % ROLES.length]; us.push({ ...(await L.usuario(rol, "Carga " + rol + " " + i)), rol }); }
  const top = L.sql(process.env.DB, "select max(seq) from docs");
  const end = Date.now() + DUR * 1000; const smp = []; let c0 = L.cpuS(), cPrev = c0; const iv = setInterval(() => { const c = L.cpuS(); smp.push({ rss: L.rss(), cpu: (c - cPrev) * 100 }); cPrev = c; }, 1000);
  let wn = 0;
  const user = async (u, i) => { let seq = top; await sleep(Math.random() * 5000); let nextW = Date.now() + Math.random() * WS * 1000;
    while (Date.now() < end) {
      const tx = await T("sondeo", L.B + "/api/docs?since=" + seq + "&pv=p1:" + u.rol, { headers: { cookie: u.cookie } }); if (tx) { const j = JSON.parse(tx); if (!j.reset) seq = j.seq; }
      if (u.rol !== "dirv" && Date.now() >= nextW) { nextW = Date.now() + WS * 1000; const id = "carga-" + i + "-" + Date.now().toString(36) + (wn++);
        const d = { t: "cx", fecha: "2026-12-14", qx: "1", esp: "Oftalmología", cirujano: "Dr. Prueba A", proc: "Facoemulsificación", pac: "Paciente Prueba 1", mod: "of", modP: 598000, estado: "entregada", items: Array.from({ length: 20 }, (_, i) => [i + 1, 1, 1000, 0, 0]), por: u.nombre, ts: new Date().toISOString() };
        const H = { method: "POST", headers: { cookie: u.cookie, "Content-Type": "application/json" } };
        await T("escritura", L.B + "/api/write", { ...H, body: JSON.stringify({ ops: [{ k: "a" + wn, op: "set", col: "mov", id, data: d }] }) });
        await T("escritura", L.B + "/api/write", { ...H, body: JSON.stringify({ ops: [{ k: "b" + wn, op: "update", col: "mov", id, data: { estado: "consumo" }, prev: { estado: "entregada" } }] }) }); }
      await sleep(5000); } };
  const cold = async u => { let seq = "0", more = true; const t = performance.now(); while (more) { const r = await fetch(L.B + "/api/docs?since=" + seq, { headers: { cookie: u.cookie } }).then(r => r.json()).catch(() => null); if (!r) { err.frio.red = (err.frio.red || 0) + 1; return; } seq = r.seq; more = r.more; } lat.frio.push(performance.now() - t); };
  const tasks = us.map(user);
  if (K) for (const at of [20, 80]) tasks.push((async () => { await sleep(at * 1000); await Promise.all(us.slice(0, K).map(cold)); })());
  await Promise.all(tasks); clearInterval(iv);
  const o = { N, DUR, K, WS, base: process.env.DB, limite: process.env.CG === "1" ? "cgroup 0,5 CPU / 512 MB" : "sin límite" };
  for (const k in lat) o[k + "_ms"] = { ...L.stats(lat[k]), errores: err[k] };
  o.escrituras_por_s = +(lat.escritura.length / DUR).toFixed(2);
  o.cpu_node_pct = { media: Math.round((L.cpuS() - c0) / DUR * 100), max_1s: Math.round(Math.max(...smp.map(x => x.cpu))) };
  o.rss_MB = { ini: Math.round(smp[0].rss), max: Math.round(Math.max(...smp.map(x => x.rss))), fin: Math.round(smp[smp.length - 1].rss) };
  console.log(JSON.stringify(o));
})().catch(e => { console.error(e); process.exit(1); });
