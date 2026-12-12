const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
for(const u of ['Brenda','Otra circulante','Paula']){ const {ctx,page}=await L.open('cel',u,{browser});
 for(const [v,s] of [['inicio'],['mas','mov']]){ await L.go(page,v,s); const r=await page.evaluate(()=>{const t=document.body.innerText;return {sueldos:(t.match(/Planilla del estudio[^\n]*\n[^\n]*/g)||[]).slice(0,2), caja:(t.match(/(Salida de caja|Sueldo|Sobre|Arqueo|Pago del médico|Pase)[^\n]*\n[^\n]*/g)||[]).slice(0,3), n:(t.match(/neto \$/g)||[]).length}}); console.log(u,v,s||'',JSON.stringify(r)); 
 if(u==='Brenda'&&v==='inicio'){ const el=page.locator('text=Planilla del estudio').first(); if(await el.count()){await el.scrollIntoViewIfNeeded(); await L.shot(page,'cel-Brenda-inicio-ve-sueldos');}}
 if(u==='Brenda'&&s==='mov'){ await L.shot(page,'cel-Brenda-movimientos-ve-sueldos'); }}
 await ctx.close(); }
await browser.close();})();
