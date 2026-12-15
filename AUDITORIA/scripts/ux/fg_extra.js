// Flujo G (segunda auditoría): mediciones que faltaban. node fg_extra.js <contraste|control|toques|doble|portal|offline|apagar>
const L=require('./lib'); const sec=process.argv[2];
const toast=p=>p.evaluate(()=>{const e=document.querySelector('#toast');return e&&!e.hidden?e.innerText:null});
const CONTR=()=>{ // contraste WCAG de cada texto visible contra el primer fondo opaco que tiene detrás
  const lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
  const rgb=s=>{const m=s.match(/[\d.]+/g).map(Number);return {c:m.slice(0,3),a:m.length>3?m[3]:1}};
  const bg=e=>{for(let x=e;x;x=x.parentElement){const b=rgb(getComputedStyle(x).backgroundColor);if(b.a>=.99)return b.c; if(b.a>0.01){ // mezcla sobre blanco o sobre el fondo de más atrás
      let base=[255,255,255]; for(let y=x.parentElement;y;y=y.parentElement){const c=rgb(getComputedStyle(y).backgroundColor);if(c.a>=.99){base=c.c;break}} return b.c.map((v,i)=>v*b.a+base[i]*(1-b.a)) } } return [255,255,255]};
  const out={}; const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight*3};
  for(const e of document.querySelectorAll('body *')){ if(!vis(e)||e.closest('[hidden]'))continue; if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
    const s=getComputedStyle(e); const f=rgb(s.color); const b=bg(e); const fc=f.c.map((v,i)=>v*f.a+b[i]*(1-f.a)); const l1=lum(fc),l2=lum(b); const cr=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
    const fs=parseFloat(s.fontSize); const big=fs>=24||(fs>=18.66&&parseInt(s.fontWeight)>=700); const min=big?3:4.5;
    if(cr<min){ const k=(e.className||e.tagName).toString().slice(0,30)+' '+s.color+' / '+b.map(Math.round).join(',')+' '+fs+'px'; if(!out[k])out[k]={cr:Math.round(cr*100)/100,n:0,ej:e.innerText.trim().slice(0,40)}; out[k].n++ } }
  // placeholder
  const i=document.querySelector('input[placeholder]'); let ph=null; if(i){const pc=rgb(getComputedStyle(i,'::placeholder').color); const b=bg(i); const fc=pc.c.map((v,k)=>v*pc.a+b[k]*(1-pc.a)); const l1=lum(fc),l2=lum(b); ph=Math.round((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)*100)/100}
  return {bajo:out,placeholder:ph};
};
const GAPS=()=>{ // separación mínima entre zonas táctiles vecinas y zonas de menos de 48 px
  const els=[...document.querySelectorAll('#main button,#main a[href],#main summary,nav button,header button,#sheet button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0});
  const R=els.map(e=>({r:e.getBoundingClientRect(),t:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,22)})); let min=99,par='',lt8=0,lt12=0;
  for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i].r,b=R[j].r; const dx=Math.max(0,Math.max(a.left,b.left)-Math.min(a.right,b.right)), dy=Math.max(0,Math.max(a.top,b.top)-Math.min(a.bottom,b.bottom)); if(dx>0&&dy>0)continue; const g=Math.max(dx,dy); if(g<=0)continue; if(g<8)lt8++; if(g<12)lt12++; if(g<min){min=g;par=R[i].t+' | '+R[j].t}}
  return {n:R.length,minGap:Math.round(min),par,paresMenos8:lt8,paresMenos12:lt12,menos48:R.filter(x=>x.r.height<47.5).length,menos44:R.filter(x=>x.r.height<43.5).map(x=>x.t+':'+Math.round(x.r.height)).slice(0,6)};
};
(async()=>{
if(sec==='contraste'){ const browser=await L.chromium.launch();
  for(const [u,v,s,x] of [['Brenda','inicio'],['Brenda','cx'],['Brenda','stock'],['Agustina Piccoli','caja',null,"cajaS().tab='usd'"],['Agustina Piccoli','pedidos',null,"S.pedTab='fac'"],['Agustina Piccoli','mas','liq'],['Paula','mas','control'],['Juan','mas']]){
    const {ctx,page}=await L.open('cel',u,{browser}); await L.go(page,v,s,x); const r=await page.evaluate(CONTR); console.log('\n'+u+' '+v+' '+(s||x||'')+' placeholder '+r.placeholder); for(const k in r.bajo)console.log('  ',r.bajo[k].cr+':1','x'+r.bajo[k].n,k,'«'+r.bajo[k].ej+'»'); await ctx.close(); }
  const ctx=await browser.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); await p.goto(L.BASE+'/login'); const r=await p.evaluate(CONTR); console.log('\nLOGIN placeholder '+r.placeholder, JSON.stringify(r.bajo));
  await browser.close(); }
if(sec==='toques'){ const browser=await L.chromium.launch();
  for(const [u,v,s,x] of [['Brenda','inicio'],['Brenda','cx'],['Brenda','stock'],['Brenda','pedidos'],['Otra circulante','cx'],['Agustina Piccoli','inicio'],['Agustina Piccoli','caja',null,"cajaS().tab='egr'"],['Agustina Piccoli','caja',null,"cajaS().tab='usd'"],['Agustina Piccoli','caja',null,"cajaS().tab='pfac'"],['Agustina Piccoli','pedidos',null,"S.pedTab='fac'"],['Agustina Piccoli','mas','liq'],['Agustina Piccoli','mas','prov'],['Paula','mas','control'],['Paula','mas','users'],['Juan','mas']]){
    const {ctx,page}=await L.open('cel',u,{browser}); await L.go(page,v,s,x); console.log(u,v,s||x||'',JSON.stringify(await page.evaluate(GAPS))); await ctx.close(); }
  await browser.close(); }
if(sec==='control'){ const {browser,page}=await L.open('cel','Paula'); await L.go(page,'mas','control');
  console.log('¿aparece el bloque con los datos sembrados?', await page.evaluate(()=>/Costos para revisar/.test(document.querySelector('#main').innerText)));
  await page.evaluate(()=>{ const us=PL.filter(p=>C.st[p.id]>0).slice(0,6); for(const p of us) C.pr[p.id]=0; S.sub='control'; document.querySelector('#main').innerHTML=vControl(); }); // solo en memoria, para ver el bloque: 6 productos con costo 0
  const y=await page.evaluate(()=>{const h=[...document.querySelectorAll('h3')].find(h=>/Costos para revisar/.test(h.innerText)); if(!h)return null; h.scrollIntoView(); scrollBy(0,-70); return Math.round(h.getBoundingClientRect().top+scrollY)});
  console.log('Costos para revisar: y=',y,'alto total',await page.evaluate(()=>document.documentElement.scrollHeight)); await page.waitForTimeout(300); await L.shot(page,'G-control-costos');
  console.log(await page.evaluate(()=>{const h=[...document.querySelectorAll('h3')].find(h=>/Costos para revisar/.test(h.innerText)); const sec=h.closest('.sec')||h.parentElement; return sec.innerText.slice(0,900)}));
  console.log('controles del bloque:',await page.evaluate(()=>{const h=[...document.querySelectorAll('h3')].find(h=>/Costos para revisar/.test(h.innerText)); const sec=h.closest('.sec')||h.parentElement; return [...sec.querySelectorAll('button,input,select,a')].map(e=>(e.dataset.a||e.tagName)+':'+(e.innerText||'').trim().slice(0,30)+':'+Math.round(e.getBoundingClientRect().height)).slice(0,12)}));
  await browser.close(); }
if(sec==='doble'){ // doble toque sobre las confirmaciones "tocá de nuevo"
  const {browser,page}=await L.open('cel','Juan'); await L.go(page,'mas','dir'); await page.fill('#dir-clave','dir'); await page.click('[data-a=dirlogin]'); await page.waitForTimeout(2000); await L.go(page,'mas','users'); await page.waitForTimeout(1200); if(await page.locator('[data-a=usrcarga]').count()){await page.click('[data-a=usrcarga]');await page.waitForTimeout(1000)}
  await page.fill('#u-nom','Usuario Prueba Doble'); await page.locator('[data-acc=crear]').click(); await page.waitForTimeout(1200);
  const b=page.locator('[data-acc=desactivar][data-n="Usuario Prueba Doble"]'); console.log('botón:',await b.innerText().catch(()=>'(no hay)'));
  if(!await b.count()) console.log(await page.evaluate(()=>[...new Set([...document.querySelectorAll('[data-acc]')].map(x=>x.dataset.acc))]));
  else { await b.scrollIntoViewIfNeeded(); await b.dblclick(); await page.waitForTimeout(1500); console.log('DOBLE TOQUE en Desactivar -> toast:',await toast(page),'| estado:',await page.evaluate(()=>[...document.querySelectorAll('#main .row,#main .card div')].map(x=>x.innerText).find(t=>/Usuario Prueba Doble/.test(t))?.replace(/\n/g,' | ').slice(0,160))); await L.shot(page,'G-doble-desactivar'); }
  // doble toque en anular una salida de caja (Agustina)
  const o=await L.open('cel','Agustina Piccoli',{browser}); const p=o.page; await L.go(p,'caja',null,"cajaS().tab='mov'"); const n0=await p.evaluate(()=>S.mov.filter(m=>m.t==='egr'&&!m.anul).length);
  console.log('acciones en Movimientos del mes:',await p.evaluate(()=>[...new Set([...document.querySelectorAll('#main [data-a]')].map(x=>x.dataset.a))].join(',')));
  await browser.close(); }
if(sec==='portal'){ const B=L.BASE; const ck=(r,n)=>(r.headers.getSetCookie().find(x=>x.startsWith(n+'='))||'').split(';')[0];
  let r=await fetch(B+'/login',{method:'POST',body:new URLSearchParams({clave:'prueba'}),redirect:'manual',headers:{'X-Forwarded-For':'10.9.8.1'}}); const fq=ck(r,'fq');
  r=await fetch(B+'/api/dir/login',{method:'POST',headers:{Cookie:fq,'Content-Type':'application/json'},body:JSON.stringify({clave:'dir'})}); const C=fq+'; '+ck(r,'fqd');
  const j=await (await fetch(B+'/api/dir/medico',{method:'POST',headers:{Cookie:C,'Content-Type':'application/json'},body:JSON.stringify({nombre:'Dr. Prueba G'})})).json();
  const browser=await L.chromium.launch(); const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'es-AR',extraHTTPHeaders:{'X-Forwarded-For':'10.9.8.2'}}); const page=await ctx.newPage();
  await page.goto(B+'/medico'); await L.shot(page,'G-portal-login'); console.log('portal login:',await page.evaluate(()=>({txt:document.body.innerText.replace(/\n+/g,' | ').slice(0,300),campos:[...document.querySelectorAll('input')].map(e=>({name:e.name,ph:e.placeholder,type:e.type,label:!!(e.labels&&e.labels.length)||e.getAttribute('aria-label')}))})));
  await page.fill('input[name=codigo]','malo'); await Promise.all([page.waitForLoadState('load'),page.click('button')]); console.log('código malo:',await page.locator('.err').innerText().catch(()=>null));
  const us=await page.locator('input[name=usuario]').count(); if(us) await page.fill('input[name=usuario]',''); await page.fill('input[name=codigo]',String(j.codigo||j.clave||'')); await Promise.all([page.waitForLoadState('load'),page.click('button')]); await page.waitForTimeout(2500);
  console.log('claves de la respuesta:',Object.keys(j)); await L.shot(page,'G-portal-cuenta'); const a=await L.audit(page); console.log('portal cuenta: alto',a.h,'ancho',a.sw,'chicos',a.small,a.smallTxt,'sin etiqueta',a.nolabel);
  const t=await page.evaluate(()=>document.body.innerText); console.log('portal texto:',t.slice(0,700).replace(/\n+/g,' | ')); console.log('¿dice vencido?',/vencid/i.test(t),'| ¿cómo pagar / CBU / alias?',/c[oó]mo pagar|CBU|alias/i.test(t));
  await browser.close(); }
