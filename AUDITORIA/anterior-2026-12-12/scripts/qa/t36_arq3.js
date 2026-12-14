const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const sal=async()=>{await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='usd';render()}); return (await L.mainText(p)).replace(/\n+/g,' | ').match(/SALDO DE CADA CUENTA \| (.{0,110})/)?.[1]};
  L.log('antes:',await sal());
  await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='egr';render()});
  await p.fill('[data-caja="e.monto"]','5.000'); await p.fill('[data-caja="e.aquien"]','Cafetería Prueba'); await p.fill('[data-caja="e.concepto"]','Café'); await p.fill('[data-caja="e.cat"]','Cafetería');
  L.log('medio:',await p.inputValue('[data-caja="e.medio"]')); await L.a(p,'cajaegr'); L.log('egreso efectivo 5.000 hoy (después del arqueo) ->',await L.toast(p)); await L.settle(p);
  L.log('después:',await sal());
  await L.close();
})();
