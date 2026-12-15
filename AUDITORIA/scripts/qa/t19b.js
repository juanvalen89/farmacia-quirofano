const Q = require('./lib2'); const { L, flat } = Q;
(async () => { const ag = await Q.per('Agustina Piccoli');
  L.log('alias vigentes:', JSON.stringify(await ag.evaluate(() => typeof ALIAS !== 'undefined' ? ALIAS : null)), '| cuentas (Cuenta de cada médico):', (await ag.evaluate(() => ctaMeds())).join(' / '));
  await L.go(ag, 'mas', 'rep'); L.log('Reportes › Total a facturar por médico:', flat(((await L.mainText(ag)).match(/TOTAL A FACTURAR POR MÉDICO[\s\S]{0,420}/) || [''])[0], 0, 420));
  await L.go(ag, 'mas', 'liq'); await ag.selectOption('#liq-per', 'mes'); await ag.waitForTimeout(300); L.log('Liquidación del mes › Por médico:', flat(((await L.mainText(ag)).match(/POR MÉDICO[\s\S]{0,420}/) || [''])[0], 0, 420));
  await L.close(); })();
