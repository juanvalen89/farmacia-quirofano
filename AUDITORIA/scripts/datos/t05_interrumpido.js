// Operación interrumpida: se mata el servidor con kill -9 en medio de un lote y de una subida de archivo.
const L = require("./lib");
const { execSync } = require("child_process");
const http = require("http");
const pid = () => execSync("cat /tmp/audit2/srv-4109.pid").toString().trim();
const up = () => execSync(__dirname + "/up.sh " + L.DB, { stdio: "ignore" });
(async () => {
  let C = (await L.login()).cookie;
  console.log("== 1. kill -9 en medio de un lote de 3000 registros (una sola transacción)");
  for (const ms of [30, 120, 300, 700]) {
    const P = "k" + ms + "-" + Date.now().toString(36) + "-";
    const ops = Array.from({ length: 3000 }, (_, j) => L.op(P + j, { t: "ing", prod: 1, cant: 1, fecha: "2026-12-10" }));
    const pr = L.raw(C, ops).then(r => r.status, e => "conexión cortada");
    await L.sleep(ms); execSync("kill -9 " + pid());
    const res = await pr; await L.sleep(400);
    const n = L.sql(`select count(*) from docs where id like '${P}%'`), hn = L.sql(`select count(*) from doc_history where id like '${P}%'`);
    console.log(`  kill a los ${ms} ms → respuesta: ${res} | en docs: ${n} | en historial: ${hn} | ${n === "0" || n === "3000" ? "todo o nada: OK" : "A MEDIAS"}`);
    up(); 
  }
  console.log("  candados que quedaron tomados tras los kill:", L.sql("select count(*) from pg_locks where locktype='advisory'"));
  console.log("== 2. kill -9 en medio de la subida de un archivo de 7 MB");
  const antes = L.sql("select count(*) from blobs");
  await new Promise(ok => {
    const req = http.request({ host: "127.0.0.1", port: 4109, path: "/api/blob", method: "POST", headers: { cookie: C, "content-type": "image/jpeg", "content-length": 7e6 } }, r => { r.resume(); r.on("end", ok); });
    req.on("error", () => ok());
    req.write(Buffer.alloc(3.5e6, 1));
    setTimeout(() => { execSync("kill -9 " + pid()); }, 150);
  });
  await L.sleep(300);
  console.log("  archivos antes:", antes, "después:", L.sql("select count(*) from blobs"), "(no queda medio archivo)");
  up();
  console.log("== 3. Archivo subido y registro que nunca llega (el celular se queda sin batería después de sacar la foto)");
  const r = await L.req("/api/blob", { method: "POST", cookie: C, body: Buffer.from("%PDF-1.4 prueba de auditoria"), headers: { "Content-Type": "application/pdf" } });
  console.log("  subida:", r.status, r.data.id ? "id ok" : r.data);
  console.log("  registro que apunta a un archivo que NO existe:", (await L.raw(C, [L.op("h" + Date.now().toString(36), { t: "fac", prov: "Proveedor Prueba SA", total: 10, fecha: "2026-12-01", foto: "0123456789abcdef0123456789abcdef" })])).status);
  const q = `with ref as (select distinct m[1] as id from docs, regexp_matches(data::text, '[0-9a-f]{32}', 'g') m) `;
  console.log("  archivos sin ningún registro que los nombre (huérfanos):", L.sql(q + "select count(*) from blobs b where not exists (select 1 from ref where ref.id=b.id)"), "de", L.sql("select count(*) from blobs"));
  console.log("  ¿existe algún proceso o pantalla que los detecte o limpie? no (grep 'DELETE FROM blobs' en server.js):", execSync("grep -c 'DELETE FROM blobs' /home/user/farmacia-quirofano/server.js || true").toString().trim());
  await L.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
