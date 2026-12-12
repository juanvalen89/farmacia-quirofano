const L=require('./lib'); const F='/home/user/audit/work/uxui/files/';
(async()=>{const browser=await L.chromium.launch(); const dev=process.argv[2]||'cel';
let {ctx,page}=await L.open(dev,'Agustina Piccoli',{browser}); let t=0; const tap=async(sel)=>{t++; await page.locator(sel).first().click(); await page.waitForTimeout(500)};
const toast=()=>page.evaluate(()=>document.querySelector('#toast')?.innerText);
const yOf=sel=>page.locator(sel).first().evaluate(e=>Math.round(e.getBoundingClientRect().top+scrollY));
await L.go(page,'caja',null,"cajaS().tab='pfac';cajaS().pf=null");
await page.locator('[data-pfsel]').first().check(); await page.waitForTimeout(500);
console.log('Todos: y boton pagar', await yOf('[data-a=cajapf]'), 'alto', (await L.metrics(page)).h);
// Importar
await L.go(page,'caja',null,"cajaS().tab='imp'"); t=0;
t++; await page.setInputFiles('#imp-file',F+'caja-prueba.xlsx'); await tap('[data-a=impleer]'); await page.waitForTimeout(1500);
await L.shot(page,dev+'-flujo7-importar-revision'); await L.shot(page,dev+'-flujo7-importar-revision-full',true);
console.log(await page.evaluate(()=>{const I=cajaS().imp;return I&&I.rows?I.rows.filter(x=>x.errs.length||x.dup||x.fila>=27).map(x=>x.fila+': '+x.doc.t+' '+(x.doc.monto)+' fecha='+x.doc.fecha+' errs='+x.errs.join(',')+' dup='+x.dup):I}));
await tap('[data-a=impok]'); console.log('TAPS importar',t,await toast());
// reimportar
await page.setInputFiles('#imp-file',F+'caja-prueba.xlsx'); await tap('[data-a=impleer]'); await page.waitForTimeout(1500);
console.log('reimport kpis', await page.evaluate(()=>[...document.querySelectorAll('.kpi')].slice(0,3).map(k=>k.innerText.replace(/\n/g,' '))));
// Sueldos: mes
await L.go(page,'caja',null,"cajaS().tab='sue'");
console.log('sueldos: y mes selector principal', await yOf('[data-cajames]'), 'alto', (await L.metrics(page)).h);
await page.locator('[data-cajames]').fill('2026-11'); await page.waitForTimeout(700);
await L.shot(page,dev+'-flujo8-sueldos-noviembre-full',true);
console.log('sueldos nov text', (await page.evaluate(()=>document.body.innerText)).match(/PLANILLA[^\n]*\n[^\n]*\n[^\n]*/i)?.[0]);
await browser.close();})();
