// Generador de datos SINTÉTICOS con la forma de los registros de la app (public/app.html).
// Uso: node gen.js <base> <años>   (inserta directo en Postgres local 127.0.0.1:5433)
"use strict";
const { Client } = require("/home/user/farmacia-quirofano/node_modules/pg");
const DB = process.argv[2], YEARS = +process.argv[3] || 1;
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const MEDS = Array.from({ length: 40 }, (_, i) => "Dr. Prueba " + String.fromCharCode(65 + (i % 26)) + (i >= 26 ? "2" : ""));
const USERS = ["Paula", "Johana", "Brenda", "Otra circulante", "Agustina Piccoli", "Juan"];
const PROVS = Array.from({ length: 25 }, (_, i) => "Proveedor Prueba " + (i + 1));
const ESPS = ["Oftalmología", "Oftalmología", "Oftalmología", "Oculoplástica", "Plástica"];
const PROCS = ["Facoemulsificación", "Vitrectomía", "Blefaroplastia", "Pterigion", "Chalazión", "Lipoaspiración", "Inyección intravítrea"];
const CAT = ["Sobres al personal", "Sueldos", "Cardiología", "Honorarios", "Mantenimiento", "Cafetería", "Sistemas", "Proveedores", "Impuestos", "Servicios", "Otro"];
let idn = 0, ocn = 0; const newId = ts => "m" + Date.parse(ts).toString(36) + (idn++).toString(36).padStart(5, "0");
const hex = n => Array.from({ length: n }, () => "0123456789abcdef"[ri(0, 15)]).join("");

