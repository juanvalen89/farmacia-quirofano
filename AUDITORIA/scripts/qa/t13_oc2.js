const L=require('./lib');
(async()=>{
  const b=await L.open('Johana');
  await L.go(b,'pedidos'); await L.a(b,'ocrev','[data-prov="Atramat"]');
  L.log('REVISAR:',(await L.sheetText(b)).replace(/\n+/g,' | ')); L.log(await L.inspect(b,'#sheet')); await L.shot(b,'10-revisar-oc');
  const n0=L.sql("select count(*) from docs where data->>'t'='oc'");
  await b.locator('#sheet [data-a="ocnew"]').dblclick(); await b.waitForTimeout(600); L.log('crear OC (dblclick) ->',await L.toast(b)); await L.settle(b);
  L.log('OCs antes/después:',n0,L.sql("select count(*) from docs where data->>'t'='oc'"));
  L.log('DB oc:',L.last('oc',2));
  L.log('peds:',L.sql("select id,data->>'estado',data->>'oc' from docs where data->>'t'='ped' and data->>'prov'='Atramat'"));
  await L.close();
})();
