// N04 · Lectura por tandas: con más de 5.000 registros nuevos, un celular (con perfil filtrado) los recibe TODOS en varias
// tandas, sin saltearse ninguno y sin recibir los que su perfil no puede ver. La batería oficial nunca pasa de una tanda.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { req, uid, usuario, closeDb } = require("./_h");
let CIRC, DIR;
before(async () => { [CIRC, DIR] = await Promise.all(["circ", "dir"].map(r => usuario(r))); });
after(closeDb);

test("N04: 5.600 registros (1 de cada 8 es de caja): la circulante recibe en tandas exactamente los 4.900 que puede ver", async () => {
  const marca = uid("n4"), N = 5600; let visibles = 0;
  const seq0 = +(await req("/api/docs?since=0", { cookie: DIR.cookie })).data.seq || 0;
  let desde = seq0; { let r; do { r = (await req("/api/docs?since=" + desde, { cookie: DIR.cookie })).data; desde = +r.seq; } while (r.more); }
  for (let i = 0; i < N; i += 400) {
    const ops = [];
    for (let j = i; j < Math.min(N, i + 400); j++) { const caja = j % 8 === 0; if (!caja) visibles++;
      ops.push({ k: "k" + j, op: "set", col: "mov", id: marca + "-" + j, data: caja ? { t: "egr", fecha: "2026-12-10", monto: 1, concepto: "Prueba", marca, anul: { motivo: "prueba" } } : { t: "nota", n: j, marca, anul: { motivo: "prueba" } } }); }
    assert.equal((await req("/api/write", { method: "POST", cookie: DIR.cookie, body: { ops } })).status, 200);
  }
  const vistos = new Set(); let tandas = 0, since = desde, caja = 0, r;
  do { r = (await req("/api/docs?since=" + since, { cookie: CIRC.cookie })).data; tandas++;
    for (const d of r.docs) if (d.data.marca === marca) { vistos.add(d.id); if (d.data.t === "egr") caja++; }
    assert.ok(+r.seq > since || !r.more, "la secuencia no avanza: el celular quedaría pidiendo lo mismo para siempre"); since = +r.seq;
  } while (r.more && tandas < 20);
  console.log("# tandas:", tandas, "| recibidos:", vistos.size, "de", visibles, "visibles | de caja recibidos:", caja);
  assert.ok(tandas >= 2, "tenía que hacer falta más de una tanda");
  assert.equal(caja, 0, "recibió registros de caja");
  assert.equal(vistos.size, visibles, "faltan registros");
});
