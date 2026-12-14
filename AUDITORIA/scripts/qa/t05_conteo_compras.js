const L = require('./lib');
(async () => {
  const b = await L.open('Johana'); const pa = await L.open('Paula');
  L.log('== MÍNIMO 12'); await L.go(pa, 'mas', 'min'); await pa.evaluate(() => { S.minF = 'todos'; render() }); L.log(await L.inspect(pa).then(t => t.split('\n').slice(0, 12).join(' ; ')));
  L.log('== CONTEO'); await L.go(b, 'mas', 'conteo'); L.log((await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 300));
  const cid = await b.evaluate(() => +document.querySelector('[data-cnt]')?.dataset.cnt || 0); L.log('producto a contar', cid, await b.evaluate(i => i && P[i].n + ' st=' + C.st[i], cid));
  if (cid) { await L.a(b, 'cntsave'); L.log('conteo vacío ->', await L.toast(b)); await b.fill(`[data-cnt="${cid}"]`, 'abc'); await L.a(b, 'cntsave'); L.log('conteo abc ->', await L.toast(b));
    const sis = await b.evaluate(i => C.st[i], cid); await b.fill(`[data-cnt="${cid}"]`, String(sis - 2)); await b.locator('[data-a=cntsave]').dblclick(); await b.waitForTimeout(500); L.log('conteo sis-2 (dblclick) ->', await L.toast(b)); await L.settle(b); L.log('cnt en base:', L.count('cnt'), L.last('cnt').slice(0, 200));
    await pa.waitForTimeout(5200); await L.go(pa, 'mas', 'control'); L.log('CONTROL Paula:', (await L.mainText(pa)).replace(/\n+/g, ' | ').slice(0, 500));
    if (await pa.locator('[data-a=cntaj]').count()) { await pa.locator('[data-a=cntaj]').first().dblclick(); await pa.waitForTimeout(600); L.log('cntaj (dblclick) ->', await L.toast(pa)); await L.settle(pa); L.log('aj por conteo:', L.sql("select count(*) from docs where data->>'t'='aj' and data->>'motivo' like 'Conteo del%'"), 'stock', await pa.evaluate(i => C.st[i], cid), '(esperado ' + (sis - 2) + ')'); } }
  // COMPRAS
  L.log('== COMPRAS'); await L.go(b, 'pedidos'); L.log((await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 500)); L.log(await L.inspect(b).then(t => t.split('\n').slice(0, 25).join(' ; ')));
  L.log('peds en base:', L.sql("select data->>'prod', data->>'cant', data->>'prov', data->>'por', data->>'estado' from docs where data->>'t'='ped'"));
  await L.close();
})();
