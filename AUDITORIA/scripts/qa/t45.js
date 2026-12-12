const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  L.log('cuenta Dr. Prueba D:',JSON.stringify(await p.evaluate(()=>ctaLineas("Dr. Prueba D").map(x=>({f:x.f,v:x.v,s:x.s})))));
  await L.go(p,'mas','liq'); L.log('LIQ semana:',(await L.mainText(p)).replace(/\n+/g,' | ').match(/POR MÉDICO.{0,400}/)?.[0]);
  await p.evaluate(()=>{S.cta={med:"Dr. Prueba D"};S.view='mas';S.sub='cta';render()}); await p.waitForTimeout(300);
  L.log('CTA D:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,700)); await L.shot(p,'27-cirugia-sin-fecha-cuenta',false);
  await L.close();
})();
