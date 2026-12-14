// Restaura un JSON de /api/backup en una base VACÍA. El proyecto no trae una herramienta para esto: este script es de la auditoría.
// Uso: node restaurar_json.js <archivo.json> <base>.  Antes hay que arrancar la app una vez contra esa base (crea las tablas).
const { Client } = require("/home/user/farmacia-quirofano/node_modules/pg"); const fs = require("fs");
(async () => {
  const [file, dbn] = process.argv.slice(2); const j = JSON.parse(fs.readFileSync(file));
  const c = new Client({ connectionString: "postgres://postgres@127.0.0.1:5433/" + dbn }); await c.connect();
  await c.query("BEGIN");
  for (const d of j.docs) await c.query("INSERT INTO docs(col,id,data,created_at,updated_at) VALUES ($1,$2,$3,$4,$5)", [d.col, d.id, d.data, d.created_at, d.updated_at]);
  for (const x of j.dir || []) await c.query("INSERT INTO dir_log(id,k,v,at) VALUES ($1,$2,$3,$4)", [x.id, x.k, JSON.stringify(x.v), x.at]);
  await c.query("COMMIT"); console.log("restaurados desde el JSON: docs", j.docs.length, "· dir_log", (j.dir || []).length); await c.end();
})();
