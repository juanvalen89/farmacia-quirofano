const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const pg=L.sql("select id from docs where data->>'t'='pago' limit 1");
  await p.evaluate(id=>openSheet(shMov(id)),pg); await p.waitForTimeout(300); L.log('PAGO PROV (shMov):',(await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,300)); L.log(await L.inspect(p,'#sheet'));
  await p.evaluate(id=>openSheet(shCaja(id)),pg); await p.waitForTimeout(300); L.log('PAGO PROV (shCaja):',(await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,300)); L.log(await L.inspect(p,'#sheet'));
  await p.evaluate(()=>closeSheet()); await L.go(p,'mas','revm'); L.log('REVISAR MONTOS:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,1200)); await L.shot(p,'26-montos-para-revisar',true);
  await L.close();
})();
