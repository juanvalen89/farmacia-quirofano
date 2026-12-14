const Q = require('./lib2'); const { L, flat } = Q;
(async () => {
  const p = await Q.per('Agustina Piccoli');
  const r = await p.evaluate(() => { const todo = S.mov, out = []; const probar = (tag, l) => { S.mov = l; S.view = 'inicio'; S.sub = null; let e = ''; try { render(); const tx = document.querySelector('#main').innerText; e = /Avisale a Juan/.test(tx) ? 'ROTO: ' + (tx.match(/texto: ([^\n]*)/) || [])[1] : 'abre' } catch (x) { e = 'EXC ' + x.message } out.push(tag + ' -> ' + e) };
    const sf = todo.find(m => m.t === 'cx' && m.fecha === '' && m.por === 'QA raro'), base = todo.filter(m => m.por !== 'QA raro');
    probar('todos los registros', todo); probar('reales + cirugía sin fecha', [...base, sf]); probar('reales + sin fecha, sin pagos de médicos', [...base.filter(m => m.t !== 'mcobro'), sf]);
    for (const m of todo.filter(m => m.por === 'QA raro' && m !== sf)) { S.mov = [...base, sf, m]; S.view = 'inicio'; render(); if (!/Avisale a Juan/.test(document.querySelector('#main').innerText)) out.push('  con este otro registro raro el Inicio vuelve a abrir: ' + JSON.stringify({ t: m.t, med: m.med, monto: m.monto, fecha: m.fecha })); }
    S.mov = todo; render(); return out });
  r.forEach(x => L.log(x));
  await L.close();
})();
