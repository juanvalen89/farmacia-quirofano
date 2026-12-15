// Escrituras por segundo con el candado global (pg_advisory_xact_lock): C clientes escribiendo sin pausa durante DUR s.
// Uso: PORT=4111 C=15 DUR=10 OPS=1 node wps.js   (OPS = registros por envío; una cirugía real = 1 registro con 20 renglones)
"use strict";
const L = require("./lib"); const C = +process.env.C || 15, DUR = +process.env.DUR || 10, OPS = +process.env.OPS || 1;
const cx = () => ({ t: "cx", fecha: "2026-12-14", qx: "1", esp: "Oftalmología", cirujano: "Dr. Prueba A", proc: "Facoemulsificación", pac: "Paciente Prueba 1", mod: "of", modP: 598000, items: Array.from({ length: 20 }, (_, i) => [i + 1, 1, 1000, 0, 0]), por: "Paula", ts: new Date().toISOString() });
(async () => {
  const fq = await L.loginComun(); const lat = [], err = {}; let n = 0, k = 0; const end = Date.now() + DUR * 1000; const c0 = L.cpuS();
  await Promise.all(Array.from({ length: C }, async (_, c) => { while (Date.now() < end) { const ops = Array.from({ length: OPS }, () => ({ k: "k" + (k++), op: "set", col: "mov", id: "wps-" + c + "-" + Date.now().toString(36) + "-" + (k), data: cx() })); const t = performance.now();
    try { const r = await fetch(L.B + "/api/write", { method: "POST", headers: { cookie: fq, "Content-Type": "application/json" }, body: JSON.stringify({ ops }) }); await r.text(); if (r.ok) { n += OPS; lat.push(performance.now() - t); } else err[r.status] = (err[r.status] || 0) + 1; } catch (e) { err.red = (err.red || 0) + 1; } } }));
  console.log(JSON.stringify({ C, OPS, DUR, registros: n, registros_por_s: Math.round(n / DUR), envio_ms: L.stats(lat), errores: err, cpu_node_pct: Math.round((L.cpuS() - c0) / DUR * 100) }));
})();
