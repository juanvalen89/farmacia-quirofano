// Xubio: ¿se puede mandar DOS veces la misma factura? Se usa un Xubio FALSO local (127.0.0.1:41091), nunca el real.
// La app se levanta con XUBIO_URL=http://127.0.0.1:41091/ XUBIO_CLIENT_ID=x XUBIO_CLIENT_SECRET=y
const http = require("http");
const { execSync } = require("child_process");
const recibidos = [];
const mock = http.createServer((req, res) => {
  let b = ""; req.on("data", c => b += c); req.on("end", () => {
    const j = v => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(v)); };
    if (req.url.endsWith("TokenEndpoint")) return j({ access_token: "falso", expires_in: 3600 });
    if (req.url.endsWith("ProveedorBean") && req.method === "GET") return j([{ proveedorid: 7, cuit: "30-12345678-9" }]);
    if (req.url.endsWith("comprobanteCompraBean")) { recibidos.push(JSON.parse(b).externalId); return setTimeout(() => j({ transaccionid: 1000 + recibidos.length }), 400); }
    j({});
  });
}).listen(41091, "127.0.0.1", async () => {
  execSync(__dirname + "/up.sh " + (process.env.DB || "a2_dat") + " XUBIO_URL=http://127.0.0.1:41091/ XUBIO_CLIENT_ID=x XUBIO_CLIENT_SECRET=y", { stdio: "ignore" });
  const L = require("./lib");
  const adm = await L.usuario("adm"), circ2 = await L.usuario("circ2");
  const id = "x" + Date.now().toString(36);
  await L.raw(adm.cookie, [L.op(id, { t: "fac", prov: "Proveedor Prueba SA", nro: "00001-00000123", total: 121000, fecha: "2026-12-01", imp: { cuit: "30-12345678-9", letra: "A", n21: 100000, iva21: 21000 } })]);
  const env = (u, por, fid = id) => L.req("/api/xubio/factura", { method: "POST", cookie: u.cookie, body: { id: fid, por } });
  console.log("== 1. Dos toques casi simultáneos en 'Enviar a Xubio' (dos personas o doble toque con red lenta)");
  const r = await Promise.all([env(adm, adm.nombre), env(adm, adm.nombre)]);
  console.log("respuestas:", r.map(x => x.status).join(" y "), "| comprobantes que recibió Xubio (falso):", recibidos.length, recibidos, "| registros t:xubio vivos:", L.sql(`select count(*) from docs where data->>'t'='xubio' and data->>'fac'='${id}'`));
  console.log("tercer envío, ya registrado:", (await env(adm, adm.nombre)).status);
  console.log("== 2. Quién lo mandó: lo dice el navegador, y el historial no guarda usuario");
  const id2 = id + "b";
  await L.raw(adm.cookie, [L.op(id2, { t: "fac", prov: "Proveedor Prueba SA", nro: "00001-00000124", total: 121000, fecha: "2026-12-01", imp: { cuit: "30-12345678-9", letra: "A", n21: 100000, iva21: 21000 } })]);
  const r2 = await env(circ2, "Juan", id2);
  console.log("envío hecho por un usuario de perfil circ2 (solo cirugías) declarando por=Juan:", r2.status, JSON.stringify(r2.data).slice(0,120), "→ registro:", L.sql(`select 'por='||(data->>'por') from docs where data->>'t'='xubio' and data->>'fac'='${id2}'`), "| historial:", L.sql(`select 'usuario='||coalesce(h.usuario,'(vacío)')||' ip='||coalesce(h.ip,'(vacío)') from doc_history h join docs d on d.id=h.id where d.data->>'fac'='${id2}'`));
  console.log("== 3. Factura anulada DESPUÉS de mandarla a Xubio (¿avisa a Xubio? ¿lo impide?)");
  console.log("anular:", (await L.raw(adm.cookie, [L.op(id2, { anul: { por: adm.nombre, ts: new Date().toISOString(), motivo: "prueba" } }, "update")])).status, "| pedidos a Xubio tras anular:", recibidos.length - 3, "(0 = no se avisa)", "(en Xubio queda cargada)");
  await L.closeDb(); mock.close();
  execSync(__dirname + "/up.sh " + (process.env.DB || "a2_dat"), { stdio: "ignore" });
});
