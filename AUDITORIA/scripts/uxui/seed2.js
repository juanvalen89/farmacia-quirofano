const L=require('./lib');
(async()=>{const {browser,page}=await L.open('pc','Agustina Piccoli');
await page.evaluate(async()=>{ for(let i=1;i<=16;i++){ const neto=600000+i*53000, sobre=100000+i*21000; await addDoc("mov",{t:"sueliq",periodo:"2026-11",persona:"Empleado Prueba "+String(i).padStart(2,"0"),neto,sobre,total:neto+sobre,det:{pres:20000},archivo:"sueldos-prueba.xlsx",hoja:"11-26"}) } });
await page.waitForTimeout(4000);
for(const dev of ['cel']){}
await L.go(page,'caja',null,"cajaS().tab='sue';cajaS().mes='2026-11'"); await page.waitForTimeout(800);
await L.shot(page,'pc-caja-sueldos-planilla-full',true);
await browser.close();
const r=await L.open('cel','Agustina Piccoli'); await L.go(r.page,'caja',null,"cajaS().tab='sue';cajaS().mes='2026-11'"); await r.page.waitForTimeout(800); await L.shot(r.page,'cel-caja-sueldos-planilla-full',true); console.log(await L.metrics(r.page)); await r.browser.close();
})();
