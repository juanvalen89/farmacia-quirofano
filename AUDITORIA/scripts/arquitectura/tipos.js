// ARQ2 · Lista cada tipo de registro t:"..." de app.html: dónde se crea (con los campos del literal) y dónde se lee (solo lectura).
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "../../../public/app.html"), "utf8"), lines = html.split("\n");
const fnAt = i => { for (let k = i; k >= 0; k--) { const m = /^(?:async )?function ([\w$]+)|^  (?:async )?([\w$]+)\(.*?\)\{/.exec(lines[k]); if (m) return (m[1] || "A." + m[2]); } return "?"; };
const tipos = {};
lines.forEach((l, i) => {
  for (const m of l.matchAll(/t:"([a-z0-9]+)"/g)) { const t = m[1]; const o = (tipos[t] = tipos[t] || { crea: [], lee: [] }); let a = m.index; while (a > 0 && l[a] !== "{") a--; let d = 0, b = a; for (; b < l.length; b++) { if (l[b] === "{") d++; else if (l[b] === "}") { d--; if (!d) break; } } const lit = l.slice(a, Math.min(b + 1, a + 600));
    const campos = [...lit.matchAll(/(?:[{,]\s*)([A-Za-z_$][\w$]*)\s*(?=[:,}])/g)].map(x => x[1]).filter((x, j, arr) => arr.indexOf(x) === j);
    o.crea.push({ linea: i + 1, fn: fnAt(i), campos: campos.join(",") }); }
  for (const m of l.matchAll(/\.t(?:===|!==|==)"([a-z0-9]+)"/g)) { const o = (tipos[m[1]] = tipos[m[1]] || { crea: [], lee: [] }); const f = fnAt(i); if (!o.lee.includes(f)) o.lee.push(f); }
  for (const m of l.matchAll(/vivos\("([a-z0-9]+)"\)/g)) { const o = (tipos[m[1]] = tipos[m[1]] || { crea: [], lee: [] }); const f = fnAt(i); if (!o.lee.includes(f)) o.lee.push(f); }
});
for (const t of Object.keys(tipos).sort()) { const o = tipos[t]; console.log("## " + t + "\n  crea: " + o.crea.map(c => c.fn + ":" + c.linea + " {" + c.campos + "}").join("\n        ") + "\n  lee (" + o.lee.length + "): " + o.lee.slice(0, 14).join(", ") + (o.lee.length > 14 ? " …" : "")); }
console.log("\nTOTAL tipos:", Object.keys(tipos).length);
