const L=require('./lib');
(async()=>{
  const p=await L.open('Juan');
  await p.evaluate(()=>openSheet(shCaja('qa-dirv-test'))); await p.waitForTimeout(300);
  L.log((await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,400)); L.log(await L.inspect(p,'#sheet'));
  if(await p.locator('#an-mot').count()){ await p.fill('#an-mot','QA: registro de prueba de permisos'); await L.a(p,'anular'); L.log(await L.toast(p)); await L.settle(p);} L.log(L.sql("select data->'anul' is not null from docs where id='qa-dirv-test'"));
  await L.close();
})();
