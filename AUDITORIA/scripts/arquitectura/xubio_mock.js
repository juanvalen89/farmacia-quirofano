// ARQ2 · Xubio DE MENTIRA en 127.0.0.1:41931 (nada sale a internet) + prueba: ¿quién puede mandar una factura a Xubio?
// Requiere el servidor de pruebas levantado con XUBIO_URL=http://127.0.0.1:41931/ XUBIO_CLIENT_ID=x XUBIO_CLIENT_SECRET=y
const http = require("http"), h = require("./lib.js");
const recibidos = [];
const mock = http.createServer((req, res) => { let b = ""; req.on("data", c => b += c); req.on("end", () => { res.setHeader("Content-Type", "application/json");
  if (req.url.endsWith("TokenEndpoint")) return res.end(JSON.stringify({ access_token: "t", expires_in: 3600 }));
  if (req.url.endsWith("ProveedorBean") && req.method === "GET") return res.end("[]");
  if (req.url.endsWith("ProveedorBean")) return res.end(JSON.stringify({ proveedorid: 77 }));
  if (req.url.endsWith("comprobanteCompraBean")) { recibidos.push(JSON.parse(b)); return res.end(JSON.stringify({ transaccionid: 1000 + recibidos.length })); }
  res.statusCode = 404; res.end("{}"); }); });
(async () => {
  await new Promise(r => mock.listen(41931, "127.0.0.1", r));
  const comun = (await h.login()).cookie, run = Date.now().toString(36);
  const fac = n => ({ t: "fac", prov: "Proveedor Prueba SA", nro: "00001-0000" + String(1000 + n), fecha: "2026-12-10", total: 1210, imp: { cuit: "30-12345678-9", letra: "A", tipo: "Factura", n21: 1000, iva21: 210 }, por: "x", ts: new Date().toISOString() });
  for (const [i, rol] of ["dirv", "circ2", "circ"].entries()) {
    const id = "arq2-xb-" + run + "-" + rol; await h.write(comun, [{ id, data: fac(i) }]);
    const u = await h.usuario(rol, "Prueba XB " + rol + " " + run);
    const puedeLeerFacturas = (await h.docs(u.cookie)).some(d => d.data.t === "fac");
    const r = await h.req("/api/xubio/factura", { method: "POST", cookie: u.cookie, body: { id, por: "Agustina Piccoli" } });
    const reg = (await h.db().query("SELECT data FROM docs WHERE data->>'t'='xubio' AND data->>'fac'=$1", [id])).rows[0];
    const hist = (await h.db().query("SELECT usuario, ip FROM doc_history WHERE col='mov' AND body->>'fac'=$1 AND body->>'t'='xubio'", [id])).rows[0];
    console.log(JSON.stringify({ perfil: rol, usuarioReal: u.nombre, recibeFacturasEnApiDocs: puedeLeerFacturas, http: r.status, respuesta: r.data, registroXubio: reg && { por: reg.data.por, tx: reg.data.tx }, historial: hist }));
  }
  // doble envío simultáneo de la misma factura
  const id = "arq2-xb-" + run + "-doble"; await h.write(comun, [{ id, data: fac(9) }]); const antes = recibidos.length;
  const rs = await Promise.all([1, 2, 3].map(() => h.req("/api/xubio/factura", { method: "POST", cookie: comun, body: { id, por: "Prueba" } })));
  console.log(JSON.stringify({ envioTripleSimultaneo: rs.map(r => r.status), comprobantesQueLlegaronAXubio: recibidos.length - antes, registrosXubioEnLaBase: +(await h.db().query("SELECT count(*) FROM docs WHERE data->>'t'='xubio' AND data->>'fac'=$1", [id])).rows[0].count }));
  console.log("comprobantes recibidos por el Xubio de mentira:", recibidos.length);
  await h.closeDb(); mock.close();
})().catch(e => { console.error(e); process.exit(1); });
