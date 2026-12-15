// Flujo C: entregar un canasto (Brenda), cargar lo usado (Otra circulante), cerrar con devolución (Brenda). Cuenta toques en celular.
const L=require('./lib'); const PAC='Paciente Prueba 201';
(async()=>{const browser=await L.chromium.launch();
let {ctx,page}=await L.open('cel','Brenda',{browser}); let t=0; const tap=async(sel)=>{t++; await page.locator(sel).first().click(); await page.waitForTimeout(400)}; const fill=async(sel,v)=>{t++; await page.locator(sel).first().fill(v); await page.waitForTimeout(250)};
const toast=()=>page.evaluate(()=>{const e=document.querySelector('#toast');return e&&!e.hidden?e.innerText:null});
await L.go(page,'inicio'); await tap('button:has-text("Entregar un canasto")'); await L.shot(page,'C1-entregar-form');
console.log('fecha por defecto:', await page.inputValue('#cx-fecha').catch(()=>'(sin campo #cx-fecha)'));
// guardar vacío: ¿qué dice?
await page.locator('[data-a=cxsave]').first().click().catch(()=>{}); await page.waitForTimeout(400); console.log('guardar vacío ->',await toast(), '| aria-invalid:', await page.evaluate(()=>[...document.querySelectorAll('[aria-invalid=true]')].map(e=>e.id||e.name)));
await L.shot(page,'C1-entregar-error');
await tap('[data-a=cxqx]:text-is("2")'); await tap('[data-a=cxcir]:has-text("Dr. Prueba")');
await fill('#cx-proc','Facoemulsificación'); await fill('#cx-pac',PAC);
await tap('[data-a=kit]'); await tap('[data-a=pick]:has-text("Aguja Hipodermica 21")'); await tap('[data-a=pick]:has-text("Jeringa 10 cc")');
await L.shot(page,'C1-entregar-listo'); await tap('[data-a=cxsave]'); await page.waitForTimeout(300);
console.log('TOQUES entregar canasto:',t,'|',await toast());
// doble toque rápido en guardar: ¿se duplica?
await ctx.close();
({ctx,page}=await L.open('cel','Otra circulante',{browser})); t=0;
await L.shot(page,'C2-otra-inicio'); console.log('Otra: texto inicial:',(await page.evaluate(()=>document.querySelector('#main').innerText)).slice(0,350).replace(/\n+/g,' / '));
await tap('text='+PAC); await L.shot(page,'C2-otra-cargar');
const minus=page.locator('button:has-text("−")'); if(await minus.count()){ t++; await minus.first().click(); await page.waitForTimeout(300)}
await tap('[data-a=cxsave]'); console.log('TOQUES cargar lo usado:',t,'|',await toast()); await ctx.close();
({ctx,page}=await L.open('cel','Brenda',{browser})); t=0;
await L.go(page,'inicio'); await tap('button:has-text("Cirugías")'); await tap('text='+PAC); await L.shot(page,'C3-cerrar-hoja');
console.log('devolución precargada:', await page.evaluate(()=>[...document.querySelectorAll('[data-dev]')].map(i=>i.value).join(',')));
await tap('[data-a=cierreok]'); console.log('TOQUES cerrar con devolución:',t,'|',await toast());
await browser.close();})();
