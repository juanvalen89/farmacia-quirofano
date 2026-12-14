// Proxy TCP hacia el Postgres local para simular caídas de la base SIN tocar el Postgres compartido.
// Control por archivo /tmp/a2perf/proxy_mode: "ok" (reenvía), "refuse" (cierra el puerto), "blackhole" (acepta y no contesta), "cut" (corta las conexiones abiertas una vez)
const net = require("net"), fs = require("fs"); const F = "/tmp/a2perf/proxy_mode"; fs.writeFileSync(F, "ok");
let srv = null, socks = new Set(), mode = "ok";
function listen() { srv = net.createServer(c => { socks.add(c); c.on("close", () => socks.delete(c)); c.on("error", () => {});
  if (mode === "blackhole") return; const u = net.connect(5433, "127.0.0.1"); socks.add(u); u.on("close", () => socks.delete(u)); u.on("error", () => c.destroy()); c.pipe(u); u.pipe(c); }); srv.listen(5611, "127.0.0.1"); }
listen();
setInterval(() => { const m = fs.readFileSync(F, "utf8").trim(); if (m === mode) return; console.log(new Date().toISOString(), "modo", m);
  if (m === "cut") { for (const s of socks) s.destroy(); fs.writeFileSync(F, "ok"); mode = "ok"; return; }
  if (m === "refuse") { for (const s of socks) s.destroy(); srv.close(); srv = null; }
  if (mode === "refuse" && m !== "refuse") listen();
  mode = m; }, 200);
