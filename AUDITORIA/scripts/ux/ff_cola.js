// Flujo F: sin conexión y avisos de la cola. (1) Brenda con usuario propio, sin wifi, entrega un canasto. (2) 403: su perfil no puede cargar caja. (3) 409: dos celulares cambian lo mismo.
const L=require('./lib'); const K=require('/tmp/a2ux/claves.json');
async function entrar(browser,u){ const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'es-AR',extraHTTPHeaders:{'X-Forwarded-For':'10.5.5.'+(1+Math.floor(Math.random()*250))}}); const page=await ctx.newPage(); page.on('pageerror',e=>console.log('PAGEERROR',e.message));
  await page.goto('http://localhost:4107/login'); await page.fill('input[name=usuario]',u); await page.fill('input[name=clave]',K[u]); await Promise.all([page.waitForLoadState('load'),page.click('button')]); await page.waitForTimeout(3000); return {ctx,page}; }
const bar=p=>p.evaluate(()=>{const e=document.querySelector('#syncbar');return {modo:document.querySelector('#modo').innerText,barra:e&&!e.hidden?e.innerText:null,cls:e&&e.className,h:e?Math.round(e.getBoundingClientRect().height):0,fs:e?getComputedStyle(e).fontSize:null}});
const toast=p=>p.evaluate(()=>{const e=document.querySelector('#toast');return e&&!e.hidden?e.innerText:null});
(async()=>{const browser=await L.chromium.launch();
let {ctx,page}=await entrar(browser,'Brenda');
// 1) sin conexión
await ctx.setOffline(true); await page.waitForTimeout(6500); console.log('sin wifi, sin cargar nada:',JSON.stringify(await bar(page)));
await L.go(page,'inicio'); await page.click('button:has-text("Entregar un canasto")'); await page.waitForTimeout(400); await page.click('[data-a=cxqx]:text-is("3")'); await page.click('[data-a=cxcir]:has-text("Dr. Prueba")'); await page.fill('#cx-proc','Pterigión'); await page.fill('#cx-pac','Paciente Prueba 301'); await page.click('[data-a=kit]'); await page.waitForTimeout(300);
await page.click('[data-a=cxsave]'); await page.waitForTimeout(800); console.log('guardar sin wifi -> toast:',await toast(page),'|',JSON.stringify(await bar(page))); await L.shot(page,'F1-sin-conexion');
let rec=true; await page.reload().catch(e=>{rec=false;console.log('RECARGA SIN WIFI (app abierta una sola vez) FALLA:',e.message.slice(0,60))}); if(!rec){ await ctx.setOffline(false); await page.goto('http://localhost:4107/'); await page.waitForTimeout(6000); console.log('con wifi de nuevo (2a carga):',JSON.stringify(await bar(page))); await ctx.setOffline(true); await page.waitForTimeout(500); await page.reload().catch(e=>console.log('2a recarga sin wifi falla',e.message.slice(0,60))); } await page.waitForTimeout(3500); console.log('tras recargar sin wifi:',JSON.stringify(await bar(page)),'| ¿la cirugía sigue en la lista?', await page.evaluate(()=>S.mov.some(m=>m.pac==='Paciente Prueba 301'))); await L.shot(page,'F1-sin-conexion-recarga');
await ctx.setOffline(false); await page.waitForTimeout(9000); console.log('vuelve el wifi:',JSON.stringify(await bar(page)));
// 2) 403: Brenda (circulante) manda una salida de caja
await page.evaluate(()=>addDoc('mov',{t:'egr',fecha:'2026-12-13',monto:1000,aquien:'Proveedor Prueba',concepto:'Prueba permiso',cat:'Varios',medio:'Efectivo'})); await page.waitForTimeout(7000);
console.log('403 ->',JSON.stringify(await bar(page))); await L.shot(page,'F2-rechazo-cerrado');
await page.click('#syncbar'); await page.waitForTimeout(500); console.log('403 abierto ->',JSON.stringify(await bar(page))); await L.shot(page,'F2-rechazo-abierto');
console.log('  ¿el registro rechazado sigue viéndose en la app?', await page.evaluate(()=>S.mov.some(m=>m.concepto==='Prueba permiso')));
await page.click('#syncbar'); await page.waitForTimeout(500); console.log('2° toque (cierra) ->',JSON.stringify(await bar(page)),'| ¿queda en algún lado?', await page.evaluate(()=>Object.keys(localStorage).filter(k=>/rech/.test(k)).map(k=>k+':'+localStorage.getItem(k).length)));
// 3) 409: Brenda y Johana cierran/modifican la misma cirugía
const B=page; const J=(await entrar(browser,'Johana')).page; await B.waitForTimeout(6000);
const id=await B.evaluate(()=>S.mov.find(m=>m.pac==='Paciente Prueba 301').id);
await J.evaluate(id=>updDoc('mov',id,{proc:'Cambio de Johana'}),id); await B.evaluate(id=>updDoc('mov',id,{proc:'Cambio de Brenda'}),id); await B.waitForTimeout(8000);
console.log('409 Brenda ->',JSON.stringify(await bar(B)),'| Johana ->',JSON.stringify(await bar(J)));
await B.click('#syncbar').catch(()=>{}); await B.waitForTimeout(400); console.log('409 abierto (Brenda) ->',JSON.stringify(await bar(B))); await L.shot(B,'F3-409-abierto');
console.log('  lo que ve Brenda en ese registro:', await B.evaluate(id=>S.mov.find(m=>m.id===id).proc,id), '| Johana:', await J.evaluate(id=>S.mov.find(m=>m.id===id).proc,id));
await J.click('#syncbar').catch(()=>{}); await J.waitForTimeout(400); console.log('409 abierto (Johana) ->',JSON.stringify(await bar(J)));
await browser.close();})();
