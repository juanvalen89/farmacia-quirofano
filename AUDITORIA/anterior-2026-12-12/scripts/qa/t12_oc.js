const L=require('./lib');
(async()=>{
  const b=await L.open('Johana');
  await L.go(b,'pedidos');
  // faltante manual con cantidad rara
  await b.fill('#pk-ped','vicryl'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="168"]');
  await b.fill('#ped-cant','-2'); await L.a(b,'pedadd'); L.log('ped cant -2 ->',await L.toast(b));
  await b.fill('#ped-cant','1.000'); await b.selectOption('#ped-prov','Atramat'); await L.a(b,'pedadd'); L.log('ped cant 1.000 ->',await L.toast(b));
  await L.settle(b); L.log('DB ped manual:',L.sql("select data->>'cant', data->>'prov' from docs where data->>'t'='ped' and not (data ? 'auto') order by seq desc limit 1"));
  // otro faltante: guantes 7 a Atramat, cant 20
  await b.fill('#pk-ped','guantes 7'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="68"]');
  await b.fill('#ped-cant','20'); await b.selectOption('#ped-prov','Atramat'); await L.a(b,'pedadd'); await L.settle(b);
  // auto Abbocath -> GF Sur
  await b.selectOption('#pp-auto-4-i0','GF Sur'); await b.waitForTimeout(500); await L.settle(b);
  await L.go(b,'pedidos'); L.log('COMPRAS:',(await L.mainText(b)).replace(/\n+/g,' | ').slice(0,900));
  L.log((await L.inspect(b)).split('\n').filter(x=>/oc|rev/.test(x)).join('\n'));
  await L.shot(b,'09-compras-lista');
  await L.close();
})();
