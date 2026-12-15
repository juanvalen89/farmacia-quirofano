// Pruebas de mutación manuales (auditoría 2, agente de testing).
// Rompe A PROPÓSITO una regla por vez en una COPIA del repo (/tmp/a2_tst_mut) y corre la batería oficial contra esa copia
// (REPO=/tmp/a2_tst_mut pruebas/run.sh). Si la batería sigue en verde, la mutación "sobrevivió": nadie se enteraría de ese error.
// Nunca toca el repo real: solo lee de /tmp/a2_tst_orig (copia intacta) y escribe en /tmp/a2_tst_mut.
// Uso: node mutaciones.js [id ...]   (sin argumentos corre todas). Resultado: /tmp/a2_tst_mut_res.json y una tabla por pantalla.
"use strict";
const fs = require("fs"), path = require("path"), { spawnSync } = require("child_process");
const ORIG = "/tmp/a2_tst_orig", MUT = "/tmp/a2_tst_mut", PRUEBAS = "/home/user/farmacia-quirofano/pruebas";
// [id, archivo, texto original (una sola aparición), reemplazo, regla que se rompe, grupos de la batería donde se la busca primero]
const M = [
  ["S01", "permisos.js", `if (!yo || !yo.nombre) return null;            // clave común`, `return null;            // clave común`, "Filtro de lectura por perfil apagado: todos reciben caja, sueldos y cuentas", "permisos"],
  ["S02", "permisos.js", `tipos: ["egr", "ingr", "transf", "arqueo", "sueliq"]`, `tipos: ["egr", "sueliq"]`, "Filtro de lectura parcial: las circulantes reciben ingresos de caja, transferencias y arqueos", "permisos"],
  ["S03", "permisos.js", `tipos: ["mcargo", "mcobro", "mhist", "mficha", "mmail", "cierre"]`, `tipos: ["mcobro"]`, "Filtro de lectura parcial: las circulantes reciben cargos, historial, fichas y cierres de médicos", "permisos"],
  ["S04", "permisos.js", `if (!g || can(yo.rol, ...GRUPOS[g].escribir)) return "";`, `return "";`, "Permiso de escritura por grupo apagado (una circulante carga pagos y cambia precios)", "permisos"],
  ["S05", "permisos.js", `if (por === yo.nombre) return "";`, `return "";`, "Cualquiera anula registros de otra persona", "permisos"],
  ["S06", "permisos.js", `precios: { tipos: ["modpr", "ivapl", "fuspr", "saltomg"]`, `precios: { tipos: ["modpr"]`, "IVA de plástica, precio de fusión y margen de salto los cambia cualquiera", "permisos"],
  ["S07", "server.js", `throw Object.assign(new Error("Otra persona cambió este registro antes (" + k + "). Revisalo y cargalo de nuevo."), { code: 409 });`, `continue;`, "Sin 409 de 'prev': la última escritura pisa en silencio", "concurrencia"],
  ["S08", "server.js", `tries.set(ip, t); return t.length >= max;`, `tries.set(ip, t); return false;`, "Freno de intentos de clave apagado", "api"],
  ["S09", "server.js", `throw Object.assign(new Error("Ese registro ya existe: se corrige con un cambio, no reemplazándolo."), { code: 409 });`, ``, "Un 'set' reemplaza entero un registro existente", "permisos"],
  ["S10", "server.js", `throw Object.assign(new Error("El registro ya está anulado."), { code: 409 }); }`, `}`, "Una anulación se puede quitar o cambiar", "permisos"],
  ["S11", "server.js", `if (yo.nombre && o.op === "set" && typeof o.data.por === "string" && o.data.por !== "Automático") o.data.por = yo.nombre;`, ``, "La firma 'por' se puede falsificar", "api permisos"],
  ["S12", "server.js", `data->>'t' IN ('mcargo','mcobro','mficha','mhist') AND data->>'med' = ANY($2))`, `data->>'t' IN ('mcargo','mcobro','mficha','mhist') AND $2::text[] IS NOT NULL)`, "Portal del médico: un médico recibe cargos, pagos y fichas de TODOS los médicos", "api"],
  ["S13", "server.js", `return "OC-" + String(r.rows[0].n).padStart(4, "0");`, `return "OC-0001";`, "Número de orden de compra repetido", "concurrencia"],
  ["S14", "server.js", `if (!dirOk(req)) return send(res, 403, { error: "La copia completa necesita la clave de Dirección." });`, ``, "Backup completo sin clave de Dirección", "api"],
  ["S15", "server.js", `    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }\n    finally { client.release(); }\n    return send(res, 200, { done });\n  }\n\n  // Registro que el servidor rechazó`, `    } catch (e) { await client.query("COMMIT").catch(() => {}); throw e; }\n    finally { client.release(); }\n    return send(res, 200, { done });\n  }\n\n  // Registro que el servidor rechazó`, "Lote no atómico: si una operación falla, las anteriores quedan guardadas", "api"],
  ["S16", "validar.js", `ing: [["prod", num, "producto"], ["cant", v => num(v) && v > 0, "cantidad mayor que 0"]]`, `ing: [["prod", num, "producto"], ["cant", v => true, "cantidad mayor que 0"]]`, "Validación: un ingreso de mercadería con cantidad negativa o de texto pasa sin aviso", "api"],
  ["S17", "validar.js", `pago: [["monto", v => num(v) && v > 0, "monto mayor que 0"], ["fecha", fecha, "fecha"]]`, `pago: []`, "Validación: un pago a proveedor sin monto o sin fecha pasa sin aviso", "api"],
  ["S18", "server.js", `if (yo.rol === "dirv" && ops.length) return send(res, 403, { error: "Tu usuario es de solo lectura." });`, ``, "El perfil 'solo ver' puede grabar", "api"],
  ["S19", "server.js", `if (yo.nombre && !PERMS.can(yo.rol, "fact", "admin")) return send(res, 403, { error: "permiso" });`, ``, "Cualquiera manda mails de liquidación", "api"],
  ["S20", "server.js", `if (ya.rows.length) return send(res, 409, { error: "Esta factura ya se mandó a Xubio el "`, `if (false) return send(res, 409, { error: "Esta factura ya se mandó a Xubio el "`, "La misma factura se puede mandar dos veces a Xubio", "api"],
  ["S21", "server.js", `if (o.data.t === "malias" && !dirOk(req)) return send(res, 403, { error: "Unir médicos necesita la clave de Dirección." });`, ``, "Unir cuentas de médicos sin clave de Dirección", "api"],
  ["S22", "server.js", `WHERE s.id = $1 AND s.vence > now() AND u.activo`, `WHERE s.id = $1 AND u.activo`, "Una sesión personal vencida sigue valiendo", "api"],
  ["S23", "server.js", `if (r.n + 1 > lim.n || Number(r.b) + bytes > lim.mb * 1e6) return`, `if (false) return`, "Cuota diaria de archivos apagada", "api"],
  ["S24", "server.js", `if (r.rows[0].data.por === med) return send(res, 409, { error: "mail-sin-aprobar", to });`, ``, "Liquidación enviada a un mail que cargó el médico sin aprobación", "api"],
  ["A01", "public/app.html", `m.estado==="cerrada"?(e[id]||0)-(d[id]||0):(e[id]||0)`, `(e[id]||0)`, "Stock al cerrar la cirugía: la devolución no vuelve al stock", "unit e2e"],
  ["A02", "public/app.html", `else if(/^-?\\d{1,3}(\\.\\d{3})+$/.test(s)) s=s.replace(/\\./g,"");`, ``, "pm(): '85.430' se lee 85,43 en vez de 85.430", "unit"],
  ["A03", "public/app.html", `const u=Math.min(sal,c); out[f.id]=u; c-=u`, `const u=Math.min(sal,c); out[f.id]=u`, "Nota de crédito: se descuenta entera de cada factura (no se agota)", "unit e2e"],
  ["A04", "public/app.html", `const v=r2((cur[m]||0)-((ci.tot||{})[m]||0)-(abs[m]||0))`, `const v=r2((cur[m]||0)-((ci.tot||{})[m]||0))`, "Cierre de semana: un ajuste ya cobrado se vuelve a cobrar en cada cierre siguiente", "unit e2e"],
  ["A05", "public/app.html", `function pFact(m,i){ return m.rec? i.pr*(1+m.rec) : i.pr }`, `function pFact(m,i){ return i.pr }`, "Insumos fuera del módulo se facturan al costo, sin el 26 %", "unit e2e"],
  ["A06", "public/app.html", `ext=Math.ceil((dur-mo.min)/60)*T_EXC`, `ext=Math.floor((dur-mo.min)/60)*T_EXC`, "Tiempo excedido: no se cobra la fracción de hora", "unit"],
  ["A07", "public/app.html", `function ctaLineas(med){ const l=[];\n  for(const m of S.mov){ if(m.anul)continue;`, `function ctaLineas(med){ const l=[];\n  for(const m of S.mov){`, "Cuenta del médico: un pago anulado sigue descontando", "unit e2e"],
  ["A08", "public/app.html", `if(f<=(fecha||"9999"))c=v; else break`, `c=v`, "Costo con historia: una cirugía vieja toma el costo de hoy", "unit"],
  ["A09", "public/app.html", `...(fc>today()?{pend:1}:{})`, ``, "Cheque a futuro cuenta en el banco el mismo día que se carga", "unit e2e"],
  ["A10", "public/app.html", `o[id]=Math.max(0,(e[id]||0)-(m.estado==="cerrada"?(d[id]||0):0)-(u[id]||0))`, `o[id]=Math.max(0,(e[id]||0)-(u[id]||0))`, "Canasto compartido cerrado: la devolución no vuelve al stock", "unit"],
  ["A11", "public/app.html", `function vencen(dias){\n  const lim=new Date(Date.now()+dias*864e5)`, `function vencen(dias){\n  const lim=new Date(Date.now()-3650*864e5)`, "Aviso de lotes por vencer: nunca avisa", "unit e2e"],
  ["A12", "public/app.html", `function vencidos(){ const hoy=today(), out=[];`, `function vencidos(){ return []; const hoy=today(), out=[];`, "Deudas vencidas de médicos: la lista sale siempre vacía", "unit e2e"],
  ["A13", "public/app.html", `const v=c==="USD"?(m.usd||0):(m.monto||0); if(!v)continue;`, `const v=(m.monto||0); if(!v)continue;`, "Caja en dólares: suma los pesos como si fueran dólares", "unit e2e"],
  ["A14", "public/app.html", `out.push({m,f,c:m.de,v:-m.monto}); out.push({m,f,c:m.a,v:m.montoA>0?m.montoA:m.monto}); continue`, `out.push({m,f,c:m.a,v:m.montoA>0?m.montoA:m.monto}); continue`, "Transferencia entre cuentas: entra en destino pero no sale del origen (plata duplicada)", "unit e2e"],
];
const only = process.argv.slice(2);
const res = fs.existsSync("/tmp/a2_tst_mut_res.json") ? JSON.parse(fs.readFileSync("/tmp/a2_tst_mut_res.json", "utf8")) : {};
function restaurar() { for (const f of ["server.js", "permisos.js", "validar.js", "public/app.html", "public/shim.js"]) fs.copyFileSync(path.join(ORIG, f), path.join(MUT, f)); }
function correr(grupo) {
  const r = spawnSync("timeout", ["560", "./run.sh", ...(grupo === "all" ? [] : [grupo])], { cwd: PRUEBAS, env: { ...process.env, REPO: MUT }, encoding: "utf8", maxBuffer: 5e7 });
  const out = (r.stdout || "") + (r.stderr || "");
  const n = k => +((out.match(new RegExp("ℹ " + k + " (\\d+)")) || [])[1] || 0);
  const cuerpo = out.split("✖ failing tests:")[0];
  const fallas = [...new Set((cuerpo.match(/^\s*✖ .*$/gm) || []).filter(l => !/# (HALLAZGO|Con la clave del equipo)/.test(l)).map(l => l.trim().replace(/ \(\d+(\.\d+)?ms\).*$/, "").slice(2)))];
  return { rc: r.status, tests: n("tests"), fail: n("fail"), fallas };
}
for (const [id, file, a, b, regla, grupos] of M) {
  if (only.length && !only.includes(id)) continue;
  restaurar();
  const p = path.join(MUT, file), src = fs.readFileSync(p, "utf8"), veces = src.split(a).length - 1;
  if (veces !== 1) { res[id] = { regla, error: "el texto a mutar aparece " + veces + " veces" }; console.log(id, "NO APLICADA:", res[id].error); continue; }
  fs.writeFileSync(p, src.replace(a, () => b));
  let det = null, total = { fail: 0, fallas: [] }, corridos = [];
  for (const g of grupos.split(" ")) { const r = correr(g); corridos.push(g + ":" + r.tests + "t/" + r.fail + "f"); if (r.fail > 0 || r.tests === 0) { det = g; total = r; break; } }
  if (!det) { const r = correr("all"); corridos.push("all:" + r.tests + "t/" + r.fail + "f"); if (r.fail > 0 || r.tests === 0) { det = "all"; total = r; } }
  res[id] = { regla, archivo: file, detectada: !!det, grupo: det, corridos, fallas: total.fallas.slice(0, 6) };
  console.log(id, det ? "DETECTADA (" + det + ", " + total.fail + " fallas)" : "SOBREVIVIÓ", "·", regla, "·", corridos.join(" "), det ? "\n     ↳ " + total.fallas.slice(0, 3).join("\n     ↳ ") : "");
  fs.writeFileSync("/tmp/a2_tst_mut_res.json", JSON.stringify(res, null, 1));
}
restaurar();
