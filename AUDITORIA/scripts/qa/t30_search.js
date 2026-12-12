const L=require('./lib');
(async()=>{
  const p=await L.open('Brenda');
  await L.go(p,'stock'); L.log((await L.inspect(p)).split('\n').slice(0,12).join('\n'));
  const sel=await p.locator('#main input[type=search]').first();
  for(const q of ['bisturi 15','xilo 1%','lidocaina','Vicryl 5-0 Atramat','jeringa insulina','sutura','VICRYL','zzzz','<script>','   ']){ await sel.fill(q); await p.waitForTimeout(350);
    const n=await p.locator('#main [data-a=prod]').count(); L.log('stock busca',JSON.stringify(q),'->',n,'resultados', n?'(1ro: '+(await p.locator('#main [data-a=prod] .n').first().innerText())+')':''); }
  await sel.fill(''); await p.waitForTimeout(300);
  L.log('stock sin filtro filas:',await p.locator('#main [data-a=prod]').count(),'alto',await p.evaluate(()=>document.body.scrollHeight), 'ver más:',await p.locator('[data-a=vermas]').count());
  // filtros de stock
  for(const b of await p.locator('[data-a=fstock]').all()){ await b.click(); await p.waitForTimeout(250); L.log('filtro',await b.innerText(),'->',await p.locator('#main [data-a=prod]').count()); }
  // picker cx
  await L.go(p,'cx'); await L.a(p,'cxdir'); for(const q of ['bisturi 15','lidocaina']){ await p.fill('#pk-cx',q); await p.waitForTimeout(300); L.log('picker cx',q,'->',await p.locator('[data-a=pick]').count()); }
  await L.a(p,'cxclear').catch(()=>{});
  // movimientos
  await L.go(p,'mas','mov'); L.log('MOV:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,600)); L.log((await L.inspect(p)).split('\n').filter(x=>/select|input|vermas/.test(x)).join('\n'));
  L.log('mov filas:',await p.locator('#main [data-a=mov]').count(),'ver más:',await p.locator('[data-a=vermas]').count());
  await L.shot(p,'22-movimientos');
  await L.close();
})();
