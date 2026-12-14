// Servicios externos SIMULADOS para la auditoría de integraciones (todo en 127.0.0.1; nunca se llama a los reales).
//   41101 Xubio simulado (token OAuth, ProveedorBean, comprobanteCompraBean)
//   41102 Treelan simulado (login + agenda diaria en HTML, con un nombre de paciente sintético metido en la grilla)
//   41103 SMTP simulado con TLS (certificado propio en /tmp/int2)
//   41104 API de IA simulada (POST /v1/messages)
// Cada uno tiene GET /__log (qué recibió) y POST /__modo {..} para cambiar el comportamiento.
"use strict";
const http = require("http"), tls = require("tls"), fs = require("fs");
const body = req => new Promise(ok => { const c = []; req.on("data", d => c.push(d)); req.on("end", () => ok(Buffer.concat(c).toString())); });
const J = (res, code, o) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- Xubio ---------------- */
const X = { modo: {}, log: [], provs: [], comps: [], tokens: 0, nextId: 1000, validos: new Set() };
http.createServer(async (req, res) => {
  const b = await body(req), u = req.url.replace(/^\/API\/1\.1/, "");
  if (u === "/__log") return J(res, 200, { log: X.log, provs: X.provs, comps: X.comps, tokens: X.tokens });
  if (u === "/__modo") { X.modo = JSON.parse(b || "{}"); if (X.modo.reset) { X.log = []; X.provs = []; X.comps = []; X.tokens = 0; X.validos.clear(); } if (X.modo.provs) X.provs = X.modo.provs; return J(res, 200, { ok: true }); }
  const ent = { m: req.method, u, auth: (req.headers.authorization || "").slice(0, 6) + "…", body: b && b[0] === "{" ? JSON.parse(b) : b };
  X.log.push(ent);
  if (u === "/TokenEndpoint") {
    if (X.modo.tokenMal) return J(res, 401, { error: "invalid_client" });
    X.tokens++; const t = "tok" + X.tokens; X.validos.add(t);
    return J(res, 200, { access_token: t, token_type: "Bearer", expires_in: X.modo.expira || 3600 });
  }
  const tk = (req.headers.authorization || "").replace("Bearer ", "");
  if (X.modo.vencerToken) { X.modo.vencerToken = false; X.validos.clear(); }
  if (!X.validos.has(tk)) return J(res, 401, { error: "invalid_token", error_description: "Access token expired" });
  if (u === "/ProveedorBean" && req.method === "GET") return J(res, 200, X.provs);
  if (u === "/ProveedorBean" && req.method === "POST") {
    if (X.modo.provFalla) return J(res, 400, { message: "El CUIT ya existe" });
    const p = { ...ent.body, proveedorid: X.nextId++ }; X.provs.push(p); return J(res, 200, p);
  }
  if (u === "/comprobanteCompraBean" && req.method === "POST") {
    if (X.modo.lento) await sleep(X.modo.lento);
    if (X.modo.rechaza) return J(res, 400, { message: X.modo.rechaza });
    const c = { ...ent.body, transaccionid: X.nextId++ }; X.comps.push(c);      // Xubio SÍ creó el comprobante
    if (X.modo.error500DespuesDeCrear) return J(res, 500, { message: "java.lang.NullPointerException" });
    if (X.modo.cuelga) { await sleep(X.modo.cuelga); }
    if (X.modo.htmlNoJson) { res.writeHead(200, { "Content-Type": "text/html" }); return res.end("<html>ok</html>"); }
    return J(res, 200, c);
  }
  J(res, 404, { message: "no existe" });
}).listen(41101, "127.0.0.1");

/* ---------------- Treelan ---------------- */
const T = { modo: {}, log: [] };
const dia = f => `<html><body><div id="content_lst_holder">
<div class="content_list"><div class="content_turnos_qday x">Quirofano 1</div>
 <div id="1" class="content_turnos_datos" style="background-color:#A9DCA1"><div class="content_hor_d a">08:00</div>
   <div class="content_pac_d a">PACIENTE PRUEBA UNO, DNI 99000001</div><div class="content_cjn_d a">DR PRUEBA A</div>
   <div class="content_ncja_d a">FACO OD - PACIENTE PRUEBA UNO (HC 990001) alergica a penicilina</div><div class="content_inst_d a">LOCAL</div></div>
 <div id="2" class="content_turnos_datos" style="background-color:#F58683"><div class="content_hor_d a">09:00</div>
   <div class="content_cjn_d a">DR PRUEBA B</div><div class="content_ncja_d a">LIPO</div><div class="content_inst_d a">GENERAL</div></div>
</div></div><!-- ${f} --></body></html>`;
http.createServer(async (req, res) => {
  const b = await body(req), u = req.url;
  if (u === "/__log") return J(res, 200, { log: T.log });
  if (u === "/__modo") { T.modo = JSON.parse(b || "{}"); if (T.modo.reset) T.log = []; return J(res, 200, { ok: true }); }
  T.log.push({ m: req.method, u, cookie: !!req.headers.cookie, body: b.replace(/TLpass=[^&]*/, "TLpass=<oculta>") });
  const H = { "Content-Type": "text/html" };
  if (u.endsWith("/index.php")) { res.writeHead(200, { ...H, "Set-Cookie": "PHPSESSID=abc123; path=/" }); return res.end("<form>login</form>"); }
  if (u.endsWith("/logme.php")) { res.writeHead(302, { Location: "home.php" }); return res.end(); }
  if (u.endsWith("/home.php")) { res.writeHead(200, H); return res.end("home"); }
  if (u.endsWith("/turnos.php")) { res.writeHead(200, H); return res.end(T.modo.loginMal ? "<form>login</form>" : '<input name="all_prof" value="1,2,3"><select name="Sede_Select"><option value="CG">CG</option></select>'); }
  if (u.endsWith("/turnos_home.php")) {
    T.n = (T.n || 0) + 1;
    if (T.modo.cortaEn && T.n > T.modo.cortaEn) { res.writeHead(200, H); return res.end("<form>login</form>"); }
    const f = (/fecha_desde=([^&]*)/.exec(b) || [])[1]; res.writeHead(200, H); return res.end(dia(decodeURIComponent(f || "")));
  }
  res.writeHead(404); res.end();
}).listen(41102, "127.0.0.1");

