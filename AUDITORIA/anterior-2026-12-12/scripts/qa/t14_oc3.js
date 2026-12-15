const L=require('./lib');
(async()=>{
  const oc=L.sql("select id from docs where data->>'t'='oc' order by seq desc limit 1");
  const p=await L.open('Paula');
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="oc";render()}); await p.waitForTimeout(200);
  L.log('ORDENES:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,600));
  await L.a(p,'ocopen',`[data-id="${oc}"]`);
  L.log('OC HOJA:',(await L.sheetText(p)).replace(/\n+/g,' | ')); L.log(await L.inspect(p,'#sheet'));
  await L.a(p,'ocped'); L.log('marcar pedida sin medio ->',await L.toast(p)); await L.settle(p);
  L.log('DB:',L.sql(`select data->>'paso', data->'pedida'::text from docs where id='${oc}'`));
  L.log('OC HOJA 2:',(await L.sheetText(p)).replace(/\n+/g,' | ')); L.log(await L.inspect(p,'#sheet'));
  await L.shot(p,'11-oc-pedida');
  await L.close();
})();
