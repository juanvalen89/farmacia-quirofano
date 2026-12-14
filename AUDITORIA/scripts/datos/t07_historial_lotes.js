// Lotes (todo o nada), historial de modificaciones (doc_history) y reconstrucción de un registro a una fecha.
const L = require("./lib");
const P = "h" + Date.now().toString(36) + "-";
(async () => {
  const C = (await L.login()).cookie, CD = await L.cookieDir();
  const circ = await L.usuario("circ"), adm = await L.usuario("adm");
  console.log("== A. Lote de /api/write con un registro malo en el medio");
  let r = await L.raw(C, [L.op(P + "l1", { t: "ing", prod: 1, cant: 1 }), { k: "x", op: "borrar", col: "mov", id: P + "l2", data: { t: "ing" } }, L.op(P + "l3", { t: "ing", prod: 1, cant: 1 })]);
  console.log("respuesta:", r.status, r.data.error, "| guardados:", L.sql(`select count(*) from docs where id like '${P}l%'`), "| historial:", L.sql(`select count(*) from doc_history where id like '${P}l%'`));
  r = await L.raw(C, [L.op(P + "l4", { t: "ing", prod: 1, cant: 1 }), { k: "x", op: "set", col: "usuarios", id: "x", data: {} }]);
  console.log("lote con una colección que no existe:", r.status, "| guardados:", L.sql(`select count(*) from docs where id like '${P}l4'`));
  console.log("   la respuesta de error ¿dice CUÁL registro del lote falló?:", JSON.stringify(r.data));
  console.log("== A2. Lote del portal del médico (/m/api/write)");
  const cod = (await L.req("/api/dir/medico", { method: "POST", cookie: CD, body: { nombre: "Dr. Prueba A" } })).data.codigo;
  const lm = await L.req("/medico", { method: "POST", body: new URLSearchParams({ codigo: cod }), headers: { "Content-Type": "application/x-www-form-urlencoded" }, json: false });
  const CM = L.cookieFrom(lm.setCookie, "fqm");
  r = await L.req("/m/api/write", { method: "POST", cookie: CM, body: { ops: [{ k: "a", op: "set", col: "mov", id: P + "m1", data: { t: "mficha", med: "Dr. Prueba A", campo: "mail", v: "prueba@example.com" } }, { k: "b", op: "set", col: "mov", id: P + "m2", data: { t: "mficha", med: "Dr. Prueba B", campo: "mail", v: "otro@example.com" } }] } });
  console.log("lote [ficha propia, ficha de OTRO médico]:", r.status, "| guardados:", L.sql(`select count(*) from docs where id like '${P}m%'`));
  r = await L.req("/m/api/write", { method: "POST", cookie: CM, body: { ops: [{ k: "a", op: "set", col: "mov", id: P + "m1", data: { t: "mficha", med: "Dr. Prueba A", campo: "mail", v: "prueba@example.com", ts: "1999-01-01", por: "Otro" } }] } });
  console.log("ficha propia con hora y autor inventados:", r.status, "→", L.sql(`select data->>'por', left(data->>'ts',4) from docs where id='${P}m1'`), "(el servidor pone autor y hora: bien)");

  console.log("== B. ¿Qué queda en el historial por cada escritura? (usuario personal 'circ')");
  const id = P + "doc";
  await L.raw(circ.cookie, [L.op(id, { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", items: [[1, 1]], por: "Juan", ts: "2026-12-10T10:00:00Z" }, "create")]);
  console.log("alta con op 'create' firmada como 'Juan' por una circulante → 'por' guardado:", L.sql(`select data->>'por' from docs where id='${id}'`), "(el servidor solo corrige la firma en 'set')");
  await L.raw(circ.cookie, [L.op(id, { items: [[1, 2]] }, "update", { prev: { items: [[1, 1]] } })]);
  await L.raw(C, [L.op(id, { items: [[1, 3]], por: "Fantasma" }, "update")]);
  await L.raw(circ.cookie, [L.op(id, { t: "cx", cualquier: 1 }, "create")]);   // no hace nada
  await L.raw(circ.cookie, [L.op(id, { t: "cx", cualquier: 1 }, "set")]);      // 409
  await L.raw(circ.cookie, [L.op(id, { anul: { por: "x", ts: "2026-12-11T00:00:00Z", motivo: "prueba" } }, "update")]);
  console.log(L.sql(`select hid, op, coalesce(usuario,'(vacío)'), coalesce(ip,'(sin ip)'), case when antes is null then 'antes: NO' else 'antes: sí' end, left(body::text,70) from doc_history where id='${id}' order by hid`));
  console.log("intentos rechazados por el servidor (el set → 409 y la anulación → 403) que quedaron anotados:", L.sql(`select count(*) from doc_history where id='${id}' and op not in ('create','update','set','aviso')`), "(solo quedan si el celular los informa después por /api/rechazo)");

  console.log("== C. Reconstruir un registro a una fecha, solo con el historial");
  const id2 = P + "rec";
  await L.raw(adm.cookie, [L.op(id2, { t: "egr", fecha: "2026-12-01", monto: 1000, medio: "Efectivo" })]); await L.sleep(1100);
  await L.raw(adm.cookie, [L.op(id2, { monto: 2000 }, "update")]); const T = L.sql("select now()"); await L.sleep(1100);
  await L.raw(adm.cookie, [L.op(id2, { monto: 3000, medio: "Transferencia" }, "update")]);
  const Q = t => `select (case when op='update' then coalesce(antes,'{}'::jsonb) || body else body end)::text from doc_history where col='mov' and id='${id2}' and op in ('set','create','update') and at <= '${t}' order by hid desc limit 1`;
  console.log("estado al momento T (esperado monto 2000, Efectivo):", L.corto(L.sql(Q(T)), 130));
  console.log("estado actual según el historial:", L.corto(L.sql(Q("2099-01-01")), 130));
  console.log("estado actual en docs:           ", L.corto(L.sql(`select data::text from docs where id='${id2}'`), 130));
  console.log("índices de doc_history:", L.sql("select indexname from pg_indexes where tablename='doc_history'"), "(sin índice por col,id ni por fecha)");

  console.log("== D. Lo que NO deja rastro completo");
  console.log("alta/baja de acceso de médico (sin usuario, sin ip):", L.sql("select op||' usuario='||coalesce(usuario,'(vacío)')||' ip='||coalesce(ip,'(vacío)') from doc_history where col='medico' order by hid desc limit 1"));
  console.log("cambios de usuarios (sin ip, sin valor anterior):", L.sql("select op||' usuario='||coalesce(usuario,'(vacío)')||' ip='||coalesce(ip,'(vacío)')||' antes='||coalesce(antes::text,'(vacío)') from doc_history where col='usuario' and op='crear' order by hid desc limit 1"));
  await L.req("/api/dir/write", { method: "POST", cookie: CD, body: { items: [{ k: "gf.prueba", v: 123 }] } });
  console.log("columnas de dir_log (tablero de Dirección):", L.sql("select string_agg(column_name, ',') from information_schema.columns where table_name='dir_log'"), "(no guarda quién ni desde dónde)");
  console.log("columnas de blobs:", L.sql("select string_agg(column_name, ',') from information_schema.columns where table_name='blobs'"));

  console.log("== E. /api/rechazo: cualquier sesión puede llenar el historial (sin tope de cantidad)");
  const a0 = +L.sql("select pg_total_relation_size('doc_history')");
  const t0 = Date.now(); let ok = 0;
  for (let i = 0; i < 60; i++) { const x = await L.req("/api/rechazo", { method: "POST", cookie: circ.cookie, body: { status: 400, op: { col: "mov", id: "relleno", op: "set", data: { t: "cx", nota: require("crypto").randomBytes(44000).toString("hex") } } } }); if (x.status === 200) ok++; }
  console.log(`60 avisos de 88 KB: aceptados ${ok} en ${Date.now() - t0} ms | historial creció ${((+L.sql("select pg_total_relation_size('doc_history')") - a0) / 1e6).toFixed(1)} MB`);

  console.log("== F. Tamaño del historial frente a los datos");
  const idg = P + "gr"; const items = Array.from({ length: 15 }, (_, i) => [i + 1, 2, 12345.67, 0, 0, 1]);
  await L.raw(C, [L.op(idg, { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", pac: "Paciente Prueba 1", items })]);
  for (let i = 0; i < 20; i++) await L.raw(C, [L.op(idg, { nota: "cambio " + i }, "update")]);
  console.log("cirugía de 15 insumos con 20 cambios chicos → bytes en docs:", L.sql(`select pg_column_size(data) from docs where id='${idg}'`), "| bytes en historial:", L.sql(`select sum(pg_column_size(body)+coalesce(pg_column_size(antes),0)) from doc_history where id='${idg}'`));
  console.log("toda la base de prueba → docs:", L.sql("select pg_size_pretty(pg_total_relation_size('docs'))"), "| doc_history:", L.sql("select pg_size_pretty(pg_total_relation_size('doc_history'))"), "| filas:", L.sql("select (select count(*) from docs)||' / '||(select count(*) from doc_history)"));
  console.log("¿hay purga o archivo del historial? (DELETE/TRUNCATE sobre doc_history en el código):", require("child_process").execSync("grep -c 'DELETE FROM doc_history\\|TRUNCATE' /home/user/farmacia-quirofano/server.js || true").toString().trim());
  console.log("borrados físicos en el código (DELETE FROM):"); console.log(require("child_process").execSync("grep -no 'DELETE FROM [a-z_]*' /home/user/farmacia-quirofano/server.js /home/user/farmacia-quirofano/treelan.js").toString().trim());
  await L.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
