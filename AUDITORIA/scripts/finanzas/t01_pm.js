// T01: lectura de montos (pm) y cantidades (pq) con las funciones reales de la app.
const { local } = require('./h');
(async () => { const { browser, page } = await local();
  const casos = ["85.430","1.234.567,89","1,234.56","1,234","800,000","0.500","0,500","1.5","12.345","1234.567","-1.000","-500","1 234,56"," $ 150.000,50 ","U$S 1.200,50","1.200.50","1e3","١٢٣","1.000.000","10.5","100.50","0.1","5,","5.",".5","1.234,5,6","1'000","85430.5","550000.04999999993","2.5e-7"];
  const r = await page.evaluate(c => c.map(v => [v, pm(v), pq(v), pf(v)]), casos);
  console.log('entrada | pm (plata) | pq (cantidad) | pf');
  for (const x of r) console.log(JSON.stringify(x[0]).padEnd(26), '|', String(x[1]).padEnd(14), '|', String(x[2]).padEnd(12), '|', x[3]);
  // ida y vuelta: número guardado -> String() -> pm (lo usan "pagar lo que falta" y "repetir gasto fijo")
  const rt = await page.evaluate(() => [1234.567, 0.125, 12.345, 999.999, 85430.5, 1450.25, 2.5, 1500.125].map(n => [n, String(n), pm(String(n))]));
  console.log('IDA Y VUELTA String(n)->pm:', JSON.stringify(rt));
  await browser.close(); })();
