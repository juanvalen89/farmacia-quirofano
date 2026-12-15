// Ayudas de la retoma (agente qa, segunda auditoría). Reusa lib.js. Solo 127.0.0.1 y datos sintéticos.
const L = require('./lib'); const fs = require('fs');
const xff = () => ({ 'X-Forwarded-For': '10.9.' + (1 + Math.random() * 250 | 0) + '.' + (1 + Math.random() * 250 | 0) });
const PCV = { width: 1280, height: 900 };
// común: entra con la clave del equipo y elige el usuario de la lista. personal: usuario y clave propios.
const com = (n, pc = true, ctx = {}) => L.open(n, { vp: pc ? PCV : undefined, ctx: { extraHTTPHeaders: xff(), ...ctx } });
const per = (n, pc = true, ctx = {}) => L.open({ usuario: n, clave: JSON.parse(fs.readFileSync('/tmp/audit2/qa/claves.json'))[n] }, { vp: pc ? PCV : undefined, ctx: { extraHTTPHeaders: xff(), ...ctx } });
const T = async p => (await L.toast(p)) || '(sin aviso)';
const flat = (s, a = 0, b = 600) => String(s).replace(/\n+/g, ' | ').slice(a, b);
// cirugía cargada "sin entrega previa" por pantalla
async function cxDir(p, o) {
  await p.evaluate(() => { S.cx = nuevoCx(); saveCx(); }); await L.go(p, 'cx'); await L.a(p, 'cxdir');
  if (o.fecha !== undefined) await L.fill(p, '#cx-fecha', o.fecha);
  if (o.esp) { await p.selectOption('#cx-esp', o.esp); await p.waitForTimeout(150); }
  if (o.mod) { await p.selectOption('#cx-mod', o.mod); await p.waitForTimeout(100); }
  await L.fill(p, '#cx-cir', o.cir); await L.fill(p, '#cx-proc', o.proc || 'Catarata'); await L.fill(p, '#cx-pac', o.pac || '');
  for (const [id, n] of (o.prods || [[68, 1]])) { await p.evaluate(([i, n]) => { cxAdd(i, n); render(); }, [id, n]); }
  await p.waitForTimeout(150);
  const n0 = L.count('cx'); let t = '';
  for (let i = 0; i < (o.toques || 1); i++) { await L.a(p, 'cxsave', ':not([data-rep])'); t += (i ? ' || 2do: ' : '') + await T(p); }
  await L.settle(p);
  return { t, nuevos: L.count('cx') - n0, id: L.sql(`select id from docs where data->>'t'='cx' order by seq desc limit 1`) };
}
const cookieComun = async () => (await L.loginApi({ clave: 'prueba' }));
const stock = (p, id) => p.evaluate(i => stockOf(i), id).catch(() => null);
module.exports = { ...L, L, com, per, T, flat, cxDir, cookieComun, xff, PCV, stock };
