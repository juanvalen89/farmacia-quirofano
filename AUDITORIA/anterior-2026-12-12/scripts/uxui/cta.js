const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
for(const dev of ['cel','pc']){ const {ctx,page}=await L.open(dev,'Agustina Piccoli',{browser});
 await L.go(page,'mas','cta',"S.cta={med:'Dr. Prueba G'}");
 await L.shot(page,dev+'-cuenta-medico'); await L.shot(page,dev+'-cuenta-medico-full',true);
 console.log(dev, JSON.stringify(await L.audit(page)));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('table')].map(t=>({w:t.scrollWidth,pw:t.parentElement.clientWidth,cols:t.rows[0]?.cells.length,rows:t.rows.length, head:[...(t.rows[0]?.cells||[])].map(c=>c.innerText).join('|')}))));
 await ctx.close();}
await browser.close();})();
