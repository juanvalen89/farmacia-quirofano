const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const n=t=>+L.sql(`select count(*) from docs where data->>'t'='${t}'`);
  const sal=async()=>p.evaluate(()=>{const l=ctaLineas("Dr. Prueba A");return l.length?l[l.length-1].s:null});
  await L.go(p,'mas','cta'); await L.a(p,'ctamed','[data-n="Dr. Prueba A"]');
  L.log('saldo inicial',await sal());
  await p.fill('#cp-monto','500.000'); let n0=n('mcobro'); await p.locator('[data-a=ctapago]').dblclick(); await p.waitForTimeout(600); L.log('pago 500.000 dblclick ->',await L.toast(p)); await L.settle(p); L.log('nuevos mcobro',n('mcobro')-n0, L.last('mcobro',1)); L.log('saldo',await sal());
  await p.fill('#cp-monto','5.000.000'); n0=n('mcobro'); await L.a(p,'ctapago'); L.log('pago 5.000.000 (más que el saldo) ->',await L.toast(p)); await L.settle(p); L.log('nuevos',n('mcobro')-n0,'saldo',await sal());
  // cargo cafetería
  await p.selectOption('#cg-tipo',{label:'Cafetería'}); await p.fill('#cg-monto','3.500'); n0=n('mcargo'); await L.a(p,'ctacargo'); L.log('cargo cafeteria 3.500 ->',await L.toast(p)); await L.settle(p); L.log('nuevos',n('mcargo')-n0,L.last('mcargo',1),'saldo',await sal());
  await p.selectOption('#cg-tipo',{label:'Electrocardiograma ($ 50.000)'}).catch(()=>p.selectOption('#cg-tipo','ecg')); n0=n('mcargo'); await L.a(p,'ctacargo'); L.log('electro sin paciente ->',await L.toast(p)); await L.settle(p); L.log('nuevos',n('mcargo')-n0);
  // entrada de caja de un médico
  await L.go(p,'caja'); await p.evaluate(()=>{cajaS().tab='ing';render()});
  await p.fill('[data-caja="i.med"]','Dr. Prueba A'); await p.fill('[data-caja="i.monto"]','100.000'); n0=n('mcobro'); await L.a(p,'cajaing'); L.log('entrada caja de médico ->',await L.toast(p)); await L.settle(p); L.log('nuevos mcobro',n('mcobro')-n0,'saldo',await sal());
  await p.fill('[data-caja="i.med"]','Dr Prueba A'); await p.fill('[data-caja="i.monto"]','10.000'); await L.a(p,'cajaing'); L.log('entrada caja con nombre parecido "Dr Prueba A" ->',await L.toast(p)); await L.settle(p);
  L.log('cuentas:',await p.evaluate(()=>ctaMeds()));
  // anular pago del médico
  const pid=L.sql("select id from docs where data->>'t'='mcobro' and (data->>'monto')::numeric=5000000 limit 1");
  await p.evaluate(id=>openSheet(shMov(id)),pid); await p.waitForTimeout(300); L.log('HOJA PAGO:',(await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,500));
  await L.a(p,'anular'); L.log('anular sin motivo ->',await L.toast(p));
  await p.fill('#an-mot','Prueba QA: monto mal cargado'); await L.a(p,'anular'); L.log('anular ->',await L.toast(p)); await L.settle(p);
  L.log('DB anul:',L.sql(`select data->'anul'::text from docs where id='${pid}'`),'saldo',await sal());
  // cambio de usuario: ¿queda abierta la cuenta del médico?
  await L.go(p,'mas','cta'); await L.a(p,'ctamed','[data-n="Dr. Prueba A"]');
  await L.pick(p,'Juan'); await L.go(p,'mas'); await p.evaluate(()=>{S.view='mas';render()});
  L.log('Juan al tocar Más ve:',(await L.mainText(p)).slice(0,80).replace(/\n/g,' | '));
  await L.close();
})();
