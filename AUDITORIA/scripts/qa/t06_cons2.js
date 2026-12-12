const L=require('./lib');
(async()=>{
  const id=L.sql("select id from docs where data->>'t'='cx' and data->>'estado'='entregada' order by seq desc limit 1");
  const o=await L.open('Otra circulante'); await L.go(o,'cx'); await L.a(o,'cxcons',`[data-id="${id}"]`);
  const j=await L.open('Johana'); await L.go(j,'cx'); await L.a(j,'cxcons',`[data-id="${id}"]`);
  const ju=await L.open('Juan'); await L.go(ju,'cx'); await L.a(ju,'cxcons',`[data-id="${id}"]`);
  // Otra: guantes 2
  await o.fill('#cxq-68','2'); await o.locator('#cxq-68').blur();
  await L.a(o,'cxsave'); L.log('Otra guarda ->',await L.toast(o)); await L.settle(o);
  L.log('DB tras Otra:',L.sql(`select data->>'estado', data->'items'::text, data->'cons'::text, data->>'fac' from docs where id='${id}'`));
  // detalle para Otra
  await L.go(o,'cx'); await o.waitForTimeout(300);
  L.log('lista Otra:',(await L.mainText(o)).replace(/\n+/g,' | ').slice(0,700));
  const row=o.locator(`[data-id="${id}"]`).first(); if(await row.count()){ await row.click(); await o.waitForTimeout(400); const sh=await L.sheetText(o); L.log('OTRA DETALLE:',sh.replace(/\n+/g,' | ').slice(0,900)); L.log('Otra ve $ en detalle:',/\$/.test(sh)); await L.shot(o,'04-otra-detalle-cirugia'); }
  // Johana (borrador abierto antes) guarda otros valores: ¿pisa lo de Otra?
  await j.waitForTimeout(5500);
  await j.fill('#cxq-68','4'); await j.locator('#cxq-68').blur();
  await L.a(j,'cxsave'); L.log('Johana guarda (borrador viejo) ->',await L.toast(j)); await L.settle(j);
  L.log('DB tras Johana:',L.sql(`select data->>'estado', data->'items'::text, data->'cons'::text from docs where id='${id}'`));
  L.log('historial:',L.sql(`select op, body->'cons'::text, body->'items'::text from doc_history where id='${id}' order by 1`));
  await L.close();
})();
