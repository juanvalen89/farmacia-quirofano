const { chromium } = require('playwright');
async function abrir(b){ const ctx=await b.newContext(); const p=await ctx.newPage();
  await p.goto('http://localhost:4010/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(), p.press('input[name=clave]','Enter')]);
  await p.evaluate(()=>localStorage.setItem('fq_user',JSON.stringify('Agustina Piccoli'))); await p.reload(); await p.waitForTimeout(2500); return {ctx,p} }
async function previa(p){ await p.evaluate(()=>{S.view='caja';cajaS().tab='imp';render()}); await p.setInputFiles('#imp-file','caja2.csv'); await p.click('[data-a=impleer]'); await p.waitForTimeout(600);
  return p.evaluate(()=>cajaS().imp.rows.map(x=>x.dup).join(',')) }
(async()=>{ const b=await chromium.launch(); const A=await abrir(b), B=await abrir(b);
  console.log('A previa dup:', await previa(A.p)); console.log('B previa dup:', await previa(B.p));
  await B.ctx.setOffline(true);           // celular B sin señal
  await A.p.click('[data-a=impok]'); await A.p.waitForTimeout(1500);
  await B.p.click('[data-a=impok]'); await B.p.waitForTimeout(800);
  console.log('B pendientes offline:', await B.p.evaluate(()=>JSON.parse(localStorage.getItem('fqs_pend')||'[]').length));
  await B.ctx.setOffline(false); await B.p.waitForTimeout(7000);
  console.log('B pendientes luego:', await B.p.evaluate(()=>JSON.parse(localStorage.getItem('fqs_pend')||'[]').length));
  await b.close() })();