if(sec==='offline'){ const browser=await L.chromium.launch(); const {ctx,page}=await L.open('cel','Brenda',{browser}); await page.waitForTimeout(3000);
  const bar=()=>page.evaluate(()=>{const e=document.querySelector('#syncbar');return {modo:(document.querySelector('#modo')||{}).innerText,barra:e&&!e.hidden?e.innerText:null}});
  await page.reload(); await page.waitForTimeout(5000); await ctx.setOffline(true); await page.reload().catch(e=>console.log('recarga falla',e.message.slice(0,50))); for(const s of [2,10,30,60]){ await page.waitForTimeout((s-(s===2?0:s===10?2:s===30?10:30))*1000); console.log('sin red, a los',s,'s de recargar:',JSON.stringify(await bar())); }
  await L.shot(page,'G-offline-conectando'); await browser.close(); }
if(sec==='rechazo'){ const K=require('/tmp/a2ux/claves.json'); const browser=await L.chromium.launch(); const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'es-AR',extraHTTPHeaders:{'X-Forwarded-For':'10.5.6.'+(1+Math.floor(Math.random()*250))}}); const page=await ctx.newPage();
  await page.goto('http://localhost:4107/login'); await page.fill('input[name=usuario]','Brenda'); await page.fill('input[name=clave]',K['Brenda']); await Promise.all([page.waitForLoadState('load'),page.click('button')]); await page.waitForTimeout(3000);
  await page.evaluate(()=>addDoc('mov',{t:'egr',fecha:'2026-12-13',monto:1000,aquien:'Proveedor Prueba',concepto:'Prueba rechazo G',cat:'Varios',medio:'Efectivo'})); await page.waitForTimeout(7000);
  const esta=()=>page.evaluate(()=>S.mov.some(m=>m.concepto==='Prueba rechazo G'));
  console.log('tras el rechazo 403: ¿se ve en la app?',await esta()); await page.click('#syncbar'); await page.waitForTimeout(400); await L.shot(page,'G-rechazo-abierto'); await page.click('#syncbar'); await page.waitForTimeout(400);
  console.log('aviso cerrado: ¿se sigue viendo?',await esta(),'| ¿hay alguna pantalla o botón que liste lo no guardado?',await page.evaluate(()=>/no se pudieron guardar|apartad/i.test(document.body.innerText)));
  await page.waitForTimeout(6000); console.log('6 s después (otro sondeo): ¿se sigue viendo?',await esta()); await page.reload(); await page.waitForTimeout(4000); console.log('tras recargar: ¿se ve?',await esta(),'| barra:',await page.evaluate(()=>{const e=document.querySelector('#syncbar');return e&&!e.hidden?e.innerText:null}));
  await browser.close(); }
