// Prueba: con la base grande, ¿qué pasa al recargar la app en el mismo celular?
const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
  const B='http://localhost:4003';
  await p.goto(B+'/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(),p.press('input[name=clave]','Enter')]);
  await p.evaluate(()=>localStorage.setItem('fq_user',JSON.stringify('Juan')));
  await p.goto(B+'/'); await p.waitForFunction(()=>typeof S!=="undefined"&&S.synced&&S.mov.length>0,null,{timeout:120000}); await p.waitForTimeout(2000);
  const a=await p.evaluate(()=>({mov:S.mov.length, seqGuardado:localStorage.getItem('fqs_seq'), cacheGuardado:(localStorage.getItem('fqs_cache')||'').length, ocSig:ocSigNro(), stock5:C.st[5]}));
  console.log('1ra apertura:',JSON.stringify(a));
  await p.reload(); await p.waitForTimeout(8000);
  const c=await p.evaluate(()=>({mov:S.mov.length, synced:S.synced, ocSig:ocSigNro(), stock5:C.st[5], modo:document.getElementById('modo').textContent, main:document.getElementById('main').textContent.slice(0,120)}));
  console.log('después de recargar:',JSON.stringify(c));
  await p.screenshot({path:'/home/user/audit/work/arquitectura/recarga_vacia.png'});
  await b.close();
})();
