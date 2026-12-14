// Facturas de proveedor, duplicadas, nota de crédito, dólares, pagos, anulaciones y Xubio sin claves.
const L = require('./lib');
(async () => {
  const p = await L.open('Agustina Piccoli', { vp: { width: 1280, height: 900 } });
  const nfac = () => L.count('fac');
  let NF = 0; const fac = async (o) => { if (++NF <= +(process.env.SKIP || 0)) return; await L.go(p, 'pedidos'); await p.evaluate(() => { S.pedTab = 'fac'; S.fac = { prov: '', nro: '', fecha: today(), total: '', oc: '' }; render() });
    if (o.prov) await p.selectOption('#fac-prov', o.prov); await L.fill(p, '#fac-nro', o.nro || ''); if (o.fecha !== undefined) await L.fill(p, '#fac-fecha', o.fecha);
    if (o.mon) await p.selectOption('[data-fac=mon]', o.mon); if (o.tc !== undefined) await L.fill(p, '#fac-tc', o.tc);
    await L.fill(p, '#fac-total', o.total);
    await p.evaluate(() => document.querySelectorAll('#main details').forEach(d => d.open = true)); if (o.tipo) await p.selectOption('[data-fac=i_tipo]', o.tipo); if (o.letra) await p.selectOption('[data-fac=i_letra]', o.letra);
    for (const k of ['n21', 'iva21', 'piibb', 'vto', 'cuit']) if (o[k] !== undefined) await p.evaluate(() => document.querySelectorAll('#main details').forEach(d => d.open = true)), await L.fill(p, `[data-fac=i_${k}]`, o[k]);
    const n0 = nfac(); await L.a(p, 'facsave'); let t = await L.toast(p); for (let i = 0; i < (o.again || 0); i++) { await L.a(p, 'facsave'); t += ' || otra vez: ' + await L.toast(p); } await L.settle(p); const n1 = nfac();
    L.log('FAC', JSON.stringify(o), '->', t, '| nuevas', n1 - n0, n1 > n0 ? L.sql("select data->>'total', data->>'fecha', data->>'nro', data->>'usd', data->>'tc', data->'imp'::text from docs where data->>'t'='fac' order by seq desc limit 1") : ''); };
  await fac({ nro: '1-1', total: '1000' });
  await fac({ prov: 'Atramat', nro: '1-1', total: '' });
  await fac({ prov: 'Atramat', nro: '1-1', total: 'abc' });
  await fac({ prov: 'Atramat', nro: '1-1', total: '-5000' });
  await fac({ prov: 'Atramat', nro: '1-1', total: '$ 250.000,50' });
  await fac({ prov: 'Atramat', nro: 'A 0001-00000001', total: '250.000,50' });            // FUN-05 duplicada
  await fac({ prov: 'Atramat', nro: '0001-00000001', total: '250.000,50', again: 1 });    // confirmada
  await fac({ prov: 'Atramat', nro: '', total: '10.000' }); await fac({ prov: 'Atramat', nro: '', total: '10.000' });  // sin número, dos veces
  await fac({ prov: 'GF Sur', nro: '2-9', total: '85.43', again: 1 });
  await fac({ prov: 'GF Sur', nro: '2-11', total: '19.364', fecha: '2099-01-01' });
  await fac({ prov: 'GF Sur', nro: '2-12', total: '19.364', fecha: '' });
  await fac({ prov: 'GF Sur', nro: 'FC123', total: '19.364', letra: 'A' });
  await fac({ prov: 'GF Sur', nro: '2-13', total: '121.000', n21: '100.000', iva21: '21.000', letra: 'A', cuit: '30-11111111-1' });
  await fac({ prov: 'GF Sur', nro: '2-14', total: '130.000', n21: '100.000', iva21: '21.000', letra: 'A' });
  // dólares
  await fac({ prov: 'Covidien', nro: '5-1', total: '1.000', mon: 'USD' });
  await fac({ prov: 'Covidien', nro: '5-1', total: '1.000', mon: 'USD', tc: 'abc' });
  await fac({ prov: 'Covidien', nro: '5-1', total: '1.000', mon: 'USD', tc: '1.500' });
  await fac({ prov: 'Covidien', nro: '5-2', total: '1.210', mon: 'USD', tc: '1.500', n21: '1.000', iva21: '210' });
  // nota de crédito
  await fac({ prov: 'Atramat', nro: '1-50', total: '50.000,50', tipo: 'Nota de crédito' });
  await fac({ prov: 'Atramat', nro: '1-50', total: '50.000,50', tipo: 'Nota de crédito' });           // NC repetida
  await fac({ prov: 'Martorani', nro: '9-1', total: '30.000', tipo: 'Nota de crédito' });             // NC sin facturas
  await fac({ prov: 'Covidien', nro: '5-9', total: '100', mon: 'USD', tc: '1.600', tipo: 'Nota de crédito' });
  await L.go(p, 'pedidos'); await p.evaluate(() => { S.pedTab = 'fac'; render() }); L.log('PANTALLA FAC:', (await L.mainText(p)).replace(/\n+/g, ' | ').slice(0, 1900));
  await L.shot(p, '01-facturas-nc-usd');
  L.log('saldos en app:', await p.evaluate(() => { const o = {}; for (const f of vivos('fac')) o[f.prov] = Math.round(((o[f.prov] || 0) + f.total - facPagado(f)) * 100) / 100; return o }));
  await L.close();
})();
