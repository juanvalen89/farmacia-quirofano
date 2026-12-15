const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli',{vp:{width:1280,height:900}});
  const ids=L.sql("select id from docs where data->>'t'='mcobro' and data->'anul' is null order by seq").split('\n');
  // anular el 2do 500000 y el 2do 5.000.000 (corrida repetida por error del script)
  const rows=L.sql("select id, data->>'monto' from docs where data->>'t'='mcobro' and data->'anul' is null order by seq").split('\n').map(r=>r.split('|'));
  const seen={}; for(const [id,m] of rows){ if(m==='500000'||m==='5000000'){ if(seen[m]||m==='5000000'){ await p.evaluate(id=>openSheet(shMov(id)),id); await p.waitForTimeout(200); await p.fill('#an-mot','QA: carga repetida por el script de prueba'); await L.a(p,'anular'); L.log('anulado',id,m,await L.toast(p)); await L.settle(p);} seen[m]=1; } }
  // B19: cuenta abierta y cambio de usuario
  await p.evaluate(()=>closeSheet());
  await L.go(p,'mas','cta'); L.log(await L.inspect(p).then(s=>s.split('\n').filter(x=>/ctamed/.test(x)).join('\n')));
  await L.a(p,'ctamed','[data-n="Dr. Prueba A"]'); L.log('abierta:',(await L.mainText(p)).slice(0,60).replace(/\n/g,' | '));
  await p.click('#userchip'); await p.waitForTimeout(300); await p.click('button[data-a=userpick][data-n="Juan"]').catch(async()=>{ await L.pick(p,'Juan') }); await p.waitForTimeout(300);
  await p.click('#tabs button[data-v="mas"]'); await p.waitForTimeout(300);
  L.log('Juan toca Más y ve:',(await L.mainText(p)).slice(0,120).replace(/\n/g,' | '));
  await L.close();
})();
