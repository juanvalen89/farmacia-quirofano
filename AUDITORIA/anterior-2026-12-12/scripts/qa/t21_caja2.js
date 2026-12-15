const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const n=t=>+L.sql(`select count(*) from docs where data->>'t'='${t}'`);
  const egr=async(monto,aquien,concepto,cat,opts={})=>{ await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='egr';render()});
    await p.fill('[data-caja="e.monto"]',monto); await p.fill('[data-caja="e.aquien"]',aquien); await p.fill('[data-caja="e.concepto"]',concepto); await p.fill('[data-caja="e.cat"]',cat);
    const n0=n('egr'); if(opts.dbl) await p.locator('[data-a=cajaegr]').dblclick(); else await L.a(p,'cajaegr'); let t=await L.toast(p); if(opts.twice){await L.a(p,'cajaegr'); t+=' || '+await L.toast(p)} await L.settle(p);
    L.log('EGR',JSON.stringify(monto),aquien,concepto,cat,JSON.stringify(opts),'->',t,'| nuevos',n('egr')-n0, n('egr')>n0?L.sql("select data->>'monto',data->>'cat' from docs where data->>'t'='egr' order by seq desc limit 1"):''); };
  await egr('85.430','','Luz','Servicios');
  await egr('85.430','Edesur Prueba','','');
  await egr('85.430','Edesur Prueba','Luz diciembre','Luz');
  await egr('85,43','Edesur Prueba','Luz','Servicios',{twice:true});
  await egr('12.000','Librería Prueba','Resmas','Librería',{dbl:true});
  // entrada
  await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='ing';render()}); L.log(await L.inspect(p));
  await L.close();
})();
