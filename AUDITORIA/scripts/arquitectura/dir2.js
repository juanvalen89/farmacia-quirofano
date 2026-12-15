// ARQ2 · (a) Un segundo usuario con perfil "dir" (Acceso total) que no se llama "Juan": ¿qué le muestra la pantalla y qué le deja el servidor?
//        (b) ¿El servidor revisa lo que guarda un cierre de liquidación (t:"cierre")?  Solo 127.0.0.1:4103, datos sintéticos.
const { chromium } = require("playwright"), h = require("./lib.js");
(async () => {
  const run = Date.now().toString(36), B = process.env.BASE_URL;
  const u = await h.usuario("dir", "Dra. Prueba Directora " + run);
  // (a) servidor: precios de módulos (solo rol dir) y lista de usuarios
  const w = await h.req("/api/write", { method: "POST", cookie: u.cookie, body: { ops: [{ k: "1", op: "set", col: "mov", id: "arq2-modpr-" + run, data: { t: "modpr", esp: "Plástica", mod: "p1", precio: 600000, antes: 598000, motivo: "prueba", por: "x", ts: new Date().toISOString() } }] } });
  console.log("servidor: segundo director escribe precio de módulo →", w.status);
  const b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage();
  const [n, v] = u.cookie.split(";")[0].split("="); await ctx.addCookies([{ name: n, value: v, url: B }]);
  await p.goto(B + "/"); await p.waitForFunction(() => typeof S !== "undefined" && S.synced, null, { timeout: 60000 });
  const o = await p.evaluate(() => { S.view = "mas"; S.sub = null; render(); const t = document.getElementById("main").textContent;
    const vistas = {}; for (const s of ["users", "dir", "modpr", "alias"]) { S.view = "mas"; S.sub = s; render(); vistas[s] = document.getElementById("main").textContent.replace(/\s+/g, " ").slice(0, 70); }
    return { usuario: S.user, rol: rolDe(S.user), permisos: PERM[rolDe(S.user)].length, menuTieneDireccion: /Dirección del quirófano/.test(t), menuTieneUsuarios: /Usuarios y permisos/.test(t), admUsuariosVisible: vUsrAdm() !== "", vistas }; });
  console.log("pantalla del segundo director:", JSON.stringify(o));
  await b.close();
  // (b) cierre con totales sin sentido, como Administración
  const a = await h.usuario("adm", "Prueba Adm Cierre " + run);
  let i = 0; for (const [nom, tot] of [["texto en vez de monto", { "Dr. Prueba A": "mucho" }], ["monto negativo enorme", { "Dr. Prueba A": -999999999 }], ["sin totales", undefined]]) {
    const r = await h.req("/api/write", { method: "POST", cookie: a.cookie, body: { ops: [{ k: "1", op: "set", col: "mov", id: "arq2-cierre-" + run + "-" + (i++), data: { t: "cierre", tipo: "sem", per: "2026-11-30", tot, c: {}, n: 3, fecha: "2026-12-14", por: "x", ts: new Date().toISOString() } }] } });
    console.log("servidor: cierre con " + nom + " →", r.status, JSON.stringify(r.data));
  }
  const av = await h.db().query("SELECT count(*)::int n FROM doc_history WHERE col='validacion' AND id LIKE $1", ["arq2-cierre-" + run + "%"]);
  console.log("avisos de validación que dejó el servidor por esos cierres:", av.rows[0].n);
  await h.closeDb();
})().catch(e => { console.error("FALLO", e); process.exit(1); });
