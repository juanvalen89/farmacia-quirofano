const L=require('./lib');
async function ing(b,{prod='vicryl',id=168,cant,precio='',lote='',venc='',dbl=false,twice=false}){
  await b.evaluate(()=>{S.ing.prod=null}); await L.go(b,'mas','ing');
  if(id){ await b.fill('#pk-ing',prod); await b.waitForTimeout(250); await L.a(b,'pick',`[data-id="${id}"]`); }
  if(cant!=null) await b.fill('#ing-cant',cant); await b.fill('#ing-precio',precio); await b.fill('#ing-lote',lote); if(venc) await b.fill('#ing-venc',venc);
  const n0=+L.sql("select count(*) from docs where data->>'t'='ing'");
  if(dbl) await b.locator('[data-a="ingsave"]').dblclick(); else await L.a(b,'ingsave');
  let t=await L.toast(b); if(twice){ await L.a(b,'ingsave'); t+=' || 2do: '+await L.toast(b); }
  await L.settle(b); const n1=+L.sql("select count(*) from docs where data->>'t'='ing'");
  const r=n1>n0?L.sql("select data->>'cant', data->>'precio', data->>'lote', data->>'venc', data->>'prov' from docs where data->>'t'='ing' order by seq desc limit 1"):'(no guardó)';
  L.log(JSON.stringify({cant,precio,lote,venc,dbl}),'->',t,'| nuevos:',n1-n0,'|',r);
}
(async()=>{
  const b=await L.open('Johana');
  await L.go(b,'mas','ing'); L.log('sin producto: boton disabled=',await b.locator('[data-a=ingsave]').isDisabled());
  const s0=await b.evaluate(()=>C.st[168]); L.log('stock inicial 168:',s0,'precio',await b.evaluate(()=>cIva(168)));
  await b.selectOption('#ing-prov',{index:1}).catch(()=>{});
  await ing(b,{cant:'0'}); await ing(b,{cant:'-5'}); await ing(b,{cant:'abc'});
  await ing(b,{cant:'10abc',lote:'LQA1',venc:'2027-06-30'});
  await ing(b,{cant:'1.000',lote:'LQA2',venc:'2028-01-31'});
  await ing(b,{cant:'2,5',lote:'LQA3',venc:'2027-03-31'});
  await ing(b,{cant:'5',precio:'abc'});
  await ing(b,{cant:'5',precio:'4,09',twice:true,lote:'LQA4',venc:'2027-02-28'});
  await ing(b,{cant:'5',precio:'8.240',lote:'LQA5',venc:'2020-01-01'});
  await ing(b,{cant:'5',lote:'',venc:''});
  await ing(b,{cant:'3',lote:'LQA6',venc:'2027-05-31',dbl:true});
  const s1=await b.evaluate(()=>C.st[168]); L.log('stock final 168:',s1,'(dif',s1-s0,') precio vigente c/IVA',await b.evaluate(()=>cIva(168)));
  await L.go(b,'mas','venc'); L.log('VENC:',(await L.mainText(b)).replace(/\n+/g,' | ').slice(0,800)); await L.shot(b,'07-vencimientos',true);
  await L.go(b,'stock'); await b.evaluate(()=>openSheet(shProd(168))); await b.waitForTimeout(300); L.log('FICHA:',(await L.sheetText(b)).replace(/\n+/g,' | ').slice(0,900)); await L.shot(b,'08-ficha-producto-ingresos');
  await L.close();
})();
