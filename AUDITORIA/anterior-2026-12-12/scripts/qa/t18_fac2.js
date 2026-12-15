const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const nfac=()=>+L.sql("select count(*) from docs where data->>'t'='fac'");
  const fac=async(prov,nro,total,fecha,extra)=>{ await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="fac";render()}); if(prov) await p.selectOption('#fac-prov',prov); await p.fill('#fac-nro',nro); await p.fill('#fac-total',total); if(fecha) await p.fill('#fac-fecha',fecha); if(extra) await extra();
    const hint=await p.evaluate(()=>{const e=document.querySelector('#fac-total')?.parentElement?.querySelector('.mh');return e?e.textContent:''});
    const n0=nfac(); await L.a(p,'facsave'); let t=await L.toast(p); await L.settle(p); const n1=nfac(); L.log('FAC',prov,nro,JSON.stringify(total),fecha||'','hint="'+hint+'"','->',t,'| nuevas',n1-n0, n1>n0?L.sql("select data->>'total', data->>'fecha' from docs where data->>'t'='fac' order by seq desc limit 1"):''); };
  await fac('', 'A-0001-00000001','1000');
  await fac('Atramat','A-0001-00000001','');
  await fac('Atramat','A-0001-00000001','abc');
  await fac('Atramat','A-0001-00000001','$ 250.000,50');
  await fac('Atramat','A-0001-00000001','250.000,50'); // duplicada mismo nro
  await fac('GF Sur','A-0002-00000009','85.43');
  await fac('GF Sur','A-0002-00000010','-5000');
  await fac('GF Sur','A-0002-00000011','19.364','2099-01-01');
  // con OC asociada y control
  await fac('Atramat','A-0001-00000002','19.364','2026-12-12',async()=>{ await p.selectOption('#fac-oc',{index:1}); });
  L.log('DB facs:',L.sql("select data->>'prov',data->>'nro',data->>'total',data->>'fecha',data->>'oc' from docs where data->>'t'='fac' order by seq"));
  await L.go(p,'pedidos'); await p.evaluate(()=>{S.pedTab="fac";render()}); L.log('LISTA FAC:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,1400)); await L.shot(p,'14-facturas',true);
  await L.close();
})();
