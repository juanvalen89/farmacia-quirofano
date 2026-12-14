const L=require('./lib');
(async()=>{
  const id=L.sql("select id from docs where data->>'t'='cx' and data->>'estado'='consumo' order by seq desc limit 1");
    const b=await L.open('Brenda'); await L.go(b,'cx');
  await L.a(b,'cxcerrar',`[data-id="${id}"]`);
  L.log('HOJA CIERRE:',(await L.sheetText(b)).replace(/\n+/g,' | '));
  L.log(await L.inspect(b,'#sheet'));
  await L.shot(b,'05-hoja-cierre');
  // casos raros
  for(const v of ['-1','abc']){ await b.fill('#dev-68',v); await L.a(b,'cierreok'); L.log('devuelto',v,'->',await L.toast(b)); }
  await b.fill('#dev-68','10'); // devolvió más de lo entregado (entregó 4, usó 4 → esperado 0)
  await b.locator('[data-a="cierreok"]').dblclick(); await b.waitForTimeout(500); L.log('cierre con 10 devueltos (dblclick) ->',await L.toast(b));
  await L.settle(b);
  L.log('DB:',L.sql(`select data->>'estado', data->'dev'::text, data->'cierre'::text from docs where id='${id}'`));
  L.log('updates en historial:',L.sql(`select count(*) from doc_history where id='${id}'`));
  await L.go(b,'stock'); 
  L.log('stock guantes 7 (C.st):',await b.evaluate(()=>C.st[68]),'s0',await b.evaluate(()=>P[68].s0));
  await L.close();
})();
