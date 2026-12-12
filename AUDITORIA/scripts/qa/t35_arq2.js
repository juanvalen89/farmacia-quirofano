const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const T=async()=>{await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='usd';render()}); await p.waitForTimeout(150);};
  await T(); await p.fill('#aq-v','abc'); await L.a(p,'arqueo','[data-c="ARS"]'); L.log('arqueo abc ->',await L.toast(p));
  await p.fill('#aq-v','20.000'); await L.a(p,'arqueo','[data-c="ARS"]'); L.log('arqueo inicial 20.000 ->',await L.toast(p)); await L.settle(p);
  await T(); await p.fill('#aq-v','19.500'); await p.fill('#aq-f','2026-12-12'); await L.a(p,'arqueo','[data-c="ARS"]'); L.log('2do arqueo 19.500 ->',await L.toast(p)); await L.settle(p);
  L.log('DB arqueos:',L.sql("select data->>'fecha',data->>'contado',data->>'esperado',data->>'dif',data->>'ini' from docs where data->>'t'='arqueo' order by seq"));
  await T(); await p.fill('[data-caja="tr.monto"]','1.000.000'); await L.a(p,'transf'); L.log('pase 1.000.000 desde caja con 19.500 ->',await L.toast(p)); await L.settle(p);
  await T(); L.log('SALDOS:',(await L.mainText(p)).replace(/\n+/g,' | ').match(/SALDO DE CADA CUENTA.{0,160}/)?.[0]);
  await L.shot(p,'25-caja-saldos-arqueo',true);
  await L.close();
})();
