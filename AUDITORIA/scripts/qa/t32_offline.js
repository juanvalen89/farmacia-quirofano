const L=require('./lib');
(async()=>{
  const p=await L.open('Johana');
  await p.waitForFunction(()=>navigator.serviceWorker&&navigator.serviceWorker.controller,null,{timeout:8000}).catch(()=>L.log('sin controller aún'));
  await p.reload(); await p.waitForTimeout(2000);
  L.log('SW controller:',await p.evaluate(()=>!!navigator.serviceWorker.controller));
  const ctx=p.context(); await ctx.setOffline(true); await p.waitForTimeout(6000);
  L.log('modo offline:',await p.locator('#modo').innerText(),'| syncbar:',await p.evaluate(()=>document.querySelector('#syncbar')?.textContent));
  // anotar faltante sin conexión
  await L.go(p,'pedidos'); await p.fill('#pk-ped','hoja bisturi 11'); await p.waitForTimeout(250); await L.a(p,'pick','[data-id="79"]'); await p.fill('#ped-cant','7'); await L.a(p,'pedadd'); L.log('faltante offline ->',await L.toast(p));
  await p.waitForTimeout(500); L.log('syncbar:',await p.evaluate(()=>document.querySelector('#syncbar')?.textContent));
  await L.shot(p,'23-sin-conexion-pendiente');
  // recarga sin conexión
  let ok=true; try{ await p.reload({timeout:10000}); }catch(e){ ok=false; L.log('reload offline error',e.message.slice(0,100)); }
  await p.waitForTimeout(2500); L.log('tras recargar offline, se ve:',(await p.locator('body').innerText()).slice(0,200).replace(/\n+/g,' | '));
  L.log('pendientes en localStorage:',await p.evaluate(()=>JSON.parse(localStorage.getItem('fqs_pend')||'[]').length));
  await L.shot(p,'24-recarga-sin-conexion');
  await ctx.setOffline(false); await p.waitForTimeout(7000);
  L.log('tras volver conexión: pend',await p.evaluate(()=>JSON.parse(localStorage.getItem('fqs_pend')||'[]').length),'en DB:',L.sql("select count(*) from docs where data->>'t'='ped' and data->>'prod'='79'"));
  await L.close();
})();
