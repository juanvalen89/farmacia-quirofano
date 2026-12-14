// Cuentas de médicos, liquidación, cierre de semana y ajustes, reabrir. Pantalla real + verificación en base.
const Q = require('./lib2'); const { L, T, flat } = Q;
const liq = async (p, sem) => { await L.go(p, 'mas', 'liq'); if (sem) { await p.selectOption('#liq-mes', sem).catch(e => L.log('  (no está la semana ' + sem + ' en el selector)')); await p.waitForTimeout(250); } return flat(await L.mainText(p), 0, 3000); };
(async () => {
  // 0) volver a encender la clave del equipo desde la pantalla (Juan con su usuario personal)
  const j = await Q.per('Juan');
  if (L.sql("select v from ajustes where k='clave_comun'") === 'false') {
    await L.go(j, 'mas', 'dir'); await j.waitForTimeout(300); if (await j.locator('#dir-clave').count()) { await j.fill('#dir-clave', 'dir'); await L.a(j, 'dirlogin', '', { wait: 800 }); }
    await L.go(j, 'mas', 'users'); await j.waitForTimeout(800); if (await j.locator('[data-a=usrcarga]').count()) { await L.a(j, 'usrcarga'); await j.waitForTimeout(700); }
    await L.a(j, 'usrop', '[data-acc=clave-comun]', { wait: 800 }); L.log('volver a encender la clave del equipo ->', await T(j), '| ajuste:', L.sql("select v from ajustes where k='clave_comun'"));
  }
  const b = await Q.per('Johana', false), ag = await Q.per('Agustina Piccoli'), pa = await Q.per('Paula');
  // 1) cirugías: semana pasada (07 al 13/12) y esta (14/12)
  const mk = async o => { const r = await Q.cxDir(b, o); L.log('CX', JSON.stringify(o), '->', r.t, '| nuevos', r.nuevos); return r.id; };
  const a1 = await mk({ fecha: '2026-12-09', cir: 'Dr. Prueba A', pac: 'Paciente Prueba 11', prods: [[68, 2], [349, 1]] });
  const a2 = await mk({ fecha: '2026-12-10', cir: 'Dr. Prueba A', pac: 'Paciente Prueba 12', prods: [[68, 1]] });
  const b1 = await mk({ fecha: '2026-12-10', cir: 'Dra. Ejemplo B', pac: 'Paciente Prueba 13', prods: [[68, 1]] });
  const a3 = await mk({ fecha: '2026-12-14', cir: 'Dr. Prueba A', pac: 'Paciente Prueba 14', prods: [[68, 1]] });
  const sim = await mk({ fecha: '2026-12-14', cir: 'Dr Prueva A', pac: 'Paciente Prueba 15', prods: [[68, 1]], toques: 2 });
  await ag.waitForTimeout(6000);
  // 2) liquidación semana pasada
  const s1 = await ag.evaluate(() => semDe('2026-12-09')), s2 = await ag.evaluate(() => semDe('2026-12-14')); L.log('claves de semana:', s1, s2);
  L.log('LIQ sem pasada:', (await liq(ag, s1)).slice(0, 1200));
  const tot1 = await ag.evaluate(s => liqTot(s).tot, s1); L.log('totales calculados:', JSON.stringify(tot1));
  // detalle de un médico y de una cirugía
  await L.a(ag, 'liqmed', '[data-n="Dr. Prueba A"]'); L.log('LIQ Dr. Prueba A:', flat(await L.mainText(ag), 0, 700)); await L.a(ag, 'liqmed', '[data-n=""]');
  // cerrar: 1 toque, y doble toque rápido
  let n0 = L.count('cierre'); await L.a(ag, 'liqcerrar'); L.log('cerrar semana 1er toque ->', await T(ag), '| cierres', L.count('cierre') - n0);
  await ag.locator('[data-a=liqcerrar]').dblclick(); await ag.waitForTimeout(700); L.log('cerrar (2do toque, doble) ->', await T(ag)); await L.settle(ag); L.log('  cierres nuevos:', L.count('cierre') - n0, '|', L.last('cierre').slice(0, 500));
  L.log('LIQ cerrada:', (await liq(ag, s1)).slice(0, 900));
  // 3) cambios después del cierre: (a) anular una cirugía de la semana cerrada, (b) cargar otra con fecha de esa semana, (c) corregir consumo
  await L.go(pa, 'mas', 'mov'); await pa.waitForTimeout(5500); await pa.evaluate(id => openSheet(shMov(id)), a2); await pa.waitForTimeout(300);
  L.log('hoja de cx de semana cerrada (Paula):', flat(await L.sheetText(pa), 0, 500), '| botones:', (await L.inspect(pa, '#sheet')).split('\n').filter(x => /^button/.test(x)).map(x => x.split('"')[1]).join(' / '));
  if (await pa.locator('#sheet #an-mot').count()) { await pa.fill('#an-mot', 'Prueba QA: anulada después del cierre'); await L.a(pa, 'anular', '', {}); L.log('anular cx de semana cerrada ->', await T(pa)); await L.settle(pa); }
  const a4 = await mk({ fecha: '2026-12-11', cir: 'Dr. Prueba A', pac: 'Paciente Prueba 16', prods: [[68, 3]] });
  await ag.waitForTimeout(6000);
  L.log('LIQ cerrada tras cambios:', (await liq(ag, s1)).slice(0, 1100));
  L.log('LIQ semana actual (ajustes):', (await liq(ag, s2)).slice(0, 1500));
  L.log('ajustesPend sem actual:', JSON.stringify(await ag.evaluate(s => ajustesPend('sem', s), s2)), '| totales sem actual:', JSON.stringify(await ag.evaluate(s => liqTot(s).tot, s2)));
  // cuenta del médico: ¿el saldo coincide con lo cerrado + ajustes?
  await L.go(ag, 'mas', 'cta'); L.log('CUENTAS:', flat(await L.mainText(ag), 0, 700));
  const saldo = n => ag.evaluate(n => { const l = ctaLineas(n); return l.length ? l[l.length - 1].s : 0 }, n);
  L.log('saldo A:', await saldo('Dr. Prueba A'), '| saldo B:', await saldo('Dra. Ejemplo B'), '| saldo Prueva:', await saldo('Dr Prueva A'));
  // cerrar la semana actual (absorbe ajustes) y volver a mirar
  n0 = L.count('cierre'); await liq(ag, s2); await L.a(ag, 'liqcerrar'); const t1 = await T(ag); await L.a(ag, 'liqcerrar'); L.log('cerrar semana actual ->', t1, '||', await T(ag)); await L.settle(ag); L.log('  cierre:', L.last('cierre').slice(0, 600));
  // reabrir la semana pasada
  await liq(ag, s1); await L.a(ag, 'liqreabrir'); L.log('reabrir sin motivo ->', await T(ag));
  await ag.fill('#liq-remot', 'Prueba QA: cierre mal hecho'); await ag.locator('[data-a=liqreabrir]').dblclick(); await ag.waitForTimeout(700); L.log('reabrir con motivo (doble toque) ->', await T(ag)); await L.settle(ag);
  L.log('  cierres en base:', L.sql("select data->>'per', data->>'tipo', data->'anul'->>'motivo', data->'tot'::text, coalesce(data->'aj'::text,'') from docs where data->>'t'='cierre' order by seq").replace(/\n/g, ' ; '));
  L.log('LIQ sem pasada reabierta:', (await liq(ag, s1)).slice(0, 900));
  L.log('ajustesPend (sem pasada reabierta, la actual cerrada con ajuste absorbido):', JSON.stringify(await ag.evaluate(([a, b]) => ({ pasada: ajustesPend('sem', a), actual: ajustesPend('sem', b), sig: ajustesPend('sem', semDe('2026-12-21')) }), [s1, s2])));
  // volver a cerrar la semana pasada: ¿el ajuste ya absorbido se cobra dos veces?
  await L.a(ag, 'liqcerrar'); await L.a(ag, 'liqcerrar'); L.log('re-cerrar semana pasada ->', await T(ag)); await L.settle(ag);
  L.log('  cierres vivos:', L.sql("select data->>'per', data->'tot'::text, coalesce(data->'aj'::text,'') from docs where data->>'t'='cierre' and data->'anul' is null order by seq").replace(/\n/g, ' ; '));
  L.log('  suma de lo cerrado para Dr. Prueba A (cierres vivos) vs cuenta:', L.sql("select sum((data->'tot'->>'Dr. Prueba A')::numeric) from docs where data->>'t'='cierre' and data->'anul' is null"), 'vs', await saldo('Dr. Prueba A'));
  // por mes
  await L.go(ag, 'mas', 'liq'); await ag.selectOption('#liq-per', 'mes'); await ag.waitForTimeout(300); L.log('LIQ por mes:', flat(await L.mainText(ag), 0, 800));
  // ¿otros roles ven/cierran?
  await L.go(pa, 'mas', 'liq'); L.log('Paula (jefa) liq: botón cerrar', await pa.locator('[data-a=liqcerrar]').count(), 'reabrir', await pa.locator('[data-a=liqreabrir]').count(), '| texto:', flat(await L.mainText(pa), 0, 300));
  require('fs').writeFileSync('/tmp/audit2/qa/ids.json', JSON.stringify({ a1, a2, b1, a3, sim, a4, s1, s2 }));
  await L.close();
})();
