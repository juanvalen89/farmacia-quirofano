const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
const views=[['inicio'],['cx'],['stock'],['pedidos'],['caja'],['mas'],...['ing','venc','min','control','mov','liq','cta','farm','rep','bal','revm','kits','libro','users','conteo'].map(s=>['mas',s])];
for(const u of ['Brenda','Paula','Agustina Piccoli','Juan','Otra circulante','Directores (solo ver)']){ const {ctx,page}=await L.open('cel',u,{browser});
 for(const [v,s] of views){ await L.go(page,v,s); const bad=await page.evaluate(()=>{const t=document.body.innerText; return (t.match(/.{0,30}\b(undefined|NaN|null|false|Invalid Date)\b.{0,20}/g)||[]).concat(t.split('\n').filter(l=>l.trim()==='?'))}); if(bad.length)console.log(u,v,s,JSON.stringify(bad.slice(0,3))); }
 await ctx.close(); }
// recibir mercaderia Brenda
const {ctx,page}=await L.open('cel','Brenda',{browser}); let t=0; const tap=async(sel)=>{t++; await page.locator(sel).first().click(); await page.waitForTimeout(500)};
await L.go(page,'inicio'); await tap('text=Recibir mercadería'); await L.shot(page,'cel-flujo11-recibir-01');
console.log((await L.btns(page)).filter(x=>/sheet|recib|ocrec|row|oc/.test(x)).slice(0,8).join('\n'));
await browser.close();})();
