// ARQ2 · Matriz tipo de registro × perfil: ¿el servidor deja ESCRIBIR y LEER? (usuarios personales; ejecutado)
const h = require("./lib.js");
const TIPOS = ["cx","cxc","farm","compra","ing","aj","cnt","cod","iva","ctrl","libro","min","repo","ped","oc","prov","fac","pago","xubio","egr","ingr","transf","arqueo","sueliq","mcargo","mcobro","mhist","mficha","mmail","cierre","malias","modpr","ivapl","fuspr","saltomg","vencd","inventado"];
const base = { fecha: "2026-12-10", cirujano: "Dr. Prueba A", prod: 5, cant: 1, delta: -1, monto: 1, total: 1, prov: "Proveedor Prueba", med: "Dr. Prueba A", ts: new Date().toISOString(), por: "x" };
(async () => {
  const roles = ["circ2", "circ", "jefa", "adm", "dirv", "dir"], ck = {};
  for (const r of roles) ck[r] = (await h.usuario(r, "Prueba ARQ-T " + r)).cookie;
  const run = Date.now().toString(36);
  console.log("ESCRIBIR (código HTTP de /api/write con op set)\n" + ["tipo".padEnd(10), ...roles.map(r => r.padEnd(6))].join(""));
  for (const t of TIPOS) {
    const fila = [t.padEnd(10)];
    for (const r of roles) { const x = await h.write(ck[r], [{ id: "arq2t-" + run + "-" + t + "-" + r, data: { ...base, t } }]); fila.push(String(x.status).padEnd(6)); }
    console.log(fila.join(""));
  }
  { const fila = ["kits(col)".padEnd(10)]; for (const r of roles) { const x = await h.req("/api/write", { method: "POST", cookie: ck[r], body: { ops: [{ k: "k", op: "set", col: "kits", id: "arq2k-" + run + "-" + r, data: { nombre: "Kit Prueba", items: [], por: "x" } }] } }); fila.push(String(x.status).padEnd(6)); } console.log(fila.join("")); }
  console.log("\nLEER (¿/api/docs le manda ese tipo?)\n" + ["tipo".padEnd(10), ...roles.map(r => r.padEnd(6))].join(""));
  const ve = {}; for (const r of roles) ve[r] = new Set((await h.docs(ck[r])).map(d => d.data.t));
  for (const t of TIPOS) console.log([t.padEnd(10), ...roles.map(r => (ve[r].has(t) ? "sí" : "no").padEnd(6))].join(""));
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
