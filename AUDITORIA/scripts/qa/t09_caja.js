// Caja: arqueos, salidas, entradas (médico parecido, dólares, cheques), pases, sueldos, conciliación.
const L = require('./lib');
(async () => {
  const p = await L.open('Agustina Piccoli', { vp: { width: 1280, height: 900 } });
  const tab = async t => { await L.go(p, 'caja'); await p.evaluate(t => { cajaS().tab = t; render() }, t); await p.waitForTimeout(150); };
  const sal = () => p.evaluate(() => Object.fromEntries(Object.keys(CTAS).map(c => { const x = ctaSaldo(c); return [c, x.s + (x.pe ? ' (+' + x.pe + ' por acreditar)' : '') + (x.ps ? ' (-' + x.ps + ' por debitar)' : '')] })));
  const set = async (k, v) => { const sel = `[data-caja="${k}"]`; const tag = await p.locator(sel).first().evaluate(e => e.tagName + ':' + e.type); if (tag.startsWith('SELECT')) await p.selectOption(sel, v); else if (/checkbox/.test(tag)) await p.setChecked(sel, !!v); else await L.fill(p, sel, v); await p.waitForTimeout(60); };
  const save = async (act, n = 1) => { let t = ''; for (let i = 0; i < n; i++) { await L.a(p, act); t += (i ? ' || otra vez: ' : '') + await L.toast(p); } await L.settle(p); return t; };
  L.log('saldos al empezar:', await sal());
  // ARQUEOS iniciales
  const arq = async (c, f, v, nota = '', dbl = false) => { await tab('usd'); await L.a(p, 'ctassel', `[data-c="${c}"]`); await p.fill('#aq-f', f); await p.fill('#aq-v', v); await p.fill('#aq-n', nota); const n0 = L.count('arqueo'); if (dbl) { await p.locator('[data-a=arqueo]').dblclick(); await p.waitForTimeout(500) } else await L.a(p, 'arqueo'); const t = await L.toast(p); await L.settle(p); L.log('ARQUEO', c, f, JSON.stringify(v), JSON.stringify(nota), '->', t, '| nuevos', L.count('arqueo') - n0, L.count('arqueo') > n0 ? L.sql("select data->>'contado',data->>'esperado',data->>'dif',data->>'ini' from docs where data->>'t'='arqueo' order by seq desc limit 1") : ''); };
  await arq('ARS', '2026-12-13', ''); await arq('ARS', '2026-12-13', 'abc'); await arq('ARS', '2026-12-13', '1.000.000', '', true);
  await arq('GAL', '2026-12-12', '5.000.000'); await arq('USD', '2026-12-12', '2.000');
  L.log('saldos tras arqueos:', await sal());
  // SALIDAS
  const egr = async (o, n = 1) => { await tab('egr'); for (const k in o) await set('e.' + k, o[k]); const n0 = L.count('egr'); const t = await save('cajaegr', n); L.log('EGR', JSON.stringify(o), '->', t, '| nuevos', L.count('egr') - n0, L.count('egr') > n0 ? L.sql("select data->>'monto',data->>'usd',data->>'tc',data->>'medio',data->>'fecha',data->'cheq'::text from docs where data->>'t'='egr' order by seq desc limit 1") : ''); };
  await egr({ monto: '' }); await egr({ monto: 'abc', aquien: 'Frío Prueba SRL', concepto: 'Arreglo aire' }); await egr({ monto: '-500', aquien: 'Frío Prueba SRL', concepto: 'Arreglo aire' });
  await egr({ monto: '85.430', aquien: '', concepto: 'Arreglo aire' });
  await egr({ fecha: '2026-12-13', monto: '85.430', aquien: 'Frío Prueba SRL', concepto: 'Arreglo aire', cat: 'Mantenimiento', medio: 'Efectivo' }, 1);
  L.log('  FUN-04 saldos (salida en efectivo el MISMO día del arqueo, sin confirmar):', await sal());
  await save('cajaegr'); L.log('  confirmada. egr:', L.count('egr'), 'saldos:', await sal());
  await egr({ fecha: '2026-12-14', monto: '100.000', aquien: 'Frío Prueba SRL', concepto: 'Service', cat: 'Mantenimiento', medio: 'Efectivo' }, 2); L.log('  saldos (salida fechada mañana 14/12):', await sal());
  await egr({ fecha: '2026-12-13', monto: '500', aquien: 'Kiosco Prueba', concepto: 'Varios', medio: 'Transferencia' }, 2);
  await egr({ fecha: '2026-12-13', moneda: 'USD', monto: '100', aquien: 'Proveedor Prueba USD', concepto: 'Repuesto', medio: 'Efectivo' }, 1).catch(e => L.log('sin campo moneda en salida:', e.message.slice(0, 80)));
  L.log('saldos:', await sal());
  // ENTRADAS
  const ing = async (o, n = 1) => { await tab('ing'); if (o.tipo) await set('i.tipo', o.tipo); if (o.moneda) await set('i.moneda', o.moneda); if (o.medio) await set('i.medio', o.medio); for (const k in o) if (!['tipo', 'moneda', 'medio'].includes(k)) await set('i.' + k, o[k]); const n0 = L.count('mcobro') + L.count('ingr'); const t = await save('cajaing', n); const n1 = L.count('mcobro') + L.count('ingr'); L.log('ING', JSON.stringify(o), '->', t, '| nuevos', n1 - n0, n1 > n0 ? L.sql("select data->>'t',data->>'med',data->>'monto',data->>'usd',data->>'tc',data->>'medio',data->'cheq'::text from docs where data->>'t' in ('mcobro','ingr') order by seq desc limit 1") : ''); };
  await ing({ med: '', monto: '500.000' });
  await ing({ med: 'Dr. Prueba A', monto: '500.000', fecha: '2026-12-14', medio: 'Efectivo' });
  await ing({ med: 'dr prueba a', monto: '200.000', fecha: '2026-12-14', medio: 'Transferencia' }, 2);     // parecido -> confirma
  await ing({ med: 'Dr. Prueba A', moneda: 'USD', monto: '300', fecha: '2026-12-14', medio: 'Efectivo' });
  await ing({ med: 'Dr. Prueba A', moneda: 'USD', monto: '300', tc: '1.500', fecha: '2026-12-14', medio: 'Efectivo' });
  await ing({ med: 'Dr. Prueba A', monto: '400.000', fecha: '2026-12-14', medio: 'Cheque', chB: 'Banco Prueba', chN: '777', chF: '2027-01-15' });
  await ing({ med: 'Dr. Prueba A', monto: '150.000', fecha: '2026-12-14', medio: 'E-cheq', chB: 'Banco Prueba', chN: '778', chF: '2026-12-12' });   // cobro anterior al arqueo de banco (12/12)
  await ing({ tipo: 'otro', de: '', monto: '1.000.000' }); await ing({ tipo: 'otro', de: 'Socio Prueba', monto: '1.000.000', fecha: '2026-12-14', medio: 'Transferencia', nota: 'Aporte' });
  L.log('saldos:', await sal());
  await tab('usd'); await L.a(p, 'ctassel', '[data-c="GAL"]'); L.log('PANTALLA GAL:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(900, 2300));
  await L.shot(p, '02-caja-saldos-cheques');
  // PASES
  const tr = async (o, n = 1) => { await tab('usd'); for (const k of ['de', 'a']) await set('tr.' + k, o[k]); for (const k in o) if (!['de', 'a'].includes(k)) await set('tr.' + k, o[k]); const n0 = L.count('transf'); const t = await save('transf', n); L.log('PASE', JSON.stringify(o), '->', t, '| nuevos', L.count('transf') - n0, '| saldos', JSON.stringify(await sal())); };
  await tr({ de: 'ARS', a: 'ARS', monto: '1000', fecha: '2026-12-14' }).catch(e => L.log('pase a la misma cuenta: no se puede elegir'));
  await tr({ de: 'ARS', a: 'GAL', monto: '', fecha: '2026-12-14' });
  await tr({ de: 'ARS', a: 'GAL', monto: '1.000.000', fecha: '2026-12-13' });        // FUN-04: misma fecha que arqueo de ARS (13/12) y posterior al de GAL (12/12)
  await tr({ de: 'ARS', a: 'GAL', monto: '9.000.000', fecha: '2026-12-14' });        // mayor que el saldo
  await tr({ de: 'USD', a: 'ARS', monto: '100', fecha: '2026-12-14' }); await tr({ de: 'USD', a: 'ARS', monto: '100', montoA: '150.000', fecha: '2026-12-14' });
  // arqueo con diferencia
  await arq('ARS', '2026-12-14', '100.000'); await arq('ARS', '2026-12-14', '100.000', 'Prueba QA: diferencia');
  await arq('ARS', '2026-12-10', '5'); // arqueo con fecha anterior al último
  L.log('saldos finales:', await sal());
  L.log('arqueos:', L.sql("select data->>'cta',data->>'fecha',data->>'contado',data->>'esperado',data->>'dif' from docs where data->>'t'='arqueo' order by seq").replace(/\n/g, ' ; '));
  await L.close();
})();
