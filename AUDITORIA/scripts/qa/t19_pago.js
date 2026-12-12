const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const f=L.sql("select id from docs where data->>'t'='fac' and data->>'nro'='A-0001-00000002' limit 1");
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="fac";render()}); await L.a(p,'facopen',`[data-id="${f}"]`);
  L.log('HOJA FAC:',(await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,900)); L.log(await L.inspect(p,'#sheet'));
  const np=()=>+L.sql("select count(*) from docs where data->>'t'='pago'");
  // sobrepago
  await p.fill('#pg-monto','50.000'); let n0=np(); await L.a(p,'pagosave'); L.log('pago 50.000 sobre saldo 19.364 ->',await L.toast(p)); await L.settle(p); L.log('nuevos',np()-n0, L.last('pago',1));
  await L.shot(p,'15-pago-mayor-al-saldo');
  L.log('HOJA FAC 2:',(await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,900)); L.log(await L.inspect(p,'#sheet'));
  // doble clic en pago
  await p.fill('#pg-monto','1.000').catch(e=>L.log('no pg-monto',e.message.slice(0,80))); n0=np(); await p.locator('#sheet [data-a="pagosave"]').dblclick().catch(e=>L.log('no pagosave')); await p.waitForTimeout(600); await L.settle(p); L.log('pago dblclick nuevos:',np()-n0);
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="fac";closeSheet();render()}); L.log('SALDO:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,400));
  await L.close();
})();
