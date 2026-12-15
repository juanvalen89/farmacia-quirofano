// ¿Qué registro incompleto rompe qué pantalla? Se prueba de a uno, en memoria del navegador (no cambia la base).
const Q = require('./lib2'); const { L } = Q;
(async () => {
  const p = await Q.per('Juan');
  const r = await p.evaluate(() => { const todo = S.mov, raros = todo.filter(m => m.por === 'QA raro'), base = todo.filter(m => m.por !== 'QA raro'), out = [];
    const vistas = [['inicio'], ['stock'], ['pedidos', null, 'lista'], ['pedidos', null, 'ordenes'], ['pedidos', null, 'fac'], ['caja'], ['mas', 'control'], ['mas', 'farm'], ['mas', 'rep'], ['mas', 'cta'], ['mas', 'liq'], ['mas', 'mov'], ['mas', 'min'], ['mas', 'venc'], ['mas', 'libro'], ['mas', 'bal'], ['mas', 'kits'], ['mas', 'prov']];
    for (const m of raros) { S.mov = [...base, m]; const rotas = [];
      for (const [v, s, t] of vistas) { S.view = v; S.sub = s; if (t) S.pedTab = t; try { render(); const tx = document.querySelector('#main').innerText; if (/Avisale a Juan/.test(tx)) rotas.push(v + (s ? '/' + s : '') + (t ? ':' + t : '') + ' ROMPE (' + (tx.match(/texto: ([^\n]*)/) || [])[1] + ')'); else if (/NaN/.test(tx)) rotas.push(v + (s ? '/' + s : '') + ' muestra NaN'); } catch (e) { rotas.push(v + ' EXCEPCIÓN ' + e.message) } }
      const d = { ...m }; delete d.ts; delete d.por; delete d.id; delete d._seq; out.push(JSON.stringify(d).slice(0, 150) + ' => ' + (rotas.join(' ; ') || 'ninguna pantalla rota')); }
    S.mov = todo; S.view = 'inicio'; S.sub = null; render(); return out; });
  for (const x of r) L.log(x);
  await L.close();
})();
