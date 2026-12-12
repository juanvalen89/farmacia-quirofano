const L=require('./lib');
(async()=>{
  const j=await L.open('Johana'); const b=await L.open('Brenda');
  await L.go(j,'pedidos'); await L.go(b,'pedidos');
  await L.a(j,'ocrev','[data-prov="Atramat"]'); await L.a(b,'ocrev','[data-prov="GF Sur"]');
  await Promise.all([L.a(j,'ocnew'),L.a(b,'ocnew')]);
  L.log('Johana:',await L.toast(j),'| Brenda:',await L.toast(b));
  await L.settle(j); await L.settle(b);
  L.log('OC inmediatamente:',L.sql("select data->>'nro', data->>'prov', data->>'por', data->'anul' is not null from docs where data->>'t'='oc' order by seq"));
  await j.waitForTimeout(12000);
  L.log('OC tras 12 s:',L.sql("select data->>'nro', data->>'prov', data->>'por', data->'renum'::text from docs where data->>'t'='oc' order by seq"));
  await L.close();
})();
