// La salida importada con fecha 32/13/2026: ¿dónde se ve y cómo afecta el saldo?
const Q = require('./lib2'); const { L, flat } = Q;
(async () => {
  const ag = await Q.per('Agustina Piccoli');
  const id = L.sql("select id from docs where data->>'t'='egr' and data->>'fecha'='2026-13-32'"); L.log('registro:', L.sql(`select data::text from docs where id='${id}'`).slice(0, 260));
  const r = await ag.evaluate(id => { const out = {}; const K = cajaS(); for (const mes of ['2026-11', '2026-12', '2027-01']) { K.mes = mes; K.tab = 'mov'; S.view = 'caja'; render(); out[mes] = /Fecha mala/.test(document.querySelector('#main').innerText) } const todo = S.mov; const s1 = ctaSaldo('ARS'); S.mov = todo.filter(m => m.id !== id); const s0 = ctaSaldo('ARS'); S.mov = todo; return { apareceEnMes: out, saldoCajaConElRegistro: s1.s, saldoSinEl: s0.s } }, id);
  L.log(JSON.stringify(r));
  await ag.evaluate(id => openSheet(shCaja(id)), id); await ag.waitForTimeout(300); L.log('hoja:', flat(await L.sheetText(ag), 0, 200));
  await L.close();
})();
