const Q = require('./lib2'); const { L, flat } = Q;
(async () => {
  for (const n of ['Juan', 'Agustina Piccoli', 'Paula', 'Johana']) { const p = await Q.per(n, n !== 'Johana'); await L.go(p, 'inicio'); const t = await L.mainText(p); L.log(n, 'Inicio:', /Avisale a Juan/.test(t) ? 'ROTO -> ' + flat(t, 0, 330) : 'abre');
    if (n === 'Agustina Piccoli') { await p.setViewportSize({ width: 800, height: 420 }); await L.shot(p, '03-inicio-roto-cirugia-sin-fecha'); }
    if (n === 'Johana') { await L.go(p, 'pedidos'); L.log(n, 'Compras:', flat(await L.mainText(p), 0, 330)); await p.setViewportSize({ width: 390, height: 420 }); await L.shot(p, '04-compras-rota-orden-incompleta'); } }
  await L.close();
})();