if(sec==='precio'){ const {browser,page}=await L.open('cel','Brenda'); await L.go(page,'pedidos',null,"S.pedTab='oc'"); const o=page.locator('[data-a=ocopen]:has-text("pedida"),[data-a=ocopen]:has-text("Enviada")'); console.log('órdenes para recibir:',await o.count()); await o.first().click(); await page.waitForTimeout(600);
  console.log('renglón 1:',await page.evaluate(()=>document.querySelector('#rc-q-0').closest('.card,.row,div').innerText.replace(/\n+/g,' | ').slice(0,200)),'| placeholder precio:',await page.getAttribute('#rc-p-0','placeholder'),'| inputmode:',await page.getAttribute('#rc-p-0','inputmode'),'| inputmode cantidad:',await page.getAttribute('#rc-q-0','inputmode'));
  await page.click('[data-a=rctodo]'); await page.fill('#rc-p-0','150.000'); await page.waitForTimeout(300); console.log('lectura en vivo al escribir 150.000:',await page.evaluate(()=>document.querySelector('#rc-p-0').closest('label').innerText.replace(/\n/g,' | ')));
  await page.click('[data-a=ocrec]'); await page.waitForTimeout(600); console.log('precio ~100 veces mayor que la orden, 1er toque ->',await toast(page)); await L.shot(page,'G-recibir-precio-raro');
  if(await page.locator('[data-a=ocrec]').count()){ await page.click('[data-a=ocrec]'); await page.waitForTimeout(600); console.log('2° toque ->',await toast(page)); }
  await browser.close(); }
