const L=require('./lib');
(async()=>{
  const p=await L.open('Directores (solo ver)');
  const id=L.sql("select id from docs where data->>'t'='egr' order by seq limit 1");
  await p.evaluate(id=>openSheet(shCaja(id)),id); await p.waitForTimeout(300);
  L.log('HOJA (dirv):',(await L.sheetText(p)).replace(/\n+/g,' | ').slice(0,400)); L.log(await L.inspect(p,'#sheet'));
  // intento de escritura desde la consola del navegador con el usuario solo-ver
  const r=await p.evaluate(async()=>{ const x=await fetch('/api/write',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ops:[{k:'qa1',op:'set',col:'mov',id:'qa-dirv-test',data:{t:'egr',monto:1,aquien:'QA',concepto:'prueba solo-ver',fecha:'2026-12-12',por:'Directores (solo ver)'}}]})}); return x.status });
  L.log('POST /api/write como "solo ver" ->',r, L.sql("select count(*) from docs where id='qa-dirv-test'"));
  await L.close();
})();
