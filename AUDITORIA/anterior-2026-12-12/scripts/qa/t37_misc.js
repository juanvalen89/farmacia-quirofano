const L=require('./lib');
(async()=>{
  const b=await L.open('Brenda');
  // kit
  await b.evaluate(()=>{S.cx=nuevoCx();saveCx();}); await L.go(b,'cx'); await L.a(b,'cxent'); await b.fill('#pk-cx','guantes 7'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="68"]'); await b.fill('#pk-cx','xilo'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="349"]');
  await L.a(b,'kitsave'); await L.a(b,'kitok'); L.log('kit sin nombre ->',await L.toast(b)); await b.fill('#k-name','Kit QA catarata'); await L.a(b,'kitok'); L.log('kit ->',await L.toast(b)); await L.settle(b);
  await L.a(b,'cxclear'); await b.waitForTimeout(200); L.log('tras Vaciar items:',await b.evaluate(()=>S.cx.items.length), 'toast',await L.toast(b));
  const kid=L.sql("select id from docs where col='kits' order by seq desc limit 1"); await L.a(b,'kit',`[data-id="${kid}"]`); L.log('kit aplicado items:',await b.evaluate(()=>S.cx.items.map(i=>i.id+'x'+i.q).join(',')));
  await L.a(b,'cxclear'); await L.a(b,'cxback').catch(()=>{});
  // stock mínimo
  await L.go(b,'mas','min'); L.log('MIN (Brenda):',(await L.mainText(b)).replace(/\n+/g,' | ').slice(0,300));
  const p=await L.open('Paula'); await L.go(p,'mas','min'); L.log((await L.inspect(p)).split('\n').slice(0,12).join('\n'));
  const inp=p.locator('input[id^=min-]:not(#min-q)').first(); const iid=await inp.getAttribute('id'); for(const v of ['-3','abc','1.000','12']){ await inp.fill(v); await L.a(p,'minok',`[data-id="${iid.slice(4)}"]`); L.log('min',v,'->',await L.toast(p)); await L.settle(p); }
  L.log('DB min:',L.sql("select data->'mins'::text from docs where data->>'t'='min' order by seq"));
  await L.close();
})();
