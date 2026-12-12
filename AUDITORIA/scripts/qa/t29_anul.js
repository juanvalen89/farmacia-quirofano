const L=require('./lib');
(async()=>{
  // 1) Johana intenta anular un ingreso de Paula (recepción OC) y una cirugía de Brenda
  const j=await L.open('Johana');
  const ingP=L.sql("select id from docs where data->>'t'='ing' and data->>'por'='Paula' limit 1");
  await j.evaluate(id=>openSheet(shMov(id)),ingP); await j.waitForTimeout(300); L.log('Johana ve ingreso de Paula:',(await L.sheetText(j)).replace(/\n+/g,' | ').slice(0,300));
  if(await j.locator('#sheet [data-a=anular]').count()){ await j.fill('#an-mot','x'); await L.a(j,'anular'); L.log('Johana anula ingreso de Paula ->',await L.toast(j)); } else L.log('Johana: sin botón anular (correcto)');
  // 2) Agustina anula factura con pago
  const a=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const f=L.sql("select id from docs where data->>'t'='fac' and data->>'nro'='A-0001-00000002' limit 1");
  const saldoAtr=async()=>a.evaluate(()=>{ const fs=vivos("fac").filter(f=>f.prov==="Atramat"); const pg=S.mov.filter(m=>m.t==="pago"&&!m.anul&&m.prov==="Atramat").reduce((t,m)=>t+m.monto,0); return {facts:fs.reduce((t,f)=>t+f.total,0),pagos:pg} });
  L.log('Atramat antes',await saldoAtr());
  await a.evaluate(id=>openSheet(shFac(id)),f); await a.waitForTimeout(300); await a.fill('#an-mot','QA: factura de prueba'); await L.a(a,'anular'); L.log('anular factura con pago ->',await L.toast(a)); await L.settle(a);
  L.log('pago de esa factura:',L.sql(`select data->>'monto', data->'anul' is not null from docs where data->>'t'='pago' and data->>'fac'='${f}'`));
  L.log('Atramat después',await saldoAtr());
  await L.go(a,'pedidos'); await a.evaluate(()=>{S.pedTab="fac";render()}); L.log('SALDO PROV:',(await L.mainText(a)).replace(/\n+/g,' | ').slice(0,300));
  await L.go(a,'caja'); await a.evaluate(()=>{cajaS().tab='mov';render()}); L.log('CAJA MOVS:',(await L.mainText(a)).replace(/\n+/g,' | ').slice(0,900));
  await L.shot(a,'21-caja-pago-de-factura-anulada',true);
  // 3) Paula anula la OC recibida parcial
  const p=await L.open('Paula');
  const oc=L.sql("select id from docs where data->>'t'='oc' limit 1");
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="oc";render()}); await L.a(p,'ocopen',`[data-id="${oc}"]`);
  await p.fill('#an-mot','QA: anulo orden ya recibida en parte'); await L.a(p,'anular'); L.log('anular OC recibida parcial ->',await L.toast(p)); await L.settle(p);
  L.log('peds tras anular OC:',L.sql(`select data->>'prod', data->>'estado', data->>'oc' from docs where data->>'t'='ped' and data->>'prov'='Atramat'`));
  L.log('ingresos de la OC siguen:',L.sql(`select data->>'cant', data->'anul' is not null from docs where data->>'t'='ing' and data->>'oc'='${oc}'`));
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="lista";render()}); L.log('LISTA:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,400));
  await L.close();
})();
