// Inventario de funcionalidades y cruce con la batería: qué tiene al menos una prueba y qué no.
// No inventa porcentajes: cuenta nombres reales del código y busca cada uno en los archivos de pruebas/.
// Uso: node inventario.js   (necesita Chromium de Playwright; no usa servidor)
"use strict";
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const REPO = process.env.REPO || "/home/user/farmacia-quirofano";
const leer = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === "salida" ? [] : leer(path.join(d, e.name))) : e.name.endsWith(".js") ? [path.join(d, e.name)] : []);
const archivos = leer(path.join(REPO, "pruebas"));
const T = Object.fromEntries(archivos.map(f => [path.relative(path.join(REPO, "pruebas"), f), fs.readFileSync(f, "utf8")]));
const todo = Object.values(T).join("\n");
const donde = re => Object.entries(T).filter(([, s]) => re.test(s)).map(([f]) => f.replace(".test.js", ""));
const esc = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
(async () => {
  const br = await chromium.launch(), pg = await br.newPage();
  await pg.goto("file://" + path.join(REPO, "public", "app.html"));
  await pg.waitForFunction(() => typeof compute === "function");
  const acciones = await pg.evaluate(() => Object.keys(A));
  const funcs = await pg.evaluate(() => Object.getOwnPropertyNames(window).filter(k => { try { return typeof window[k] === "function" && /^function [a-zA-Z_]/.test(Function.prototype.toString.call(window[k])) && !/\[native code\]/.test(Function.prototype.toString.call(window[k])); } catch { return false; } }));
  await br.close();
  const app = fs.readFileSync(path.join(REPO, "public", "app.html"), "utf8"), srv = fs.readFileSync(path.join(REPO, "server.js"), "utf8");
  const out = [];
  // 1) Acciones de la interfaz (A.*): cubierta si alguna prueba toca [data-a=nombre] o llama A.nombre(
  const accC = acciones.map(a => [a, donde(new RegExp("data-a=\"?" + esc(a) + "(?![A-Za-z0-9_])|\\bA\\." + esc(a) + "\\("))]);
  // 2) Funciones de cálculo y pantallas (function nombre): cubierta si alguna prueba la nombra seguida de "("
  const vistas = funcs.filter(f => /^(v|sh)[A-Z]/.test(f)), calc = funcs.filter(f => !/^(v|sh)[A-Z]/.test(f));
  const calcC = calc.map(f => [f, donde(new RegExp("(?<![A-Za-z0-9_.])" + esc(f) + "\\("))]);
  // 3) Endpoints del servidor
  const eps = [...new Set([...srv.matchAll(/p === "(\/[^"]+)"(?: && req\.method === "(\w+)")?/g)].map(m => (m[2] || "*") + " " + m[1]))].concat(["GET /_blob/<id>", "GET /m/_blob/<id>"]);
  const epC = eps.map(e => { const p = e.split(" ")[1].replace("<id>", ""); return [e, donde(new RegExp("[\"'`]" + esc(p) + "(?![a-z])|BASE \\+ \"" + esc(p) + "(?![a-z])"))]; });
  // 4) Tipos de registro (t:"xxx") que la app escribe o lee
  const tipos = [...new Set([...app.matchAll(/\bt:"([a-z0-9]+)"/g)].map(m => m[1]).concat([...app.matchAll(/\.t==="([a-z0-9]+)"/g)].map(m => m[1])))].sort();
  const tipC = tipos.map(t => [t, donde(new RegExp("\\bt: ?\"" + esc(t) + "\"|\\.t === \"" + esc(t) + "\""))]);
  // 5) Reglas de permisos.js: cada tipo protegido, ¿se prueba lectura y/o escritura con ese tipo?
  const PERMS = require(path.join(REPO, "permisos.js")), VAL = require(path.join(REPO, "validar.js"));
  const permT = Object.entries(PERMS.GRUPOS).flatMap(([g, x]) => x.tipos.map(t => [g + "/" + t, Object.entries(T).filter(([f, s]) => /permisos\/|usuarios|mail/.test(f) && new RegExp("\\bt: ?\"" + esc(t) + "\"").test(s)).map(([f]) => f.replace(".test.js", ""))]));
  // 6) Reglas de validar.js: cada tipo con reglas, ¿algún caso de prueba lo ejercita con problemas()/write?
  const valT = Object.keys(VAL.R).map(t => [t, Object.entries(T).filter(([f, s]) => /write\.test|robustez/.test(f) && new RegExp("\\bt: ?\"" + esc(t) + "\"|, ?\"" + esc(t) + "\"\\)").test(s)).map(([f]) => f.replace(".test.js", ""))]);
  const sec = (tit, rows) => { const con = rows.filter(r => r[1].length), sin = rows.filter(r => !r[1].length);
    out.push("\n## " + tit + ": " + rows.length + " · con al menos una prueba: " + con.length + " · sin ninguna: " + sin.length);
    out.push("CON PRUEBA: " + con.map(r => r[0] + " [" + r[1].join(",") + "]").join("; "));
    out.push("SIN PRUEBA: " + sin.map(r => r[0]).join(", ")); };
  sec("Acciones de la interfaz A.*", accC); sec("Funciones de cálculo y de apoyo de app.html (no pantallas)", calcC);
  out.push("\n## Pantallas y hojas (funciones v*/sh*): " + vistas.length + " (no se cruzan por nombre: se abren indirectamente; ver informe)");
  sec("Endpoints del servidor", epC); sec("Tipos de registro", tipC); sec("permisos.js: tipos protegidos con alguna prueba de permisos", permT); sec("validar.js: tipos con reglas ejercitados", valT);
  console.log(out.join("\n"));
})();
