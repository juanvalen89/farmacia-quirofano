// Convierte la cobertura cruda de V8 (NODE_V8_COVERAGE) en números por archivo del servidor.
// Uso: node cobertura-servidor.js /tmp/a2_tst_cov [--lineas]
// Cómo se generó: servidor local levantado con NODE_V8_COVERAGE y la batería oficial corrida contra él (ver informe, sección 3).
"use strict";
const fs = require("fs"), path = require("path");
const dir = process.argv[2], ver = process.argv.includes("--lineas");
const ARCH = ["server.js", "permisos.js", "validar.js", "xubio.js", "treelan.js"];
const acc = {};
for (const f of fs.readdirSync(dir)) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const s of j.result) {
    const n = ARCH.find(a => s.url.endsWith("/farmacia-quirofano/" + a)); if (!n) continue;
    const src = fs.readFileSync(s.url.replace("file://", ""), "utf8");
    const cnt = acc[n] ? acc[n].cnt : new Int32Array(src.length).fill(-1);
    const fn = acc[n] ? acc[n].fn : {};
    const tmp = new Int32Array(src.length).fill(-1);
    // Los rangos vienen de afuera hacia adentro: el más interno manda.
    for (const f2 of s.functions) { for (const r of f2.ranges) for (let i = r.startOffset; i < r.endOffset && i < src.length; i++) tmp[i] = r.count;
      if (f2.functionName) { const k = f2.functionName + "@" + f2.ranges[0].startOffset; fn[k] = Math.max(fn[k] || 0, f2.ranges[0].count); } }
    for (let i = 0; i < src.length; i++) cnt[i] = Math.max(cnt[i], tmp[i]);
    acc[n] = { src, cnt, fn };
  }
}
let T = { l: 0, lc: 0, c: 0, cc: 0 };
for (const n of ARCH) {
  const a = acc[n]; if (!a) { console.log(n.padEnd(12), "no se cargó"); continue; }
  const lines = a.src.split("\n"); let off = 0, l = 0, lc = 0, c = 0, cc = 0; const sin = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i], code = t.trim() && !/^\s*(\/\/|\/\*|\*)/.test(t);
    if (code) { l++; let any = false, all = true, n1 = 0, n2 = 0;
      for (let k = 0; k < t.length; k++) { if (/\s/.test(t[k])) continue; n1++; if (a.cnt[off + k] > 0) { any = true; n2++; } else all = false; }
      c += n1; cc += n2; if (any) lc++; else sin.push(i + 1); if (ver && any && !all && n2 / n1 < 0.6) sin.push((i + 1) + "(parcial " + Math.round(100 * n2 / n1) + "%)"); }
    off += t.length + 1;
  }
  const fns = Object.values(a.fn);
  console.log(n.padEnd(12), "líneas de código", String(l).padStart(4), "· con algo ejecutado", String(lc).padStart(4), "(" + (100 * lc / l).toFixed(1) + " %)", "· caracteres de código ejecutados", (100 * cc / c).toFixed(1) + " %", "· funciones con nombre ejecutadas", fns.filter(x => x > 0).length + "/" + fns.length);
  if (ver) console.log("   líneas sin ejecutar o muy parciales:", sin.join(","));
  T.l += l; T.lc += lc; T.c += c; T.cc += cc;
}
console.log("TOTAL".padEnd(12), "líneas", T.l, "· con algo ejecutado", T.lc, "(" + (100 * T.lc / T.l).toFixed(1) + " %)", "· caracteres ejecutados", (100 * T.cc / T.c).toFixed(1) + " %");
