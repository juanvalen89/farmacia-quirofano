const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  await L.go(p,'mas','cta'); L.log('CTA LISTA:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,1200)); L.log(await L.inspect(p));
  await L.a(p,'ctamed','[data-n="Dr. Prueba A"]').catch(e=>L.log('no ctamed'));
  L.log('CTA MED:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,2500)); L.log(await L.inspect(p));
  await L.shot(p,'16-cuenta-medico',true);
  await L.close();
})();
