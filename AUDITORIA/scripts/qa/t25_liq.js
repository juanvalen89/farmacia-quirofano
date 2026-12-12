const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  await L.go(p,'mas','liq'); L.log('LIQ:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,2000)); L.log(await L.inspect(p));
  await L.shot(p,'17-liquidacion',true);
  await L.close();
})();
