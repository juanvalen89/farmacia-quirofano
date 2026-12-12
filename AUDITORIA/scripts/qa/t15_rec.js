const L=require('./lib');
(async()=>{
  const oc=L.sql("select id from docs where data->>'t'='oc' order by seq desc limit 1");
  const p=await L.open('Paula');
  const s0=await p.evaluate(()=>[C.st[68],C.st[168]]);
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="oc";render()}); await L.a(p,'ocopen',`[data-id="${oc}"]`);
  await p.fill('#rc-rem','R-QA-0001'); await p.fill('#rc-q-0','25'); await p.fill('#rc-l-0','LG1'); await p.fill('#rc-v-0','2028-05-31'); await p.fill('#rc-q-1','abc');
  await p.locator('#sheet [data-a="ocrec"]').dblclick(); await p.waitForTimeout(600); L.log('recepcion 25 de 20 + abc (dblclick) ->',await L.toast(p)); await L.settle(p);
  L.log('ing de la OC:',L.sql(`select data->>'prod',data->>'cant',data->>'lote',data->>'venc' from docs where data->>'oc'='${oc}'`));
  L.log('HOJA OC:',(await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,700));
  await L.shot(p,'12-oc-recepcion-de-mas');
  const s1=await p.evaluate(()=>[C.st[68],C.st[168]]); L.log('stock antes',s0,'después',s1);
  await p.evaluate(()=>{S.pedTab="oc";closeSheet();render()}); L.log('ORDENES:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,500));
  await L.close();
})();
