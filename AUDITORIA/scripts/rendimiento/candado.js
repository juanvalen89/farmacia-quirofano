// ¿Qué pasa si UNA escritura queda lenta con el candado global tomado? Se toma el candado (pg_advisory_xact_lock 7311) desde psql durante HOLD s
// (simula un lote lento) y se lanzan W escrituras + sondeo de lectura + /healthz. El pool de la app tiene 5 conexiones.
// Uso: PORT=4111 DB=a2_perf_m6 HOLD=8 W=6 node candado.js
"use strict";
const L = require("./lib"), { spawn } = require("child_process"); const HOLD = +process.env.HOLD || 8, W = +process.env.W || 6, DB = process.env.DB;
(async () => {
  const fq = await L.loginComun(); const t0 = performance.now(); const el = () => Math.round(performance.now() - t0);
  const ps = spawn("psql", ["-h", "127.0.0.1", "-p", "5433", "-U", "postgres", "-d", DB, "-qAtc", `BEGIN; SELECT pg_advisory_xact_lock(7311); SELECT pg_sleep(${HOLD}); COMMIT;`]);
  await new Promise(r => setTimeout(r, 500));
  const w = i => { const t = performance.now(); return fetch(L.B + "/api/write", { method: "POST", headers: { cookie: fq, "Content-Type": "application/json" }, body: JSON.stringify({ ops: [{ k: "c" + i, op: "set", col: "mov", id: "candado-" + Date.now().toString(36) + i, data: { t: "aj", prod: 5, cant: -1, delta: -1, tipo: "Conteo de inventario", motivo: "prueba candado", por: "Paula", ts: new Date().toISOString() } }] }) }).then(r => ({ status: r.status, ms: Math.round(performance.now() - t) })).catch(e => ({ error: String(e.message), ms: Math.round(performance.now() - t) })); };
  const ws = Array.from({ length: W }, (_, i) => w(i));
  await new Promise(r => setTimeout(r, 300));
  const lect = [], hz = []; let stop = false;
  const sonda = (async () => { while (!stop) { const t = performance.now(), at = el(); const r = await fetch(L.B + "/api/docs?since=99999999", { headers: { cookie: fq } }).then(r => r.status).catch(() => "red"); lect.push({ a_los_ms: at, status: r, ms: Math.round(performance.now() - t) }); await new Promise(r => setTimeout(r, 500)); } })();
  const sondaH = (async () => { while (!stop) { const t = performance.now(), at = el(); const r = await fetch(L.B + "/healthz").then(r => r.status).catch(() => "red"); hz.push({ a_los_ms: at, status: r, ms: Math.round(performance.now() - t) }); await new Promise(r => setTimeout(r, 1000)); } })();
  const rw = await Promise.all(ws); stop = true; await sonda; await sondaH;
  console.log(JSON.stringify({ HOLD, W, escrituras: rw, lecturas_durante: lect.slice(0, 6), lectura_max_ms: Math.max(...lect.map(x => x.ms)), healthz: hz.slice(0, 6) }));
  ps.kill();
})();
