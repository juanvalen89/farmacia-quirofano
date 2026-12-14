// ¿Un doble toque rápido se "come" las confirmaciones de "tocá de nuevo"? (factura repetida, pago mayor que la deuda, monto chico, cierre de semana)
process.env.QA_DB = 'a2_qa_lock';
const L = require('./lib'); const o = { vp: { width: 1280, height: 900 }, ctx: { extraHTTPHeaders: { 'X-Forwarded-For': '10.5.4.' + (1 + Math.random() * 250 | 0) } } };
(async () => {
  const p = await L.open('Agustina Piccoli', o);
  const fac = async (nro, total, modo) => { await L.go(p, 'pedidos'); await p.evaluate(() => { S.pedTab = 'fac'; S.fac = { prov: '', nro: '', fecha: today(), total: '', oc: '' }; render() }); await p.selectOption('#fac-prov', 'Atramat'); await L.fill(p, '#fac-nro', nro); await L.fill(p, '#fac-total', total); const n0 = L.count('fac');
    if (modo === 'doble') await p.locator('[data-a=facsave]').dblclick(); else await p.locator('[data-a=facsave]').click(); await p.waitForTimeout(700); const t = await L.toast(p); await L.settle(p); L.log(`factura ${nro} $ ${total} (${modo === 'doble' ? 'DOBLE toque' : 'un toque'}) ->`, t || '(sin aviso)', '| guardadas:', L.count('fac') - n0); };
  await fac('1-1', '250.000', 'uno'); await fac('1-1', '250.000', 'uno'); await fac('1-1', '250.000', 'doble'); await fac('1-2', '85,43', 'doble');
  // pago mayor que la deuda con doble toque
  const fid = L.sql("select id from docs where data->>'t'='fac' order by seq limit 1"); await p.evaluate(id => openSheet(shFac(id)), fid); await p.waitForTimeout(300); await p.fill('#pg-monto', '900.000'); const p0 = L.count('pago'); await p.locator('#sheet [data-a=pagosave]').dblclick(); await p.waitForTimeout(700); L.log('pago de $ 900.000 sobre factura de $ 250.000 (DOBLE toque) ->', (await L.toast(p)) || '(sin aviso)', '| pagos guardados:', L.count('pago') - p0); await L.settle(p);
  await L.close();
})();
