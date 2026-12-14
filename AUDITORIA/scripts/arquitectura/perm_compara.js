// ARQ2 · Compara la tabla PERM de public/app.html con la de permisos.js (solo lectura) y lista NEED vs acciones.
const fs = require("fs"), path = require("path"), R = path.join(__dirname, "../../..");
const html = fs.readFileSync(path.join(R, "public/app.html"), "utf8");
const grab = re => { const m = html.match(re); if (!m) throw new Error("no encontré " + re); return m[1]; };
const PERM_TXT = eval(grab(/const PERM_TXT=(\[\[.*?\]\]);/));
const PERM = eval("(" + grab(/const PERM=(\{circ:.*?\});/) + ")");
const USERS = eval(grab(/const USERS=(\[.*?\]);/));
const NEED = eval("(" + grab(/const NEED=(\{.*?\});/) + ")");
const srv = require(path.join(R, "permisos.js"));
const USU_SRV = eval(fs.readFileSync(path.join(R, "server.js"), "utf8").match(/const USUARIOS_INICIALES = (\[.*?\]);/)[1]);
let dif = 0;
for (const rol of new Set([...Object.keys(PERM), ...Object.keys(srv.PERM)])) {
  const a = (PERM[rol] || []).slice().sort().join(","), b = (srv.PERM[rol] || []).slice().sort().join(",");
  console.log(rol.padEnd(6), a === b ? "IGUAL" : "DISTINTO", "(" + (PERM[rol] || []).length + " permisos)"); if (a !== b) { dif++; console.log("  app.html:", a, "\n  permisos.js:", b); }
}
console.log("usuarios app.html vs server.js:", JSON.stringify(USERS.map(u => [u.n, u.rol])) === JSON.stringify(USU_SRV) ? "IGUAL" : "DISTINTO");
console.log("permisos distintos:", dif, "· permisos definidos:", PERM_TXT.length);
console.log("\nMatriz rol × permiso (app.html):");
console.log("permiso".padEnd(10) + Object.keys(PERM).map(r => r.padEnd(6)).join(""));
for (const [p] of PERM_TXT) console.log(p.padEnd(10) + Object.keys(PERM).map(r => (PERM[r].includes(p) ? "sí" : "·").padEnd(6)).join(""));
console.log("\nGrupos del servidor (tipo de registro → quién lee / quién escribe):");
for (const [g, x] of Object.entries(srv.GRUPOS)) console.log(g.padEnd(12), x.tipos.join(",").padEnd(40), "leer:", x.leer ? x.leer.join("|") : "todos", " escribir:", x.escribir.join("|"));
// permisos de la app que el servidor no usa en ninguna regla
const usados = new Set(Object.values(srv.GRUPOS).flatMap(x => [...(x.leer || []), ...x.escribir]).concat(["anultodo", "ped", "armaoc", "pedir", "compra", "fact", "admin"]));
console.log("\nPermisos de pantalla que el servidor NO usa en ninguna regla:", PERM_TXT.map(x => x[0]).filter(p => !usados.has(p)).join(", "));
console.log("NEED (acción → permiso de pantalla):", Object.keys(NEED).length, "acciones");
