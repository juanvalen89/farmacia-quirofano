const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
for(const dev of ['cel','pc']){
let {ctx,page}=await L.open(dev,'Juan',{browser});
await L.go(page,'mas','dir'); await L.shot(page,dev+'-dir-01-clave');
console.log((await L.btns(page)).filter(x=>!/go\//.test(x)).join('\n'));
const inp=page.locator('input[type=password]').first(); await inp.fill('dir'); await inp.press('Enter'); await page.waitForTimeout(1200); const entered=await page.locator('[data-a=dirlogin]').count()===0; console.log('Enter funciona en clave dir:',entered); if(!entered){await page.click('[data-a=dirlogin]'); await page.waitForTimeout(2500);}
await L.shot(page,dev+'-dir-02-tablero'); await L.shot(page,dev+'-dir-02-tablero-full',true); const a=await L.audit(page); console.log(dev,'dir h',a.h,'sw',a.sw,a.overflow);
console.log((await page.evaluate(()=>document.body.innerText)).slice(0,900));
// code for portal
if(dev==='cel'){ const r=await page.evaluate(async()=>{const x=await fetch('/api/dir/medico',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nombre:'Dr. Prueba G'})});return x.json()}); console.log('code',r); require('fs').writeFileSync('code.txt',r.codigo); }
await ctx.close(); }
// portal
const code=require('fs').readFileSync('code.txt','utf8');
for(const dev of ['cel','pc']){ const ctx=await browser.newContext({viewport:dev==='cel'?{width:390,height:844}:{width:1366,height:768},deviceScaleFactor:1,isMobile:dev==='cel',hasTouch:dev==='cel',locale:'es-AR'}); const page=await ctx.newPage();
 await page.goto(L.BASE+'/medico'); await L.shot(page,dev+'-portal-01-login'); console.log(await L.audit(page));
 await page.fill('input[name=codigo]',code); await Promise.all([page.waitForNavigation(),page.press('input[name=codigo]','Enter')]); await page.waitForTimeout(3000);
 await L.shot(page,dev+'-portal-02-cuenta'); await L.shot(page,dev+'-portal-02-cuenta-full',true); const a=await L.audit(page); console.log(dev,'portal',JSON.stringify(a));
 console.log((await page.evaluate(()=>document.body.innerText)).slice(0,900)); await ctx.close(); }
await browser.close();})();
