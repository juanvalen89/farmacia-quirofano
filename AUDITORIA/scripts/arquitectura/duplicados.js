// ARQ2 · Busca nombres duplicados y código muerto en public/app.html (solo lectura).
// Uso: node duplicados.js [ruta a app.html]   (necesita acorn: NODE_PATH=/opt/node-tools/node_modules)
const fs = require("fs"), path = require("path");
const acorn = require("acorn"), walk = require("acorn-walk");
const file = process.argv[2] || path.join(__dirname, "../../../public/app.html");
const html = fs.readFileSync(file, "utf8");
const lines = html.split("\n");
const ini = lines.findIndex(l => l.trim() === "<script>"), fin = lines.findIndex((l, i) => i > ini && l.trim() === "</script>");
// se conservan los números de línea del archivo original
const js = "\n".repeat(ini + 1) + lines.slice(ini + 1, fin).join("\n");
const ast = acorn.parse(js, { ecmaVersion: "latest", locations: true });
const out = { archivo: file, bytes: html.length, lineasJS: fin - ini - 1 };
const L = n => n.loc.start.line;
// 1) declaraciones de nivel superior
const top = {};
const add = (name, kind, node) => (top[name] = top[name] || []).push({ kind, line: L(node) });
for (const n of ast.body) {
  if (n.type === "FunctionDeclaration") add(n.id.name, "function", n);
  if (n.type === "VariableDeclaration") for (const d of n.declarations) { if (d.id.type === "Identifier") add(d.id.name, n.kind, d); else walk.simple(d.id, { Identifier(x) { add(x.name, n.kind, d); } }); }
}
out.topFunciones = Object.values(top).filter(v => v[0].kind === "function").length;
out.topVariables = Object.values(top).filter(v => v[0].kind !== "function").length;
out.duplicadosTop = Object.entries(top).filter(([, v]) => v.length > 1).map(([k, v]) => ({ nombre: k, donde: v }));
// 2) todas las funciones con nombre (cualquier nivel): mismo nombre declarado más de una vez
const allF = {};
walk.full(ast, n => { if (n.type === "FunctionDeclaration" && n.id) (allF[n.id.name] = allF[n.id.name] || []).push(L(n)); });
out.funcionesTotales = Object.values(allF).reduce((a, v) => a + v.length, 0);
out.funcionesMismoNombreCualquierNivel = Object.entries(allF).filter(([, v]) => v.length > 1).map(([k, v]) => ({ nombre: k, lineas: v, tapaGlobal: !!top[k] }));
// 3) variables locales que tapan una función o constante global (sombra)
const sombras = [];
walk.ancestor(ast, {
  VariableDeclarator(n, anc) { if (anc.length > 3 && n.id.type === "Identifier" && top[n.id.name] && top[n.id.name][0].kind === "function") sombras.push({ nombre: n.id.name, linea: L(n) }); },
  Function(n, anc) { for (const p of n.params) walk.simple(p, { Identifier(x) { if (top[x.name] && top[x.name][0].kind === "function" && anc.length > 1) sombras.push({ nombre: x.name, linea: L(n), param: true }); } }); },
});
out.sombrasDeFuncionesGlobales = sombras;
// 4) claves repetidas dentro de un mismo objeto literal
const dupKeys = [];
const keyName = p => p.key && !p.computed ? (p.key.name !== undefined ? p.key.name : String(p.key.value)) : null;
walk.ancestor(ast, { ObjectExpression(n, anc) {
  const seen = {};
  for (const p of n.properties) { const k = keyName(p); if (k == null) continue; (seen[k] = seen[k] || []).push(L(p)); }
  const d = Object.entries(seen).filter(([, v]) => v.length > 1);
  if (d.length) { const par = anc[anc.length - 2]; dupKeys.push({ objeto: par && par.type === "VariableDeclarator" && par.id.name || "(anónimo)", linea: L(n), claves: d.map(([k, v]) => ({ clave: k, lineas: v })) }); }
} });
out.clavesRepetidasEnObjetos = dupKeys;
// 5) objetos globales con nombre: tamaño y asignaciones posteriores que pisan una clave (X.k = ...)
const objs = {};
for (const n of ast.body) if (n.type === "VariableDeclaration") for (const d of n.declarations) if (d.init && d.init.type === "ObjectExpression" && d.id.type === "Identifier") objs[d.id.name] = { linea: L(d), claves: d.init.properties.map(keyName).filter(x => x != null) };
// Object.assign(X,{...}) agrega claves a un objeto global: se juntan y se buscan claves repetidas entre bloques
const bloques = {};
for (const k in objs) bloques[k] = objs[k].claves.map(c => ({ c, l: objs[k].linea }));
walk.simple(ast, { CallExpression(n) { const c = n.callee; if (c.type === "MemberExpression" && c.object.name === "Object" && c.property.name === "assign" && n.arguments[0] && n.arguments[0].type === "Identifier" && objs[n.arguments[0].name]) for (const a of n.arguments.slice(1)) if (a.type === "ObjectExpression") for (const p of a.properties) { const k = keyName(p); if (k != null) { bloques[n.arguments[0].name].push({ c: k, l: L(p) }); } } } });
out.clavesRepetidasEntreBloques = [];
for (const k in bloques) { const m = {}; for (const x of bloques[k]) (m[x.c] = m[x.c] || []).push(x.l); for (const c in m) if (m[c].length > 1) out.clavesRepetidasEntreBloques.push({ objeto: k, clave: c, lineas: m[c] }); objs[k].claves = [...new Set(bloques[k].map(x => x.c))]; }
const pisadas = [];
walk.simple(ast, { AssignmentExpression(n) { const l = n.left; if (l.type === "MemberExpression" && l.object.type === "Identifier" && objs[l.object.name] && !l.computed && ["A", "NEED", "TIPOS", "PERM", "SHEETS", "VIEWS", "V"].includes(l.object.name)) pisadas.push({ obj: l.object.name, clave: l.property.name, linea: L(n), yaExistia: objs[l.object.name].claves.includes(l.property.name) }); } });
out.objetosGlobales = Object.fromEntries(Object.entries(objs).filter(([, v]) => v.claves.length >= 5).map(([k, v]) => [k, { linea: v.linea, claves: v.claves.length }]));
out.asignacionesPosterioresAObjetos = pisadas;
// 6) acciones A.* contra data-a="..." del HTML generado
const A = objs.A ? objs.A.claves : [];
const usados = new Set(); let dinamicos = 0;
for (const m of html.matchAll(/data-a=\\?["']?([A-Za-z0-9_$\{\}\.\?:'"\[\] ]+?)["'\s>\\]/g)) { if (/[${]/.test(m[1])) dinamicos++; else usados.add(m[1]); }
const refA = new Set(); walk.simple(ast, { MemberExpression(n) { if (n.object.type === "Identifier" && n.object.name === "A" && !n.computed) refA.add(n.property.name); } });
const enTexto = k => new RegExp("[\"'`:?]" + k + "[\"'`]").test(js);
out.acciones = { definidas: A.length, dataA_distintos: usados.size, dataA_dinamicos: dinamicos,
  sinUsoAparente: A.filter(k => !usados.has(k) && !refA.has(k) && !enTexto(k)),
  dataA_sinAccion: [...usados].filter(k => !A.includes(k)) };
// 7) funciones globales sin ninguna referencia (código muerto probable)
const refs = {}; walk.full(ast, n => { if (n.type === "Identifier") refs[n.name] = (refs[n.name] || 0) + 1; });
out.funcionesGlobalesSinReferencias = Object.entries(top).filter(([k, v]) => v[0].kind === "function" && (refs[k] || 0) <= 1 && !new RegExp("[\"'`(=]" + k + "\\(").test(js.replace(new RegExp("function " + k + "\\(", "g"), ""))).map(([k, v]) => k + ":" + v[0].line);
out.constantesGlobalesSinReferencias = Object.entries(top).filter(([k, v]) => v[0].kind !== "function" && (refs[k] || 0) <= 1).map(([k, v]) => k + ":" + v[0].line);
// 8) vistas, hojas, métricas
out.vistas = Object.keys(top).filter(k => /^v[A-Z]/.test(k) && top[k][0].kind === "function");
out.hojas = Object.keys(top).filter(k => /^sh[A-Z]/.test(k) && top[k][0].kind === "function");
let cVacios = 0, tries = 0; walk.simple(ast, { TryStatement(n) { tries++; if (n.handler && n.handler.body.body.length === 0) cVacios++; } });
out.try = tries; out.catchVacios = cVacios;
const cnt = re => (js.match(re) || []).length;
out.metricas = { "S.mov.filter(": cnt(/S\.mov\.filter\(/g), "S.mov.find|some(": cnt(/S\.mov\.(find|some)\(/g), "for..of S.mov": cnt(/of S\.mov\)/g), "[...S.mov]": cnt(/\[\.\.\.S\.mov\]/g), ".sort(": cnt(/\.sort\(/g), "render()": cnt(/\brender\(\)/g), "style=\"": cnt(/style=\\?"/g), "Math.round": cnt(/Math\.round/g), "innerHTML": cnt(/innerHTML/g), "catch(()=>": cnt(/catch\(\(\)=>/g) };
const decl = [...js.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/g)].map(m => m[1]);
out.declaraciones = { total: decl.length, de1a3letras: decl.filter(x => x.length <= 3).length };
console.log(JSON.stringify(out, null, 1));
