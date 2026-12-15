const L=require('./lib');
const { chromium } = require('playwright');
(async()=>{
  const code=require('fs').readFileSync('code.txt','utf8').trim();
  const br=await chromium.launch(); const ctx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:1}); const p=await ctx.newPage();
  p.on('pageerror',e=>L.log('PAGEERROR',e.message));
  await p.goto(L.BASE+'/medico'); await p.fill('input[name=codigo]','XXXXX-XXXXX'); await Promise.all([p.waitForLoadState(),p.click('button')]); L.log('código malo ->',(await p.locator('body').innerText()).slice(0,200).replace(/\n+/g,' | '));
  await p.fill('input[name=codigo]',code.toLowerCase().replace('-','')); await Promise.all([p.waitForNavigation(),p.click('button')]); await p.waitForTimeout(2500);
  const t=await p.locator('#main').innerText(); L.log('PORTAL:',t.replace(/\n+/g,' | ').slice(0,1800));
  L.log('Menciona otros médicos?', /Prueba B|Prueba C/.test(t), '| ve pago de "Dr Prueba A"(10.000)?', /10\.000/.test(t));
  await p.screenshot({path:L.EV+'20-portal-medico.png',fullPage:true});
  const r=await p.evaluate(async()=>{const x=await fetch('/m/api/docs?since=0');return x.json()}); L.log('docs que recibe el portal:',r.docs.length, [...new Set(r.docs.map(d=>d.data.t))].join(','), 'médicos:',[...new Set(r.docs.map(d=>d.data.cirujano||d.data.med))].join(','));
  // la app normal (/) con cookie fqm sola
  const r2=await p.evaluate(async()=>{const x=await fetch('/api/docs?since=0');return x.status}); L.log('/api/docs con cookie de médico ->',r2);
  await br.close();
})();
