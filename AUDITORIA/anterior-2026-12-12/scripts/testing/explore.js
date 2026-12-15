const { chromium } = require('playwright');
const B='http://127.0.0.1:4008';
(async()=>{
  const br=await chromium.launch(); const ctx=await br.newContext({viewport:{width:420,height:900}}); const pg=await ctx.newPage();
  pg.on('pageerror',e=>console.log('PAGEERR',e.message));
  await pg.goto(B+'/login'); await pg.fill('input[name=clave]','prueba'); await pg.click('form button');
  await pg.waitForLoadState('networkidle');
  const dump=async(t)=>{ console.log('=== '+t); console.log(await pg.evaluate(()=>[...document.querySelectorAll('[data-a]')].filter(e=>e.offsetParent).map(e=>e.dataset.a+'|'+(e.dataset.v||e.dataset.n||e.dataset.id||'')+'|'+e.textContent.trim().slice(0,50)).join('\n'))); };
  await dump('inicio');
  await pg.click('[data-a=userpick][data-n=Brenda]').catch(e=>console.log('no picker'));
  await pg.waitForTimeout(500); await dump('brenda');
  await pg.screenshot({path:'shots/brenda.png',fullPage:false});
  await br.close();
})();
