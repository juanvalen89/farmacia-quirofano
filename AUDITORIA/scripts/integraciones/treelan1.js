// Treelan SIMULADO: qué pide, qué guarda, errores. (El simulado mete un paciente sintético en la celda de "cirugía" y en una celda aparte.)
const { h, TR, out } = require("./comun");
(async () => {
  const C = (await h.login()).cookie, D = C + "; " + (await h.dirLogin(C)).cookie, db = h.db();
  let L = await TR.log();
  out("== T1 lectura automática al arrancar (60 s después) ==");
  out("pedidos recibidos:", L.log.length, "· primeros:", L.log.slice(0, 4).map(x => x.m + " " + x.u + (x.body ? " [" + x.body.slice(0, 70) + "]" : "")));
  out("lecturas registradas:", (await db.query("select ok,dias,msg,origen from treelan_lectura order by id")).rows);
  const d = (await db.query("select to_char(fecha,'YYYY-MM-DD') f, turnos from treelan_dia order by fecha limit 1")).rows[0];
  out("lo guardado de un día:", d);
  out("días guardados:", (await db.query("select count(*)::int n, min(fecha)::text a, max(fecha)::text b from treelan_dia")).rows[0]);
  out("== T2 quién puede verlo ==");
  out("sin Dirección:", (await h.req("/api/dir/treelan", { cookie: C })).status, "· con Dirección:", (await h.req("/api/dir/treelan", { cookie: D })).status);
  const res = (await h.req("/api/dir/treelan", { cookie: D })).data; const m0 = Object.keys(res.meses)[0];
  out("resumen (un mes):", m0, res.meses[m0]);
  out("¿el resumen expone el texto de la cirugía/paciente?", /PACIENTE PRUEBA/.test(JSON.stringify(res)));
  const bk = (await h.req("/api/backup", { cookie: D, json: false })).text; out("¿la copia de seguridad incluye la agenda de Treelan?", /treelan|FACO OD/.test(bk), "· tamaño copia", bk.length);
  out("== T3 usuario o clave de Treelan mal =="); await TR.modo({ loginMal: true, reset: true });
  let r = await h.req("/api/dir/treelan/leer", { method: "POST", cookie: D }); out(r.status, r.data);
  out("== T4 Treelan corta la sesión en el día 10: ¿qué queda? =="); await TR.modo({ cortaEn: 0 }); // reinicia contador abajo
  await fetch("http://127.0.0.1:41102/__modo", { method: "POST", body: JSON.stringify({ reset: true }) });
  await db.query("update treelan_dia set leido = now() - interval '2 days'");
  await TR.modo({ cortaEn: 130 });   // el simulado ya sirvió 120 días: corta a los 10 días de esta lectura
  r = await h.req("/api/dir/treelan/leer", { method: "POST", cookie: D }); out(r.status, r.data);
  out("días con lectura nueva vs vieja:", (await db.query("select (leido > now() - interval '1 hour') nueva, count(*)::int n from treelan_dia group by 1")).rows);
  r = (await h.req("/api/dir/treelan", { cookie: D })).data; out("resumen tras la falla: ultima", r.ultima && { ok: r.ultima.ok, dias: r.ultima.dias, msg: r.ultima.msg }, "ultimaOk", !!r.ultimaOk);
  await TR.modo({});
  out("== T5 dos pedidos de lectura a la vez =="); const n0 = (await TR.log()).log.length;
  const [a, b] = await Promise.all([h.req("/api/dir/treelan/leer", { method: "POST", cookie: D }), h.req("/api/dir/treelan/leer", { method: "POST", cookie: D })]);
  out(a.status, a.data, b.status, b.data, "pedidos a Treelan:", (await TR.log()).log.length - n0);
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
