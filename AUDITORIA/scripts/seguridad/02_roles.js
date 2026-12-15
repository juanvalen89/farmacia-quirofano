// SEC2: permisos por rol EN EL SERVIDOR con usuarios personales y la clave común APAGADA.
// Requiere haber corrido 01_clave_comun.js (siembra). Deja /tmp/a2sec_users.json con las cookies de cada rol.
"use strict";
const fs = require("fs");
const { req, login, dirLogin, write, docs, q, out, end, entrar, uid } = require("./lib");
(async () => {
  const C = (await login()).cookie; const CD = C + "; " + (await dirLogin(C)).cookie;
  const U = {};
  for (const rol of ["jefa", "circ", "circ2", "adm", "dir", "dirv"]) {
    const nombre = "Prueba " + rol;
    await req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "crear", nombre, rol } });
    const clave = (await req("/api/dir/usuario", { method: "POST", cookie: CD, body: { accion: "clave", nombre } })).data.clave;
    U[rol] = { nombre, clave, cookie: (await entrar(nombre, clave)).cookie };
  }
  const fqd = CD.split("; ")[1];
  // Apagar la clave común (como Dirección con usuario propio)
  let r = await req("/api/dir/usuario", { method: "POST", cookie: U.dir.cookie + "; " + fqd, body: { accion: "clave-comun", activa: false } });
  out("apagar clave común ->", r.status, r.data);
  r = await req("/api/docs?since=0", { cookie: C }); out("A) cookie de clave común ya emitida, después de apagarla ->", r.status);
  r = await login(); out("   login con clave común ->", r.status, "(cookie:", r.cookie || "ninguna", ")");
  fs.writeFileSync("/tmp/a2sec_users.json", JSON.stringify({ U, fqd }));

  // B) Lectura por rol
  out("\nB) LECTURA por rol (tipos que recibe cada perfil en /api/docs?since=0):");
  for (const rol in U) { const d = await docs(U[rol].cookie); out("   " + rol.padEnd(6), [...new Set(d.map(x => x.col === "kits" ? "(kits)" : x.data.t))].sort().join(",")); }
  // B2) parámetros manipulados
  for (const extra of ["&pv=p1:dir", "&pv=p1:comun", "&pv=", "&rol=dir", "&since=-1"]) { const d = await req("/api/docs?since=0" + extra, { cookie: U.circ2.cookie }); out("   circ2 con '" + extra + "' ->", d.status, [...new Set((d.data.docs || []).map(x => x.data.t))].sort().join(",")); }

  // C) Escritura por rol y tipo (crear un registro nuevo de cada tipo)
  const tipos = { egr: { fecha: "2026-12-08", monto: 10 }, sueliq: { persona: "X", total: 1 }, mcobro: { med: "Dr. Prueba A", fecha: "2026-12-08", monto: 10 }, mcargo: { med: "Dr. Prueba A", fecha: "2026-12-08", monto: 10 }, mficha: { med: "Dr. Prueba A", campo: "mail", v: "a@example.test" }, cierre: { per: "2026-W50" }, fac: { prov: "P", total: 10 }, pago: { monto: 10, fecha: "2026-12-08" }, xubio: { fac: "s-fac" }, modpr: { mod: "oftalmo", precio: 2 }, ivapl: { v: 1 }, vencd: { prod: 1 }, prov: { nombre: "Prov X", cuit: "30-22222222-9" },
    cx: { fecha: "2026-12-08", cirujano: "Dr. Prueba A" }, ing: { prod: 1, cant: 5 }, aj: { prod: 1, cant: -3 }, ped: { prod: 1, cant: 1 }, oc: { prov: "P", items: [] }, libro: { prod: 5, cant: 1 }, ctrl: { prod: 5 }, min: { prod: 1, min: 0 }, repo: { prod: 1 }, cnt: { prod: 1, cant: 0 }, cod: { prod: 1, cod: "779" }, iva: { v: 21 }, cxc: { cx: "s-cx" }, malias: { de: "Dr. Prueba B", a: "Dr. Prueba A" }, inventado: { x: 1 }, "(sin t)": { x: 1 }, "kits/col": { nombre: "Kit" } };
  out("\nC) ESCRITURA: código HTTP al crear un registro de cada tipo, por rol");
  out("   " + "tipo".padEnd(10) + Object.keys(U).map(x => x.padEnd(6)).join(""));
  for (const t in tipos) {
    let row = "   " + t.padEnd(10);
    for (const rol in U) {
      const data = { ...tipos[t], ts: new Date().toISOString(), por: U[rol].nombre }; if (t !== "(sin t)" && t !== "kits/col") data.t = t;
      const rr = await write(U[rol].cookie, [{ col: t === "kits/col" ? "kits" : "mov", id: uid("w-" + rol + "-"), data }]);
      row += String(rr.status).padEnd(6);
    }
    out(row);
  }
  out("   (según la tabla PERM de la app, circ2 solo tiene 'cx'; ajustes de stock piden 'aj'; ingresos 'ing'; órdenes 'armaoc'; libro 'libro'; control 'ctrl'; mínimos 'min')");

  // D) Suplantación de firma con usuario personal
  out("\nD) FIRMA (por) con usuario personal circ2:");
  r = await write(U.circ2.cookie, [{ op: "set", id: "d-set", data: { t: "cx", fecha: "2026-12-09", cirujano: "Dr. Prueba A", por: "Juan" } }]);
  out("   set con por:'Juan' -> guardado por:", (await q("SELECT data->>'por' p FROM docs WHERE id='d-set'"))[0].p);
  r = await write(U.circ2.cookie, [{ op: "create", id: "d-create", data: { t: "aj", prod: 1, cant: -50, motivo: "rotura", por: "Juan", ts: "2026-12-09T10:00:00Z" } }]);
  out("   create con por:'Juan' ->", r.status, "guardado por:", (await q("SELECT data->>'por' p FROM docs WHERE id='d-create'"))[0].p, "| historial.usuario:", (await q("SELECT usuario FROM doc_history WHERE id='d-create'"))[0].usuario);
  r = await write(U.circ2.cookie, [{ op: "update", id: "d-upd-nuevo", data: { t: "ing", prod: 1, cant: 999, por: "Paula", ts: "2026-12-09T10:00:00Z" } }]);
  out("   update (id nuevo) con por:'Paula' ->", r.status, "guardado por:", (await q("SELECT data->>'por' p FROM docs WHERE id='d-upd-nuevo'"))[0].p);
  r = await write(U.circ2.cookie, [{ op: "set", id: "d-sinpor", data: { t: "aj", prod: 1, cant: -1 } }]);
  out("   set sin campo por ->", r.status, "guardado por:", (await q("SELECT data->>'por' p FROM docs WHERE id='d-sinpor'"))[0].p);

  // E) Modificar y anular registros de otra persona (circ2 no tiene 'anultodo')
  out("\nE) REGISTROS AJENOS con usuario circ2 (cirugía s-cx cargada por Paula):");
  r = await write(U.circ2.cookie, [{ op: "update", id: "s-cx", data: { anul: { motivo: "x", ts: "2026-12-09T10:00:00Z" } } }]);
  out("   anular directo ->", r.status, r.data);
  r = await write(U.circ2.cookie, [{ op: "update", id: "s-cx", data: { cirujano: "Dr. Prueba B", pac: "Paciente Cambiado", proc: "Otra" } }]);
  out("   cambiar cirujano/paciente/procedimiento sin anular ->", r.status, (await q("SELECT data FROM docs WHERE id='s-cx'"))[0].data);
  r = await write(U.circ2.cookie, [{ op: "update", id: "s-cx", data: { por: U.circ2.nombre } }, { op: "update", id: "s-cx", data: { anul: { motivo: "x", ts: "2026-12-09T10:00:00Z" } } }]);
  out("   cambiar 'por' a mi nombre y después anular ->", r.status, (await q("SELECT data->'anul' a, data->>'por' por FROM docs WHERE id='s-cx'"))[0]);
  r = await write(U.circ2.cookie, [{ op: "update", id: "s-ing", data: { cant: 1000 } }]);
  out("   cambiar cantidad de un ingreso de stock de Brenda (10 -> 1000) ->", r.status, (await q("SELECT data->>'cant' c FROM docs WHERE id='s-ing'"))[0]);
  r = await write(U.circ2.cookie, [{ op: "update", id: "s-libro", data: { pac: "Otro paciente", cant: 0 } }]);
  out("   cambiar renglón del libro de psicotrópicos ->", r.status, (await q("SELECT data FROM docs WHERE id='s-libro'"))[0].data);
  r = await write(U.circ2.cookie, [{ op: "update", id: "s-egr", data: { monto: 1 } }]); out("   cambiar egreso de caja (grupo protegido) ->", r.status, r.data);
  r = await write(U.circ2.cookie, [{ op: "update", id: "s-modpr", data: { precio: 1 } }]); out("   cambiar precio de módulo (grupo protegido) ->", r.status, r.data);
  r = await write(U.adm.cookie, [{ op: "update", id: "x-egr-falso", data: { monto: 5, por: "Juan" } }]);
  out("   adm cambia monto de un egreso existente y la firma a 'Juan' ->", r.status, (await q("SELECT data->>'monto' m, data->>'por' por FROM docs WHERE id='x-egr-falso'"))[0]);
  // jefa anula cobro de médico (tiene anultodo pero NO caja): puedeAnular devuelve "" antes de mirar el grupo
  r = await write(U.jefa.cookie, [{ op: "update", id: "s-egr", data: { anul: { motivo: "x" } } }]); out("   jefa (sin permiso de caja, no recibe 'egr') anula un egreso de caja ->", r.status, r.data);

  // F) dirv (solo lectura)
  out("\nF) Usuario dirv (solo lectura):");
  r = await write(U.dirv.cookie, [{ id: "f-1", data: { t: "cx", fecha: "2026-12-09", cirujano: "X" } }]); out("   /api/write ->", r.status, r.data);
  r = await req("/api/blob", { method: "POST", cookie: U.dirv.cookie, headers: { "Content-Type": "image/png" }, body: Buffer.from("89504e470d0a1a0a", "hex") }); out("   /api/blob (sube archivo) ->", r.status, r.data);
  r = await req("/api/rechazo", { method: "POST", cookie: U.dirv.cookie, body: { status: 400, op: { col: "mov", id: "inventado", op: "set", data: { texto: "fila escrita en el historial por un usuario de solo lectura" } } } }); out("   /api/rechazo (escribe en doc_history) ->", r.status, (await q("SELECT col, op, usuario FROM doc_history WHERE col='rechazo' ORDER BY hid DESC LIMIT 1"))[0]);
  r = await req("/api/xubio/factura", { method: "POST", cookie: U.dirv.cookie, body: { id: "s-fac", por: "Juan" } }); out("   /api/xubio/factura ->", r.status, r.data);
  r = await req("/api/dir/write", { method: "POST", cookie: U.dirv.cookie + "; " + fqd, body: { items: [{ k: "prueba.dirv", v: 1 }] } }); out("   /api/dir/write con la clave de Dirección ->", r.status, r.data);
  r = await req("/api/dir/medico", { method: "POST", cookie: U.dirv.cookie + "; " + fqd, body: { nombre: "Dr. Prueba Z" } }); out("   /api/dir/medico (genera código de médico) ->", r.status, r.data.codigo ? "código generado" : r.data);
  r = await req("/api/backup", { cookie: U.dirv.cookie + "; " + fqd }); out("   /api/backup ->", r.status);

  // G) Endpoints de Dirección con usuario circ2 + cookie fqd (la clave de Dirección no está atada al usuario)
  out("\nG) Usuario circ2 que conoce la clave de Dirección:");
  r = await dirLogin(U.circ2.cookie); out("   /api/dir/login ->", r.status);
  const c2d = U.circ2.cookie + "; " + r.cookie;
  r = await req("/api/backup", { cookie: c2d }); out("   /api/backup ->", r.status, "tipos:", [...new Set(r.data.docs.map(x => x.data.t))].filter(Boolean).sort().join(","));
  r = await req("/api/dir/usuarios", { cookie: c2d }); out("   /api/dir/usuarios ->", r.status, r.data);
  r = await req("/api/dir/usuario", { method: "POST", cookie: c2d, body: { accion: "crear", nombre: "Intruso", rol: "dir" } }); out("   crear usuario dir ->", r.status, r.data);
  r = await req("/api/dir/medico", { method: "POST", cookie: c2d, body: { nombre: "Dr. Prueba A" } }); out("   generar código del Dr. Prueba A ->", r.status, r.data.codigo ? "código generado" : r.data);
  r = await write(c2d, [{ id: "g-alias", data: { t: "malias", de: "Dr. Prueba B", a: "Dr. Prueba A" } }]); out("   unir médicos (malias) ->", r.status, r.data);

  // H) Endpoints sin control de rol
  out("\nH) Endpoints sin control de rol (usuario circ2, sin clave de Dirección):");
  r = await req("/api/xubio/factura", { method: "POST", cookie: U.circ2.cookie, body: { id: "s-fac", por: "Agustina Piccoli" } }); out("   xubio factura existente ->", r.status, r.data);
  r = await req("/api/xubio/factura", { method: "POST", cookie: U.circ2.cookie, body: { id: "no-existe" } }); out("   xubio factura inexistente ->", r.status, r.data);
  r = await req("/api/xubio/factura", { method: "POST", cookie: U.circ2.cookie, body: { id: "s-egr" } }); out("   xubio con id de un egreso ->", r.status, r.data);
  r = await req("/api/xubio/factura", { method: "POST", cookie: U.circ2.cookie, headers: { "Content-Type": "application/json" }, body: Buffer.from("{roto") }); out("   xubio con JSON roto ->", r.status, r.data);
  r = await req("/api/factura/leer", { method: "POST", cookie: U.circ2.cookie, headers: { "Content-Type": "image/png" }, body: Buffer.from("x") }); out("   factura/leer (IA) ->", r.status, r.data, "(503 = sin clave de IA en local; no hay control de rol antes)");
  r = await req("/api/mail/liq", { method: "POST", cookie: U.circ2.cookie, body: { med: "Dr. Prueba A", pdf: "" } }); out("   mail/liq circ2 ->", r.status, r.data);
  r = await req("/api/mail/estado", { cookie: U.circ2.cookie }); out("   mail/estado ->", r.status, r.data);
  r = await req("/api/dir", { cookie: U.circ2.cookie }); out("   /api/dir sin clave ->", r.status, r.data);
  r = await req("/api/dir/treelan", { cookie: U.circ2.cookie }); out("   /api/dir/treelan sin clave ->", r.status);
  await end();
})().catch(e => { console.error(e); process.exit(1); });
