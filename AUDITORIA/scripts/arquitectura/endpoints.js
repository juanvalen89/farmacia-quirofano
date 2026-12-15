// ARQ2 · Matriz endpoint × identidad: qué código HTTP devuelve cada ruta según quién la pide (ejecutado, no inspección).
const h = require("./lib.js");
(async () => {
  const comun = (await h.login()).cookie, fqd = (await h.dirLogin(comun)).cookie;
  const ids = { "sin sesión": "", "clave común": comun, "común+Dirección": comun + "; " + fqd };
  for (const rol of ["circ2", "circ", "jefa", "adm", "dirv", "dir"]) ids[rol] = (await h.usuario(rol, "Prueba ARQ " + rol)).cookie;
  ids["dir+Dirección"] = ids.dir + "; " + fqd; ids["circ2+Dirección"] = ids.circ2 + "; " + fqd;
  // una factura sintética para la ruta de Xubio
  await h.write(comun + "; " + fqd, [{ id: "arq2-fac1", data: { t: "fac", prov: "Proveedor Prueba", nro: "0001-00000001", total: 1000, fecha: "2026-12-10", por: "x", ts: new Date().toISOString() } }]);
  const J = { "Content-Type": "application/json" };
  const R = [
    ["GET", "/healthz"], ["GET", "/sw.js"], ["GET", "/manifest.webmanifest"], ["GET", "/icon.svg"], ["GET", "/raleway.woff2"], ["GET", "/login"],
    ["GET", "/"], ["GET", "/shim.js"], ["GET", "/jsqr.js"], ["GET", "/api/docs?since=0"],
    ["POST", "/api/write", { ops: [{ k: "a", op: "set", col: "mov", id: "arq2-ep-" + Date.now() + "-" + Math.random().toString(36).slice(2), data: { t: "nota", por: "x" } }] }],
    ["POST", "/api/write#egr", { ops: [{ k: "a", op: "set", col: "mov", id: "arq2-egr-" + Date.now() + "-" + Math.random().toString(36).slice(2), data: { t: "egr", fecha: "2026-12-10", monto: 1, por: "x" } }] }],
    ["POST", "/api/rechazo", { status: 400, op: { col: "mov", id: "x", op: "set", data: {} } }],
    ["GET", "/api/mail/estado"], ["POST", "/api/mail/liq", { med: "Dr. Prueba A", pdf: "" }],
    ["GET", "/api/factura/estado"], ["POST", "/api/factura/leer", "x"],
    ["GET", "/api/xubio/estado"], ["POST", "/api/xubio/factura", { id: "arq2-fac1", por: "Nombre Inventado" }],
    ["POST", "/api/blob", "x"], ["GET", "/_blob/00000000000000000000000000000000"],
    ["GET", "/api/dir"], ["POST", "/api/dir/write", { items: [] }], ["GET", "/api/dir/medicos"], ["POST", "/api/dir/medico", {}],
    ["GET", "/api/dir/treelan"], ["POST", "/api/dir/treelan/leer"], ["GET", "/api/dir/usuarios"], ["POST", "/api/dir/usuario", { accion: "x" }],
    ["GET", "/api/backup"], ["GET", "/medico"], ["GET", "/m/api/docs"], ["POST", "/m/api/write", { ops: [] }], ["POST", "/m/api/blob", "x"], ["GET", "/no-existe"],
  ];
  const cols = Object.keys(ids);
  console.log(["método", "ruta", ...cols].join(" | "));
  for (const [m, ruta, body] of R) {
    const fila = [m, ruta];
    for (const c of cols) {
      let b = body; if (b && b.ops) b = JSON.parse(JSON.stringify(b).replace(/arq2-(ep|egr)-/, "arq2-$1-" + c.replace(/\W/g, "") + "-"));
      const r = await h.req(ruta.split("#")[0], { method: m, cookie: ids[c], body: m === "POST" ? (b === undefined ? {} : b) : undefined, headers: typeof b === "string" ? { "Content-Type": "text/plain" } : J });
      fila.push(r.status);
    }
    console.log(fila.join(" | "));
  }
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
