// ¿Qué basura acepta el servidor? Un caso por tipo de registro. Correr en los dos modos:
//   node t02_validacion.js            (servidor con VALIDACION por defecto = registrar)
//   node t02_validacion.js            (servidor levantado con VALIDACION=rechazar)
const L = require("./lib");
const P = "v" + Date.now().toString(36) + "-";
const casos = [
  // [nombre, op, data]  (ids automáticos)
  ["cx sin fecha", "set", { t: "cx", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 1" }],
  ["cx fecha 2026-02-31 (no existe)", "set", { t: "cx", fecha: "2026-02-31", cirujano: "Dr. Prueba A" }],
  ["cx fecha 2026-13-45", "set", { t: "cx", fecha: "2026-13-45", cirujano: "Dr. Prueba A" }],
  ["cx fecha año 1900", "set", { t: "cx", fecha: "1900-01-01", cirujano: "Dr. Prueba A" }],
  ["cx fecha año 2999", "set", { t: "cx", fecha: "2999-12-31", cirujano: "Dr. Prueba A" }],
  ["cx items basura [[1,'x'],[null,-5]]", "set", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", items: [[1, "x"], [null, -5], "hola"] }],
  ["cx insumo inexistente 999999 cant 1e9", "set", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", items: [[999999, 1e9]] }],
  ["cx cirujano inexistente", "set", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Que No Existe ZZZ" }],
  ["ing sin cantidad", "set", { t: "ing", prod: 1 }],
  ["ing cantidad texto 'muchas'", "set", { t: "ing", prod: 1, cant: "muchas" }],
  ["ing cantidad -500", "set", { t: "ing", prod: 1, cant: -500 }],
  ["ing cantidad 1e300", "set", { t: "ing", prod: 1, cant: 1e300 }],
  ["ing producto inexistente 999999", "set", { t: "ing", prod: 999999, cant: 5 }],
  ["ing costo negativo y vencimiento basura", "set", { t: "ing", prod: 1, cant: 5, costo: -1000, venc: "ayer", lote: { a: 1 } }],
  ["aj cantidad 1e15", "set", { t: "aj", prod: 1, cant: 1e15 }],
  ["aj sin producto", "set", { t: "aj", cant: 3 }],
  ["ped cantidad -1", "set", { t: "ped", prod: 1, cant: -1 }],
  ["fac total negativo", "set", { t: "fac", prov: "Proveedor Prueba SA", total: -100, fecha: "2026-12-01" }],
  ["fac total texto '1.234,56'", "set", { t: "fac", prov: "Proveedor Prueba SA", total: "1.234,56", fecha: "2026-12-01" }],
  ["fac sin proveedor (nota de crédito)", "set", { t: "fac", tipo: "Nota de crédito", total: 1000, fecha: "2026-12-01" }],
  ["fac IVA que no suma el total", "set", { t: "fac", prov: "Proveedor Prueba SA", total: 1000, n21: 5000, iva21: 99999, fecha: "2026-12-01" }],
  ["fac en dólares sin cotización", "set", { t: "fac", prov: "Proveedor Prueba SA", total: 1000, moneda: "DOL", fecha: "2026-12-01" }],
  ["pago sin monto ni factura", "set", { t: "pago" }],
  ["pago de factura inexistente", "set", { t: "pago", fac: "no-existe-123", monto: 5000, fecha: "2026-12-01" }],
  ["pago monto 1e18", "set", { t: "pago", fac: "no-existe-123", monto: 1e18, fecha: "2026-12-01" }],
  ["egr monto negativo", "set", { t: "egr", fecha: "2026-12-01", monto: -50000, medio: "Efectivo" }],
  ["egr medio inventado y fecha 2126", "set", { t: "egr", fecha: "2126-12-01", monto: 10, medio: "Bitcoin" }],
  ["egr en dólares sin cotización", "set", { t: "egr", fecha: "2026-12-01", monto: 0, usd: 100 }],
  ["ingr monto texto", "set", { t: "ingr", fecha: "2026-12-01", monto: "mil" }],
  ["mcobro médico inexistente", "set", { t: "mcobro", med: "Dr. Que No Existe ZZZ", fecha: "2026-12-01", monto: 100 }],
  ["mcargo monto texto", "set", { t: "mcargo", med: "Dr. Prueba A", fecha: "2026-12-01", monto: "cien" }],
  ["mhist sin médico", "set", { t: "mhist", fecha: "2026-12-01" }],
  ["arqueo sin montos", "set", { t: "arqueo", fecha: "2026-12-01" }],
  ["transf sin monto ni cuentas", "set", { t: "transf", fecha: "2026-12-01" }],
  ["transf monto negativo misma cuenta", "set", { t: "transf", fecha: "2026-12-01", monto: -1e9, de: "Caja", a: "Caja" }],
  // Tipos SIN reglas en validar.js
  ["cierre vacío (sin período ni totales)", "set", { t: "cierre" }],
  ["cierre con totales basura", "set", { t: "cierre", tipo: "sem", per: "9999-W99", tot: { "Dr. Prueba A": "NaN", x: -1e15 }, c: "hola" }],
  ["prov vacío", "set", { t: "prov" }],
  ["prov CUIT inválido", "set", { t: "prov", nombre: "Proveedor Prueba SA", cuit: "99-ABC-0" }],
  ["oc sin proveedor ni renglones", "set", { t: "oc" }],
  ["oc con items basura", "set", { t: "oc", prov: 12345, items: "nada", nro: "OC-9999" }],
  ["cxc vacío", "set", { t: "cxc" }],
  ["sueliq monto negativo", "set", { t: "sueliq", persona: "", monto: -5, periodo: "2026-99" }],
  ["modpr precio negativo", "set", { t: "modpr", precio: -718000 }],
  ["libro (psicotrópicos) vacío", "set", { t: "libro" }],
  ["min mínimo negativo", "set", { t: "min", prod: 1, min: -100 }],
  ["vencd vacío", "set", { t: "vencd" }],
  ["mficha vacía", "set", { t: "mficha" }],
  ["tipo desconocido 'zzz'", "set", { t: "zzz", cualquier: "cosa" }],
  ["sin tipo", "set", { hola: 1 }],
  ["tipo numérico", "set", { t: 42 }],
  ["registro vacío {}", "set", {}],
  ["hora 1999 y autor inventado", "set", { t: "ing", prod: 2, cant: 1, por: "Autor Inventado", ts: "1999-01-01T00:00:00.000Z", fecha: "1999-01-01" }],
  ["update sobre id inexistente (crea a medias)", "update", { t: "ing", prod: 3 }],
  ["update sin tipo sobre id inexistente", "update", { cant: 7 }],
  ["create con campo de 1,5 MB", "create", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", nota: "x".repeat(1.5e6) }],
];
(async () => {
  const C = (await L.login()).cookie;
  const modo = process.argv[2] || "?";
  console.log("MODO:", modo, "| servidor", L.BASE);
  let ok = 0, rej = 0;
  for (const [nombre, o, data] of casos) {
    const id = P + Math.random().toString(36).slice(2, 8);
    const r = await L.raw(C, [L.op(id, data, o)]);
    const enBase = L.sql(`select count(*) from docs where id='${id}'`);
    r.status === 200 ? ok++ : rej++;
    console.log(String(r.status).padEnd(4), (enBase === "1" ? "GUARDADO " : "no guard.").padEnd(10), nombre, r.status !== 200 ? "→ " + L.corto(r.data.error || r.data, 90) : "");
  }
  // colección kits: cualquier cosa
  for (const [nombre, data] of [["kits: registro vacío", {}], ["kits: items basura", { nombre: 5, items: "x", cualquier: [1, 2] }]]) {
    const id = P + Math.random().toString(36).slice(2, 8);
    const r = await L.raw(C, [{ k: "k", op: "set", col: "kits", id, data }]);
    r.status === 200 ? ok++ : rej++;
    console.log(String(r.status).padEnd(4), "", nombre);
  }
  // update inválido sobre un registro bueno
  const idb = P + "bueno";
  await L.raw(C, [L.op(idb, { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", por: "Paula" })]);
  for (const [nombre, data] of [["update cx: fecha 'mañana'", { fecha: "mañana" }], ["update cx: cambia autor y hora", { por: "Otro", ts: "2001-01-01" }], ["update cx: cirujano vacío", { cirujano: "" }], ["update cx: campo nuevo arbitrario", { hack: { a: [1, 2, 3] } }]]) {
    const r = await L.raw(C, [L.op(idb, data, "update")]);
    r.status === 200 ? ok++ : rej++;
    console.log(String(r.status).padEnd(4), "", nombre, r.status !== 200 ? "→ " + L.corto(r.data.error || r.data, 90) : "");
  }
  console.log("\nACEPTADOS:", ok, " RECHAZADOS:", rej, " de", ok + rej);
  console.log("avisos de validación anotados en doc_history:", L.sql(`select count(*) from doc_history where col='validacion' and id like '${P}%'`));
  console.log("registros t=ing sin cantidad numérica guardados:", L.sql(`select count(*) from docs where id like '${P}%' and data->>'t'='ing' and jsonb_typeof(data->'cant') is distinct from 'number'`));
  await L.closeDb();
})();
