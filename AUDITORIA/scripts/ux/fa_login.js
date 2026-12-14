// Flujo A: pantalla de ingreso (errores, mayúsculas, tamaño de zonas) y Más › Usuarios y permisos desde la interfaz.
const L=require('./lib'); const K=require('/tmp/a2ux/claves.json');
(async()=>{const browser=await L.chromium.launch();
const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'es-AR',extraHTTPHeaders:{'X-Forwarded-For':'10.7.7.'+(1+Math.floor(Math.random()*200))}});
const page=await ctx.newPage();
const tryLogin=async(u,c)=>{await page.goto(L.BASE+'/login'); if(u!==null)await page.fill('input[name=usuario]',u); await page.fill('input[name=clave]',c); await Promise.all([page.waitForLoadState('load'),page.click('button')]); await page.waitForTimeout(800); return {url:page.url().replace(L.BASE,''),err:await page.locator('.err').innerText().catch(()=>null)}};
await page.goto(L.BASE+'/login'); await L.shot(page,'A-login-cel');
console.log('campos login', await page.evaluate(()=>[...document.querySelectorAll('input,button')].map(e=>({tag:e.tagName,name:e.name,ph:e.placeholder,label:!!(e.labels&&e.labels.length)||e.getAttribute('aria-label'),h:Math.round(e.getBoundingClientRect().height),fs:getComputedStyle(e).fontSize,ac:e.autocomplete,type:e.type}))));
console.log('clave mala', await tryLogin('Brenda','mala')); await L.shot(page,'A-login-error');
console.log('usuario inexistente', await tryLogin('Fulana','x'));
console.log('usuario en minúscula', await tryLogin('brenda',K['Brenda']));
console.log('usuario con espacio final', await tryLogin('Brenda ',K['Brenda']));
console.log('usuario+clave común', await tryLogin('Brenda','prueba'));
console.log('sin usuario, clave personal', await tryLogin('',K['Brenda']));
await ctx.clearCookies();
console.log('ok', await tryLogin('Brenda',K['Brenda'])); await page.waitForTimeout(2500); await L.shot(page,'A-brenda-personal-inicio');
console.log('chip', await page.evaluate(()=>({t:document.querySelector('#userchip').innerText,aria:document.querySelector('#userchip').getAttribute('aria-label'),YO:window.FQ_YO})));
await page.click('#userchip'); await page.waitForTimeout(800); await L.shot(page,'A-brenda-chip-tocado'); console.log('tras tocar chip', page.url(), await page.evaluate(()=>document.querySelector('#sheet')&&!document.querySelector('#sheet').hidden?document.querySelector('#sheet').innerText.slice(0,400):document.body.innerText.slice(0,200)));
await browser.close();})();
