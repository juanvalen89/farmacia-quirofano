// Restaura un JSON de /api/backup en una base vacía (no existe herramienta oficial: este script es de la auditoría).
const {Client}=require("/home/user/farmacia-quirofano/node_modules/pg"); const fs=require("fs");
(async()=>{ const [file,dbn]=process.argv.slice(2); const j=JSON.parse(fs.readFileSync(file));
 const c=new Client({connectionString:"postgres://postgres@127.0.0.1:5433/"+dbn}); await c.connect();
 const ddl=fs.readFileSync("/home/user/farmacia-quirofano/server.js","utf8").match(/pool\.query\(`([\s\S]*?)`\);\n\}/)[1]; await c.query(ddl);
 await c.query("BEGIN");
 for(const d of j.docs) await c.query("INSERT INTO docs(col,id,data,created_at,updated_at) VALUES ($1,$2,$3,$4,$5)",[d.col,d.id,d.data,d.created_at,d.updated_at]);
 for(const x of j.dir||[]) await c.query("INSERT INTO dir_log(id,k,v,at) VALUES ($1,$2,$3,$4)",[x.id,x.k,JSON.stringify(x.v),x.at]);
 await c.query("COMMIT"); console.log("restaurados docs",j.docs.length,"dir",(j.dir||[]).length); await c.end(); })();
