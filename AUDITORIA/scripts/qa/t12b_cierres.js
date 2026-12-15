// Cierre de semana con cambios posteriores (ajustes), reabrir y volver a cerrar, cobro a otra cuenta, cargos y pagos de la cuenta del médico.
const Q = require('./lib2'); const { L, T, flat } = Q;
const liq = async (p, sem) => { await L.go(p, 'mas', 'liq'); await p.selectOption('#liq-per', 'sem'); await p.waitForTimeout(150); await p.selectOption('#liq-mes', sem).catch(e => L.log('  (no está la semana ' + sem + ')')); await p.waitForTimeout(250); return flat(await L.mainText(p), 0, 3000).replace(/ \| Descargar para Excel.*/, ''); };
(async () => {
  const b = await Q.per('Johana', false), ag = await Q.per('Agustina Piccoli'), pa = await Q.per('Paula');
  const W1 = '2026-11-30', W2 = '2026-12-07', W3 = '2026-12-14';
  const sync = () => ag.waitForTimeout(6000);
  const mk = async o => { const r = await Q.cxDir(b, o); L.log('CX', JSON.stringify(o), '->', r.t, '| nuevos', r.nuevos); return r.id; };
  const aj = () => ag.evaluate(([a, b, c]) => JSON.stringify({ [a]: ajustesPend('sem', a), [b]: ajustesPend('sem', b), [c]: ajustesPend('sem', c) }), [W1, W2, W3]);
  const saldo = n => ag.evaluate(n => { const l = ctaLineas(n); return l.length ? l[l.length - 1].s : 0 }, n);
  const cerrar = async w => { await liq(ag, w); if (!await ag.locator('[data-a=liqcerrar]').count()) { L.log('  (sin botón cerrar en ' + w + ')'); return; } await L.a(ag, 'liqcerrar'); const t = await T(ag); await L.a(ag, 'liqcerrar'); L.log('cerrar', w, '->', t.slice(0, 160), '||', await T(ag)); await L.settle(ag); };
  const reabrir = async (w, mot) => { await liq(ag, w); if (mot) await ag.fill('#liq-remot', mot); await L.a(ag, 'liqreabrir'); L.log('reabrir', w, mot ? 'con motivo' : 'sin motivo', '->', await T(ag)); await L.settle(ag); };
  const cier = () => L.sql("select data->>'per', case when data->'anul' is null then 'vivo' else 'reabierto' end, (data->'tot')::text, coalesce((data->'aj')::text,'-') from docs where data->>'t'='cierre' order by seq").replace(/\n/g, ' ; ');
  const sd = w => ag.evaluate(w => { const D = semDatos('Dr. Prueba D', w); return JSON.stringify({ ant: D.ant, cargos: D.cargos, pagos: D.pagos, cierre: D.cierre }) }, w);
  const c1 = await mk({ fecha: '2026-12-02', cir: 'Dr. Prueba D', pac: 'Paciente Prueba 21', prods: [[68, 1]], toques: 2 }); await sync();
  L.log('estado inicial de cierres:', cier());
  await reabrir(W2, 'Prueba QA: reabrir W2 para que sea la próxima abierta'); 
  await cerrar(W1); L.log('  ', cier()); const sd0 = await sd(W1);
  const c2 = await mk({ fecha: '2026-12-03', cir: 'Dr. Prueba D', pac: 'Paciente Prueba 22', prods: [[68, 1]] }); await sync();
  L.log('W1 cerrada, con cambio posterior:', (await liq(ag, W1)).slice(240, 1000));
  L.log('W2 abierta, ¿muestra el ajuste?:', (await liq(ag, W2)).slice(200, 1100));
  L.log('ajustes pendientes por semana:', await aj(), '| saldo D en su cuenta:', await saldo('Dr. Prueba D'));
  L.log('resumen semanal que recibe el médico (W1) antes y después del cambio — ¿quedó congelado al cerrar?:', sd0, '=>', await sd(W1));
  await cerrar(W2); L.log('  ', cier()); L.log('ajustes tras cerrar W2 (debe quedar absorbido):', await aj());
  await reabrir(W1, 'Prueba QA: reabrir con ajuste ya absorbido en W2'); L.log('ajustes con W1 reabierta:', await aj()); await cerrar(W1); L.log('  ', cier()); L.log('ajustes tras re-cerrar W1:', await aj());
  L.log('Dr. Prueba D: cuenta', await saldo('Dr. Prueba D'), '| suma de cierres vivos (tot + aj absorbidos):', L.sql("select coalesce(sum((data->'tot'->>'Dr. Prueba D')::numeric),0) from docs where data->>'t'='cierre' and data->'anul' is null"), '+', L.sql("select coalesce(sum((e.value->>'Dr. Prueba D')::numeric),0) from docs, jsonb_each(coalesce(data->'aj','{}'::jsonb)) e where data->>'t'='cierre' and data->'anul' is null"));
  L.log('W3:', (await liq(ag, W3)).slice(200, 900));
  // cobro a otra cuenta con un nombre nuevo PARECIDO escrito a mano
  await L.go(ag, 'mas', 'mov'); await ag.evaluate(id => openSheet(shCobra(id)), c2); await ag.waitForTimeout(300); await ag.fill('#cb-a', 'Dr Prueva D'); await ag.fill('#cb-mot', 'Prueba QA parecido'); await L.a(ag, 'cobrasave'); L.log('cobra a nombre PARECIDO nuevo ("Dr Prueva D") ->', await T(ag)); await L.settle(ag);
  L.log('  cuentas:', (await ag.evaluate(() => ctaMeds())).join(' / '));
  // CUENTA: cargos y pagos
  await L.go(ag, 'mas', 'cta'); await L.a(ag, 'ctamed', '[data-n="Dr. Prueba A"]'); L.log('CUENTA Dr. Prueba A:', flat(await L.mainText(ag), 0, 900));
  const cargo = async (o, n = 1) => { for (const k in o) { if (k === 'tipo') await ag.selectOption('#cg-tipo', o[k]); else await L.fill(ag, '#cg-' + k, o[k]); } const n0 = L.count('mcargo'); let t = ''; for (let i = 0; i < n; i++) { await L.a(ag, 'ctacargo'); t += (i ? ' || ' : '') + await T(ag); } await L.settle(ag); L.log('CARGO', JSON.stringify(o), '->', t, '| nuevos', L.count('mcargo') - n0, L.count('mcargo') > n0 ? L.sql("select data->>'tipo',data->>'monto',data->>'fecha',data->>'pac' from docs where data->>'t'='mcargo' order by seq desc limit 1") : ''); };
  await cargo({ tipo: 'ecg', pac: '' }); await cargo({ tipo: 'ecg', pac: 'Paciente Prueba 11' }); await cargo({ tipo: 'caf', pac: 'Paciente Prueba 11', monto: '' }); await cargo({ tipo: 'caf', pac: 'Paciente Prueba 11', monto: '3.500' }, 2);
  await cargo({ tipo: 'otro', pac: '', monto: '20.000', nota: '' }); await cargo({ tipo: 'saldo', pac: '', monto: '-100.000', nota: 'Saldo a favor anterior' }, 2); await cargo({ tipo: 'otro', pac: '', monto: '20.000', nota: 'Moto', fecha: '' }); await cargo({ tipo: 'otro', pac: '', monto: '20.000', nota: 'Moto', fecha: '2031-01-01' }, 2);
  const pago = async (o, n = 1, dbl) => { for (const k in o) { if (k === 'medio') await ag.selectOption('#cp-medio', o[k]); else await L.fill(ag, '#cp-' + k, o[k]); } const n0 = L.count('mcobro'); let t = ''; if (dbl) { await ag.locator('[data-a=ctapago]').dblclick(); await ag.waitForTimeout(600); t = await T(ag); } else for (let i = 0; i < n; i++) { await L.a(ag, 'ctapago'); t += (i ? ' || ' : '') + await T(ag); } await L.settle(ag); L.log('PAGO', JSON.stringify(o), dbl ? '(doble toque)' : '', '->', t, '| nuevos', L.count('mcobro') - n0, L.count('mcobro') > n0 ? L.sql("select data->>'monto',data->>'fecha',data->>'medio',coalesce((data->'cheq')::text,'') from docs where data->>'t'='mcobro' order by seq desc limit 1") : '', '| saldo', await saldo('Dr. Prueba A')); };
  await pago({ monto: '' }); await pago({ monto: 'abc' }); await pago({ monto: '-5' }); await pago({ monto: '0' }); await pago({ monto: '500.000', fecha: '' }); await pago({ monto: '500.000', fecha: '2026-12-12' }, 1, true);
  await pago({ monto: '99.000.000', fecha: '2026-12-12' }, 1); await pago({ monto: '300.000', fecha: '2026-12-12', medio: 'Cheque' }, 1);
  await pago({ monto: '1.000,50', fecha: '2026-12-12', medio: 'Efectivo' }, 2);
  // anular un pago desde la cuenta
  const pid = L.sql("select id from docs where data->>'t'='mcobro' and data->>'med'='Dr. Prueba A' order by seq desc limit 1"); await ag.evaluate(id => openSheet(shCargo(id)), pid); await ag.waitForTimeout(300); L.log('HOJA PAGO:', flat(await L.sheetText(ag), 0, 300));
  if (await ag.locator('#sheet [data-a=anular]').count()) { await L.a(ag, 'anular'); const t = await T(ag); await ag.fill('#an-mot', 'Prueba QA'); await L.a(ag, 'anular'); L.log('anular pago: sin motivo ->', t, '| con motivo ->', await T(ag)); await L.settle(ag); L.log('  saldo', await saldo('Dr. Prueba A')); }
  // verificación del saldo contra la base (suma independiente)
  L.log('CUENTA final:', flat(await L.mainText(ag), 0, 1500));
  // resumen semanal y mail (sin SMTP)
  const sb = await ag.locator('[data-a=semdoc]').count(); L.log('botones de resumen semanal:', sb); if (sb) { await ag.locator('[data-a=semdoc]').first().click(); await ag.waitForTimeout(900); L.log('HOJA RESUMEN:', flat(await L.sheetText(ag), 0, 700)); L.log('  botones:', (await L.inspect(ag, '#sheet')).split('\n').filter(x => /^button/.test(x)).map(x => x.split('"')[1]).join(' / ')); }
  require('fs').writeFileSync('/tmp/audit2/qa/ids2.json', JSON.stringify({ c1, c2 }));
  await L.close();
})();
