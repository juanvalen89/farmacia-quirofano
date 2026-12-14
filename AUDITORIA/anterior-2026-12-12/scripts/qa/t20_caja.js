const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  await L.go(p,'caja'); L.log('CAJA:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,1500)); L.log(await L.inspect(p));
  await L.shot(p,'tmp-caja',true);
  await L.close();
})();
