const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const f=L.sql("select id from docs where data->>'t'='fac' and data->>'nro'='A-0002-00000011' limit 1");
  await p.evaluate(id=>openSheet(shFac(id)),f); await p.waitForTimeout(300);
  await p.fill('#pg-monto','1.000'); await p.fill('#pg-fecha',''); await L.a(p,'pagosave'); L.log('pago sin fecha ->',await L.toast(p)); await L.settle(p);
  L.log('DB:',L.sql("select data->>'fecha', data->>'monto' from docs where data->>'t'='pago' order by seq desc limit 1"));
  for(const [v,t] of [['inicio',''],['caja','mov'],['caja','usd'],['caja','cat']]){ const r=await p.evaluate(([v,t])=>{ try{ S.view=v; if(t)cajaS().tab=t; render(); return 'ok' }catch(e){ return 'ERROR '+e.message } },[v,t]); L.log(v,t,'->',r, (await L.mainText(p)).replace(/\n+/g,' | ').slice(0,100)); }
  await L.close();
})();