async function main() {
  const c = new Client({ connectionString: "postgres://postgres@127.0.0.1:5433/" + DB });
  await c.connect();
  await c.query(`CREATE SEQUENCE IF NOT EXISTS doc_seq;
    CREATE TABLE IF NOT EXISTS docs (col text NOT NULL, id text NOT NULL, data jsonb NOT NULL, seq bigint NOT NULL DEFAULT nextval('doc_seq'),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (col, id));
    CREATE INDEX IF NOT EXISTS docs_seq ON docs (seq);
    CREATE TABLE IF NOT EXISTS doc_history (hid bigserial PRIMARY KEY, col text NOT NULL, id text NOT NULL, op text NOT NULL, body jsonb NOT NULL, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS dir_log (id bigserial PRIMARY KEY, k text NOT NULL, v jsonb, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS medicos (nombre text PRIMARY KEY, code_hash text NOT NULL, at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS blobs (id text PRIMARY KEY, ctype text NOT NULL, data bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now());`);
  const docs = [], hist = [];
  const push = (id, data, extraUpdates = []) => { docs.push([id, data]); hist.push([id, "set", data]); for (const u of extraUpdates) { Object.assign(data, u); hist.push([id, "update", u]); } };
  const start = Date.UTC(2026 - YEARS, 11, 12);
  const days = Math.round(365 * YEARS);
  for (let d = 0; d < days; d++) {
    const day = new Date(start + d * 864e5), dow = day.getUTCDay(), fecha = day.toISOString().slice(0, 10);
    const work = dow >= 1 && dow <= 5;
    const ts = h => new Date(start + d * 864e5 + (8 + h) * 36e5 + ri(0, 3599) * 1000).toISOString();
    if (work) {
      for (let i = 0; i < 24; i++) { // ~6000 cirugías/año
        const esp = pick(ESPS), t = ts(i % 10), items = Array.from({ length: ri(8, 18) }, () => [ri(1, 362), ri(1, 4), ri(20, 30000), rnd() < 0.1 ? 1 : 0, 0]);
        const cx = { t: "cx", fecha, qx: String(ri(1, 3)), esp, cirujano: pick(MEDS), proc: pick(PROCS), pac: "Paciente Prueba " + String(ri(1, 9999)).padStart(4, "0"), mod: esp === "Plástica" ? "pl2" : "of", modP: 598000,
          cirMat: "MN " + ri(10000, 99999), ayud: pick(MEDS), ayudMat: "MN " + ri(10000, 99999), anest: "Anest. Prueba " + ri(1, 8), anestMat: "MN " + ri(10000, 99999), instr: "Instr. Prueba " + ri(1, 5), instrMat: "", circ: pick(USERS.slice(1, 4)), hIni: "09:00", hFin: "10:15", anestTipo: "Local + NLA",
          inc: ri(10000, 200000), exc: ri(0, 50000), fac: ri(0, 50000), rev: [], items, por: pick(USERS.slice(0, 4)), ts: t };
        if (esp === "Plástica") cx.ivaPl = 21;
        const ups = [];
        if (rnd() < 0.3) { cx.estado = "entregada"; cx.ent = items.map(x => [x[0], x[1] + 1]); ups.push({ estado: "consumo", cons: { por: "Johana", ts: t } }); ups.push({ estado: "cerrada", dev: items.slice(0, 3).map(x => [x[0], 1]), cierre: { por: "Paula", ts: t } }); }
        if (rnd() < 0.02) ups.push({ anul: { por: "Paula", ts: t, motivo: "Cargada dos veces" } });
        push(newId(t), cx, ups);
      }
      for (let i = 0; i < 10; i++) { const t = ts(i); push(newId(t), { t: "ing", prov: pick(PROVS), remito: "R-" + ri(1000, 99999), prod: ri(1, 362), cant: ri(1, 100), lote: "L" + ri(1000, 9999), venc: "2028-0" + ri(1, 9) + "-15", precio: ri(100, 50000), por: "Paula", ts: t }); }
      for (let i = 0; i < 2; i++) { const t = ts(i); push(newId(t), { t: "aj", prod: ri(1, 362), delta: ri(-5, 5), tipo: "Conteo de inventario", motivo: "Conteo del día por Paula: faltan 2", por: "Paula", ts: t }); }
      for (let i = 0; i < 6; i++) { const t = ts(i); push(newId(t), { t: "ped", prod: ri(1, 362), cant: ri(1, 50), prov: pick(PROVS), especial: false, estado: "pendiente", por: pick(USERS), ts: t }, [{ estado: "pedido", oc: "x" }, { estado: "recibido" }]); }
      if (d % 5 === 0) for (let i = 0; i < 6; i++) { const t = ts(i); push(newId(t), { t: "oc", nro: "OC-" + String(++ocn).padStart(4, "0"), prov: pick(PROVS), especial: false, lines: Array.from({ length: ri(3, 12) }, () => [ri(1, 362), ri(1, 50), ri(100, 50000)]), paso: "armada", por: "Paula", ts: t }, [{ paso: "autorizada" }, { paso: "pedida" }, { paso: "recibida" }]); }
      for (let i = 0; i < 2; i++) { const t = ts(i); push(newId(t), { t: "fac", prov: pick(PROVS), nro: "0001-" + ri(10000000, 99999999), fecha, total: ri(10000, 3000000), oc: "", foto: hex(32), fotoTipo: "image/jpeg", imp: { n21: ri(1000, 100000), iva21: ri(100, 21000) }, por: "Agustina Piccoli", ts: t });
        push(newId(t), { t: "pago", fac: "x", prov: pick(PROVS), monto: ri(10000, 3000000), fecha, medio: "Transferencia", por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 12; i++) { const t = ts(i % 10); push(newId(t), { t: "egr", fecha, monto: ri(1000, 900000), aquien: "Persona Prueba " + ri(1, 60), concepto: "Concepto de prueba " + ri(1, 100), cat: pick(CAT), medio: pick(["Efectivo", "Transferencia"]), fact: pick(["A", "B", ""]), fijo: rnd() < 0.1, nota: "", foto: rnd() < 0.5 ? hex(32) : "", por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 2; i++) { const t = ts(i); push(newId(t), { t: "ingr", de: "Aporte Prueba", concepto: "Aporte", fecha, medio: "Efectivo", fact: "", monto: ri(1000, 500000), foto: "", por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 10; i++) { const t = ts(i); push(newId(t), { t: "mcargo", med: pick(MEDS), tipo: pick(["med", "ecg", "caf", "otro"]), fecha, pac: "Paciente Prueba " + ri(1, 9999), monto: ri(1000, 200000), nota: "", por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 6; i++) { const t = ts(i); push(newId(t), { t: "mcobro", med: pick(MEDS), fecha, monto: ri(10000, 2000000), medio: "Transferencia", fact: "A", pac: "", nota: "", foto: rnd() < 0.5 ? hex(32) : "", por: "Agustina Piccoli", ts: t }); }
      for (const cta of ["ARS", "USD", "GAL"]) { const t = ts(9); push(newId(t), { t: "arqueo", cta, fecha, contado: ri(10000, 5000000), esperado: ri(10000, 5000000), dif: 0, nota: "", por: "Agustina Piccoli", ts: t }); }
      if (rnd() < 0.8) { const t = ts(5); push(newId(t), { t: "transf", de: "ARS", a: "GAL", monto: ri(10000, 900000), montoA: 0, fecha, nota: "", por: "Agustina Piccoli", ts: t }); }
    }
  }
  for (let i = 0; i < 40 * YEARS; i++) { const t = new Date(start + i * 864e5).toISOString(); push(newId(t), { t: "mficha", med: MEDS[i % 40], campo: pick(["mail", "mat", "seguro", "cbu"]), v: "prueba" + i + "@ejemplo.test", blob: "", venc: "", por: "Juan", ts: t }); }
  for (let i = 0; i < 6; i++) { const t = new Date(start).toISOString(); push(newId(t), { t: "malias", de: MEDS[i] + " (alias)", a: MEDS[i], por: "Juan", ts: t }); }
  console.log("docs", docs.length, "hist", hist.length);
  await c.query("BEGIN");
  for (let i = 0; i < docs.length; i += 2000) {
    const ch = docs.slice(i, i + 2000);
    await c.query("INSERT INTO docs (col,id,data) SELECT 'mov', x->>0, x->1 FROM jsonb_array_elements($1::jsonb) x ON CONFLICT DO NOTHING", [JSON.stringify(ch)]);
  }
  for (let i = 0; i < hist.length; i += 4000) {
    const ch = hist.slice(i, i + 4000);
    await c.query("INSERT INTO doc_history (col,id,op,body) SELECT 'mov', x->>0, x->>1, x->2 FROM jsonb_array_elements($1::jsonb) x", [JSON.stringify(ch)]);
  }
  // kits: 50 documentos
  const kits = Array.from({ length: 50 }, (_, i) => ["k" + i, { n: "Kit Prueba " + i, items: Array.from({ length: 15 }, () => [ri(1, 362), ri(1, 3)]), por: "Paula", ts: new Date(start).toISOString() }]);
  await c.query("INSERT INTO docs (col,id,data) SELECT 'kits', x->>0, x->1 FROM jsonb_array_elements($1::jsonb) x ON CONFLICT DO NOTHING", [JSON.stringify(kits)]);
  await c.query("COMMIT");
  await c.query("ANALYZE");
  const r = await c.query(`SELECT (SELECT count(*) FROM docs) docs, (SELECT count(*) FROM doc_history) hist,
    pg_size_pretty(pg_total_relation_size('docs')) docs_sz, pg_size_pretty(pg_total_relation_size('doc_history')) hist_sz, pg_size_pretty(pg_database_size(current_database())) db_sz,
    pg_total_relation_size('docs') docs_b, pg_total_relation_size('doc_history') hist_b, pg_database_size(current_database()) db_b`);
  console.log(JSON.stringify(r.rows[0]));
  await c.end();
}
main().catch(e => { console.error(e); process.exit(1); });
