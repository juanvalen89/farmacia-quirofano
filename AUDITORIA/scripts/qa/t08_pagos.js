// Pagos a proveedor, cheques, sobrepago, anular factura con pagos / con NC, anular pago, Xubio sin claves.
const L = require('./lib');
(async () => {
  const p = await L.open('Agustina Piccoli', { vp: { width: 1280, height: 900 } });
  const F = q => L.sql(`select id from docs where data->>'t'='fac' and ${q} order by seq limit 1`);
  const fNC = F("data->>'nro'='00001-00000001' and data->>'prov'='Atramat'"), sh = async id => { await p.evaluate(id => openSheet(shFac(id)), id); await p.waitForTimeout(300); };
  const saldo = id => p.evaluate(id => { const f = ocById(id); return Math.round((f.total - facPagado(f)) * 100) / 100 }, id);
  const facs = L.sql("select id from docs where data->>'t'='fac' and data->>'nro'='00001-00000001' order by seq").split('\n');
  const conNC = facs[0], sinNC = facs[1]; let n0 = 0; const np = () => L.count('pago'); let chq = 'Cheque';
  if (!process.env.PARTE2) {
  for (const f of facs) L.log('fac', f, 'saldo', await saldo(f), 'NC aplicada', await p.evaluate(id => facNC(ocById(id)), f));
  
  await sh(conNC); L.log('HOJA FAC con NC:', (await L.sheetText(p)).replace(/\n+/g, ' | ').slice(0, 700)); L.log(await L.inspect(p, '#sheet'));
  
  // pago vacío = saldo; doble clic
  n0 = np(); await p.locator('#sheet [data-a=pagosave]').dblclick(); await p.waitForTimeout(600); L.log('pago por el saldo (dblclick) ->', await L.toast(p)); await L.settle(p); L.log('  nuevos', np() - n0, L.last('pago').slice(0, 260), '| saldo', await saldo(conNC));
  // anular factura pagada (FUN-03)
  await sh(conNC); await p.fill('#an-mot', 'Prueba QA').catch(() => L.log('sin campo an-mot')); if (await p.locator('#sheet [data-a=anular]').count()) { await L.a(p, 'anular', `[data-id="${conNC}"]`); L.log('FUN-03 anular factura con pago ->', await L.toast(p)); } await L.settle(p);
  L.log('  anul?', L.sql(`select data->'anul' is not null from docs where id='${conNC}'`));
  // sobrepago en la otra (FUN-08)
  await sh(sinNC); await p.fill('#pg-monto', '300.000'); n0 = np(); await L.a(p, 'pagosave'); L.log('FUN-08 pago 300.000 sobre 250.000,50 ->', await L.toast(p), '| nuevos', np() - n0); await p.fill('#pg-monto', '100.000'); await L.a(p, 'pagosave'); L.log('  pago 100.000 ->', await L.toast(p)); await L.settle(p); L.log('  nuevos', np() - n0, 'saldo', await saldo(sinNC));
  // pago con cheque y fecha de cobro futura
  await sh(sinNC); const medios = await p.evaluate(() => [...document.querySelectorAll('#pg-medio option')].map(o => o.value)); L.log('medios:', medios);
  chq = medios.find(m => /cheque/i.test(m)); await p.selectOption('#pg-medio', chq); await p.waitForTimeout(200); L.log(await L.inspect(p, '#sheet').then(t => t.split('\n').filter(x => /pg-/.test(x)).join(' ; ')));
  await p.fill('#pg-monto', '50.000'); await L.a(p, 'pagosave'); L.log('cheque sin datos ->', await L.toast(p), '| nuevos', np() - n0);
  }
  await sh(sinNC); await p.selectOption('#pg-medio', chq); await p.waitForTimeout(200); await p.fill('#pg-monto', '50.000');
  if (await p.locator('#pg-chF').count()) { await p.fill('#pg-chB', 'Banco Prueba'); await p.fill('#pg-chN', '00012345'); await p.fill('#pg-chF', '2027-01-20'); await L.a(p, 'pagosave'); L.log('cheque con cobro 20/01/27 ->', await L.toast(p)); await L.settle(p); L.log('  ', L.last('pago').slice(0, 330)); }
  // anular un pago desde la hoja
  await sh(sinNC); L.log('HOJA FAC pagos:', (await L.sheetText(p)).replace(/\n+/g, ' | ').slice(0, 800));
  const pg = L.sql(`select id from docs where data->>'t'='pago' and data->>'fac'='${sinNC}' order by seq limit 1`);
  await p.evaluate(id => openSheet(shMov(id)), pg); await p.waitForTimeout(300); L.log('HOJA PAGO:', (await L.sheetText(p)).replace(/\n+/g, ' | ').slice(0, 300));
  if (await p.locator('#sheet [data-a=anular]').count()) { await p.fill('#an-mot', 'Prueba QA pago mal cargado'); await p.locator('#sheet [data-a=anular]').dblclick(); await p.waitForTimeout(500); L.log('anular pago ->', await L.toast(p)); await L.settle(p); L.log('  saldo fac', await saldo(sinNC)); }
  // factura con NC aplicada y sin pagos: anularla
  const cov = F("data->>'nro'='00005-00000001'"); L.log('Covidien 5-1 saldo', await saldo(cov), 'NC', await p.evaluate(id => facNC(ocById(id)), cov));
  await sh(cov); await p.fill('#an-mot', 'Prueba QA anular factura con NC aplicada'); await L.a(p, 'anular', `[data-id="${cov}"]`); L.log('anular factura con NC aplicada ->', await L.toast(p)); await L.settle(p);
  const cov2 = F("data->>'nro'='00005-00000002'"); L.log('  ahora NC pasa a 5-2: saldo', await saldo(cov2), 'NC', await p.evaluate(id => facNC(ocById(id)), cov2));
  // pagar una NC
  const nc = F("data->>'nro'='00009-00000001'"); await sh(nc); L.log('HOJA NC Martorani:', (await L.sheetText(p)).replace(/\n+/g, ' | ').slice(0, 500));
  if (await p.locator('#pg-monto').count()) { await p.fill('#pg-monto', '5.000'); await L.a(p, 'pagosave'); L.log('pagar una NC ->', await L.toast(p)); await L.a(p, 'pagosave'); L.log('  2do ->', await L.toast(p)); await L.settle(p); L.log('  pagos sobre NC:', L.sql(`select count(*) from docs where data->>'fac'='${nc}'`)); }
  // Xubio sin claves
  await sh(cov2); L.log('Xubio: estado', JSON.stringify((await L.api('/api/xubio/estado', { cookie: await L.loginApi({ clave: 'prueba' }) })).data), '| botón:', await p.locator('#sheet [data-a=xubioenv]').count(), '| texto:', ((await L.sheetText(p)).match(/[^\n]*Xubio[^\n]*/gi) || []).join(' / ').slice(0, 300));
  if (await p.locator('#sheet [data-a=xubioenv]').count()) { await L.a(p, 'xubioenv', '', { wait: 1500 }); L.log('  enviar ->', await L.toast(p)); }
  await L.go(p, 'pedidos'); await p.evaluate(() => { S.pedTab = 'fac'; render() }); L.log('SALDOS:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(0, 500));
  await L.close();
})();
