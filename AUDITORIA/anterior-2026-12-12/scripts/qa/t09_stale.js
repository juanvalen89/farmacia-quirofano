const L=require('./lib');
(async()=>{
  const b=await L.open('Brenda');
  const [t,id]=await L.entrega(b,'Dr. Prueba B','Paciente Prueba 002',[['guantes',68,3],['xilo',349,2]]); L.log('entrega',t,id);
  const ju=await L.open('Juan'); await L.go(ju,'cx'); await L.a(ju,'cxcons',`[data-id="${id}"]`);
  const o=await L.open('Otra circulante'); await L.go(o,'cx'); await L.a(o,'cxcons',`[data-id="${id}"]`);
  await o.fill('#cxq-68','2'); await o.locator('#cxq-68').blur(); await L.a(o,'cxsave'); L.log('Otra:',await L.toast(o)); await L.settle(o);
  await b.waitForTimeout(5500); await L.go(b,'cx'); await L.a(b,'cxcerrar',`[data-id="${id}"]`); await L.a(b,'cierreok'); L.log('Brenda cierre:',await L.toast(b)); await L.settle(b);
  L.log('DB tras cierre:',L.sql(`select data->>'estado', data->'dev'::text, data->'items'::text from docs where id='${id}'`));
  await ju.waitForTimeout(5500);
  await ju.fill('#cxq-68','3'); await ju.locator('#cxq-68').blur(); await L.a(ju,'cxsave'); L.log('Juan guarda borrador viejo:',await L.toast(ju)); await L.settle(ju);
  L.log('DB tras Juan:',L.sql(`select data->>'estado', data->'dev'::text, data->'items'::text, data->'cierre'::text from docs where id='${id}'`));
  await L.go(b,'cx'); await b.waitForTimeout(5500); L.log('Lista Brenda:',(await L.mainText(b)).replace(/\n+/g,' | ').slice(300,700));
  await L.close();
})();
