// Usuarios personales: FUN-02 (borrador viejo sobre cirugía cerrada), y qué hace el servidor cuando un perfil intenta grabar algo que no le toca
// (se fuerza desde la consola del navegador, como haría alguien curioso): ¿lo rechaza?, ¿avisa en pantalla?, ¿queda "apartado"?
const Q = require('./lib2'); const { L, T, flat } = Q;
(async () => {
  const jo = await Q.per('Johana', false), o = await Q.per('Otra circulante', false), pa = await Q.per('Paula', false);
  // FUN-02 con usuarios personales
  for (const espera of [0, 7000]) {
  const [t, id] = await L.entrega(jo, 'Dr. Prueba A', 'Paciente Prueba 31', [['guantes semper', 68, 4]]); L.log('ENTREGA ->', t, id);
  await o.waitForTimeout(5500); await pa.waitForTimeout(100);
  await L.go(o, 'cx'); await L.a(o, 'cxcons', `[data-id="${id}"]`);     // Otra abre "cargar lo usado" y lo deja abierto (borrador)
  await L.go(pa, 'cx'); await L.a(pa, 'cxcons', `[data-id="${id}"]`); await pa.fill('#cxq-68', '3'); await pa.locator('#cxq-68').blur(); await L.a(pa, 'cxsave'); L.log('Paula carga lo usado (3) ->', await T(pa)); await L.settle(pa);
  await jo.waitForTimeout(5500); await L.go(jo, 'cx'); await L.a(jo, 'cxcerrar', `[data-id="${id}"]`); await L.a(jo, 'cierreok'); L.log('Johana cierra ->', await T(jo)); await L.settle(jo);
  L.log('base:', L.sql(`select data->>'estado', (data->'items')::text, data->'cons'->>'por' from docs where id='${id}'`), '| stock 68:', await Q.stock(jo, 68));
  // sin esperar a que sincronice (borrador viejo de verdad) y esperando
  await o.waitForTimeout(espera); await o.fill('#cxq-68', '1').catch(e => L.log('Otra ya no tiene el campo')); await o.locator('#cxq-68').blur().catch(() => { });
  const r = await L.a(o, 'cxsave').catch(e => 'sin botón'); L.log('FUN-02 Otra guarda su borrador viejo (1), esperó ' + espera + ' ms, sobre la cirugía cerrada ->', r || await T(o)); await o.waitForTimeout(4000);
  L.log('  franja de estado:', flat(await o.locator('#modo').innerText().catch(() => ''), 0, 300), '| pantalla:', flat(await L.mainText(o), 0, 200));
  L.log('  base:', L.sql(`select data->>'estado', (data->'items')::text, data->'cons'->>'por' from docs where id='${id}'`), '| historial:', L.sql(`select string_agg(op||':'||usuario, ' > ' order by at) from doc_history where id='${id}'`), '| rechazos:', L.sql("select count(*) from doc_history where op like 'rech%' or col='rechazo'"));
  }
  // Escrituras forzadas desde la consola, por perfil
  const fuerza = async (p, n, docs) => { for (const [tag, d] of docs) { const antes = +L.sql(`select count(*) from docs where data->>'t'='${d.t}'`); const res = await p.evaluate(async d => { try { const r = await addDoc('mov', d); return 'addDoc devolvió ' + JSON.stringify(r) } catch (e) { return 'EXC ' + e.message } }, d); await p.waitForTimeout(2500); const tt = await T(p);
      L.log(`  ${n} fuerza ${tag}: ${res} | aviso: ${tt.slice(0, 120)} | franja: ${flat(await p.locator('#modo').innerText().catch(() => ''), 0, 200)} | guardó en base: ${+L.sql(`select count(*) from docs where data->>'t'='${d.t}'`) - antes}`); } };
  const D = [['salida de caja', { t: 'egr', fecha: '2026-12-12', monto: 1000, aquien: 'Prueba QA', concepto: 'forzado', cat: 'Varios', medio: 'Efectivo' }], ['pago de médico', { t: 'mcobro', med: 'Dr. Prueba A', fecha: '2026-12-12', monto: 1000, medio: 'Efectivo' }], ['factura', { t: 'fac', prov: 'Atramat', total: 1000, fecha: '2026-12-12', nro: '00009-00000099' }], ['precio de módulo', { t: 'modpr', esp: 'of', id: 'of', precio: 1 }], ['cierre de semana', { t: 'cierre', tipo: 'sem', per: '2026-11-16', tot: {}, c: {}, n: 0 }]];
  L.log('Otra circulante (circ2):'); await fuerza(o, 'Otra', D);
  L.log('Johana (circ):'); await fuerza(jo, 'Johana', D.slice(0, 3));
  const dv = await Q.per('Directores (solo ver)'); L.log('Directores (dirv):'); await fuerza(dv, 'Directores', [...D.slice(0, 2), ['cirugía', { t: 'cx', fecha: '2026-12-12', cirujano: 'Dr. Prueba A', estado: 'cerrada', items: [[68, 1, 800, 0, 0]], esp: 'Oftalmología', mod: 'of' }]]);
  L.log('  ¿qué ve Directores después? franja:', flat(await dv.locator('#modo').innerText().catch(() => ''), 0, 400));
  // ¿el aviso de "no se guardó" se puede despachar? ¿qué muestra?
  await o.locator('#modo').click().catch(() => { }); await o.waitForTimeout(400); L.log('Otra toca la franja roja:', flat(await o.locator('body').innerText(), 0, 500));
  L.log('rechazos registrados en el servidor:', L.sql("select op, usuario, left(body::text,110) from doc_history where col in ('rechazo','rechazos') or op like 'rech%' order by at desc limit 4").replace(/\n/g, ' ; '));
  // dirv / circ2: lo que reciben del servidor (tipos)
  for (const [n, p] of [['Otra circulante', o], ['Johana', jo], ['Directores (solo ver)', dv]]) L.log('tipos que recibe', n + ':', await p.evaluate(() => [...new Set(S.mov.map(m => m.t))].sort().join(' ')));
  // jefa: ¿puede anular lo de otro? circ: ¿puede anular lo de otro?
  const cxA = L.sql("select id from docs where data->>'t'='cx' and data->>'por'='Johana' and data->'anul' is null and data->>'estado'='cerrada' and data->>'pac'<>'Paciente Prueba 31' order by seq desc limit 1");
  await o.evaluate(id => openSheet(shMov(id)), cxA); await o.waitForTimeout(300); L.log('Otra circulante abre una cirugía de Johana: ¿botón anular?', await o.locator('#sheet [data-a=anular]').count(), '| ¿ve precios?', /\$/.test(await L.sheetText(o)));
  const res = await o.evaluate(async id => { try { return JSON.stringify(await updDoc('mov', id, { anul: { por: S.user, ts: new Date().toISOString(), motivo: 'forzado' } })) } catch (e) { return 'EXC ' + e.message } }, cxA); await o.waitForTimeout(2500);
  L.log('  Otra fuerza la anulación ->', res, '| franja:', flat(await o.locator('#modo').innerText().catch(() => ''), 0, 200), '| anulada en base:', L.sql(`select data->'anul' is not null from docs where id='${cxA}'`));
  await L.close();
})();
