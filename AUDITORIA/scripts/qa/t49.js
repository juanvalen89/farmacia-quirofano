const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='mov';render()}); const t=await L.mainText(p);
  L.log('caja mes muestra pago GF Sur $1.000?', /GF Sur[^\n]*\n?[^\n]*1\.000/.test(t), '| salió en pesos:', t.match(/\$ [\d.]+\s*\n?\s*salió en pesos/)?.[0].replace(/\n/g,' '));
  await p.evaluate(()=>{cajaS().tab='usd';render()}); L.log('saldos:',(await L.mainText(p)).replace(/\n+/g,' | ').match(/SALDO DE CADA CUENTA \| (.{0,110})/)?.[1]);
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab='fac';render()}); L.log('prov:',(await L.mainText(p)).replace(/\n+/g,' | ').match(/GF Sur \| Facturado.{0,60}/)?.[0]);
  await L.close();
})();
