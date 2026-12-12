// Cuenta compute()/render() por cada cambio remoto (1 registro nuevo de otro celular)
const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage(); const cdp=await ctx.newCDPSession(p); if(process.env.THR) await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.THR});
  const B='http://localhost:4003';
  await p.goto(B+'/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(),p.press('input[name=clave]','Enter')]);
  await p.evaluate(()=>localStorage.setItem('fq_user',JSON.stringify('Juan')));
  await p.goto(B+'/'); await p.waitForFunction(()=>typeof S!=="undefined"&&S.synced&&S.mov.length>0,null,{timeout:120000}); await p.waitForTimeout(3000);
  await p.evaluate(()=>{window.__c=0;window.__r=0;window.__ms=0;const oc=compute,or=render;window.compute=function(){__c++;const a=performance.now();oc();__ms+=performance.now()-a};window.render=function(){__r++;const a=performance.now();or();__ms+=performance.now()-a}});
  await p.evaluate(async()=>{await fetch('/api/write',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ops:[{k:'q',op:'set',col:'mov',id:'arq-remoto-'+Date.now(),data:{t:'aj',prod:5,delta:-1,tipo:'Rotura',motivo:'prueba',por:'Brenda',ts:new Date().toISOString()}}]})})});
  await p.waitForTimeout(15000);
  console.log(JSON.stringify(await p.evaluate(()=>({computes:__c,renders:__r,msTotal:Math.round(__ms),mov:S.mov.length}))));
  await b.close();
})();