/* ---------------- SMTP con TLS ---------------- */
const M = { modo: {}, mails: [] };
tls.createServer({ key: fs.readFileSync("/tmp/int2/key.pem"), cert: fs.readFileSync("/tmp/int2/cert.pem") }, sock => {
  let enData = false, buf = "", cur = { rcpt: [], data: "" }, paso = 0;
  const w = s => sock.write(s + "\r\n");
  w("220 simulado ESMTP");
  sock.on("error", () => {});
  sock.on("data", async d => {
    buf += d.toString("latin1");
    if (enData) {
      const i = buf.indexOf("\r\n.\r\n"); if (i < 0) return;
      cur.data = buf.slice(0, i); buf = buf.slice(i + 5); enData = false;
      M.mails.push({ rcpt: cur.rcpt, from: cur.from, bytes: cur.data.length, cabeceras: cur.data.split("\r\n\r\n")[0], at: new Date().toISOString() });   // el mail YA fue aceptado
      if (M.modo.cuelgaTrasData) return;                 // aceptó el mail pero nunca contesta 250 (timeout del lado de la app)
      if (M.modo.falla554) return w("554 rechazado");
      return w("250 OK encolado");
    }
    let m; while ((m = /^([^\r\n]*)\r\n/.exec(buf))) {
      buf = buf.slice(m[0].length); const l = m[1]; paso++;
      if (/^EHLO/i.test(l)) w("250-simulado\r\n250 AUTH LOGIN");
      else if (/^AUTH LOGIN/i.test(l)) w("334 VXNlcm5hbWU6");
      else if (paso === 3) w("334 UGFzc3dvcmQ6");
      else if (paso === 4) w(M.modo.authMal ? "535 clave incorrecta" : "235 OK");
      else if (/^MAIL FROM/i.test(l)) { cur.from = l; w("250 OK"); }
      else if (/^RCPT TO/i.test(l)) { cur.rcpt.push(l); w(M.modo.rcptMal ? "550 no existe la casilla" : "250 OK"); }
      else if (/^DATA/i.test(l)) { enData = true; w("354 dale"); }
      else if (/^QUIT/i.test(l)) { w("221 chau"); sock.end(); }
      else w("250 OK");
    }
  });
}).listen(41103, "127.0.0.1");
http.createServer(async (req, res) => {       // control del SMTP simulado
  const b = await body(req);
  if (req.url === "/__log") return J(res, 200, { mails: M.mails });
  if (req.url === "/__modo") { M.modo = JSON.parse(b || "{}"); if (M.modo.reset) M.mails = []; return J(res, 200, { ok: true }); }
  res.writeHead(404); res.end();
}).listen(41105, "127.0.0.1");

/* ---------------- IA ---------------- */
const A = { modo: {}, log: [] };
http.createServer(async (req, res) => {
  const b = await body(req);
  if (req.url === "/__log") return J(res, 200, { log: A.log });
  if (req.url === "/__modo") { A.modo = JSON.parse(b || "{}"); if (A.modo.reset) A.log = []; return J(res, 200, { ok: true }); }
  let j = {}; try { j = JSON.parse(b); } catch {}
  const cont = (j.messages && j.messages[0] && j.messages[0].content) || [];
  A.log.push({ u: req.url, modelo: j.model, max_tokens: j.max_tokens, betas: req.headers["anthropic-beta"], clave: (req.headers["x-api-key"] || "").slice(0, 4) + "…",
    partes: cont.map(c => c.type + (c.source ? ":" + c.source.media_type + ":" + (c.source.data || "").length + " b64" : "")), at: Date.now() });
  if (A.modo.error) return J(res, A.modo.error, { type: "error", error: { type: "overloaded_error", message: "simulado" } });
  if (A.modo.lento) await sleep(A.modo.lento);
  const out = A.modo.respuesta || { es_comprobante: true, tipo: "Factura", letra: "A", proveedor: "Proveedor Prueba SA", cuit: "30-11111111-1", punto_venta: "3", numero: "1234", fecha: "2026-12-10", vencimiento: "", moneda: "PES", total: 121000, n21: 100000, n105: 0, n27: 0, iva21: 21000, iva105: 0, iva27: 0, exe: 0, piva: 0, piibb: 0, otros: 0, dudas: "" };
  J(res, 200, { id: "msg_sim", type: "message", role: "assistant", model: j.model, stop_reason: A.modo.stop || "end_turn", content: [{ type: "text", text: A.modo.textoCrudo || JSON.stringify(out) }], usage: { input_tokens: 3500, output_tokens: 400 } });
}).listen(41104, "127.0.0.1");
console.log("simulados listos: xubio 41101, treelan 41102, smtp 41103 (control 41105), ia 41104");
