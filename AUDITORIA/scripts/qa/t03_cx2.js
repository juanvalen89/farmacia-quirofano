// Continúa t02: recierre, corrección, anulación, médico parecido, medicación controlada + libro, canasto compartido, kits.
const L = require('./lib');
const st = (p, id) => p.evaluate(i => C.st[i], id);
(async () => {
  let id, b, pa, j;
  if (!process.env.PARTE2) {
  id = L.sql("select id from docs where data->>'t'='cx' and data->>'pac'='Paciente Prueba 1'");
  b = await L.open('Brenda'); await L.go(b, 'cx');
  L.log('Lista cx Brenda:', (await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 400));
  await L.a(b, 'cxcerrar', `[data-id="${id}"]`); L.log('hoja recierre (¿precarga dev vieja?):', await b.inputValue('#dev-68'), await b.getAttribute('#dev-68', 'placeholder'));
  await b.fill('#dev-68', '0'); await L.a(b, 'cierreok'); L.log('recierre ->', await L.toast(b)); await L.settle(b);
  L.log('base:', L.sql(`select data->>'estado', data->'dev'::text, data->'items'::text from docs where id='${id}'`), 'stock68', await st(b, 68));
  pa = await L.open('Paula'); await pa.evaluate(id => openSheet(shMov(id)), id); await pa.waitForTimeout(300);
  await L.a(pa, 'cxcorr'); await L.a(pa, 'corrok'); L.log('corr sin motivo ->', await L.toast(pa));
  await pa.fill('#corr-mot', 'Prueba QA: se contó mal'); await L.a(pa, 'corrok'); L.log('corr sin cambio ->', await L.toast(pa));
  await pa.fill('#cdev-349', '1'); await L.a(pa, 'corrok'); L.log('CORRECCIÓN (volvió 1 xilo con usado 2 de 2) ->', await L.toast(pa)); await L.settle(pa);
  L.log('base:', L.sql(`select data->'dev'::text, data->'corr'::text from docs where id='${id}'`).slice(0, 300), 'stock 68/349', await st(pa, 68), await st(pa, 349));
  await L.go(pa, 'mas', 'control'); L.log('CONTROL:', (await L.mainText(pa)).replace(/\n+/g, ' | ').slice(0, 600));
  // anular la cirugía de 2031
  const idf = L.sql("select id from docs where data->>'t'='cx' and data->>'fecha'='2031-01-05'");
  await pa.evaluate(id => openSheet(shMov(id)), idf); await pa.waitForTimeout(300);
  await L.a(pa, 'anular'); L.log('anular sin motivo ->', await L.toast(pa)); await pa.fill('#an-mot', 'Prueba QA fecha futura'); await L.a(pa, 'anular'); L.log('anular ->', await L.toast(pa)); await L.settle(pa);
  L.log('stock 68 tras anular:', await st(pa, 68), '| anul:', L.sql(`select data->'anul'->>'por' from docs where id='${idf}'`));
  // Johana no puede anular lo de Brenda
  j = await L.open('Johana'); await j.evaluate(id => openSheet(shMov(id)), id); await j.waitForTimeout(300);
  L.log('Johana ve botón anular en cx de Brenda:', await j.locator('#sheet [data-a=anular]').count());
  // médico parecido (cx directa)
  await L.go(j, 'cx'); await L.a(j, 'cxdir'); await L.fill(j, '#cx-cir', 'Dr Prueba A'); await j.fill('#pk-cx', 'guantes'); await j.waitForTimeout(250); await L.a(j, 'pick', '[data-id="68"]');
  L.log('aviso en pantalla (cirSim):', ((await L.mainText(j)).match(/[^\n]*se parece[^\n]*/i) || ['(ninguno)'])[0]);
  await L.a(j, 'cxsave', ':not([data-rep])'); L.log('PARECIDO 1er toque ->', await L.toast(j), '| cx:', L.count('cx'));
  await L.a(j, 'cxsave', ':not([data-rep])'); L.log('PARECIDO 2do toque ->', await L.toast(j), '| cx:', L.count('cx')); await L.settle(j);
  L.log('   guardó con cirujano:', L.sql("select data->>'cirujano', data->>'estado', data->>'fac' from docs where data->>'t'='cx' order by seq desc limit 1"));
  } else { id = L.sql("select id from docs where data->>'t'='cx' and data->>'pac'='Paciente Prueba 1'"); b = await L.open('Brenda'); pa = await L.open('Paula'); j = await L.open('Johana'); }
  // medicación controlada sin paciente
  const ctrlId = await j.evaluate(() => +Object.keys(C.ctrl)[0]); const cn = await j.evaluate(i => P[i].n, ctrlId); L.log('controlado:', ctrlId, cn, 'stock', await st(j, ctrlId));
  await j.evaluate(() => { S.cx = nuevoCx(); saveCx(); }); await L.go(j, 'cx'); await L.a(j, 'cxdir'); await L.fill(j, '#cx-cir', 'Dr. Prueba A'); await j.evaluate(i => { cxAdd(i, 1); render(); }, ctrlId);
  await L.a(j, 'cxsave', ':not([data-rep])'); L.log('controlado sin paciente ->', await L.toast(j));
  await L.fill(j, '#cx-pac', 'PP2'); await L.a(j, 'cxsave', ':not([data-rep])'); L.log('controlado con paciente ->', await L.toast(j)); await L.settle(j);
  await L.go(j, 'mas', 'libro'); L.log('LIBRO:', (await L.mainText(j)).replace(/\n+/g, ' | ').slice(0, 500));
  await j.evaluate(i => { S.libro = i; render(); }, ctrlId); L.log('LIBRO prod:', (await L.mainText(j)).replace(/\n+/g, ' | ').slice(0, 600));
  if (await j.locator('[data-a=libromark]').count()) { await L.a(j, 'libromark'); L.log('libromark ->', await L.toast(j), L.last('libro').slice(0, 200)); }
  // canasto compartido
  await b.evaluate(() => { S.cx = nuevoCx(); saveCx(); }); await L.go(b, 'cx'); await L.a(b, 'ccent'); await b.fill('#pk-cx', 'guantes'); await b.waitForTimeout(250); await L.a(b, 'pick', '[data-id="68"]'); await b.fill('#cxq-68', '6'); await b.locator('#cxq-68').blur();
  const s0 = await st(b, 68); await L.a(b, 'cxsave', ':not([data-rep])'); L.log('CC entrega ->', await L.toast(b)); await L.settle(b);
  const cc = L.sql("select id from docs where data->>'t'='cxc' order by seq desc limit 1"); L.log('stock 68 antes/después:', s0, await st(b, 68));
  for (const pac of ['', 'Paciente Prueba 3', 'Paciente Prueba 4']) {
    await b.evaluate(id => openSheet(shCC(id)), cc); await b.waitForTimeout(200); await L.a(b, 'ccnew', `[data-id="${cc}"]`);
    await L.fill(b, '#cx-cir', 'Dr. Prueba B'); await L.fill(b, '#cx-pac', pac);
    await b.evaluate(() => { cxAdd(68, 1); render(); }); await b.fill('#cxq-68', '2'); await b.locator('#cxq-68').blur();
    await L.a(b, 'cxsave', ':not([data-rep])'); L.log('CC cirugía pac=' + JSON.stringify(pac), '->', await L.toast(b)); await L.settle(b); }
  L.log('hijas:', L.sql(`select count(*) from docs where data->>'cc'='${cc}'`), 'stock 68:', await st(b, 68));
  await b.evaluate(id => openSheet(shCC(id)), cc); await b.waitForTimeout(200); L.log('HOJA CC:', (await L.sheetText(b)).replace(/\n+/g, ' | ').slice(0, 500));
  // anular canasto con hijas
  await pa.waitForTimeout(5200); await pa.evaluate(id => openSheet(shCC(id)), cc); await pa.waitForTimeout(200);
  if (await pa.locator('#sheet [data-a=anular]').count()) { await pa.fill('#an-mot', 'x').catch(() => { }); await L.a(pa, 'anular'); L.log('anular cxc con hijas ->', await L.toast(pa)); }
  await pa.evaluate(() => closeSheet());
  await L.a(b, 'cccerrar', `[data-id="${cc}"]`); L.log('HOJA CIERRE CC:', (await L.sheetText(b)).replace(/\n+/g, ' | ').slice(0, 300), '| placeholder dev:', await b.getAttribute('[data-dev="68"]', 'placeholder'));
  await b.fill('[data-dev="68"]', '1'); await b.locator('[data-a=ccok]').dblclick(); await b.waitForTimeout(500); L.log('CC cierre (volvió 1, esperado 2) ->', await L.toast(b)); await L.settle(b);
  L.log('base cxc:', L.sql(`select data->>'estado', data->'dev'::text from docs where id='${cc}'`), 'stock 68:', await st(b, 68), '(esperado: s0 − 6 + 1 = ' + (s0 - 5) + ')');
  // después de cerrado: ¿se puede seguir cargando una cirugía a ese canasto?
  await b.evaluate(id => openSheet(shCC(id)), cc); await b.waitForTimeout(200); L.log('botón ccnew tras cierre:', await b.locator(`#sheet [data-a=ccnew]`).count());
  // kits
  await b.evaluate(() => { S.cx = nuevoCx(); saveCx(); }); await L.go(b, 'cx'); await L.a(b, 'cxent'); await b.evaluate(() => { cxAdd(68, 1); cxAdd(349, 1); render(); }); await L.a(b, 'kitsave'); await L.a(b, 'kitok'); L.log('kit sin nombre ->', await L.toast(b));
  await b.fill('#k-name', 'Kit Prueba QA'); await b.locator('[data-a=kitok]').dblclick(); await b.waitForTimeout(500); L.log('kit ->', await L.toast(b)); await L.settle(b);
  L.log('kits en base:', L.sql("select count(*), string_agg(data->>'nombre',',') from docs where col='kits'"));
  await L.go(b, 'mas', 'kits'); L.log('KITS:', (await L.mainText(b)).replace(/\n+/g, ' | ').slice(0, 300));
  await L.close();
})();
