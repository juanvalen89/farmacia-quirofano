const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage(); const cdp=await ctx.newCDPSession(p); if(process.env.THR) await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.THR});
  const B='http://localhost:4003';
  await p.goto(B+'/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(),p.press('input[name=clave]','Enter')]);
  let bytes=0; p.on('response',async r=>{ if(r.url().includes('/api/docs')){ try{bytes+=(await r.body()).length}catch(e){} } });
  await p.evaluate(()=>localStorage.setItem('fq_user',JSON.stringify('Juan')));
  const t0=Date.now(); await p.goto(B+'/');
  await p.waitForFunction(()=>typeof S!=="undefined"&&S.synced&&S.mov.length>0,null,{timeout:120000});
  const tLoad=Date.now()-t0;
  const m=await p.evaluate(()=>{
    const T=f=>{const a=performance.now(); f(); return Math.round(performance.now()-a)};
    const out={mov:S.mov.length};
    out.compute=T(()=>compute());
    for(const [v,s] of [['inicio',null],['stock',null],['pedidos',null],['caja',null],['mas','cta'],['mas','liq'],['mas','control'],['mas','mov']]){S.view=v;S.sub=s;out['render_'+v+(s?'_'+s:'')]=T(()=>render())}
    let ls=0; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); ls+=k.length+localStorage.getItem(k).length}
    out.localStorageChars=ls; out.cacheKey=!!localStorage.getItem('fqs_cache'); out.cacheLen=(localStorage.getItem('fqs_cache')||'').length;
    return out});
  console.log(JSON.stringify({tLoadMs:tLoad, apiDocsBytes:bytes, ...m}));
  await b.close();
})();
