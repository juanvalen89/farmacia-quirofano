const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
let {ctx,page}=await L.open('cel','Brenda',{browser});
await L.go(page,'stock'); const s=page.locator('input').first();
for(const q of ['bisturi 15','jelco 14','xilocaina','lidocaina','guantes 8']){ await s.fill(q); await page.waitForTimeout(500); console.log('buscar',q,'->',await page.evaluate(()=>document.querySelectorAll('.list .row').length)); }
// offline
await ctx.setOffline(true); await page.waitForTimeout(6000); await L.go(page,'inicio');
await page.evaluate(()=>addDoc("mov",{t:"ped",prod:5,cant:3,prov:"",estado:"pendiente"})); await page.waitForTimeout(1500);
await L.shot(page,'cel-offline-banner'); console.log('offline:', await page.evaluate(()=>[document.querySelector('#modo')?.innerText,document.querySelector('#syncbar')?.innerText]));
await ctx.setOffline(false); await page.waitForTimeout(7000); console.log('online again:', await page.evaluate(()=>[document.querySelector('#modo')?.innerText,document.querySelector('#syncbar')?.hidden]));
await ctx.close();
// 320 px
const c2=await browser.newContext({viewport:{width:320,height:640},deviceScaleFactor:1,isMobile:true,hasTouch:true}); const p2=await c2.newPage();
await p2.goto(L.BASE+'/login'); await p2.fill('input[name=clave]','prueba'); await Promise.all([p2.waitForNavigation(),p2.press('input[name=clave]','Enter')]); await p2.waitForTimeout(1500); await p2.click('[data-n="Agustina Piccoli"]'); await p2.waitForTimeout(1500);
for(const [v,x] of [['inicio',''],['caja',"cajaS().tab='mov'"],['caja',"cajaS().tab='usd'"]]){ await L.go(p2,v,null,x); const a=await L.audit(p2); console.log('320',v,x,'sw',a.sw,a.overflow); await L.shot(p2,'w320-'+v+(x?'-'+x.match(/'(\w+)'/)[1]:'')); }
await c2.close();
// PC teclado
({ctx,page}=await L.open('pc','Agustina Piccoli',{browser}));
await L.go(page,'caja',null,"cajaS().tab='egr'"); await page.evaluate(()=>document.activeElement.blur());
const seq=[]; for(let i=0;i<14;i++){ await page.keyboard.press('Tab'); seq.push(await page.evaluate(()=>{const e=document.activeElement;const s=getComputedStyle(e);return (e.innerText||e.placeholder||e.getAttribute('aria-label')||e.tagName).trim().slice(0,22)+(s.outlineStyle!=='none'||s.boxShadow!=='none'?'[foco]':'[SIN foco]')})) }
console.log('TAB:',seq.join(' > ')); await L.shot(page,'pc-teclado-foco');
await L.go(page,'mas','mov'); const m=await L.audit(page); console.log('mov pc h',m.h);
console.log('mov filtros', await page.evaluate(()=>[...document.querySelectorAll('select')].map(s=>s.options.length+':'+[...s.options].slice(0,3).map(o=>o.text).join('/')), ));
console.log('mov buscador texto', await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.type+':'+i.placeholder)));
await L.shot(page,'pc-movimientos');
await browser.close();})();
