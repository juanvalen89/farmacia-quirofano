// Preload SOLO para la prueba local: reemplaza tls.connect hacia "smtp.fake.local" por un servidor SMTP simulado en memoria
// (no abre puertos ni sale a internet). Guarda la conversación en /home/user/audit/work/seguridad/smtp_transcript.log
const tls = require("tls"), fs = require("fs"), { Duplex } = require("stream");
const LOG = "/home/user/audit/work/seguridad/smtp_transcript.log";
const orig = tls.connect;
tls.connect = function (opts, ...rest) {
  if (!opts || opts.host !== "smtp.fake.local") return orig.call(this, opts, ...rest);
  const replies = ["250 ok", "334 VXNlcm5hbWU6", "334 UGFzc3dvcmQ6", "235 ok", "250 ok", "250 ok", "354 go", "250 queued", "221 bye"];
  let n = 0;
  const s = new Duplex({
    read() { },
    write(chunk, enc, cb) {
      fs.appendFileSync(LOG, "C: " + chunk.toString().slice(0, 4000) + "\n");
      const r = replies[n++]; if (r) setImmediate(() => s.push(r + "\r\n"));
      cb();
    },
  });
  s.destroy = () => s;
  setImmediate(() => s.push("220 fake smtp\r\n"));
  return s;
};
