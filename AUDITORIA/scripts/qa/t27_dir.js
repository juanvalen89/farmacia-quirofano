const L=require('./lib');
(async()=>{
  const p=await L.open('Juan',{vp:{width:1280,height:900}});
  // sin entrar a dirección: generar código
  await L.go(p,'mas','cta'); await L.a(p,'ctamed','[data-n="Dr. Prueba A"]');
  const mc=await p.locator('[data-a=medcod]').count(); L.log('botón medcod visible sin clave dir:',mc);
  if(mc){ await L.a(p,'medcod',':not([data-q])',{wait:800}); L.log('medcod sin clave ->',await L.toast(p)); }
  // dirección
  await L.go(p,'mas','dir'); L.log('DIR LOGIN:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,300)); 
  await p.fill('#dir-clave','mala'); await L.a(p,'dirlogin','',{wait:1200}); L.log('clave mala ->',await L.toast(p), (await L.mainText(p)).replace(/\n+/g,' | ').slice(0,200));
  await p.fill('#dir-clave','dir'); await L.a(p,'dirlogin','',{wait:1200}); L.log('clave ok ->',await L.toast(p));
  L.log('DIR:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,1500)); L.log((await L.inspect(p)).split('\n').slice(0,40).join('\n'));
  await L.shot(p,'19-direccion',false);
  // generar código
  await p.evaluate(()=>{S.cta=S.cta||{};S.cta.med="Dr. Prueba A";S.view='mas';S.sub='cta';render()}); await p.waitForTimeout(300);
  await L.a(p,'medcod',':not([data-q])',{wait:1000}); const sh=await L.sheetText(p); L.log('CODIGO SHEET:',sh.replace(/\n+/g,' | '));
  const code=(sh.match(/Código\s*\|?\s*([a-z0-9-]{6,})/i)||[])[1] || (await p.evaluate(()=>document.querySelector('#sheet span[style*=monospace]')?.textContent));
  require('fs').writeFileSync('/home/user/audit/work/qa/code.txt',code||''); L.log('code',code);
  await L.close();
})();
