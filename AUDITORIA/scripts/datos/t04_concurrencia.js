// Concurrencia: escrituras simultáneas, candado de escritura, secuencia y sondeo, numeración de OC, cierres dobles.
const L = require("./lib");
const P = "c" + Date.now().toString(36) + "-";
const cnt = a => a.reduce((m, r) => (m[r.status] = (m[r.status] || 0) + 1, m), {});
(async () => {
  const C = (await L.login()).cookie;
  const A = await L.usuario("circ"), B = await L.usuario("circ"), ADM1 = await L.usuario("adm"), ADM2 = await L.usuario("adm");
  const ver = id => JSON.parse(L.sql(`select data::text from docs where id='${id}'`));

  console.log("== 1. Dos cambios simultáneos al MISMO campo, SIN 'prev' (cliente viejo o API directa)");
  await L.raw(C, [L.op(P + "a", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", items: [[1, 1]] })]);
  let r = await Promise.all([L.raw(A.cookie, [L.op(P + "a", { items: [[1, 5]] }, "update")]), L.raw(B.cookie, [L.op(P + "a", { items: [[2, 9]] }, "update")])]);
  console.log("respuestas:", cnt(r), "→ queda", JSON.stringify(ver(P + "a").items), "(uno de los dos se perdió sin aviso)");

  console.log("== 2. Lo mismo CON 'prev' (como manda la app actual): dos celulares cierran la misma cirugía con devoluciones distintas");
  await L.raw(C, [L.op(P + "b", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", estado: "consumo", ent: [[1, 5]] })]);
  const cierra = (u, dev) => L.raw(u.cookie, [L.op(P + "b", { estado: "cerrada", dev, cierre: { por: u.nombre, ts: new Date().toISOString() } }, "update", { prev: { estado: "consumo", dev: null, cierre: null } })]);
  r = await Promise.all([cierra(A, [[1, 2]]), cierra(B, [[1, 4]])]);
  console.log("respuestas:", cnt(r), "|", r.find(x => x.status !== 200)?.data.error || "", "→ queda dev", JSON.stringify(ver(P + "b").dev));
  console.log("== 2b. Lista que arranca vacía ([]) y dos celulares la cargan distinto: el servidor lo toma como dos 'agregados' y los suma");
  await L.raw(C, [L.op(P + "b2", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", items: [] })]);
  r = await Promise.all([L.raw(A.cookie, [L.op(P + "b2", { items: [[1, 5]] }, "update", { prev: { items: [] } })]), L.raw(B.cookie, [L.op(P + "b2", { items: [[1, 4], [2, 1]] }, "update", { prev: { items: [] } })])]);
  console.log("respuestas:", cnt(r), "→ queda", JSON.stringify(ver(P + "b2").items), "(el insumo 1 queda consumido 9 veces: 5 + 4)");
  console.log("== 3. Dos agregados simultáneos a la misma lista con 'prev' (historial de cambios 'camb')");
  await L.raw(C, [L.op(P + "c", { t: "cx", fecha: "2026-12-10", cirujano: "Dr. Prueba A", camb: [{ n: 0 }] })]);
  r = await Promise.all([L.raw(A.cookie, [L.op(P + "c", { camb: [{ n: 0 }, { n: "A" }] }, "update", { prev: { camb: [{ n: 0 }] } })]), L.raw(B.cookie, [L.op(P + "c", { camb: [{ n: 0 }, { n: "B" }] }, "update", { prev: { camb: [{ n: 0 }] } })])]);
  console.log("respuestas:", cnt(r), "→ queda", JSON.stringify(ver(P + "c").camb));

  console.log("== 4. 'prev' mentiroso: el que escribe declara que vio el valor actual (no hay número de versión)");
  r = await L.raw(A.cookie, [L.op(P + "b2", { items: [] }, "update", { prev: { items: ver(P + "b2").items } })]);
  console.log("respuesta:", r.status, "(el control depende de lo que declare el celular; sin 'prev' no hay control: ver 1)");

  console.log("== 5. Numeración de órdenes de compra: 30 altas simultáneas desde 2 usuarios");
  r = await Promise.all(Array.from({ length: 30 }, (_, i) => L.raw((i % 2 ? A : B).cookie, [L.op(P + "oc" + i, { t: "oc", prov: "Proveedor Prueba SA", items: [[1, 1]], nro: "OC-0001" })])));
  const nros = L.sql(`select data->>'nro' from docs where id like '${P}oc%' order by 1`).split("\n");
  console.log("respuestas:", cnt(r), "| números distintos:", new Set(nros).size, "de", nros.length, "| rango", nros[0], "…", nros[nros.length - 1]);
  const antes = +L.sql("select last_value from oc_seq");
  r = await L.raw(A.cookie, [L.op(P + "ocX", { t: "oc", prov: "P", items: [] }), L.op("id inválido con espacios", { t: "oc" })]);
  console.log("lote con una OC buena y un registro malo:", r.status, "| contador de OC antes", antes, "después", +L.sql("select last_value from oc_seq"), "(el número se quemó: queda un hueco en la numeración)");

  console.log("== 6. Dos personas cierran la misma semana a la vez");
  r = await Promise.all([ADM1, ADM2].map((u, i) => L.raw(u.cookie, [L.op(P + "cie" + i, { t: "cierre", tipo: "sem", per: "2026-11-30", tot: { "Dr. Prueba A": 100000 + i }, c: {}, n: 0, fecha: "2026-12-14", por: u.nombre, ts: new Date().toISOString() })])));
  console.log("respuestas:", cnt(r), "| cierres vivos de la semana 2026-11-30:", L.sql(`select count(*) from docs where id like '${P}cie%' and data->'anul' is null`));

  console.log("== 7. Candado de escritura: ¿serializa todo? 40 lotes simultáneos de 25 registros");
  const t0 = Date.now();
  r = await Promise.all(Array.from({ length: 40 }, (_, i) => L.raw(C, Array.from({ length: 25 }, (_, j) => L.op(P + "l" + i + "-" + j, { t: "ing", prod: 1, cant: 1, fecha: "2026-12-10" })))));
  console.log("respuestas:", cnt(r), "en", Date.now() - t0, "ms | en la base:", L.sql(`select count(*) from docs where id like '${P}l%'`));
  // ¿El orden de seq coincide con el orden de confirmación? Cada lote debe ocupar un bloque contiguo de seq.
  const filas = L.sql(`select id, seq from docs where id like '${P}l%' order by seq`).split("\n").map(x => x.split("|")[0].split("-")[1]);
  let cambios = 0; for (let i = 1; i < filas.length; i++) if (filas[i] !== filas[i - 1]) cambios++;
  console.log("lotes intercalados en la secuencia:", cambios === 39 ? "NO (40 bloques contiguos: el candado serializa)" : "SÍ (" + cambios + " cambios de lote)");

  console.log("== 8. Sondeo incremental bajo carga: 3 escritores + 1 lector con 'since' (¿se pierde algún cambio?)");
  let fin = false, since = +(await L.req("/api/docs?since=0", { cookie: C })).data.seq; const vistos = new Set(); let polls = 0;
  const lector = (async () => { while (!fin) { const d = (await L.req("/api/docs?since=" + since, { cookie: C })).data; for (const x of d.docs) vistos.add(x.id); since = +d.seq; polls++; } const d = (await L.req("/api/docs?since=" + since, { cookie: C })).data; for (const x of d.docs) vistos.add(x.id); })();
  const escritor = async (n, tam) => { for (let i = 0; i < 150; i++) await L.raw(C, Array.from({ length: tam }, (_, j) => L.op(P + "s" + n + "-" + i + "-" + j, { t: "ing", prod: 1, cant: 1, fecha: "2026-12-10" }))); };
  await Promise.all([escritor(1, 1), escritor(2, 1), escritor(3, 40), escritor(4, 5)]);
  fin = true; await lector;
  const todos = L.sql(`select id from docs where id like '${P}s%'`).split("\n");
  console.log("escritos:", todos.length, "| lecturas:", polls, "| NUNCA vistos por el lector:", todos.filter(x => !vistos.has(x)).length);

  console.log("== 9. Una escritura que NO pasa por la app (psql, arreglo manual, restauración parcial) no toma el candado");
  const { spawn } = require("child_process");
  since = +L.sql("select max(seq) from docs");
  const lenta = spawn("psql", ["postgres://postgres@127.0.0.1:5433/" + L.DB, "-qc", `BEGIN; INSERT INTO docs(col,id,data) VALUES ('mov','${P}LENTA','{"t":"ing","prod":2,"cant":10}'); SELECT pg_sleep(2); COMMIT;`]);
  await L.sleep(500);
  await L.raw(C, [L.op(P + "RAPIDA", { t: "ing", prod: 3, cant: 5 })]);
  let d = (await L.req("/api/docs?since=" + since, { cookie: C })).data; console.log("lectura 1 →", d.docs.map(x => x.id.replace(P, "")), "seq", d.seq); since = +d.seq;
  await new Promise(ok => lenta.on("exit", ok));
  d = (await L.req("/api/docs?since=" + since, { cookie: C })).data; console.log("lectura 2 (ya confirmó la lenta) →", d.docs.map(x => x.id.replace(P, "")), "| en la base:", L.sql(`select string_agg(replace(id,'${P}','')||'='||seq, ' ' order by seq) from docs where id in ('${P}LENTA','${P}RAPIDA')`));
  await L.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
