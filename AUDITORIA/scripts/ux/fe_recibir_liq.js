// Flujo E: recibir mercadería de una orden con precio por renglón (Brenda); cierre de semana y ajustes en Liquidación (Agustina); Proveedores; conciliación; cheque.
const L=require('./lib');
(async()=>{const browser=await L.chromium.launch();
let {ctx,page}=await L.open('cel','Brenda',{browser}); let t=0;
const tap=async(sel)=>{t++; await page.locator(sel).first().click(); await page.waitForTimeout(500)};
let toast=()=>page.evaluate(()=>{const e=document.querySelector('#toast');return e&&!e.hidden?e.innerText:null});
const sheet=()=>page.evaluate(()=>document.querySelector('#sheet').innerText);
const ctrls=(root)=>page.evaluate((root)=>[...document.querySelectorAll(root+' input,'+root+' select,'+root+' button,'+root+' summary')].filter(e=>e.getBoundingClientRect().height>0).map(e=>`${e.tagName}[${e.dataset.a||e.id||Object.keys(e.dataset).map(k=>k+'='+e.dataset[k]).join(',')}] "${(e.innerText||e.placeholder||'').trim().replace(/\s+/g,' ').slice(0,36)}" v=${e.value===undefined?'':String(e.value).slice(0,14)} h=${Math.round(e.getBoundingClientRect().height)} w=${Math.round(e.getBoundingClientRect().width)} lab=${e.labels&&e.labels.length?'sí':e.getAttribute('aria-label')?'aria':'NO'}`),root);
await L.go(page,'inicio'); await tap('button:has-text("Recibir mercadería")'); await L.shot(page,'E1-recibir-lista');
await tap('[data-a=ocopen]:has-text("pedida")').catch(async()=>{await tap('[data-a=ocopen]')}); await page.waitForTimeout(400); await L.shot(page,'E1-recibir-orden');
console.log('HOJA ORDEN:\n'+(await sheet()).slice(0,900).replace(/\n+/g,' | ')); console.log((await ctrls('#sheet')).join('\n'));
await page.screenshot({path:L.OUT+'E1-recibir-orden-full.png',fullPage:true});
// completar: llegó todo, precio con punto de miles, registrar
t=2; await tap('[data-a=rctodo]'); console.log('tras "Llegó todo": cantidades', await page.evaluate(()=>[...document.querySelectorAll('[id^=rc-q-]')].map(i=>i.value).join(',')));
t++; await page.fill('#rc-p-0','1.549'); await page.waitForTimeout(300); console.log('lectura en vivo del precio:', await page.evaluate(()=>document.querySelector('#rc-p-0').closest('label').innerText.replace(/\n/g,' | ')));
await tap('[data-a=ocrec]'); console.log('1er Registrar ->',await toast()); 
if(await page.locator('[data-a=ocrec]').count()){ await page.fill('#rc-p-0','15.490'); await page.locator('[data-a=ocrec]').click(); await page.waitForTimeout(500); console.log('precio 10 veces mayor ->',await toast()); await L.shot(page,'E1-recibir-precio-raro'); await page.locator('[data-a=ocrec]').click().catch(()=>{}); await page.waitForTimeout(500); console.log('2° toque ->',await toast()); }
console.log('TOQUES recibir una orden completa (con 1 precio):',t);
await ctx.close();
// ---- Liquidación: cierre de semana
({ctx,page}=await L.open('cel','Agustina Piccoli',{browser})); toast=()=>page.evaluate(()=>{const e=document.querySelector('#toast');return e&&!e.hidden?e.innerText:null});
t=0; await L.go(page,'inicio'); await tap('nav [data-v=mas]'); await tap('[data-s=liq]'); await L.shot(page,'E2-liq-arriba');
console.log('LIQ texto arriba:', (await page.evaluate(()=>document.querySelector('#main').innerText)).slice(0,700).replace(/\n+/g,' | '));
console.log('semana elegida por defecto:', await page.evaluate(()=>document.querySelector('#liq-mes').selectedOptions[0].text));
t+=2; await page.selectOption('#liq-mes',{index:1}); await page.waitForTimeout(500); console.log('semana anterior:', await page.evaluate(()=>document.querySelector('#liq-mes').selectedOptions[0].text));
const bc=page.locator('[data-a=liqcerrar]'); console.log('botón cerrar: clase', await bc.getAttribute('class'), 'y', await bc.evaluate(e=>Math.round(e.getBoundingClientRect().top+scrollY)));
await bc.click(); t++; await page.waitForTimeout(500); const m=await toast(); console.log('CIERRE 1er toque:',m,'| largo',m&&m.length); await L.shot(page,'E2-liq-cierre-confirm');
console.log('  botón tras 1er toque:', await bc.innerText(), '| ¿mensaje fijo en pantalla?', await page.evaluate(()=>/Vas a cerrar/.test(document.querySelector('#main').innerText)));
await bc.click(); t++; await page.waitForTimeout(900); console.log('CIERRE 2° toque:',await toast(),'| TOQUES cerrar la semana:',t); await L.shot(page,'E2-liq-cerrada');
console.log('LIQ cerrada, texto:', (await page.evaluate(()=>document.querySelector('#main').innerText)).slice(0,900).replace(/\n+/g,' | '));
console.log('controles:', (await ctrls('#main')).filter(x=>!/liqmed|\[mov\]|go/.test(x)).slice(0,14).join('\n'));
await page.screenshot({path:L.OUT+'E2-liq-cerrada-full.png',fullPage:true});
await browser.close();})();
