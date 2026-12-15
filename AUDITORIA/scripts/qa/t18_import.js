// Importaciones: Caja (CSV y Excel .xlsx), historial de cuentas de médicos (JSON, solo Juan), datos de Dirección (JSON), planilla de sueldos (.xlsx inválido).
const Q = require('./lib2'); const { L, T, flat } = Q; const D = '/tmp/audit2/qa/imp/';
(async () => {
  const ag = await Q.per('Agustina Piccoli'); const errs = []; ag.on('pageerror', e => errs.push(e.message.slice(0, 150)));
  const tab = async t => { await L.go(ag, 'caja'); await ag.evaluate(t => { cajaS().tab = t; render() }, t); await ag.waitForTimeout(150); };
  const leer = async f => { await tab('imp'); await ag.setInputFiles('#imp-file', D + f); await L.a(ag, 'impleer', '', { wait: 1200 }); return flat(await L.mainText(ag), 0, 4000).replace(/^.*?IMPORTAR/i, 'IMPORTAR').replace(/ \| Mes \| Cargá cada pago.*/, ''); };
  await tab('imp'); await L.a(ag, 'impleer'); L.log('importar sin archivo ->', await T(ag));
  L.log('CSV lectura:', (await leer('caja.csv')).slice(0, 2300));
  const n0 = +L.sql("select count(*) from docs");
  if (await ag.locator('[data-a=impok]').count()) { await ag.locator('[data-a=impok]').dblclick(); await ag.waitForTimeout(1500); L.log('CSV importar (doble toque) ->', await T(ag)); await L.settle(ag); L.log('  registros nuevos:', +L.sql("select count(*) from docs") - n0, '|', L.sql("select data->>'t', coalesce(data->>'aquien',data->>'med',data->>'de'), data->>'monto', data->>'usd', data->>'tc', data->>'fecha', data->>'cat', data->>'medio', data->>'fijo' from docs where data->>'imp' is not null order by seq").replace(/\n/g, ' ; ')); }
  L.log('CSV otra vez el mismo archivo:', (await leer('caja.csv')).slice(0, 700));
  L.log('XLSX lectura:', (await leer('caja.xlsx')).slice(0, 900));
  if (await ag.locator('[data-a=impok]').count()) { const n1 = +L.sql("select count(*) from docs"); await L.a(ag, 'impok', '', { wait: 1500 }); L.log('XLSX importar ->', await T(ag)); await L.settle(ag); L.log('  nuevos:', +L.sql("select count(*) from docs") - n1, '|', L.sql("select data->>'t', coalesce(data->>'aquien',data->>'med'), data->>'monto', data->>'usd', data->>'fecha' from docs where data->>'imp'='caja.xlsx' order by seq").replace(/\n/g, ' ; ')); }
  L.log('archivo que no es Excel:', (await leer('falso.xlsx')).slice(0, 300));
  // efecto en la cuenta del médico y en el saldo de caja
  L.log('cuentas de médicos tras importar:', (await ag.evaluate(() => ctaMeds())).join(' / '));
  // planilla de sueldos con un archivo inválido
  await tab('sue'); if (await ag.locator('#liq-file').count()) { await ag.setInputFiles('#liq-file', D + 'falso.xlsx'); await L.a(ag, 'liqleer', '', { wait: 900 }); L.log('planilla de sueldos inválida ->', ((await L.mainText(ag)).match(/No pude leer[^\n]*/) || [await T(ag)])[0]); await ag.setInputFiles('#liq-file', D + 'caja.xlsx'); await L.a(ag, 'liqleer', '', { wait: 900 }); L.log('planilla de sueldos con otro Excel ->', ((await L.mainText(ag)).match(/(No pude|No encontr)[^\n]*/) || [await T(ag)])[0]); }
  // historial (solo Juan)
  const j = await Q.per('Juan'); j.on('pageerror', e => errs.push('Juan: ' + e.message.slice(0, 150))); await j.evaluate(() => { S.cta = { med: null } });
  const hist = async f => { await L.go(j, 'mas', 'cta'); await j.setInputFiles('#hist-file', D + f); const n = +L.sql("select count(*) from docs"); await j.locator('[data-a=histimp]').dblclick(); await j.waitForTimeout(2500); const t = await T(j); await L.settle(j); L.log('HISTORIAL', f, '(doble toque) ->', t, '| registros nuevos:', +L.sql("select count(*) from docs") - n); };
  await L.go(j, 'mas', 'cta'); await L.a(j, 'histimp'); L.log('historial sin archivo ->', await T(j));
  await hist('roto.json'); await hist('hist_mal.json'); await hist('hist.json'); await hist('hist.json');
  L.log('  en base:', L.sql("select id, data->>'t', data->>'fecha', data->>'monto', data->>'mod', data->>'usd', data->>'tc' from docs where id like 'h-qa%' order by id").replace(/\n/g, ' ; '));
  await j.evaluate(() => { S.cta = { med: 'Dr. Historial Prueba' } }); await L.go(j, 'mas', 'cta'); L.log('CUENTA del historial:', flat(await L.mainText(j), 0, 900));
  await L.go(j, 'inicio'); L.log('Inicio de Juan tras el historial:', /Avisale a Juan/.test(await L.mainText(j)) ? 'ROTO: ' + flat(await L.mainText(j), 0, 250) : 'abre');
  // Dirección: importar datos
  await L.go(j, 'mas', 'dir'); await j.waitForTimeout(400); if (await j.locator('#dir-clave').count()) { await j.fill('#dir-clave', 'dir'); await L.a(j, 'dirlogin', '', { wait: 900 }); }
  await j.locator('[data-a=dirtab][data-t=dat]').first().click(); await j.waitForTimeout(600); L.log('DIR Datos:', flat(await L.mainText(j), 300, 900));
  if (await j.locator('#dir-imp').count()) { await j.setInputFiles('#dir-imp', D + 'roto.json'); await L.a(j, 'dirimp', '', { wait: 700 }); L.log('DIR importar roto ->', await T(j)); await j.setInputFiles('#dir-imp', D + 'dir.json'); await L.a(j, 'dirimp', '', { wait: 1200 }); L.log('DIR importar valores raros ("abc", -5) ->', await T(j));
    for (const t of ['sem', 'eq', 'apo', 'hora', 'simu']) { await j.locator(`[data-a=dirtab][data-t="${t}"]`).first().click(); await j.waitForTimeout(400); const tx = await L.mainText(j); L.log('   DIR', t, /Avisale a Juan/.test(tx) ? 'ROTA' : 'abre', /NaN|undefined|Infinity/.test(tx) ? '<<< ' + tx.match(/.{0,70}(NaN|undefined|Infinity).{0,30}/)[0].replace(/\n/g, ' | ') : ''); } }
  L.log('errores de página:', errs.join(' ; ') || 'ninguno');
  await L.close();
})();
