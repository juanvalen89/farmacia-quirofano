// Flujo B: Juan (clave común) entra a Más › Usuarios y permisos: cuántos toques hasta generar una clave, hoja de la clave, apagar la clave común.
const L=require('./lib'); const K=require('/tmp/a2ux/claves.json');
(async()=>{
// clave en minúsculas
const r=await fetch(L.BASE+'/login',{method:'POST',body:new URLSearchParams({usuario:'Johana',clave:K['Johana'].toLowerCase()}),redirect:'manual',headers:{'X-Forwarded-For':'10.8.1.1'}}); console.log('clave en minúsculas ->',r.status,r.headers.get('location'));
const {browser,page}=await L.open('cel','Juan'); let t=0; const tap=async s=>{t++;await page.locator(s).first().click();await page.waitForTimeout(700)};
const toast=()=>page.evaluate(()=>{const e=document.querySelector('#toast');return e&&!e.hidden?e.innerText:null});
await L.go(page,'inicio'); await tap('nav [data-v=mas]'); await tap('[data-s=users]'); await page.waitForTimeout(800);
console.log('pide Dirección:', await page.evaluate(()=>document.querySelector('#main .card')?.innerText.slice(0,200)));
await tap('text=‹ Volver'); await tap('[data-s=dir]'); t++; await page.fill('#dir-clave','dir'); await tap('[data-a=dirlogin]'); await page.waitForTimeout(2000);
await tap('text=‹ Volver'); await tap('[data-s=users]'); await page.waitForTimeout(1200);
console.log('al volver sigue pidiendo Dirección:', await page.locator('[data-a=usrcarga]').count()); if(await page.locator('[data-a=usrcarga]').count()) await tap('[data-a=usrcarga]'); await page.waitForTimeout(1000); await L.shot(page,'B-usuarios-lista'); await page.screenshot({path:L.OUT+'B-usuarios-lista-full.png',fullPage:true});
console.log('toques hasta ver la lista de usuarios:',t);
console.log('botones:', await page.evaluate(()=>[...document.querySelectorAll('[data-a=usrop]')].slice(0,6).map(b=>b.innerText+':'+Math.round(b.getBoundingClientRect().height)+'px gap').join(' | ')));
// separación entre botones de una misma fila
console.log('separación px entre botones de usuario:', await page.evaluate(()=>{const g=[...document.querySelectorAll('.btns')].find(x=>x.querySelectorAll('[data-a=usrop]').length>1); const b=[...g.querySelectorAll('button')].map(x=>x.getBoundingClientRect()); return b.slice(1).map((r,i)=>Math.round(r.left-b[i].right)+'x'+Math.round(r.top-b[i].top))}));
// crear usuario nuevo
await page.fill('#u-nom','Circulante Prueba Uno'); await page.locator('[data-acc=crear]').click(); await page.waitForTimeout(1200); console.log('crear ->',await toast());
const b=page.locator('[data-acc=clave][data-n="Circulante Prueba Uno"]'); console.log('botón:',await b.innerText()); await b.click(); await page.waitForTimeout(1200);
await L.shot(page,'B-usuarios-clave-hoja'); console.log('hoja:', await page.evaluate(()=>document.querySelector('#sheet').innerText.replace(/[A-Za-z0-9]{5}-[A-Za-z0-9]{5}/,'XXXXX-XXXXX')));
console.log('hoja: botones', await page.evaluate(()=>[...document.querySelectorAll('#sheet button')].map(b=>b.innerText||b.getAttribute('aria-label'))));
await page.keyboard.press('Escape'); await page.waitForTimeout(500);
// clave nueva sobre uno que ya tiene (doble toque)
const b2=page.locator('[data-acc=clave][data-n="Brenda"]'); await b2.scrollIntoViewIfNeeded(); await b2.click(); await page.waitForTimeout(600); console.log('1er toque:',await b2.innerText(),'| toast:',await toast()); await L.shot(page,'B-usuarios-clave-nueva-confirm');
await page.waitForTimeout(3000); console.log('a los 3,6 s toast:',await toast(),'| botón sigue armado:',await b2.innerText().catch(()=>'(se redibujó)'));
await page.waitForTimeout(6000); console.log('a los 9,6 s botón:',await b2.innerText().catch(()=>'(se redibujó)'), await b2.getAttribute('data-ok').catch(()=>null));
// apagar clave común
const c=page.locator('[data-acc=clave-comun]'); await c.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await L.shot(page,'B-usuarios-apagar'); await c.click(); await page.waitForTimeout(500); console.log('apagar 1er toque:',await c.innerText(),'| toast:',await toast()); await L.shot(page,'B-usuarios-apagar-confirm');
console.log('toast tapa algo? pos toast', await page.evaluate(()=>{const r=document.querySelector('#toast').getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),Math.round(r.height)]}));
await browser.close();})();
