// SEC2: sesiones personales, contraseñas, freno de intentos, bloqueo de cuentas, cabeceras.
// Requiere 02_roles.js (clave común apagada, /tmp/a2sec_users.json).
"use strict";
const fs = require("fs");
const { req, entrar, q, out, end, ck, ip } = require("./lib");
(async () => {
  const { U, fqd } = JSON.parse(fs.readFileSync("/tmp/a2sec_users.json"));
  const D = U.dir.cookie + "; " + fqd;
  const nuevo = async (nombre, rol) => { await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "crear", nombre, rol } }); return (await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "clave", nombre } })).data.clave; };
  // 1) Cookie de sesión
  const clave = await nuevo("Sesion Prueba", "circ");
  let r = await entrar("Sesion Prueba", clave);
  out("1) Set-Cookie al entrar:", r.setCookie.map(x => x.replace(/fqu=[^;]+/, "fqu=<token " + r.cookie.length + " car.>")).join(" | "));
  out("   en la base se guarda:", (await q("SELECT length(id) largo_hash, vence - now() AS dura, ip FROM sesiones WHERE nombre='Sesion Prueba'"))[0], "(huella sha256, no el token)");
  out("   clave guardada como:", (await q("SELECT substring(clave_hash,1,3) pref, length(clave_hash) largo FROM usuarios WHERE nombre='Sesion Prueba'"))[0], "formato de clave:", clave.replace(/[A-Z0-9]/g, "X"));
  // 2) Fijación: mando una cookie fqu elegida por mí al entrar
  const fija = "fqu=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  r = await req("/login", { method: "POST", cookie: fija, body: new URLSearchParams({ usuario: "Sesion Prueba", clave }) });
  out("2) fijación de sesión: el servidor emite token nuevo =", ck(r.setCookie, "fqu") !== fija, "; la cookie fijada sirve ->", (await req("/api/docs?since=0", { cookie: fija })).status);
  const S1 = ck(r.setCookie, "fqu");
  // 3) Salir revoca en el servidor
  r = await req("/salir", { cookie: S1 }); out("3) /salir ->", r.status, "; la cookie copiada después ->", (await req("/api/docs?since=0", { cookie: S1 })).status);
  // 4) Nueva clave corta sesiones; la clave vieja deja de servir; la clave no se puede volver a leer
  const S2 = (await entrar("Sesion Prueba", clave)).cookie;
  const clave2 = (await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "clave", nombre: "Sesion Prueba" } })).data.clave;
  out("4) clave nueva: sesión anterior ->", (await req("/api/docs?since=0", { cookie: S2 })).status, "; entrar con la clave vieja ->", (await entrar("Sesion Prueba", clave)).status, "; con la nueva ->", (await entrar("Sesion Prueba", clave2)).status);
  r = await req("/api/dir/usuarios", { cookie: D }); out("   /api/dir/usuarios devuelve campos:", Object.keys(r.data.usuarios[0]).join(","), "(sin clave ni huella)");
  // 5) Desactivar corta
  const S3 = (await entrar("Sesion Prueba", clave2)).cookie;
  await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "desactivar", nombre: "Sesion Prueba" } });
  out("5) desactivar: sesión ->", (await req("/api/docs?since=0", { cookie: S3 })).status, "; entrar ->", (await entrar("Sesion Prueba", clave2)).status);
  // 6) El usuario no puede cambiarse el rol ni crear usuarios
  r = await req("/api/dir/usuario", { method: "POST", cookie: U.circ.cookie, body: { accion: "crear", nombre: "Otro", rol: "dir" } }); out("6) circ crea usuario sin clave de Dirección ->", r.status);
  r = await req("/api/dir/usuario", { method: "POST", cookie: U.jefa.cookie + "; " + fqd, body: { accion: "clave", nombre: "Prueba dir" } }); out("   jefa con cookie de Dirección pide clave nueva de 'Prueba dir' ->", r.status);
  r = await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "crear", nombre: "X<script>", rol: "dir" } }); out("   nombre con <script> ->", r.status, r.data);
  r = await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "crear", nombre: "Rol Raro", rol: "admin" } }); out("   rol inexistente ->", r.status, r.data);
  r = await req("/api/dir/usuario", { method: "POST", cookie: D, body: { accion: "crear", nombre: "prueba DIR", rol: "circ2" } }); out("   crear 'prueba DIR' (mismo nombre que 'Prueba dir' con otras mayúsculas) ->", r.status, r.data);
  // 7) La cookie de Dirección (fqd) no está atada a nadie: dura 180 días y no se revoca
  const exp = +decodeURIComponent(fqd.split("=")[1]).split(".")[0]; out("7) cookie de Dirección fqd: dura", ((exp - Date.now()) / 864e5).toFixed(0), "días; es válida con cualquier usuario (ver 02, F y G)");
  r = await req("/api/dir/salir", { method: "POST", cookie: D }); out("   /api/dir/salir ->", r.status, "; la misma cookie fqd después ->", (await req("/api/dir/medicos", { cookie: D })).status);
  // 8) Freno de intentos por IP (TRUST_PROXY=1: toma el ÚLTIMO valor de X-Forwarded-For)
  const una = ip(); const cod = [];
  for (let i = 0; i < 12; i++) cod.push((await entrar("Prueba circ", "MALA" + i, una)).status);
  out("8) 12 intentos misma IP ->", cod.join(" "));
  const cod2 = []; for (let i = 0; i < 12; i++) cod2.push((await entrar("Nadie " + i, "MALA", "1.1.1.1, " + una)).status);
  out("   primer valor de XFF inventado, último igual ->", cod2.join(" "));
  // 9) Bloqueo de un usuario por terceros: 20 fallos con su nombre desde IPs distintas
  const cod3 = []; for (let i = 0; i < 21; i++) cod3.push((await entrar("prueba ADM", "MALA", ip())).status);
  r = await entrar(U.adm.nombre, U.adm.clave, ip());
  out("9) 21 fallos contra 'prueba ADM' desde 21 IP distintas ->", cod3.slice(-3).join(" "), "; la dueña con su clave CORRECTA desde otra IP ->", r.status, /Demasiados intentos con ese usuario/.test(r.text) ? "(bloqueada 15 minutos)" : "");
  // 10) Enumeración por tiempo: usuario que existe (scrypt) vs que no existe
  const t = async u => { const a = process.hrtime.bigint(); for (let i = 0; i < 8; i++) await entrar(u, "MALA", ip()); return Number(process.hrtime.bigint() - a) / 8e6; };
  out("10) tiempo medio de respuesta con clave mala (ms): usuario existente 'Prueba jefa' =", (await t("Prueba jefa")).toFixed(1), "; inexistente =", (await t("No Existe Nadie")).toFixed(1));
  // 11) Cabeceras
  const hs = ["content-security-policy", "x-frame-options", "x-content-type-options", "strict-transport-security", "referrer-policy", "permissions-policy", "cache-control"];
  const show = async (n, p, cookie) => { const x = await req(p, { cookie }); out("   " + n.padEnd(16), x.status, hs.map(h => x.headers.get(h) ? h + ": " + x.headers.get(h) : "").filter(Boolean).join(" | ")); };
  out("11) Cabeceras de seguridad:");
  await show("/ (app)", "/", U.dir.cookie); await show("/login", "/login"); await show("/medico", "/medico"); await show("/api/docs", "/api/docs?since=999999", U.dir.cookie); await show("/shim.js", "/shim.js", U.dir.cookie); await show("/sw.js", "/sw.js"); await show("/healthz", "/healthz");
  r = await req("/healthz"); out("   /healthz cuerpo:", r.data);
  // 12) Login: el nombre de usuario se devuelve en la página
  for (const u of ['"><script>alert(1)</script>', "$`", "$'"]) { r = await req("/login", { method: "POST", body: new URLSearchParams({ usuario: u, clave: "x" }) }); const m = /name="usuario" value="([^]{0,80})/.exec(r.text); out("12) usuario=" + u + " -> " + r.status + ", largo de la página " + r.text.length + ", value=" + JSON.stringify(m && m[1].slice(0, 70))); }
  // 13) CSRF: el servidor no mira Origin ni Content-Type
  r = await req("/api/write", { method: "POST", cookie: U.circ.cookie, headers: { "Content-Type": "text/plain", Origin: "https://sitio-ajeno.example" }, body: Buffer.from(JSON.stringify({ ops: [{ k: "c", op: "set", col: "mov", id: "csrf-1", data: { t: "ped", prod: 1, cant: 1 } }] })) });
  out("13) POST /api/write con Origin ajeno y Content-Type text/plain ->", r.status, r.data, "(solo lo frena SameSite=Lax del navegador)");
  await end();
})().catch(e => { console.error(e); process.exit(1); });
