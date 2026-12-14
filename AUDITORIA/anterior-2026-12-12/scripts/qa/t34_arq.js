const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='usd';render()}); await p.waitForTimeout(200);
  L.log('SALDOS:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,1600)); L.log((await L.inspect(p)).split('\n').filter(x=>!/cajatab/.test(x)).join('\n'));
  await L.close();
})();
