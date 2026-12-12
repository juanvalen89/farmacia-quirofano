const L=require('./lib');
(async()=>{
  const id=L.sql("select id from docs where data->>'t'='cx' and data->>'estado'='cerrada' order by seq desc limit 1");
  const b=await L.open('Paula');
  await L.go(b,'mas','mov'); await b.waitForTimeout(300);
  await b.evaluate(id=>openSheet(shMov(id)),id); await b.waitForTimeout(300);
  L.log('DETALLE (Paula):',(await L.sheetText(b)).replace(/\n+/g,' | ').slice(0,900));
  L.log(await L.inspect(b,'#sheet'));
  await L.a(b,'cxcorr'); L.log('HOJA CORR:',(await L.sheetText(b)).replace(/\n+/g,' | ').slice(0,600)); L.log(await L.inspect(b,'#sheet'));
  await L.a(b,'corrok'); L.log('sin motivo ->',await L.toast(b));
  await b.fill('#corr-mot','Prueba QA: se contaron mal los guantes');
  await b.fill('#cdev-68',''); // vacío
  await L.a(b,'corrok'); L.log('vacío ->',await L.toast(b));
  await L.settle(b);
  L.log('DB:',L.sql(`select data->'dev'::text, jsonb_array_length(data->'corr') from docs where id='${id}'`));
  await L.shot(b,'06-correccion');
  // Control de stock
  await b.evaluate(()=>closeSheet()); await L.go(b,'mas','control');
  L.log('CONTROL:',(await L.mainText(b)).replace(/\n+/g,' | ').slice(0,1200));
  await L.close();
})();
