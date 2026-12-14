const L=require('./lib'); const F='/home/user/audit/work/uxui/files/';
(async()=>{const browser=await L.chromium.launch(); const dev=process.argv[2]||'cel';
let {ctx,page}=await L.open(dev,'Agustina Piccoli',{browser}); let t=0; const tap=async(sel)=>{t++; await page.locator(sel).first().click(); await page.waitForTimeout(450)}; const fill=async(sel,v)=>{t++; await page.locator(sel).first().fill(v); await page.waitForTimeout(250)};
const toast=()=>page.evaluate(()=>document.querySelector('#toast')?.innerText);
const yOf=sel=>page.locator(sel).first().evaluate(e=>Math.round(e.getBoundingClientRect().top+scrollY));
// A) Factura con QR desde Inicio
await L.go(page,'inicio'); t=0;
await tap('[data-v=pedidos]'); // tab Compras
console.log('y form factura', await yOf('#fac-foto'), 'y guardar', await yOf('[data-a=facsave]'));
t++; await page.setInputFiles('#fac-foto',F+'factura-qr-prueba.pdf');
await tap('[data-a=facleer]'); await page.waitForTimeout(2500);
await page.locator('#fac-foto').scrollIntoViewIfNeeded(); await L.shot(page,dev+'-flujo4-factura-qr-leida');
console.log('lect', await page.evaluate(()=>document.querySelector('.banner')?.innerText), 'nro',await page.inputValue('#fac-nro'),'tot',await page.inputValue('#fac-total'),'prov',await page.inputValue('#fac-prov'));
await page.selectOption('#fac-prov','Dnfarma'); t+=2;
await tap('[data-a=facsave]'); console.log('TAPS factura QR',t,await toast());
// foto sin QR
t++; await page.setInputFiles('#fac-foto',F+'foto-sin-qr.jpg'); await tap('[data-a=facleer]'); await page.waitForTimeout(3000);
console.log('sin qr:', await page.evaluate(()=>document.querySelector('.banner')?.innerText));
await page.locator('.banner').first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,dev+'-flujo4-factura-sin-qr');
// B) Pagar 2 facturas desde Caja
t=0; await L.go(page,'inicio'); await tap('text=Pagar facturas desde Caja');
await L.shot(page,dev+'-flujo5-pagar-01');
await page.selectOption('[data-caja="pf.prov"]','Atramat'); t+=2; await page.waitForTimeout(500);
const cbs=page.locator('[data-pfsel]'); console.log('facturas Atramat',await cbs.count());
t++; await cbs.nth(0).check(); await page.waitForTimeout(400); t++; await cbs.nth(1).check(); await page.waitForTimeout(400);
await L.shot(page,dev+'-flujo5-pagar-02-tras-marcar');
console.log('y pagar btn',await yOf('[data-a=cajapf]'),'viewport',dev);
await tap('[data-a=cajapf]'); console.log('TAPS pagar 2 facturas',t,await toast());
await L.shot(page,dev+'-flujo5-pagar-03-ok');
// C) Salida de caja
t=0; await L.go(page,'inicio'); await tap('[data-v=caja]');
await L.shot(page,dev+'-flujo6-caja-abre');
const tab=await page.evaluate(()=>cajaS().tab); console.log('caja abre en tab',tab);
if(tab!=='egr') await tap('[data-a=cajatab][data-t=egr]');
await fill('[data-caja="e.monto"]','85.430'); await page.waitForTimeout(300);
console.log('lectura monto:', await page.evaluate(()=>document.querySelector('[data-caja="e.monto"]').closest('label')?.innerText));
await fill('[data-caja="e.aquien"]','Proveedor Prueba Limpieza'); await fill('[data-caja="e.concepto"]','Artículos de limpieza');
await fill('[data-caja="e.cat"]','Mantenimiento');
await L.shot(page,dev+'-flujo6-caja-form-lleno');
await tap('[data-a=cajaegr]'); console.log('TAPS salida',t,await toast());
// D) Arqueo
t=0; await tap('[data-a=cajatab][data-t=usd]'); console.log('y arqueo input',await yOf('#aq-v').catch(()=>'?'));
const aq=page.locator('input[id^=aq]').first(); console.log(await L.btns(page).then(b=>b.filter(x=>/aq|arq/.test(x)).join('\n')));
await browser.close();})();
