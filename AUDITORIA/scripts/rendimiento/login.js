// ¿El login con scrypt (scryptSync) frena al resto? N logins simultáneos de usuarios personales mientras otro cliente sondea /api/docs cada 20 ms.
// Uso: PORT=4111 N=20 node login.js
"use strict";
const L = require("./lib"), crypto = require("crypto"); const N = +process.env.N || 20;
(async () => {
  // costo local de un scrypt con los parámetros de server.js (N=16384, r=8, p=1 por defecto, 32 bytes)
  const t0 = performance.now(); for (let i = 0; i < 10; i++) crypto.scryptSync("ABCDE12345", crypto.randomBytes(16), 32); const scryptMs = (performance.now() - t0) / 10;
  const us = []; for (let i = 0; i < N; i++) us.push(await L.usuario("circ", "Login Prueba " + i));
  const fq = await L.loginComun(); const seq = 99999999;
  const lat = { antes: [], durante: [], }; let fase = "antes", stop = false;
  const sonda = (async () => { while (!stop) { const t = performance.now(); await fetch(L.B + "/api/docs?since=" + seq, { headers: { cookie: fq } }).then(r => r.text()); lat[fase].push(performance.now() - t); await new Promise(r => setTimeout(r, 20)); } })();
  await new Promise(r => setTimeout(r, 2000));
  fase = "durante"; const c0 = L.cpuS(), t1 = performance.now(); const lg = [];
  const rs = await Promise.all(us.map(async u => { const t = performance.now(); const r = await L.entrar(u.nombre, u.clave); lg.push(performance.now() - t); return r.status; }));
  const dur = performance.now() - t1; stop = true; await sonda;
  // logins fallidos (clave mala) también pagan scrypt
  const t2 = performance.now(); const bad = await Promise.all(us.map(u => L.entrar(u.nombre, "MALA-CLAVE9").then(r => r.status))); const durBad = performance.now() - t2;
  console.log(JSON.stringify({ N, scrypt_local_ms: +scryptMs.toFixed(1), logins_status: [...new Set(rs)], rafaga_ms: Math.round(dur), cpu_node_s: +(L.cpuS() - c0).toFixed(2), login_ms: L.stats(lg), sondeo_antes_ms: L.stats(lat.antes), sondeo_durante_ms: L.stats(lat.durante), fallidos_status: [...new Set(bad)], rafaga_fallidos_ms: Math.round(durBad) }));
})().catch(e => { console.error(e); process.exit(1); });
