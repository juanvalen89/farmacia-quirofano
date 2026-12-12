const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
let {ctx,page}=await L.open('cel','Agustina Piccoli',{browser});
await L.go(page,'caja',null,"cajaS().tab='sue';cajaS().mes='2026-11'");
const b=page.locator('[data-a=liqpagar]').nth(2); await b.scrollIntoViewIfNeeded(); console.log('y antes', await page.evaluate(()=>scrollY));
await b.click(); await page.waitForTimeout(700);
console.log('y despues', await page.evaluate(()=>scrollY), 'focus', await page.evaluate(()=>document.activeElement?.outerHTML.slice(0,80)), 'toast',await page.evaluate(()=>document.querySelector('#toast')?.innerText));
await L.shot(page,'cel-flujo9-sueldo-cargarpago');
await ctx.close();
// Stock para el balance en PC y cel
for(const dev of ['pc','cel']){ ({ctx,page}=await L.open(dev,'Agustina Piccoli',{browser})); await L.go(page,'mas','bal'); await L.shot(page,dev+'-stock-balance'); const a=await L.audit(page); console.log(dev,'bal h',a.h,'sw',a.sw,'nodes',a.nodes);
  console.log(await page.evaluate(()=>[...document.querySelectorAll('table')].map(t=>({w:t.scrollWidth,cw:t.parentElement.clientWidth,rows:t.rows.length,cols:t.rows[0]?.cells.length}))));
  await ctx.close(); }
// Revisar montos
({ctx,page}=await L.open('cel','Agustina Piccoli',{browser})); await L.go(page,'mas','revm'); await L.shot(page,'cel-montos-revisar'); console.log((await page.evaluate(()=>document.body.innerText)).slice(0,700)); await ctx.close();
await browser.close();})();
