// Ingreso de mercadería, ajustes/roturas, mínimo, conteo, vencimientos y compras: lista -> OC -> pedida -> recepción.
const L = require('./lib');
const nIng = () => L.count('ing');
async function ing(b, { prod = 'vicryl', id = 168, cant, precio = '', lote = '', venc = '', dbl = false, twice = false }) {
  await b.evaluate(() => { S.ing.prod = null }); await L.go(b, 'mas', 'ing');
  await b.fill('#pk-ing', prod); await b.waitForTimeout(250); await L.a(b, 'pick', `[data-id="${id}"]`);
  if (cant != null) await L.fill(b, '#ing-cant', cant); await L.fill(b, '#ing-precio', precio); await L.fill(b, '#ing-lote', lote); await L.fill(b, '#ing-venc', venc);
  const n0 = nIng();
  if (dbl) await b.locator('[data-a="ingsave"]').dblclick(); else await L.a(b, 'ingsave');
  let t = await L.toast(b); if (twice) { await L.a(b, 'ingsave'); t += ' || 2do: ' + await L.toast(b); }
  await L.settle(b); const n1 = nIng();
  L.log(JSON.stringify({ cant, precio, lote, venc, dbl }), '->', t, '| nuevos:', n1 - n0, '|', n1 > n0 ? L.sql("select data->>'cant', data->>'precio', data->>'lote', data->>'venc', data->>'est' from docs where data->>'t'='ing' order by seq desc limit 1") : '(no guardó)');
}
(async () => {
  const b = await L.open('Johana');
  const s0 = await b.evaluate(() => C.st[168]); L.log('== INGRESO. stock inicial 168:', s0, await b.evaluate(() => P[168].n), 'costo c/IVA', await b.evaluate(() => cIva(168)));
  await L.go(b, 'mas', 'ing'); L.log(await L.inspect(b)); await b.selectOption('#ing-prov', { index: 1 }).catch(() => { });
  for (const c of ['0', '-5', 'abc', '10abc']) await ing(b, { cant: c });
  await ing(b, { cant: '1.000', lote: 'LQA2', venc: '2028-01-31' });
  await ing(b, { cant: '2,5', lote: 'LQA3', venc: '2027-03-31' });
  await ing(b, { cant: '5', precio: 'abc' });
  await ing(b, { cant: '5', precio: '4,09', twice: true, lote: 'LQA4', venc: '2027-02-28' });
  L.log('   FUN-09 costo c/IVA tras precio mal confirmado:', await b.evaluate(() => cIva(168)));
  await ing(b, { cant: '5', precio: '8.240', lote: 'LQA5', venc: '2020-01-01', twice: true });
  await ing(b, { cant: '5' });
  await ing(b, { cant: '3', lote: 'LQA6', venc: '2026-12-20', dbl: true });
  const s1 = await b.evaluate(() => C.st[168]); L.log('stock final 168:', s1, 'dif', s1 - s0, '| costo c/IVA', await b.evaluate(() => cIva(168)));
  await L.go(b, 'mas', 'venc'); L.log('VENC:', (await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 700));
  // ajustes
  L.log('== AJUSTES');
  await b.evaluate(() => openSheet(shProd(168))); await b.waitForTimeout(300); L.log(await L.inspect(b, '#sheet'));
  const aj = async (tipo, c, mot) => { await b.evaluate(() => openSheet(shProd(168))); await b.waitForTimeout(200); await b.selectOption('#aj-tipo', tipo); await b.fill('#aj-cant', c); await b.fill('#aj-mot', mot); const n0 = L.count('aj'); await L.a(b, 'ajsave'); const t = await L.toast(b); await L.settle(b); L.log('aj', tipo, JSON.stringify(c), JSON.stringify(mot), '->', t, '| nuevos', L.count('aj') - n0, '| stock', await b.evaluate(() => C.st[168])); };
  const tipos = await b.evaluate(() => { openSheet(shProd(168)); return [...document.querySelectorAll('#aj-tipo option')].map(o => o.value) }); L.log('tipos:', tipos);
  await aj(tipos.find(t => /Rotura|Baja/i.test(t)) || tipos[0], '2', ''); await aj(tipos.find(t => /Rotura|Baja/i.test(t)) || tipos[0], '2', 'Prueba QA rotura');
  await aj(tipos.find(t => /Rotura|Baja/i.test(t)) || tipos[0], '99999', 'Prueba QA rotura mayor que stock (FUN-11)');
  await aj('Conteo de inventario', '100', 'Prueba QA conteo'); await aj('Devolución a stock', '-3', 'x');
  // mínimo
  L.log('== MÍNIMO'); await L.go(b, 'mas', 'min'); L.log((await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 300));
  const pa = await L.open('Paula'); await L.go(pa, 'mas', 'min'); const mid = await pa.evaluate(() => +document.querySelector('[data-a=minok]')?.dataset.id || 0);
  for (const v of ['-3', 'abc', '1.000', '12']) { if (!mid) break; await pa.fill('#min-' + mid, v).catch(() => { }); await L.a(pa, 'minok', `[data-id="${mid}"]`).catch(e => L.log('sin minok')); const t = await L.toast(pa); await L.settle(pa); L.log('min', mid, JSON.stringify(v), '->', t, '|', L.last('min').slice(0, 160)); await L.go(pa, 'mas', 'min'); await pa.evaluate(() => { S.minF = 'todos'; render() }); }
  // conteo
  L.log('== CONTEO'); await L.go(b, 'stock', 'conteo'); L.log(await L.mainText(b).then(t => t.replace(/\n+/g, ' | ').slice(0, 300)));
  const cid = await b.evaluate(() => +document.querySelector('[data-cnt]')?.dataset.cnt || 0); L.log('producto a contar', cid, await b.evaluate(i => i && P[i].n + ' st=' + C.st[i], cid));
  if (cid) { await L.a(b, 'cntsave'); L.log('conteo vacío ->', await L.toast(b)); await b.fill(`[data-cnt="${cid}"]`, 'abc'); await L.a(b, 'cntsave'); L.log('conteo abc ->', await L.toast(b));
    const sis = await b.evaluate(i => C.st[i], cid); await b.fill(`[data-cnt="${cid}"]`, String(sis - 2)); await b.locator('[data-a=cntsave]').dblclick(); await b.waitForTimeout(500); L.log('conteo sis-2 (dblclick) ->', await L.toast(b)); await L.settle(b); L.log('cnt en base:', L.count('cnt'), L.last('cnt').slice(0, 200));
    await pa.waitForTimeout(5200); await L.go(pa, 'mas', 'control'); L.log('CONTROL Paula:', (await L.mainText(pa)).replace(/\n+/g, ' | ').slice(0, 700));
    if (await pa.locator('[data-a=cntaj]').count()) { await pa.locator('[data-a=cntaj]').first().dblclick(); await pa.waitForTimeout(600); L.log('cntaj (dblclick) ->', await L.toast(pa)); await L.settle(pa); L.log('aj por conteo:', L.sql("select count(*) from docs where data->>'t'='aj' and data->>'motivo' like 'Conteo del%'"), 'stock', await pa.evaluate(i => C.st[i], cid), '(esperado ' + (sis - 2) + ')'); } }
  await L.close();
})();
