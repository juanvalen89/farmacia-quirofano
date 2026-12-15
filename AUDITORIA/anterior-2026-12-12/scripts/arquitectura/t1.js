const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
  const B='http://localhost:4003';
  await p.goto(B+'/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(),p.press('input[name=clave]','Enter')]);
  // seed via API: OC sintética de Dnfarma con producto 12 y un ingreso con proveedor
  const r=await p.evaluate(async()=>{const ops=[{k:'1',op:'set',col:'mov',id:'arq-oc1',data:{t:'oc',nro:'OC-0001',prov:'Dnfarma',lines:[[12,10,22]],paso:'armada',por:'Juan',ts:'2026-12-01T10:00:00Z'}},{k:'2',op:'set',col:'mov',id:'arq-ing1',data:{t:'ing',prov:'GF Sur',prod:13,cant:5,precio:30,por:'Johana',ts:'2026-12-02T10:00:00Z',fecha:'2026-12-02'}}];
    const x=await fetch('/api/write',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ops})}); return x.status});
  console.log('write',r);
  await p.goto(B+'/'); await p.waitForTimeout(2500);
  const o=await p.evaluate(()=>({len:provDe.length, src:provDe.toString().slice(0,40), p12:provDe(12), p13:provDe(13), movs:S.mov.length}));
  console.log(JSON.stringify(o));
  // tiempos de compute con N registros
  await b.close();
})();
