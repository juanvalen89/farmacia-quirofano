const L=require('./lib');
(async()=>{
  const b=await L.open('Brenda');
  await b.evaluate(()=>{S.cx=nuevoCx();saveCx();}); await L.go(b,'cx'); await L.a(b,'cxdir');
  await b.fill('#cx-cir','Dr. Prueba D'); await b.fill('#cx-pac','Paciente Prueba 007'); await b.fill('#cx-fecha','');
  await b.fill('#pk-cx','guantes 8'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="70"]');
  await L.a(b,'cxsave',':not([data-rep])'); L.log('fecha vacía ->',await L.toast(b)); await L.settle(b);
  L.log('DB:',L.sql("select data->>'fecha', data->>'cirujano' from docs where data->>'t'='cx' order by seq desc limit 1"));
  await b.evaluate(()=>{S.cx=nuevoCx();saveCx();}); await L.go(b,'cx'); await L.a(b,'cxdir');
  await b.fill('#cx-cir','Dr. Prueba D'); await b.fill('#cx-pac','Paciente Prueba 008'); await b.fill('#cx-fecha','2031-05-05');
  await b.fill('#pk-cx','guantes 8'); await b.waitForTimeout(250); await L.a(b,'pick','[data-id="70"]');
  await L.a(b,'cxsave',':not([data-rep])'); L.log('fecha 2031 ->',await L.toast(b)); await L.settle(b);
  L.log('DB:',L.sql("select data->>'fecha', data->>'cirujano' from docs where data->>'t'='cx' order by seq desc limit 2"));
  await L.close();
})();
