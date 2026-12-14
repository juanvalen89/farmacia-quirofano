// Cirugía de punta a punta: canasto -> consumo -> cierre con devolución -> corrección. Verifica base y stock.
const L = require('./lib');
const st = (p, id) => p.evaluate(i => C.st[i], id);
(async () => {
  const b = await L.open('Brenda');
  L.log('stock inicial 68 (guantes) y 349:', await st(b, 68), await st(b, 349), await b.evaluate(() => P[68].n + ' / ' + P[349].n));
  // validaciones del canasto
  await L.go(b, 'cx'); await L.a(b, 'cxent');
  L.log(await L.inspect(b));
  await L.a(b, 'cxsave', ':not([data-rep])'); L.log('vacío ->', await L.toast(b));
  await b.fill('#pk-cx', 'guantes'); await b.waitForTimeout(250); await L.a(b, 'pick', '[data-id="68"]');
  await L.a(b, 'cxsave', ':not([data-rep])'); L.log('sin cirujano ->', await L.toast(b));
  await L.fill(b, '#cx-cir', 'Dr. Prueba A');
  // FUN-01: fecha vacía
  await L.fill(b, '#cx-fecha', ''); await L.a(b, 'cxsave', ':not([data-rep])'); L.log('FUN-01 fecha vacía ->', await L.toast(b), '| cx en base:', L.count('cx'));
  await L.fill(b, '#cx-fecha', '2031-01-05'); await L.a(b, 'cxsave', ':not([data-rep])'); L.log('FUN-17 fecha 2031 ->', await L.toast(b), '| cx en base:', L.count('cx'));
  L.sql("select 1"); const f31 = L.last('cx'); L.log('   guardada:', f31.slice(0, 200));
  // anular la de 2031 como Paula después. Ahora flujo normal
  // FUN-10: cantidades raras
  await L.go(b, 'cx'); await L.a(b, 'cxent'); await b.fill('#pk-cx', 'guantes'); await b.waitForTimeout(250); await L.a(b, 'pick', '[data-id="68"]');
  for (const v of ['0', '-3', 'abc', '1.000', '2,5', '10abc', '4']) { await b.fill('#cxq-68', v); await b.locator('#cxq-68').blur(); await b.waitForTimeout(150);
    L.log('FUN-10/07 cant', JSON.stringify(v), '-> item.q=', await b.evaluate(() => (S.cx.items.find(i => i.id === 68) || {}).q), 'campo:', await b.inputValue('#cxq-68').catch(() => 'SIN CAMPO'), 'toast:', await L.toast(b));
    if (!(await b.locator('#cxq-68').count())) { await b.fill('#pk-cx', 'guantes'); await b.waitForTimeout(250); await L.a(b, 'pick', '[data-id="68"]'); } }
  await L.a(b, 'cxback').catch(() => { });
  const [t, id] = await L.entrega(b, 'Dr. Prueba A', 'Paciente Prueba 1', [['guantes', 68, 4], ['xilo', 349, 2]]);
  L.log('ENTREGA ->', t, id, '| base:', L.sql(`select data->>'estado', data->'ent'::text, data->>'por', data->>'fecha' from docs where id='${id}'`));
  L.log('stock tras entrega 68/349:', await st(b, 68), await st(b, 349));
  // consumo por Otra circulante
  const o = await L.open('Otra circulante'); await L.go(o, 'cx'); await L.a(o, 'cxcons', `[data-id="${id}"]`);
  const ju = await L.open('Juan'); await L.go(ju, 'cx'); await L.a(ju, 'cxcons', `[data-id="${id}"]`);   // borrador viejo (FUN-02)
  L.log('Otra ve $:', /\$/.test(await L.mainText(o)));
  await o.fill('#cxq-68', '3'); await o.locator('#cxq-68').blur(); await L.a(o, 'cxsave'); L.log('CONSUMO Otra ->', await L.toast(o)); await L.settle(o);
  L.log('base:', L.sql(`select data->>'estado', data->'items'::text, data->'cons'->>'por', data->>'fac', data->>'inc', data->>'exc' from docs where id='${id}'`));
  // cierre
  await b.waitForTimeout(5500); await L.go(b, 'cx'); await L.a(b, 'cxcerrar', `[data-id="${id}"]`);
  L.log('HOJA CIERRE:', (await L.sheetText(b)).replace(/\n+/g, ' | ').slice(0, 500));
  for (const v of ['-1', 'abc']) { await b.fill('#dev-68', v); await L.a(b, 'cierreok'); L.log('devuelto', v, '->', await L.toast(b)); }
  await b.fill('#dev-68', '10'); await L.a(b, 'cierreok'); L.log('FUN-15 devuelto 10 (entregado 4) ->', await L.toast(b), '| estado', L.sql(`select data->>'estado' from docs where id='${id}'`));
  if (L.sql(`select data->>'estado' from docs where id='${id}'`) !== 'cerrada') { await b.fill('#dev-68', '1'); await b.locator('[data-a="cierreok"]').dblclick(); await b.waitForTimeout(600); L.log('cierre dev=1 dblclick ->', await L.toast(b)); }
  await L.settle(b);
  L.log('base:', L.sql(`select data->>'estado', data->'dev'::text, data->'cierre'->>'por' from docs where id='${id}'`), '| historial:', L.sql(`select count(*) from doc_history where id='${id}'`));
  L.log('stock tras cierre 68/349:', await st(b, 68), await st(b, 349));
  // FUN-02: Juan guarda el borrador viejo sobre la cirugía cerrada
  await ju.waitForTimeout(5500); await ju.fill('#cxq-68', '4').catch(e => L.log('Juan ya no tiene el campo')); await ju.locator('#cxq-68').blur().catch(() => { });
  await L.a(ju, 'cxsave').catch(e => L.log('Juan sin botón guardar')); L.log('FUN-02 Juan guarda borrador viejo ->', await L.toast(ju)); await L.settle(ju);
  L.log('base tras Juan:', L.sql(`select data->>'estado', data->'dev'::text, data->'items'::text from docs where id='${id}'`));
  // corrección por Paula
  const pa = await L.open('Paula'); await pa.evaluate(id => openSheet(shMov(id)), id); await pa.waitForTimeout(300);
  await L.a(pa, 'cxcorr'); await L.a(pa, 'corrok'); L.log('corr sin motivo ->', await L.toast(pa));
  await pa.fill('#corr-mot', 'Prueba QA: se contó mal'); await L.a(pa, 'corrok'); L.log('corr sin cambio ->', await L.toast(pa));
  await pa.fill('#cdev-68', '0'); await L.a(pa, 'corrok'); L.log('CORRECCIÓN ->', await L.toast(pa)); await L.settle(pa);
  L.log('base:', L.sql(`select data->'dev'::text, data->'corr'::text from docs where id='${id}'`).slice(0, 400));
  L.log('stock tras corrección 68/349:', await st(pa, 68), await st(pa, 349));
  await L.go(pa, 'mas', 'control'); L.log('CONTROL:', (await L.mainText(pa)).replace(/\n+/g, ' | ').slice(0, 500));
  // anular la cirugía de 2031
  const idf = f31.split('|')[0]; await pa.evaluate(id => openSheet(shMov(id)), idf); await pa.waitForTimeout(300);
  await L.a(pa, 'anular'); L.log('anular sin motivo ->', await L.toast(pa)); await pa.fill('#an-mot', 'Prueba QA fecha futura'); await L.a(pa, 'anular'); L.log('anular ->', await L.toast(pa)); await L.settle(pa);
  L.log('stock final 68:', await st(pa, 68));
  await L.close();
})();
