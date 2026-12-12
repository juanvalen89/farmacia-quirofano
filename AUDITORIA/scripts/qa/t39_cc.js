const L=require('./lib');
(async()=>{
  const b=await L.open('Brenda');
  const st0=await b.evaluate(()=>[C.st[66],C.st[349]]);
  await b.evaluate(()=>{S.cx=nuevoCx();saveCx();}); await L.go(b,'cx'); await L.a(b,'ccent');
  await b.fill('#pk-cx','guantes 6'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="66"]'); await b.fill('#cxq-66','10'); await b.locator('#cxq-66').blur();
  await b.fill('#pk-cx','xilo'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="349"]'); await b.fill('#cxq-349','4'); await b.locator('#cxq-349').blur();
  await L.a(b,'cxsave',':not([data-rep])'); L.log('canasto compartido ->',await L.toast(b)); await L.settle(b);
  const cc=L.sql("select id from docs where data->>'t'='cxc' order by seq desc limit 1");
  const o=await L.open('Otra circulante'); await L.go(o,'cx'); L.log('Otra ve:',(await L.mainText(o)).replace(/\n+/g,' | ').slice(300,700));
  const ccbtn=o.locator(`[data-id="${cc}"]`).first(); if(await ccbtn.count()){ await ccbtn.click(); await o.waitForTimeout(300); L.log('HOJA CC (Otra):',(await L.sheetText(o)).replace(/\n+/g,' | ').slice(0,500)); L.log(await L.inspect(o,'#sheet')); }
  for(const [pac,g,x] of [['Paciente Prueba 005',3,1],['Paciente Prueba 006',4,2]]){
    await o.evaluate(cc=>openSheet(shCC(cc)),cc); await o.waitForTimeout(300); await L.a(o,'ccnew');
    await o.waitForTimeout(300); L.log('form cc:',(await L.mainText(o)).slice(0,120).replace(/\n+/g,' | '));
    await o.fill('#cx-cir','Dr. Prueba A'); await o.fill('#cx-pac',pac);
    await o.fill('#pk-cx','guantes 6'); await o.waitForTimeout(250); await L.a(o,'pick','[data-id="66"]'); await o.fill('#cxq-66',String(g)); await o.locator('#cxq-66').blur();
    await o.fill('#pk-cx','xilo'); await o.waitForTimeout(250); await L.a(o,'pick','[data-id="349"]'); await o.fill('#cxq-349',String(x)); await o.locator('#cxq-349').blur();
    await L.a(o,'cxsave',':not([data-rep])'); L.log('cirugía en canasto',pac,'->',await L.toast(o)); await L.settle(o); await o.evaluate(()=>closeSheet());
  }
  await b.waitForTimeout(5500); await b.evaluate(cc=>openSheet(shCCCierre(cc)),cc); await b.waitForTimeout(300); L.log('CIERRE CC:',(await L.sheetText(b)).replace(/\n+/g,' | ').slice(0,600)); L.log(await L.inspect(b,'#sheet'));
  await L.a(b,'ccok'); L.log('cerrar canasto ->',await L.toast(b)); await L.settle(b);
  L.log('DB cxc:',L.sql(`select data->>'estado', data->'ent'::text, data->'dev'::text from docs where id='${cc}'`), 'hijas:',L.sql(`select data->>'pac', data->'items'::text from docs where data->>'cc'='${cc}'`));
  const st1=await b.evaluate(()=>[C.st[66],C.st[349]]); L.log('stock guantes6/xilo antes',st0,'después',st1);
  await L.close();
})();
