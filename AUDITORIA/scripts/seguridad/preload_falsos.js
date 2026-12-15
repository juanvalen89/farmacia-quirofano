// Preload SOLO para pruebas locales: nada sale a internet.
//  - tls.connect hacia "smtp.fake.local" = SMTP simulado en memoria (conversación en /tmp/a2sec_smtp.log)
//  - fetch hacia "http://xubio.fake.local/" = Xubio simulado en memoria (pedidos en /tmp/a2sec_xubio.log)
const tls = require("tls"), fs = require("fs"), { Duplex } = require("stream");
const orig = tls.connect;
tls.connect = function (opts, ...rest) {
  if (!opts || opts.host !== "smtp.fake.local") throw new Error("salida TLS bloqueada en pruebas: " + (opts && opts.host));
  const replies = ["250 ok", "334 VXNlcm5hbWU6", "334 UGFzc3dvcmQ6", "235 ok", "250 ok", "250 ok", "354 go", "250 queued", "221 bye"]; let n = 0;
  const s = new Duplex({ read() { }, write(chunk, enc, cb) { fs.appendFileSync("/tmp/a2sec_smtp.log", "C: " + chunk.toString().slice(0, 1500) + "\n"); const r = replies[n++]; if (r) setImmediate(() => s.push(r + "\r\n")); cb(); } });
  s.destroy = () => s; setImmediate(() => s.push("220 fake smtp\r\n")); return s;
};
const of = global.fetch;
global.fetch = async function (url, opts = {}) {
  const u = String(url);
  if (!u.startsWith("http://xubio.fake.local/")) throw new Error("salida HTTP bloqueada en pruebas: " + u);
  fs.appendFileSync("/tmp/a2sec_xubio.log", (opts.method || "GET") + " " + u + " " + String(opts.body || "").slice(0, 600) + "\n");
  const j = o => new Response(JSON.stringify(o), { status: 200, headers: { "Content-Type": "application/json" } });
  if (u.endsWith("TokenEndpoint")) return j({ access_token: "tok", expires_in: 3600 });
  if (u.endsWith("ProveedorBean") && (opts.method || "GET") === "GET") return j([]);
  if (u.endsWith("ProveedorBean")) return j({ proveedorid: 77 });
  return j({ transaccionid: 12345 });
};
