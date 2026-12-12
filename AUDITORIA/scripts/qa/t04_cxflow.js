const L=require('./lib');
const addProd=async(p,q,id)=>{ await p.fill('#pk-cx',q); await p.waitForTimeout(300); await L.a(p,'pick',id?`[data-id="${id}"]`:''); };
(async()=>{
  const st0=L.sql("select count(*) from docs");
  const p=await L.open('Brenda');
  await L.go(p,'cx'); await L.a(p,'cxent');
  // validación: sin cirujano
  await L.a(p,'kit','[data-id="k-oft"]');
  await L.a(p,'cxsave',':not([data-rep])'); L.log('sin cirujano ->',await L.toast(p));
  await p.fill('#cx-cir','Dr. Prueba A'); await p.fill('#cx-proc','Catarata'); await p.fill('#cx-pac','Paciente Prueba 001');
  await L.a(p,'cxqx','[data-v="2"]');
  await addProd(p,'guantes','68');
  // cantidades raras en el item de guantes (indice 1)
  for(const v of ['0','-3','abc','1.000','2,5','4']){ await p.fill('#cxq-68',v); await p.locator('#cxq-68').blur(); await p.waitForTimeout(150);
    const q=await p.evaluate(()=>S.cx.items.find(i=>i.id===68).q); const shown=await p.inputValue('#cxq-68'); L.log('cant guantes',JSON.stringify(v),'-> item.q=',q,'campo muestra',shown,'toast:',await L.toast(p)); }
  await addProd(p,'xilo','');
  await L.shot(p,'02-entrega-canasto',true);
  await L.a(p,'cxsave',':not([data-rep])',{wait:300}); L.log('entrega ->',await L.toast(p));
  await L.settle(p);
  L.log('DB cx:',L.last('cx',1));
  // ver lista
  L.log((await L.mainText(p)).slice(0,600).replace(/\n+/g,' | '));
  await L.close();
})();
