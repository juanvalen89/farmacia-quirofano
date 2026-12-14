// Siembra una base con datos SINTÉTICOS variados para la prueba de respaldo y restauración:
// registros de todos los tipos, cambios (historial), archivos (PDF y fotos), usuarios con clave, acceso de un médico, tablero de Dirección.
// Deja en /tmp/a2dat/siembra.json las credenciales de prueba y las huellas de los archivos para verificar después.
const L = require("./lib"); const crypto = require("crypto"); const fs = require("fs");
(async () => {
  const C = (await L.login()).cookie, CD = await L.cookieDir();
  const jefa = await L.usuario("jefa", "Jefa Prueba"), adm = await L.usuario("adm", "Admin Prueba"), circ = await L.usuario("circ", "Circulante Prueba");
  const meds = ["Dr. Prueba A", "Dr. Prueba B", "Dr. Prueba C", "Dra. Prueba D"];
  const dia = i => "2026-" + String(1 + (i % 12)).padStart(2, "0") + "-" + String(1 + (i % 28)).padStart(2, "0");
  let n = 0; const lote = async (u, ops) => { const r = await L.raw(u.cookie, ops); if (r.status !== 200) throw new Error(r.status + " " + JSON.stringify(r.data)); n += ops.length; };
  // archivos: 1 PDF + 5 fotos
  const blobs = [];
  for (let i = 0; i < 6; i++) {
    const buf = i === 0 ? Buffer.concat([Buffer.from("%PDF-1.4\n"), crypto.randomBytes(200e3)]) : Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(350e3)]);
    const r = await L.req("/api/blob", { method: "POST", cookie: adm.cookie, body: buf, headers: { "Content-Type": i === 0 ? "application/pdf" : "image/jpeg" } });
    blobs.push({ id: r.data.id, sha: crypto.createHash("sha256").update(buf).digest("hex"), bytes: buf.length });
  }
  for (let b = 0; b < 12; b++) {
    const cx = [], ing = [], caja = [], prov = [];
    for (let i = 0; i < 50; i++) {
      const k = b * 50 + i;
      cx.push(L.op("s-cx-" + k, { t: "cx", fecha: dia(k), cirujano: meds[k % 4], pac: "Paciente Prueba " + k, hc: String(10000 + k), esp: k % 5 ? "Oftalmología" : "Plástica", items: [[1 + (k % 30), 1 + (k % 3), 1500.5 + k], [40 + (k % 9), 2, 320.25]], por: "x", ts: new Date().toISOString() }));
      ing.push(L.op("s-ing-" + k, { t: "ing", prod: 1 + (k % 60), cant: 10 + (k % 7), costo: 1000 + k * 1.37, fecha: dia(k), lote: "L" + k, venc: "2027-06-30", por: "x", ts: new Date().toISOString() }));
      caja.push(L.op("s-egr-" + k, { t: "egr", fecha: dia(k), monto: 15000.75 + k * 3, medio: k % 2 ? "Efectivo" : "Transferencia", aquien: "Proveedor Prueba " + (k % 8), por: "x", ts: new Date().toISOString() }));
      caja.push(L.op("s-ingr-" + k, { t: "ingr", fecha: dia(k), monto: 250000.5 + k, medio: "Transferencia", por: "x", ts: new Date().toISOString() }));
      caja.push(L.op("s-mcob-" + k, { t: "mcobro", med: meds[k % 4], fecha: dia(k), monto: 98000.25 + k, por: "x", ts: new Date().toISOString() }));
      prov.push(L.op("s-fac-" + k, { t: "fac", prov: "Proveedor Prueba " + (k % 8), nro: "00001-" + String(k).padStart(8, "0"), total: 121000 + k, fecha: dia(k), foto: blobs[k % 6].id, por: "x", ts: new Date().toISOString() }));
      if (k % 2) prov.push(L.op("s-pago-" + k, { t: "pago", fac: "s-fac-" + k, monto: 60000 + k, fecha: dia(k), medio: "Transferencia", por: "x", ts: new Date().toISOString() }));
    }
    await lote(circ, cx); await lote(circ, ing); await lote(adm, caja); await lote(adm, prov);
  }
  // cambios y anulaciones (historial con valor anterior)
  for (let k = 0; k < 120; k++) await lote(adm, [L.op("s-egr-" + k, k % 3 ? { monto: 20000 + k } : { anul: { por: "x", ts: new Date().toISOString(), motivo: "prueba" } }, "update")]);
  await lote(circ, Array.from({ length: 8 }, (_, i) => L.op("s-oc-" + i, { t: "oc", prov: "Proveedor Prueba " + i, items: [[1, 5]], fecha: dia(i), por: "x", ts: new Date().toISOString() })));
  await lote(adm, [L.op("s-cierre-1", { t: "cierre", tipo: "sem", per: "2026-11-30", tot: { "Dr. Prueba A": 1234567.89 }, c: {}, n: 3, fecha: "2026-12-07", por: "x", ts: new Date().toISOString() }), L.op("s-prov-1", { t: "prov", nombre: "Proveedor Prueba 1", cuit: "30-12345678-9", por: "x", ts: new Date().toISOString() })]);
  await L.raw(C, [{ k: "k", op: "set", col: "kits", id: "s-kit-1", data: { nombre: "Kit Prueba", items: [[1, 1], [2, 2]] } }]); n++;
  // acceso de un médico + ficha con archivo
  const codigo = (await L.req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: "Dr. Prueba A" } })).data.codigo;
  await L.req("/api/dir/write", { method: "POST", cookie: CD, body: { items: [{ k: "gf.alquiler", v: 5500000 }, { k: "gf.sueldos", v: 18250000.5 }, { k: "meta.cx", v: 320 }] } });
  fs.writeFileSync("/tmp/a2dat/siembra.json", JSON.stringify({ blobs, codigo, usuarios: { jefa, adm, circ } }));
  console.log("sembrados", n, "escrituras ·", blobs.length, "archivos ·", (blobs.reduce((a, b) => a + b.bytes, 0) / 1e6).toFixed(2), "MB de archivos");
  await L.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
