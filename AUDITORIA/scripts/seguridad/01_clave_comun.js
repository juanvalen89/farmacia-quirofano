// SEC2-01: estado REAL con la configuración por defecto (clave común encendida).
// Con la cookie de la clave común: lectura total, firma falsa (por), cambio y anulación de registros ajenos, precios de Dirección.
"use strict";
const { req, login, dirLogin, write, docs, q, out, end, entrar } = require("./lib");
(async () => {
  const C = (await login()).cookie; const CD = C + "; " + (await dirLogin(C)).cookie;
  out("ajuste clave_comun en base:", await q("SELECT v FROM ajustes WHERE k='clave_comun'"), "(sin fila = encendida por defecto)");
  // Datos sintéticos sembrados "por Administración"
  const seed = [
    { id: "s-sueliq", data: { t: "sueliq", persona: "Empleada Prueba 1", neto: 1200000, total: 1500000, fecha: "2026-12-01", por: "Agustina Piccoli", ts: "2026-12-01T12:00:00Z" } },
    { id: "s-egr", data: { t: "egr", fecha: "2026-12-02", monto: 2000000, concepto: "Proveedor Prueba", por: "Agustina Piccoli", ts: "2026-12-02T12:00:00Z" } },
    { id: "s-mcobro", data: { t: "mcobro", med: "Dr. Prueba B", fecha: "2026-12-03", monto: 500000, medio: "Transferencia", por: "Agustina Piccoli", ts: "2026-12-03T12:00:00Z" } },
    { id: "s-mcargo", data: { t: "mcargo", med: "Dr. Prueba A", fecha: "2026-12-03", monto: 90000, concepto: "Cafetería", por: "Agustina Piccoli", ts: "2026-12-03T12:00:00Z" } },
    { id: "s-fac", data: { t: "fac", prov: "Proveedor Prueba SA", nro: "00001-00000123", fecha: "2026-12-04", total: 121000, imp: { cuit: "30-11111111-8", letra: "A", n21: 100000, iva21: 21000 }, por: "Agustina Piccoli", ts: "2026-12-04T12:00:00Z" } },
    { id: "s-cx", data: { t: "cx", fecha: "2026-12-05", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 1 HC 90001", proc: "Faco", por: "Paula", ts: "2026-12-05T12:00:00Z" } },
    { id: "s-cx-b", data: { t: "cx", fecha: "2026-12-05", cirujano: "Dr. Prueba B", pac: "Paciente Prueba 2 HC 90002", proc: "Vitrectomía", por: "Paula", ts: "2026-12-05T12:10:00Z" } },
    { id: "s-cierre", data: { t: "cierre", per: "2026-W49", por: "Agustina Piccoli", ts: "2026-12-06T12:00:00Z" } },
    { id: "s-modpr", data: { t: "modpr", mod: "oftalmo", precio: 598000, desde: "2026-12-01", por: "Juan", ts: "2026-12-01T10:00:00Z" } },
    { id: "s-ing", data: { t: "ing", prod: 1, cant: 10, por: "Brenda", ts: "2026-12-05T09:00:00Z" } },
    { id: "s-libro", data: { t: "libro", prod: 5, cant: 1, pac: "Paciente Prueba 1", por: "Brenda", ts: "2026-12-05T09:30:00Z" } },
  ];
  out("siembra:", (await write(C, seed)).status);
  const all = await docs(C);
  out("1) LECTURA con clave común ->", all.length, "registros; tipos:", [...new Set(all.map(d => d.data.t))].join(","));
  out("   sueldo visible:", all.find(d => d.id === "s-sueliq").data);
  // 2) Firma falsa: crear un egreso de caja a nombre de Agustina
  let r = await write(C, [{ id: "x-egr-falso", data: { t: "egr", fecha: "2026-11-15", monto: 750000, concepto: "Retiro", por: "Agustina Piccoli", ts: "2026-11-15T10:00:00Z" } }]);
  out("2) FIRMA FALSA egreso por 'Agustina Piccoli' ->", r.status, r.data, (await q("SELECT data->>'por' por, data->>'monto' monto FROM docs WHERE id='x-egr-falso'"))[0]);
  out("   historial:", (await q("SELECT op, usuario, ip FROM doc_history WHERE id='x-egr-falso'"))[0]);
  // 3) Cambiar el monto de un cobro ajeno
  r = await write(C, [{ op: "update", id: "s-mcobro", data: { monto: 5000 } }]);
  out("3) CAMBIAR cobro de médico 500000 -> 5000 ->", r.status, (await q("SELECT data->>'monto' m FROM docs WHERE id='s-mcobro'"))[0]);
  // 4) Anular un sueldo a nombre de Juan
  r = await write(C, [{ op: "update", id: "s-sueliq", data: { anul: { por: "Juan", ts: "2026-12-05T10:00:00Z", motivo: "duplicado" } } }]);
  out("4) ANULAR sueldo con por:'Juan' ->", r.status, (await q("SELECT data->'anul' a FROM docs WHERE id='s-sueliq'"))[0]);
  // 5) Cambiar el precio del módulo (solo Dirección según permisos.js)
  r = await write(C, [{ id: "x-modpr", data: { t: "modpr", mod: "oftalmo", precio: 1, desde: "2026-12-10", por: "Juan", ts: "2026-12-10T10:00:00Z" } }]);
  out("5) PRECIO de módulo cargado con clave común ->", r.status, r.data);
  // 6) set sobre existente y quitar anulación (esto sí rige en ambos modos)
  r = await write(C, [{ id: "s-egr", data: { t: "egr", fecha: "2026-12-02", monto: 1, por: "x" } }]); out("6) set sobre existente ->", r.status, r.data);
  r = await write(C, [{ op: "update", id: "s-sueliq", data: { anul: null } }]); out("   quitar anulación ->", r.status, r.data);
  // 7) backup
  r = await req("/api/backup", { cookie: C }); out("7) /api/backup sin Dirección ->", r.status, r.data);
  r = await req("/api/backup", { cookie: CD }); out("   /api/backup con Dirección ->", r.status, "claves:", Object.keys(r.data), "docs:", r.data.docs.length, "disposition:", r.headers.get("content-disposition"));
  // 8) Aun con usuarios personales creados, la clave común sigue dejando entrar sin restricciones
  await req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "crear", nombre: "Circ Prueba", rol: "circ2" } });
  const clave = (await req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "clave", nombre: "Circ Prueba" } })).data.clave;
  const U = (await entrar("Circ Prueba", clave)).cookie;
  const du = await docs(U);
  out("8) usuario personal circ2 ve tipos:", [...new Set(du.map(d => d.data.t))].join(","), "| la misma persona con la clave común ve:", [...new Set((await docs(C)).map(d => d.data.t))].join(","));
  // 9) Salir con clave común: la cookie copiada sigue sirviendo
  r = await req("/salir", { cookie: C }); const r2 = await req("/api/docs?since=0", { cookie: C });
  out("9) /salir ->", r.status, r.setCookie.join(" | "), "; cookie fq copiada después de Salir ->", r2.status);
  const exp = +decodeURIComponent(C.split("=")[1]).split(".")[0]; out("   duración de la cookie fq (días):", ((exp - Date.now()) / 864e5).toFixed(1));
  await end();
})().catch(e => { console.error(e); process.exit(1); });
