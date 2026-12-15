// Flujo D (Agustina, celular): factura manual, factura repetida, factura en dólares, nota de crédito, pago mayor, entrada con médico parecido, cheque.
const L=require('./lib');
(async()=>{const {browser,page}=await L.open('cel','Agustina Piccoli'); let t=0;
const tap=async(sel)=>{t++; await page.locator(sel).first().click(); await page.waitForTimeout(450)}; const fill=async(sel,v)=>{t++; await page.locator(sel).first().fill(v); await page.waitForTimeout(250)};
const sel=async(s,v)=>{t+=2; await page.locator(s).first().selectOption(v); await page.waitForTimeout(450)};
const toast=()=>page.evaluate(()=>{const e=document.querySelector('#toast');return e&&!e.hidden?e.innerText:null});
const cnt=tp=>page.evaluate(tp=>S.mov.filter(m=>m.t===tp&&!m.anul).length,tp);
const yOf=s=>page.locator(s).first().evaluate(e=>Math.round(e.getBoundingClientRect().top+scrollY));
// D1 factura manual
await L.go(page,'inicio'); t=0; await tap('nav [data-v=pedidos]'); console.log('Compras abre en pestaña:',await page.evaluate(()=>S.pedTab),'| y del formulario de factura:',await yOf('#fac-prov'),'px');
await sel('#fac-prov','Dnfarma'); await fill('#fac-nro','0003-00004567'); await fill('#fac-total','1.250.000,50'); console.log('lectura en vivo:',await page.evaluate(()=>document.querySelector('#fac-total').closest('label').innerText.replace(/\n/g,' | ')));
await tap('[data-a=facsave]'); console.log('TOQUES factura manual (sin foto):',t,'|',await toast());
// D2 repetida
const n0=await cnt('fac'); await page.locator('#fac-prov').selectOption('Dnfarma'); await page.fill('#fac-nro','3-4567'); await page.fill('#fac-total','1.250.000,50'); await page.locator('[data-a=facsave]').click(); await page.waitForTimeout(500);
const tt=await toast(); console.log('REPETIDA 1er toque:',tt,'| largo',tt&&tt.length,'caracteres'); await L.shot(page,'D2-factura-repetida');
console.log('  toast tapa el botón Guardar?', await page.evaluate(()=>{const a=document.querySelector('#toast').getBoundingClientRect(),b=document.querySelector('[data-a=facsave]').getBoundingClientRect();return {toast:[Math.round(a.top),Math.round(a.bottom)],boton:[Math.round(b.top),Math.round(b.bottom)],campoNro:Math.round(document.querySelector('#fac-nro').getBoundingClientRect().top),foco:document.activeElement.id}}));
console.log('  ¿queda algo escrito en pantalla además del toast?', await page.evaluate(()=>document.querySelector('#main').innerText.includes('Ya hay una factura')), '| aria-invalid en nro:', await page.getAttribute('#fac-nro','aria-invalid'));
await page.waitForTimeout(9000); console.log('  a los 9,5 s toast:',await toast(),'| facturas guardadas de más:',await cnt('fac')-n0);
await page.locator('[data-a=facsave]').scrollIntoViewIfNeeded(); await page.locator('[data-a=facsave]').click(); await page.waitForTimeout(600); console.log('  2° toque 10 s después (ya sin aviso a la vista):',await toast(),'| facturas de más:',await cnt('fac')-n0);
// D3 dólares
await page.locator('#fac-prov').selectOption('Covidien'); await page.fill('#fac-nro','0002-00000099'); await page.fill('#fac-total','1.500'); await page.locator('[data-fac=mon]').selectOption('USD'); await page.waitForTimeout(500);
await page.locator('#fac-total').scrollIntoViewIfNeeded(); await L.shot(page,'D3-factura-usd'); console.log('USD: etiqueta total:',await page.evaluate(()=>document.querySelector('#fac-total').closest('label').innerText.replace(/\n/g,' | ')));
await page.locator('[data-a=facsave]').click(); await page.waitForTimeout(500); console.log('USD sin cotización ->',await toast(),'| foco:',await page.evaluate(()=>document.activeElement.id),'| aria-invalid tc:',await page.getAttribute('#fac-tc','aria-invalid').catch(()=>null));
await page.fill('#fac-tc','1.480'); await page.waitForTimeout(300); console.log('  lectura cotización:',await page.evaluate(()=>document.querySelector('#fac-tc').closest('label').innerText.replace(/\n/g,' | ')));
await page.locator('[data-a=facsave]').click(); await page.waitForTimeout(700); console.log('  guardada ->',await toast());
console.log('  en la lista:',await page.evaluate(()=>[...document.querySelectorAll('[data-a=facopen]')].slice(0,1).map(b=>b.innerText.replace(/\n/g,' | '))[0]));
console.log('  en saldo por proveedor:',await page.evaluate(()=>[...document.querySelectorAll('.row')].find(r=>/^Covidien/.test(r.innerText))?.innerText.replace(/\n/g,' | ')));
await page.locator('[data-a=facopen]').first().click(); await page.waitForTimeout(600); await L.shot(page,'D3-factura-usd-hoja'); console.log('  hoja:',(await page.evaluate(()=>document.querySelector('#sheet').innerText)).slice(0,500).replace(/\n+/g,' | '));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
// D4 nota de crédito
console.log('NC: ¿"Nota de crédito" visible sin abrir el desplegable?', await page.evaluate(()=>{const s=document.querySelector('[data-fac=i_tipo]');return !!(s&&s.getBoundingClientRect().height>0)}), '| opciones:', await page.evaluate(()=>[...document.querySelector('[data-fac=i_tipo]').options].map(o=>o.text).join(', ')));
await page.locator('#fac-prov').selectOption('Dnfarma'); await page.fill('#fac-nro','0003-00000011'); await page.fill('#fac-total','250.000'); await page.locator('details.fold summary').first().click(); await page.waitForTimeout(300); await page.locator('[data-fac=i_tipo]').selectOption({label:'Nota de crédito'}).catch(async e=>{console.log('sin opción exacta')}); await page.waitForTimeout(400);
await L.shot(page,'D4-nc-form'); console.log('  ¿cambia algún texto del formulario al elegir NC? botón:',await page.locator('[data-a=facsave]').innerText(),'| título:',await page.evaluate(()=>[...document.querySelectorAll('h3')].map(h=>h.innerText).join(' / ')));
await page.locator('[data-a=facsave]').click(); await page.waitForTimeout(700); console.log('  ->',await toast());
console.log('  en la lista:',await page.evaluate(()=>[...document.querySelectorAll('[data-a=facopen]')].slice(0,1).map(b=>b.innerText.replace(/\n/g,' | '))[0]));
await page.locator('[data-a=facopen]').first().scrollIntoViewIfNeeded(); await L.shot(page,'D4-nc-lista');
// D5 pago mayor
const fb=page.locator('[data-a=facopen]:has-text("Debe")').nth(3); console.log('PAGO: factura:',(await fb.innerText()).replace(/\n/g,' | ')); t=0; await fb.click(); t++; await page.waitForTimeout(600);
console.log('  monto precargado:',await page.inputValue('#pg-monto'),'(formato)'); await page.fill('#pg-monto','99.000.000'); t++; await page.locator('[data-a=pagosave]').click(); t++; await page.waitForTimeout(500);
console.log('  1er toque:',await toast()); await L.shot(page,'D5-pago-mayor'); await page.waitForTimeout(8600); console.log('  a los 9 s:',await toast(),'| botón dice:',await page.locator('[data-a=pagosave]').innerText());
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await fb.click(); await page.waitForTimeout(500); await page.locator('[data-a=pagosave]').click(); await page.waitForTimeout(600); console.log('  pago normal (3 toques: abrir, registrar + monto ya puesto) ->',await toast());
// D6 entrada con médico parecido + cheque + dólares sin cotización
await L.go(page,'caja',null,"cajaS().tab='ing'"); const F=await page.evaluate(()=>[...document.querySelectorAll('#main [data-caja]')].map(e=>e.dataset.caja+':'+e.tagName)); console.log('campos entrada:',F.join(' '));
await page.fill('[data-caja="i.med"]','Dr. Prueva G').catch(async()=>{console.log('no i.med')}); await page.fill('[data-caja="i.monto"]','500.000'); await page.locator('[data-a=cajaing]').click(); await page.waitForTimeout(500);
console.log('MÉDICO PARECIDO 1er toque:',await toast()); await L.shot(page,'D6-medico-parecido'); const m0=await cnt('mcobro'); await page.locator('[data-a=cajaing]').click(); await page.waitForTimeout(600); console.log('  2° toque:',await toast(),'| cobros nuevos:',await cnt('mcobro')-m0,'| cuentas con "Prueva":',await page.evaluate(()=>ctaMeds().filter(x=>/Prueva/.test(x))));
await browser.close();})();
