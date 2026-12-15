// Conteo del día → Control de stock (ajustar / recontar), stock mínimo, kits, vencimientos (días de aviso), reportes y Stock para el balance (suma independiente).
const Q = require('./lib2'); const { L, T, flat } = Q;
(async () => {
  const jo = await Q.per('Johana', false), pa = await Q.per('Paula'); const errs = []; for (const p of [jo, pa]) p.on('pageerror', e => errs.push(e.message.slice(0, 150)));
  // CONTEO
  await L.go(jo, 'mas', 'conteo'); L.log('CONTEO:', flat(await L.mainText(jo), 0, 420));
  const ids = await jo.evaluate(() => [...document.querySelectorAll('[data-cnt]')].map(e => +e.dataset.cnt)); L.log('productos para contar hoy:', ids.length);
  if (ids.length >= 3) {
    const sis = await jo.evaluate(ids => ids.map(i => stockOf ? stockOf(i) : C.st[i]), ids.slice(0, 3)).catch(async () => jo.evaluate(ids => ids.map(i => C.st[i]), ids.slice(0, 3)));
    await L.a(jo, 'cntsave'); L.log('guardar sin contar nada ->', await T(jo));
    await jo.fill(`[data-cnt="${ids[0]}"]`, 'abc'); await L.a(jo, 'cntsave'); L.log('conteo "abc" ->', await T(jo), '| cnt en base', L.count('cnt'));
    await jo.fill(`[data-cnt="${ids[0]}"]`, '-2'); await L.a(jo, 'cntsave'); L.log('conteo "-2" ->', await T(jo), '| cnt en base', L.count('cnt'));
    await jo.fill(`[data-cnt="${ids[0]}"]`, String(sis[0] + 5)); await jo.fill(`[data-cnt="${ids[1]}"]`, String(Math.max(0, sis[1] - 2))); await jo.fill(`[data-cnt="${ids[2]}"]`, '1.000');
    const n0 = L.count('cnt'); await jo.locator('[data-a=cntsave]').dblclick(); await jo.waitForTimeout(700); L.log('conteo de 3 (sistema ' + sis.join('/') + ' → contado ' + [sis[0] + 5, Math.max(0, sis[1] - 2), '1.000'].join('/') + ', doble toque) ->', await T(jo)); await L.settle(jo);
    L.log('  cnt nuevos:', L.count('cnt') - n0, '|', L.sql("select data->>'prod', data->>'sis', data->>'cont', data->>'por' from docs where data->>'t'='cnt' order by seq desc limit 3").replace(/\n/g, ' ; '), '| stock sigue igual hasta que alguien resuelva:', (await jo.evaluate(ids => ids.map(i => C.st[i]), ids.slice(0, 3))).join('/'));
    await pa.waitForTimeout(5500); await L.go(pa, 'mas', 'control'); L.log('CONTROL (Paula):', flat(await L.mainText(pa), 0, 900));
    const nb = await pa.locator('[data-a=cntaj]').count(), nr = await pa.locator('[data-a=cntrec]').count(); L.log('  botones ajustar', nb, 'recontar', nr);
    if (nb) { const idc = await pa.locator('[data-a=cntaj]').first().getAttribute('data-id'); const pr = +L.sql(`select data->>'prod' from docs where id='${idc}'`); const a0 = L.count('aj'); await pa.locator('[data-a=cntaj]').first().dblclick(); await pa.waitForTimeout(800); L.log('  ajustar al conteo (doble toque) ->', await T(pa)); await L.settle(pa); L.log('   aj nuevos:', L.count('aj') - a0, '|', L.last('aj').slice(0, 260), '| stock ahora:', await pa.evaluate(i => C.st[i], pr), '| conteo:', L.sql(`select data->>'cont', (data->'res')::text from docs where id='${idc}'`)); }
    if (await pa.locator('[data-a=cntrec]').count()) { await pa.locator('[data-a=cntrec]').first().click(); await pa.waitForTimeout(500); L.log('  pedir recuento ->', await T(pa)); await L.settle(pa); await jo.waitForTimeout(5500); await L.go(jo, 'mas', 'conteo'); L.log('  Johana ve el recuento:', /Recuento pedido/.test(await L.mainText(jo))); }
    await L.go(jo, 'mas', 'control'); L.log('Johana (circ) entra a Control de stock:', flat(await L.mainText(jo), 0, 100));
  }
  // MÍNIMO
  await L.go(pa, 'mas', 'min'); await pa.evaluate(() => { S.minF = 'todos'; render() }); const mid = await pa.evaluate(() => +(document.querySelector('[data-a=minok]')?.dataset.id || 0)); L.log('MÍNIMO producto', mid, '| filtros/botones:', (await L.inspect(pa)).split('\n').filter(x => /^button/.test(x)).map(x => x.split('"')[1]).slice(0, 12).join(' / '));
  for (const v of ['', 'abc', '-3', '0', '2,5', '1.000']) { await L.go(pa, 'mas', 'min'); const id = await pa.evaluate(() => +(document.querySelector('[data-a=minok]')?.dataset.id || 0)); if (!id) { L.log('  sin fila para aprobar'); break; } await pa.fill('#min-' + id, v); const m0 = L.count('min'); await pa.locator(`[data-a=minok][data-id="${id}"]`).first().dblclick(); await pa.waitForTimeout(500); const t = await T(pa); await L.settle(pa); L.log(`  mínimo de ${id} "${v}" (doble toque) ->`, t, '| nuevos', L.count('min') - m0, L.count('min') > m0 ? L.sql("select (data->'mins')::text from docs where data->>'t'='min' order by seq desc limit 1") : ''); }
  await L.go(pa, 'mas', 'min');
  if (await pa.locator('[data-a=minall]').count()) { const m0 = L.count('min'); await pa.locator('[data-a=minall]').first().click(); await pa.waitForTimeout(400); L.log('  "aprobar todos" 1er toque -> pantalla:', flat(((await L.mainText(pa)).match(/[^\n]*(Seguro|todos|sugerid)[^\n]*/i) || [''])[0], 0, 200), '| nuevos', L.count('min') - m0); const ok = pa.locator('[data-a=minall][data-ok="1"]'); if (await ok.count()) { await ok.first().dblclick(); await pa.waitForTimeout(900); L.log('  confirmar (doble toque) ->', await T(pa)); await L.settle(pa); L.log('   registros min nuevos:', L.count('min') - m0, '| productos en el último:', L.sql("select count(*) from docs d, jsonb_each(d.data->'mins') where d.data->>'t'='min' and d.seq=(select max(seq) from docs where data->>'t'='min')")); } }
  // KITS
  await jo.evaluate(() => { S.cx = nuevoCx(); saveCx(); }); await L.go(jo, 'cx'); await L.a(jo, 'cxdir'); await jo.evaluate(() => { cxAdd(68, 2); cxAdd(349, 1); render(); });
  const kit = async (nom, dbl) => { await L.a(jo, 'kitsave'); await jo.waitForTimeout(250); const inp = jo.locator('#sheet input').first(); await inp.fill(nom); const k0 = +L.sql("select count(*) from docs where col='kits'"); if (dbl) await jo.locator('#sheet [data-a=kitok]').dblclick(); else await jo.locator('#sheet [data-a=kitok]').click(); await jo.waitForTimeout(600); const t = await T(jo); await L.settle(jo); L.log(`KIT "${nom}"${dbl ? ' (doble toque)' : ''} ->`, t, '| kits nuevos en base:', +L.sql("select count(*) from docs where col='kits'") - k0); await jo.evaluate(() => closeSheet()); };
  await kit('', false); await kit('Kit QA Retoma', true); await jo.evaluate(() => { cxAdd(68, 5); render(); }); await kit('kit qa retoma', false);
  L.log('  kits en base:', L.sql("select data->>'n', (data->'items')::text, data->'anul' is not null from docs where col='kits' order by seq").replace(/\n/g, ' ; '));
  await jo.evaluate(() => { S.cx = nuevoCx(); saveCx(); }); await L.go(jo, 'cx'); await L.a(jo, 'cxdir'); const kb = jo.locator('[data-a=kit]', { hasText: /QA Retoma/i }); L.log('  botones del kit al cargar cirugía:', await kb.count()); if (await kb.count()) { await kb.first().click(); await jo.waitForTimeout(300); L.log('  usar el kit -> canasto:', JSON.stringify(await jo.evaluate(() => S.cx.items))); }
  await L.go(jo, 'mas', 'kits'); const kd = jo.locator('[data-a=kitdel]'); L.log('KITS pantalla:', flat(await L.mainText(jo), 0, 500), '| botones quitar:', await kd.count()); if (await kd.count()) { await kd.last().click(); await jo.waitForTimeout(500); L.log('  quitar kit (1 toque) ->', await T(jo)); await L.settle(jo); }
  // VENCIMIENTOS: días de aviso
  const ag = await Q.per('Agustina Piccoli'); await L.go(ag, 'mas', 'cta'); if (await ag.locator('#vd-v').count()) for (const v of ['abc', '-1', '500', '10']) { await ag.fill('#vd-v', v); await L.a(ag, 'vencdsave'); L.log(`plazo de saldos vencidos "${v}" ->`, await T(ag)); await L.settle(ag); }
  await L.go(ag, 'mas', 'venc'); L.log('VENCIMIENTOS:', flat(await L.mainText(ag), 0, 300));
  // REPORTES y BALANCE: suma independiente
  await L.go(ag, 'mas', 'rep'); L.log('REPORTES:', flat(await L.mainText(ag), 0, 700));
  await L.go(ag, 'mas', 'bal'); const tx = await L.mainText(ag); L.log('BALANCE:', flat(tx, 0, 500));
  const calc = await ag.evaluate(() => { let t = 0, neg = 0, n = 0; for (const p of PL) { const s = C.st[p.id] || 0, c = C.pr[p.id] || 0; t += s * c; if (s < 0) { neg += s * c; n++ } } return { total: Math.round(t), negativos: n, aporteNegativos: Math.round(neg), filas: typeof balFilas === 'function' ? balFilas().length : null, totalApp: typeof balFilas === 'function' ? Math.round(balFilas().reduce((a, x) => a + (x.v ?? x.tot ?? x.val ?? 0), 0)) : null } }); L.log('  suma propia stock × costo:', JSON.stringify(calc));
  L.log('errores de página:', errs.join(' ; ') || 'ninguno');
  await L.close();
})();
