// Caja 2: sueldos/aguinaldo/adelanto, gastos fijos, pagar facturas desde caja, conciliación de fin de mes, importar CSV, anular, solo lectura.
const L = require('./lib'); const fs = require('fs');
(async () => {
  const p = await L.open('Agustina Piccoli', { vp: { width: 1280, height: 900 } });
  const tab = async t => { await L.go(p, 'caja'); await p.evaluate(t => { cajaS().tab = t; render() }, t); await p.waitForTimeout(150); };
  const set = async (k, v) => { const sel = `[data-caja="${k}"]`; const tag = await p.locator(sel).first().evaluate(e => e.tagName + ':' + e.type); if (tag.startsWith('SELECT')) await p.selectOption(sel, v); else if (/checkbox/.test(tag)) await p.setChecked(sel, !!v); else await L.fill(p, sel, v); await p.waitForTimeout(60); };
  const save = async (act, n = 1) => { let t = ''; for (let i = 0; i < n; i++) { await L.a(p, act); t += (i ? ' || otra vez: ' : '') + await L.toast(p); } await L.settle(p); return t; };
  // SUELDOS
  const sue = async (o, n = 1) => { await tab('sue'); if (o.tipo) await set('s.tipo', o.tipo); for (const k in o) if (k !== 'tipo') await set('s.' + k, o[k]); const n0 = L.count('egr'); const t = await save('suesave', n); L.log('SUE', JSON.stringify(o), '->', t, '| egr nuevos', L.count('egr') - n0, L.count('egr') > n0 ? L.sql(`select data->>'cat',data->>'monto',data->>'medio',data->'sue'::text from docs where data->>'t'='egr' order by seq desc limit ${L.count('egr') - n0}`).replace(/\n/g, ' ; ') : ''); };
  await sue({ persona: '', dir: '100.000' }); await sue({ persona: 'Empleada Prueba 1', dir: '', sobre: '' }); await sue({ persona: 'Empleada Prueba 1', dir: 'abc' });
  await sue({ persona: 'Empleada Prueba 1', periodo: '2026-11', fecha: '2026-12-12', dir: '800.000', sobre: '200.000', medio: 'Transferencia' });
  await sue({ persona: 'Empleada Prueba 1', periodo: '2026-11', fecha: '2026-12-12', dir: '800.000', sobre: '200.000', medio: 'Transferencia' }, 1);   // repetido
  await sue({ tipo: 'Adelanto', persona: 'Empleada Prueba 1', periodo: '2026-12', fecha: '2026-12-12', dir: '300.000', cuotas: '0' });
  await sue({ tipo: 'Adelanto', persona: 'Empleada Prueba 1', periodo: '2026-12', fecha: '2026-12-12', dir: '300.000', cuotas: '3' });
  await sue({ tipo: 'Aguinaldo', persona: 'Empleada Prueba 1', periodo: '2026-12', fecha: '2026-12-12', dir: '400.000' });
  await tab('sue'); await set('s.persona', 'Empleada Prueba 1'); await set('s.tipo', 'Sueldo'); await set('s.periodo', '2026-12'); L.log('aviso adelanto al cargar sueldo dic:', ((await L.mainText(p)).match(/[^|\n]*adelanto[^|\n]*/gi) || []).slice(0, 4).join(' / ').slice(0, 500));
  await sue({ persona: 'Empleada Prueba 1', periodo: '2026-12', fecha: '2026-12-12', dir: '700.000', desc: '100.000' });
  await tab('sue'); L.log('PANTALLA SUELDOS:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(1100, 2300));
  // GASTO FIJO
  await tab('egr'); for (const [k, v] of Object.entries({ fecha: '2026-11-05', monto: '250.000', aquien: 'Alquiler Prueba SA', concepto: 'Alquiler', cat: 'Alquiler', medio: 'Transferencia', fijo: true })) await set('e.' + k, v); L.log('fijo nov ->', await save('cajaegr', 2));
  await tab('fij'); L.log('GASTOS FIJOS:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(700, 1300)); L.log(await L.inspect(p).then(t => t.split('\n').filter(x => /cajafi/.test(x)).join(' ; ')));
  if (await p.locator('[data-a=cajafijo]').count()) { await L.a(p, 'cajafijo'); L.log('repetir fijo -> form:', await p.inputValue('[data-caja="e.monto"]'), await p.inputValue('[data-caja="e.fecha"]'), await p.isChecked('[data-caja="e.fijo"]')); L.log('  guardar ->', await save('cajaegr', 2)); await tab('fij'); L.log('  pendientes fijos ahora:', await p.locator('[data-a=cajafijo]').count()); }
  if (await p.locator('[data-a=cajafin]').count()) { await L.a(p, 'cajafin'); await L.a(p, 'cajafinok'); L.log('dejar de repetir sin motivo ->', await L.toast(p)); await p.fill('#cj-finmot', 'Prueba QA'); await L.a(p, 'cajafinok'); L.log('dejar de repetir ->', await L.toast(p)); await L.settle(p); }
  // PAGAR FACTURAS desde caja
  await tab('pfac'); L.log('PAGAR FACTURAS:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(700, 1500)); L.log(await L.inspect(p).then(t => t.split('\n').filter(x => /pf|cajapf/.test(x)).slice(0, 16).join(' ; ')));
  await L.a(p, 'cajapf'); L.log('pagar sin marcar ->', await L.toast(p));
  const chk = p.locator('[data-pfsel]'); L.log('casillas:', await chk.count());
  if (await chk.count() >= 2) { await chk.nth(0).check(); await chk.nth(1).check(); await p.waitForTimeout(200); const n0 = L.count('pago'); await p.locator('[data-a=cajapf]').dblclick(); await p.waitForTimeout(800); L.log('pagar 2 facturas (dblclick) ->', await L.toast(p)); await L.settle(p); L.log('  pagos nuevos:', L.count('pago') - n0, L.sql("select data->>'prov',data->>'monto',data->>'medio',data->>'grp' is not null from docs where data->>'t'='pago' order by seq desc limit 2").replace(/\n/g, ' ; ')); }
  // CONCILIACIÓN fin de mes
  await tab('usd'); await L.a(p, 'ctassel', '[data-c="GAL"]'); await p.fill('#aq-f', '2026-11-30'); await p.fill('#aq-v', '4.000.000'); await p.fill('#aq-n', 'Prueba QA: resumen de noviembre'); await L.a(p, 'arqueo'); L.log('arqueo GAL 30/11 ->', await L.toast(p)); await L.settle(p);
  L.log('CONCILIACIÓN:', ((await L.mainText(p)).match(/CONCILIACIÓN DE FIN DE MES[\s\S]{0,330}/) || [''])[0].replace(/\n+/g, ' | '), '| saldo GAL:', await p.evaluate(() => ctaSaldo('GAL').s));
  // MOVIMIENTOS del mes y categorías
  await tab('mov'); L.log('MOVIMIENTOS:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(560, 1500));
  await tab('cat'); L.log('CATEGORÍAS:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(700, 1400));
  // anular una salida
  const e1 = L.sql("select id from docs where data->>'t'='egr' and data->>'concepto'='Service'"); await p.evaluate(id => openSheet(shCaja(id)), e1); await p.waitForTimeout(250); L.log('HOJA SALIDA:', (await L.sheetText(p)).replace(/\n+/g, ' | ').slice(0, 400));
  if (await p.locator('#sheet [data-a=anular]').count()) { await L.a(p, 'anular'); L.log('anular sin motivo ->', await L.toast(p)); await p.fill('#an-mot', 'Prueba QA'); await L.a(p, 'anular'); L.log('anular ->', await L.toast(p)); await L.settle(p); }
  // IMPORTAR CSV
  fs.writeFileSync('/tmp/audit2/qa_caja.csv', '﻿Fecha;Entrada o salida;Categoría;Concepto;A quién / de quién;Forma de pago;Factura;Pesos;Dólares;Cotización;Gasto fijo;Nota\r\n10/12/2026;Salida;Mantenimiento;Pintura;Pintor Prueba;Efectivo;B;120.000;;;;\r\n11/12/2026;Entrada;Cobros a médicos;;Dr. Prueba A;Transferencia;A;;500;1500;;\r\n32/13/2026;Salida;Varios;Fecha mala;X;Efectivo;;100;;;;\r\n11/12/2026;Salida;Varios;Sin monto;X;Efectivo;;;;;;\r\n11/12/2026;Entrada;Cobros a médicos;;Dr Prueva A;Efectivo;;90.000;;;;\r\n');
  await tab('imp'); await p.setInputFiles('#imp-file', '/tmp/audit2/qa_caja.csv'); await L.a(p, 'impleer', '', { wait: 800 }); L.log('IMPORTAR lectura:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(600, 1700));
  if (await p.locator('[data-a=impok]').count()) { const n0 = +L.sql("select count(*) from docs"); await p.locator('[data-a=impok]').dblclick(); await p.waitForTimeout(900); L.log('importar (dblclick) ->', await L.toast(p)); await L.settle(p); L.log('  docs nuevos:', +L.sql("select count(*) from docs") - n0, L.sql("select data->>'t',coalesce(data->>'aquien',data->>'med'),data->>'monto',data->>'usd',data->>'imp' from docs where data->>'imp' is not null order by seq").replace(/\n/g, ' ; '));
    await tab('imp'); await p.setInputFiles('#imp-file', '/tmp/audit2/qa_caja.csv'); await L.a(p, 'impleer', '', { wait: 800 }); L.log('  reimportar el mismo archivo:', ((await L.mainText(p)).match(/[^|\n]*(repetid|ya est|duplic|cargar)[^|\n]*/gi) || []).join(' / ').slice(0, 400)); }
  // DIRECTOR solo lectura
  const d = await L.open('Directores (solo ver)', { vp: { width: 1280, height: 900 } }); await L.go(d, 'caja'); L.log('DIRV caja botones:', (await L.inspect(d)).split('\n').filter(x => /^button/.test(x)).map(x => x.split('"')[1]).join(' | ').slice(0, 500));
  await L.close();
})();
