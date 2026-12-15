// Generador de datos SINTÉTICOS (auditoría 2). Adaptado de anterior-2026-12-12/scripts/rendimiento/gen.js.
// Uso: node gen2.js <base a2_perf*> <años> [blobs] [kbPorBlob]   (inserta directo en el Postgres local 127.0.0.1:5433; la base ya migrada por server.js)
// Supuestos por día hábil (261/año): 12 cirugías con 10-30 renglones (30 % pasa por entregada→consumo→cerrada), 10 ingresos, 2 ajustes,
// 6 faltantes (2 cambios c/u), 2 facturas (5 % notas de crédito, 5 % en dólares) + 2 pagos enlazados a facturas reales, 12 egresos, 2 ingresos de caja,
// 10 cargos y 6 cobros de médicos, 3 arqueos, 0,8 transferencias; 6 órdenes por semana (3 cambios c/u); 1 cierre de semana por semana y 1 de mes;
// 20 médicos, 25 proveedores en padrón. doc_history con usuario, ip y "antes" (copia entera del registro previo), igual que server.js.
"use strict";
const { Client } = require("/home/user/farmacia-quirofano/node_modules/pg");
const crypto = require("crypto");
const DB = process.argv[2], YEARS = +process.argv[3] || 1, NBLOB = +process.argv[4] || 0, KB = +process.argv[5] || 250;
if (!/^a2_perf/.test(DB)) { console.error("solo bases a2_perf*"); process.exit(2); }
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const MEDS = Array.from({ length: 20 }, (_, i) => "Dr. Prueba " + String.fromCharCode(65 + i));
const USERS = ["Paula", "Johana", "Brenda", "Otra circulante", "Agustina Piccoli", "Juan"];
const PROVS = Array.from({ length: 25 }, (_, i) => "Proveedor Prueba " + (i + 1));
const ESPS = ["Oftalmología", "Oftalmología", "Oftalmología", "Oculoplástica", "Plástica"];
const PROCS = ["Facoemulsificación", "Vitrectomía", "Blefaroplastia", "Pterigion", "Chalazión", "Lipoaspiración", "Inyección intravítrea"];
const CAT = ["Sobres al personal", "Sueldos", "Cardiología", "Honorarios", "Mantenimiento", "Cafetería", "Sistemas", "Proveedores", "Impuestos", "Servicios", "Otro"];
let idn = 0, ocn = 0; const newId = ts => "m" + Date.parse(ts).toString(36) + (idn++).toString(36).padStart(5, "0");
const hex = n => Array.from({ length: n }, () => "0123456789abcdef"[ri(0, 15)]).join("");
const semDe = f => { const d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

async function main() {
  const c = new Client({ connectionString: "postgres://postgres@127.0.0.1:5433/" + DB });
  await c.connect();
  const docs = [], hist = [];
  const push = (id, data, ups = []) => { const d = { ...data }; hist.push([id, "set", data, d.por || "clave común", null]); for (const u of ups) { const antes = { ...d }; Object.assign(d, u); hist.push([id, "update", u, pick(USERS), antes]); } docs.push([id, d]); return id; };
  const start = Date.UTC(2026, 11, 12) - Math.round(365 * YEARS) * 864e5;
  const days = Math.round(365 * YEARS);
  let facsAbiertas = [], semCx = {}, mesCx = {};
  for (let d = 0; d < days; d++) {
    const day = new Date(start + d * 864e5), dow = day.getUTCDay(), fecha = day.toISOString().slice(0, 10);
    const work = dow >= 1 && dow <= 5;
    const ts = h => new Date(start + d * 864e5 + (8 + h) * 36e5 + ri(0, 3599) * 1000).toISOString();
    if (work) {
      for (let i = 0; i < 12; i++) {
        const esp = pick(ESPS), t = ts(i % 10), items = Array.from({ length: ri(10, 30) }, () => [ri(1, 362), ri(1, 4), ri(20, 30000), rnd() < 0.1 ? 1 : 0, 0]);
        const cir = pick(MEDS);
        const cx = { t: "cx", fecha, qx: String(ri(1, 5)), esp, cirujano: cir, proc: pick(PROCS), pac: "Paciente Prueba " + String(ri(1, 9999)).padStart(4, "0"), mod: esp === "Plástica" ? "pl2" : "of", modP: 598000,
          cirMat: "MN " + ri(10000, 99999), ayud: pick(MEDS), ayudMat: "MN " + ri(10000, 99999), anest: "Anest. Prueba " + ri(1, 8), anestMat: "MN " + ri(10000, 99999), instr: "Instr. Prueba " + ri(1, 5), instrMat: "", circ: pick(USERS.slice(1, 4)), hIni: "09:00", hFin: "10:15", anestTipo: "Local + NLA",
          inc: ri(10000, 200000), exc: ri(0, 50000), fac: ri(0, 50000), rev: [], items, por: pick(USERS.slice(0, 4)), ts: t };
        if (esp === "Plástica") cx.ivaPl = 21;
        const ups = [];
        if (rnd() < 0.3) { cx.estado = "entregada"; cx.ent = items.map(x => [x[0], x[1] + 1]); ups.push({ estado: "consumo", cons: { por: "Johana", ts: t } }); ups.push({ estado: "cerrada", dev: items.slice(0, 3).map(x => [x[0], 1]), cierre: { por: "Paula", ts: t } }); }
        if (rnd() < 0.02) ups.push({ anul: { por: "Paula", ts: t, motivo: "Cargada dos veces" } });
        const id = push(newId(t), cx, ups);
        const tot = 598000 + ri(0, 300000); (semCx[semDe(fecha)] = semCx[semDe(fecha)] || []).push([id, cir, tot]); (mesCx[fecha.slice(0, 7)] = mesCx[fecha.slice(0, 7)] || []).push([id, cir, tot]);
      }
      for (let i = 0; i < 10; i++) { const t = ts(i); push(newId(t), { t: "ing", prov: pick(PROVS), remito: "R-" + ri(1000, 99999), prod: ri(1, 362), cant: ri(1, 100), lote: "L" + ri(1000, 9999), venc: (2027 + ri(0, 2)) + "-0" + ri(1, 9) + "-15", precio: ri(100, 50000), fecha, por: "Paula", ts: t }); }
      for (let i = 0; i < 2; i++) { const t = ts(i); push(newId(t), { t: "aj", prod: ri(1, 362), delta: ri(-5, 5), cant: ri(-5, 5), tipo: "Conteo de inventario", motivo: "Conteo del día por Paula: faltan 2", por: "Paula", ts: t }); }
      for (let i = 0; i < 6; i++) { const t = ts(i); push(newId(t), { t: "ped", prod: ri(1, 362), cant: ri(1, 50), prov: pick(PROVS), especial: false, estado: "pendiente", por: pick(USERS), ts: t }, [{ estado: "pedido", oc: "x" }, { estado: "recibido" }]); }
      if (d % 7 === 1) for (let i = 0; i < 6; i++) { const t = ts(i); push(newId(t), { t: "oc", nro: "OC-" + String(++ocn).padStart(4, "0"), prov: pick(PROVS), especial: false, lines: Array.from({ length: ri(3, 12) }, () => [ri(1, 362), ri(1, 50), ri(100, 50000)]), paso: "armada", por: "Paula", ts: t }, [{ paso: "autorizada" }, { paso: "pedida" }, { paso: "recibida" }]); }
      for (let i = 0; i < 2; i++) { const t = ts(i), prov = pick(PROVS), total = ri(10000, 3000000), nc = rnd() < 0.05, usd = rnd() < 0.05;
        const imp = { n21: Math.round(total / 1.21), iva21: total - Math.round(total / 1.21), tipo: nc ? "Nota de crédito" : "Factura", letra: "A", cuit: "30-" + ri(10000000, 99999999) + "-" + ri(0, 9) };
        const f = { t: "fac", prov, nro: "0001-" + ri(10000000, 99999999), fecha, venc: fecha, total, oc: "", foto: hex(32), fotoTipo: "image/jpeg", imp, por: "Agustina Piccoli", ts: t }; if (usd) { f.usd = Math.round(total / 1500); f.tc = 1500; }
        const fid = push(newId(t), f); if (!nc) facsAbiertas.push([fid, prov, total, d]);
      }
      // pagos: se pagan facturas de hace ~30 días (90 % completas, 10 % parciales); quedan impagas las últimas
      let pagos = 0; while (facsAbiertas.length && facsAbiertas[0][3] <= d - 30 && pagos < 3) { const [fid, prov, total] = facsAbiertas.shift(); const t = ts(pagos); pagos++;
        push(newId(t), { t: "pago", fac: fid, prov, monto: rnd() < 0.9 ? total : Math.round(total / 2), fecha, medio: pick(["Transferencia", "Cheque", "e-cheq"]), por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 12; i++) { const t = ts(i % 10); push(newId(t), { t: "egr", fecha, monto: ri(1000, 900000), aquien: "Persona Prueba " + ri(1, 60), concepto: "Concepto de prueba " + ri(1, 100), cat: pick(CAT), medio: pick(["Efectivo", "Transferencia", "Cheque"]), fact: pick(["A", "B", ""]), fijo: rnd() < 0.1, nota: "", foto: rnd() < 0.5 ? hex(32) : "", por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 2; i++) { const t = ts(i); push(newId(t), { t: "ingr", de: "Aporte Prueba", concepto: "Aporte", fecha, medio: "Efectivo", fact: "", monto: ri(1000, 500000), foto: "", por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 10; i++) { const t = ts(i); push(newId(t), { t: "mcargo", med: pick(MEDS), tipo: pick(["med", "ecg", "caf", "otro"]), fecha, pac: "Paciente Prueba " + ri(1, 9999), monto: ri(1000, 200000), nota: "", por: "Agustina Piccoli", ts: t }); }
      for (let i = 0; i < 6; i++) { const t = ts(i); push(newId(t), { t: "mcobro", med: pick(MEDS), fecha, monto: ri(10000, 2000000), medio: pick(["Transferencia", "Cheque", "Efectivo"]), fact: "A", pac: "", nota: "", foto: rnd() < 0.5 ? hex(32) : "", por: "Agustina Piccoli", ts: t }); }
      for (const cta of ["ARS", "USD", "GAL"]) { const t = ts(9); push(newId(t), { t: "arqueo", cta, fecha, contado: ri(10000, 5000000), esperado: ri(10000, 5000000), dif: 0, nota: "", por: "Agustina Piccoli", ts: t }); }
      if (rnd() < 0.8) { const t = ts(5); push(newId(t), { t: "transf", de: "ARS", a: "GAL", monto: ri(10000, 900000), montoA: 0, fecha, nota: "", por: "Agustina Piccoli", ts: t }); }
    }
    // cierre de la semana anterior (los lunes) y del mes anterior (día 3)
    const cierra = (tipo, per, lista) => { if (!lista) return; const tot = {}, cc = {}; for (const [id, cir, v] of lista) { tot[cir] = (tot[cir] || 0) + v; cc[id] = v; } const t = ts(9); push(newId(t), { t: "cierre", tipo, per, tot, c: cc, n: lista.length, fecha, por: "Agustina Piccoli", ts: t }); };
    if (dow === 1) { const prev = semDe(new Date(start + (d - 7) * 864e5).toISOString().slice(0, 10)); cierra("sem", prev, semCx[prev]); delete semCx[prev]; }
    if (day.getUTCDate() === 3) { const pm = new Date(start + (d - 5) * 864e5).toISOString().slice(0, 7); cierra("mes", pm, mesCx[pm]); delete mesCx[pm]; }
  }
  for (let i = 0; i < 20; i++) { const t = new Date(start + i * 864e5).toISOString(); push(newId(t), { t: "mficha", med: MEDS[i], campo: "mail", v: "prueba" + i + "@ejemplo.test", blob: "", venc: "", por: "Juan", ts: t }); }
  for (let i = 0; i < 25; i++) { const t = new Date(start).toISOString(); push(newId(t), { t: "prov", nombre: PROVS[i], cuit: "30-" + (70000000 + i) + "-" + (i % 10), alias: [], por: "Agustina Piccoli", ts: t }); }
  console.log("docs", docs.length, "hist", hist.length);
  await c.query("BEGIN");
  for (let i = 0; i < docs.length; i += 2000) await c.query("INSERT INTO docs (col,id,data) SELECT 'mov', x->>0, x->1 FROM jsonb_array_elements($1::jsonb) x ON CONFLICT DO NOTHING", [JSON.stringify(docs.slice(i, i + 2000))]);
  for (let i = 0; i < hist.length; i += 3000) await c.query("INSERT INTO doc_history (col,id,op,body,usuario,ip,antes) SELECT 'mov', x->>0, x->>1, x->2, x->>3, '10.0.0.7', NULLIF(x->4,'null'::jsonb) FROM jsonb_array_elements($1::jsonb) x", [JSON.stringify(hist.slice(i, i + 3000))]);
  const kits = Array.from({ length: 50 }, (_, i) => ["k" + i, { n: "Kit Prueba " + i, items: Array.from({ length: 15 }, () => [ri(1, 362), ri(1, 3)]), por: "Paula", ts: new Date(start).toISOString() }]);
  await c.query("INSERT INTO docs (col,id,data) SELECT 'kits', x->>0, x->1 FROM jsonb_array_elements($1::jsonb) x ON CONFLICT DO NOTHING", [JSON.stringify(kits)]);
  await c.query("COMMIT");
  // blobs sintéticos: bytes aleatorios (como un JPEG, no se comprimen)
  for (let i = 0; i < NBLOB; i++) await c.query("INSERT INTO blobs (id, ctype, data, dueno) VALUES ($1,'image/jpeg',$2,'Agustina Piccoli')", [crypto.randomBytes(16).toString("hex"), crypto.randomBytes(KB * 1024)]);
  await c.query("ANALYZE");
  const r = await c.query(`SELECT (SELECT count(*) FROM docs) docs, (SELECT count(*) FROM doc_history) hist, (SELECT count(*) FROM blobs) blobs,
    pg_total_relation_size('docs') docs_b, pg_total_relation_size('doc_history') hist_b, pg_total_relation_size('blobs') blobs_b, pg_database_size(current_database()) db_b`);
  console.log(JSON.stringify(r.rows[0]));
  const t = await c.query("SELECT data->>'t' t, count(*)::int n, round(avg(length(data::text))) bytes FROM docs GROUP BY 1 ORDER BY 2 DESC");
  console.log(t.rows.map(x => x.t + ":" + x.n + "(" + x.bytes + "b)").join(" "));
  await c.end();
}
main().catch(e => { console.error(e); process.exit(1); });
