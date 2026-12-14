// Registros apartados: qué ve la persona cuando el servidor rechaza algo (403 por permiso, 409 por cambio de otro).
const Q = require('./lib2'); const { L, T, flat } = Q;
(async () => {
  const jo = await Q.per('Johana', false);
  const bar = async p => p.evaluate(() => { const e = document.querySelector('#syncbar'); return (e && !e.hidden ? '[' + e.className + '] ' + e.textContent : '(franja oculta)') + ' || encabezado: ' + (document.querySelector('#modo')?.textContent || '') });
  const n0 = L.count('fac');
  await jo.evaluate(() => addDoc('mov', { t: 'fac', prov: 'Atramat', total: 123456, fecha: '2026-12-12', nro: '00009-00000123' })); await jo.waitForTimeout(3000);
  L.log('403 · franja:', await bar(jo), '| en base:', L.count('fac') - n0, '| ¿sigue en la memoria de la pantalla como si estuviera guardado?', await jo.evaluate(() => S.mov.some(m => m.t === 'fac' && m.total === 123456)));
  await jo.locator('#syncbar').click(); await jo.waitForTimeout(300); L.log('  1er toque:', (await bar(jo)).slice(0, 330));
  await jo.locator('#syncbar').click(); await jo.waitForTimeout(300); L.log('  2do toque:', (await bar(jo)).slice(0, 200), '| ¿sigue en memoria?', await jo.evaluate(() => S.mov.some(m => m.t === 'fac' && m.total === 123456)));
  await jo.reload(); await jo.waitForFunction(() => typeof S !== 'undefined' && S.synced); L.log('  tras recargar: ¿sigue en memoria?', await jo.evaluate(() => S.mov.some(m => m.t === 'fac' && m.total === 123456)), '| franja:', (await bar(jo)).slice(0, 120));
  // 409: dos personas editan la misma cirugía entregada; la segunda pisa sin haber sincronizado
  const o = await Q.per('Otra circulante', false), pa = await Q.per('Paula', false);
  const [t, id] = await L.entrega(jo, 'Dr. Prueba A', 'Paciente Prueba 41', [['guantes semper', 68, 4]]); await o.waitForTimeout(5500);
  await L.go(o, 'cx'); await L.a(o, 'cxcons', `[data-id="${id}"]`); await L.go(pa, 'cx'); await L.a(pa, 'cxcons', `[data-id="${id}"]`);
  await pa.fill('#cxq-68', '3'); await pa.locator('#cxq-68').blur(); await L.a(pa, 'cxsave'); await L.settle(pa);
  await o.fill('#cxq-68', '1'); await o.locator('#cxq-68').blur(); await L.a(o, 'cxsave'); const tt = await T(o); await o.waitForTimeout(3000);
  L.log('409 · Otra guarda 1 sin haber recibido el 3 de Paula -> aviso:', tt, '| franja:', (await bar(o)).slice(0, 200));
  L.log('  base:', L.sql(`select (data->'items')::text, data->'cons'->>'por' from docs where id='${id}'`), '| lo que muestra el celular de Otra para esa cirugía:', await o.evaluate(id => JSON.stringify((S.mov.find(m => m.id === id) || {}).items), id));
  await o.locator('#syncbar').click().catch(() => { }); await o.waitForTimeout(300); L.log('  detalle:', (await bar(o)).slice(0, 300));
  await o.waitForTimeout(6000); L.log('  6 s después, el celular de Otra muestra:', await o.evaluate(id => JSON.stringify((S.mov.find(m => m.id === id) || {}).items), id));
  await L.close();
})();
