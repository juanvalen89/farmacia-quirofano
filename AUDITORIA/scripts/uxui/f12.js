const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
for(const u of ['Brenda','Agustina Piccoli','Directores (solo ver)','Otra circulante']){ const {ctx,page}=await L.open('cel',u,{browser}); const h=await page.evaluate(()=>{const hd=document.querySelector('header');const nav=document.querySelector('nav.tabs');return [hd?.getBoundingClientRect().height, nav&&!nav.hidden?nav.getBoundingClientRect().height:0]}); console.log(u,'header',h);
 if(u==='Otra circulante'){ await page.locator('text=Paciente Prueba 001').first().click(); await page.waitForTimeout(600); const t=await page.evaluate(()=>document.body.innerText); console.log('otra ve $?', (t.match(/\$ ?[\d.]+/g)||[]).slice(0,5)); await L.shot(page,'cel-otra-cargar-sin-precios-full',true);}
 if(u==='Brenda'){ // offline reload
   await ctx.setOffline(true); await page.reload().catch(e=>console.log('reload err',e.message)); await page.waitForTimeout(2500); console.log('offline reload text:', (await page.evaluate(()=>document.body.innerText)).slice(0,120).replace(/\n/g,' | ')); await L.shot(page,'cel-offline-recarga'); await ctx.setOffline(false);}
 await ctx.close(); }
const {ctx,page}=await L.open('cel','Paula',{browser}); console.log('Paula ahora te toca:', (await page.evaluate(()=>document.body.innerText)).slice(0,350).replace(/\n/g,' | '));
await browser.close();})();