if(sec==='apagar'){ // ÚLTIMO: doble toque sobre "Apagar la clave del equipo" habiendo un usuario sin clave
  const {browser,page}=await L.open('cel','Juan'); await L.go(page,'mas','dir'); await page.fill('#dir-clave','dir'); await page.click('[data-a=dirlogin]'); await page.waitForTimeout(2000); await L.go(page,'mas','users'); await page.waitForTimeout(1200); if(await page.locator('[data-a=usrcarga]').count()){await page.click('[data-a=usrcarga]');await page.waitForTimeout(1000)}
  await page.fill('#u-nom','Usuario Prueba Sin Clave'); await page.locator('[data-acc=crear]').click(); await page.waitForTimeout(1200);
  console.log('usuarios sin clave a la vista:',await page.evaluate(()=>(document.querySelector('#main').innerText.match(/sin clave/g)||[]).length));
  const c=page.locator('[data-acc=clave-comun]'); await c.scrollIntoViewIfNeeded(); const t0=Date.now(); await c.dblclick(); await page.waitForTimeout(1500);
  console.log('DOBLE TOQUE en Apagar la clave del equipo -> toast:',await toast(page),'| botón ahora:',await page.locator('[data-acc=clave-comun]').innerText().catch(()=>'(no está)')); await L.shot(page,'G-apagar-doble');
  console.log('texto del bloque:',await page.evaluate(()=>{const b=document.querySelector('[data-acc=clave-comun]');return b?b.closest('.card,.sec,div').innerText.replace(/\n+/g,' | ').slice(0,300):null}));
  await page.waitForTimeout(7000); console.log('Juan (que entró con la clave del equipo) 8 s después: url',page.url(),'| modo:',await page.evaluate(()=>document.querySelector('#modo')?.innerText).catch(()=>null),'| barra:',await page.evaluate(()=>{const e=document.querySelector('#syncbar');return e&&!e.hidden?e.innerText:null}).catch(()=>null)); await L.shot(page,'G-apagar-despues');
  await page.reload().catch(()=>{}); await page.waitForTimeout(2000); console.log('al recargar: url',page.url(),'|',(await page.evaluate(()=>document.body.innerText)).slice(0,200).replace(/\n+/g,' | ')); await L.shot(page,'G-apagar-recarga');
  const r=await fetch(L.BASE+'/login',{method:'POST',body:new URLSearchParams({clave:'prueba'}),redirect:'manual',headers:{'X-Forwarded-For':'10.9.7.1'}}); console.log('entrar con la clave del equipo ahora ->',r.status,r.headers.get('location')); const h=await r.text(); console.log('mensaje:',(h.match(/class="?err"?[^>]*>([^<]*)/)||[])[1]);
  await browser.close(); }
})();
