// Compras: faltante manual -> OC -> pedida -> recepción (parcial, de más, texto) -> anular OC.
const L = require('./lib');
(async () => {
  let b, oc;
  if (!process.env.PARTE2) {
  b = await L.open('Johana'); await L.go(b, 'pedidos');
  const ped = async (id, q, cant, prov) => { await b.evaluate(() => { S.ped.prod = null; render() }); await b.fill('#pk-ped', q); await b.waitForTimeout(250); await L.a(b, 'pick', `[data-id="${id}"]`); await L.fill(b, '#ped-cant', cant); if (prov) await b.selectOption('#ped-prov', prov); const n0 = L.count('ped'); await L.a(b, 'pedadd'); const t = await L.toast(b); await L.settle(b); L.log('ped', id, JSON.stringify(cant), prov, '->', t, '| nuevos', L.count('ped') - n0, L.count('ped') > n0 ? L.sql("select data->>'cant', data->>'prov' from docs where data->>'t'='ped' order by seq desc limit 1") : ''); };
  await ped(68, 'guantes', '-4', 'Atramat'); await ped(68, 'guantes', 'abc', 'Atramat'); await ped(68, 'guantes', '20', 'Atramat'); await ped(168, 'vicryl', '10', 'Atramat'); await ped(349, 'xilo', '', 'Atramat');
  await L.go(b, 'pedidos'); L.log('LISTA:', (await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 400));
  await L.a(b, 'ocrev', '[data-prov="Atramat"]'); L.log('REVISAR:', (await L.sheetText(b)).replace(/\n+/g, ' | ').slice(0, 500));
  await L.a(b, 'ocnew', '', {}).catch(() => { }); L.log('OC con ped sin cantidad ->', await L.toast(b), '| oc:', L.count('oc'));
  const pid = L.sql("select id from docs where data->>'t'='ped' and data->>'prod'='349' and data->>'prov'='Atramat'"); await b.evaluate(() => closeSheet());
  await b.fill(`[data-pedcant="${pid}"]`, '5'); await b.locator(`[data-pedcant="${pid}"]`).blur(); await L.settle(b); L.log('cant de ped editada en base:', L.sql(`select data->>'cant' from docs where id='${pid}'`));
  await L.a(b, 'ocrev', '[data-prov="Atramat"]'); await b.locator('#sheet [data-a="ocnew"]').dblclick(); await b.waitForTimeout(700); L.log('crear OC (dblclick) ->', await L.toast(b)); await L.settle(b);
  L.log('OC en base:', L.count('oc'), L.last('oc').slice(0, 330)); L.log('oc_seq / meta:', L.sql("select tablename from pg_tables where schemaname='public'").replace(/\n/g, ','));
  oc = L.sql("select id from docs where data->>'t'='oc' order by seq desc limit 1");
  L.log('peds:', L.sql("select data->>'prod',data->>'estado',data->>'oc'<>'' from docs where data->>'t'='ped' and data->>'prov'='Atramat'").replace(/\n/g, ' ; '));
  } else { b = await L.open('Johana'); oc = L.sql("select id from docs where data->>'t'='oc' order by seq desc limit 1"); }
  // FUN-12: recibir antes de pedirla (Johana)
  await b.evaluate(() => { S.pedTab = 'oc'; closeSheet(); render() }); L.log('ÓRDENES Johana:', (await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 300)); await b.evaluate(id => openSheet(shOc(id)), oc); await b.waitForTimeout(300); L.log('HOJA OC Johana:', (await L.sheetText(b)).replace(/\n+/g, ' | ').slice(0, 400)); L.log('  ¿campos de recepción antes de pedir?', await b.locator('#rc-q-0').count(), '| ¿botón marcar pedida para Johana?', await b.locator('#sheet [data-a=ocped]').count());
  const p = await L.open('Paula'); await L.go(p, 'pedidos'); await p.evaluate(() => { S.pedTab = 'oc'; render() }); L.log('ÓRDENES Paula:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(0, 300)); await p.evaluate(id => openSheet(shOc(id)), oc); await p.waitForTimeout(300);
  await p.locator('#sheet [data-a=ocped]').dblclick(); await p.waitForTimeout(500); L.log('marcar pedida (dblclick) ->', await L.toast(p)); await L.settle(p); L.log('base:', L.sql(`select data->'pedida'::text from docs where id='${oc}'`));
  L.log(await L.inspect(p, '#sheet'));
  const s0 = await p.evaluate(() => [C.st[68], C.st[168], C.st[349]]);
  await p.fill('#rc-rem', 'R-QA-0001'); await p.fill('#rc-q-0', '25'); await p.fill('#rc-l-0', 'LG1'); await p.fill('#rc-v-0', '2028-05-31'); await p.fill('#rc-q-1', 'abc'); await p.fill('#rc-q-2', '1.000');
  await p.locator('#sheet [data-a="ocrec"]').dblclick(); await p.waitForTimeout(700); L.log('FUN-12 recepción 25 de 20 + "abc" + "1.000" de 5 (dblclick) ->', await L.toast(p)); await L.settle(p);
  L.log('ing de la OC:', L.sql(`select data->>'prod',data->>'cant',data->>'lote',data->>'precio',data->>'est' from docs where data->>'oc'='${oc}'`).replace(/\n/g, ' ; '));
  L.log('stock antes', s0, 'después', await p.evaluate(() => [C.st[68], C.st[168], C.st[349]]));
  L.log('HOJA OC:', (await L.sheetText(p)).replace(/\n+/g, ' | ').slice(0, 600));
  // FUN-14: anular la OC recibida en parte
  if (await p.locator('#sheet [data-a=anular]').count()) { await p.fill('#an-mot', 'Prueba QA anular OC recibida'); await L.a(p, 'anular'); L.log('FUN-14 anular OC con recepción ->', await L.toast(p)); await L.settle(p);
    L.log('oc anul:', L.sql(`select data->'anul'->>'por' from docs where id='${oc}'`), '| peds:', L.sql("select data->>'prod',data->>'estado' from docs where data->>'t'='ped' and data->>'prov'='Atramat'").replace(/\n/g, ' ; '), '| ing siguen vivos:', L.sql(`select count(*) from docs where data->>'oc'='${oc}' and data->'anul' is null`)); }
  else L.log('FUN-14: no hay botón anular en la OC recibida');
  // recibir sin OC ("Recibir mercadería")
  await p.evaluate(() => closeSheet()); await L.go(p, 'pedidos'); await L.a(p, 'recibir'); L.log('Recibir mercadería ->', (await L.sheetText(p) || await L.mainText(p)).replace(/\n+/g, ' | ').slice(0, 200));
  await L.close();
})();
