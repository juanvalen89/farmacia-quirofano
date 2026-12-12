const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli');
  await p.evaluate(()=>openSheet(shCaja('qa-dirv-test'))); await p.waitForTimeout(300);
  await p.fill('#an-mot','QA: registro de prueba de permisos').catch(()=>{}); await L.a(p,'anular').catch(()=>{}); L.log(await L.toast(p)); await L.settle(p);
  L.log(L.sql("select data->'anul' is not null from docs where id='qa-dirv-test'"));
  // anular canasto compartido huérfano
  const b=await L.open('Brenda'); const cc=L.sql("select id from docs where data->>'t'='cxc' and data->>'estado'='entregada' limit 1");
  if(cc){ await b.evaluate(id=>openSheet(shMov(id)),cc); await b.waitForTimeout(300); await b.fill('#an-mot','QA: canasto de prueba sin uso').catch(()=>{}); await L.a(b,'anular').catch(()=>{}); L.log('cc',await L.toast(b)); await L.settle(b); }
  await L.close();
})();
