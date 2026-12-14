// ARQ2 · Deja el registro mal formado de la prueba como lista vacía y anulado (por la API, como lo haría un técnico).
const h = require("./lib.js");
(async () => { const c = (await h.login()).cookie; const r = await h.req("/api/write", { method: "POST", cookie: c, body: { ops: [{ k: "a", op: "update", col: "mov", id: "arq2-malo", data: { items: [], anul: { por: "auditoría", motivo: "registro de prueba", ts: new Date().toISOString() } } }] } }); console.log(r.status, JSON.stringify(r.data)); await h.closeDb(); })();
