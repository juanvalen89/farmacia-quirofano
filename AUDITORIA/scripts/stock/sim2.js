// SIM 2 — Casos borde: stock negativo, vencidos, lotes, anulación de un ingreso consumido, formato de cantidades (pq),
// negativos, fracciones de controlados, recepción sobre orden anulada o sin pedir, precio 5 veces distinto, producto fuera de catálogo.
const {chromium,phone,settle,sync,st,toastTxt,BASE}=require('./lib');
const R={}; const log=(k,v)=>{R[k]=v; console.log(k,'=>',typeof v==='string'?v:JSON.stringify(v))};
(async()=>{ const b=await chromium.launch(); const {page:J,ctx}=await phone(b,'Johana'); const Pa=(await phone(b,'Paula')).page;
 const cx=async(items,pac,extra)=>{ await J.evaluate(async([items,pac,extra])=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac,items,...(extra||{})}; await A.cxsave({dataset:{}}) },[items,pac,extra]); const t=await toastTxt(J); await settle(J); return t };
 const ing=async d=>{ await J.evaluate(async d=>{ S.ing={prov:"GF Sur",remito:"R",lote:"",venc:"",precio:"",...d}; await A.ingsave() },d); const t=await toastTxt(J); await settle(J); return t };
 // A. Stock negativo
 log('A0 fentanilo antes',await st(J,[291]));
 log('A1 toast cirugía con 100 fentanilos (hay 43)',await cx([{id:291,q:100}],'Paciente Prueba 003'));
 log('A2 fentanilo después',await J.evaluate(()=>({st:C.st[291],estado:estado(P[291]),valorEnStock:Math.max(0,C.st[291])*C.pr[291],negativosEnTodaLaApp:PL.filter(p=>C.st[p.id]<0).map(p=>p.n)})));
 log('A3 pantalla Stock muestra',await J.evaluate(()=>{S.view="stock";S.qStock="fentanil";render();return [...document.querySelectorAll('#stock-list .row')].map(r=>r.innerText.replace(/\n/g,' | ')).slice(0,2)}));
 log('A4 Control de stock: ¿lista negativos?',await J.evaluate(()=>{S.user="Paula";S.view="mas";S.sub="control";render();const t=document.querySelector('#app,main,body').innerText;S.user="Johana";return {mencionaNegativo:/negativ/i.test(t),mencionaFentanilo:/fentanil/i.test(t)}}));
 // B. Vencidos (256 Adenosina, 7 u en Excel)
 log('B1 toast ingreso con vencimiento 15/01/2026 (ya vencido)',await ing({prod:256,cant:"10",lote:"ADV-1",venc:"2026-01-15",precio:""}));
 log('B2 toast cirugía que usa ese producto',await cx([{id:256,q:17}],'Paciente Prueba 004'));
 log('B3 stock adenosina tras consumir todo',await st(J,[256]));
 log('B4 toast ingreso lote nuevo vence 31/05/2028',await ing({prod:256,cant:"5",lote:"ADV-2",venc:"2028-05-31",precio:""}));
 log('B5 ficha y vencimientos',await J.evaluate(()=>({st:C.st[256],vencProd:vencProd(256),vencen60:vencen(60).map(l=>[l.lote,l.venc,l.cant])})));
 // C. mismo lote, dos vencimientos
 log('C1',await ing({prod:257,cant:"1",lote:"L1",venc:"2027-06-30"})); log('C2 mismo lote L1 con otro vencimiento',await ing({prod:257,cant:"1",lote:"L1",venc:"2026-12-31"}));
 log('C3 ingreso sin lote ni vencimiento de un estupefaciente (fentanilo)',await ing({prod:291,cant:"60"}));
 // D. anular ingreso ya consumido
 log('D0',await ing({prod:10,cant:"50",precio:"26,62"})); const ingId=await J.evaluate(()=>S.mov.filter(m=>m.t==="ing"&&m.prod===10).pop().id);
 await cx([{id:10,q:215}],'Paciente Prueba 005'); log('D1 agujas 18G tras usar 215 de 218',await st(J,[10]));
 await J.evaluate(id=>openSheet(shMov(id)),ingId); await J.fill('#an-mot','remito equivocado'); await J.evaluate(async id=>{await A.anular({dataset:{id}})},ingId); log('D2 toast al anular el ingreso',await toastTxt(J)); await settle(J);
 log('D3 agujas 18G después',await st(J,[10]));
 // E. lectura de cantidades
 log('E pq()',await J.evaluate(()=>Object.fromEntries(["1.000","1.500","12.345","0,5","0.5","0.500","1,000","1,5","2.5","-5","10abc","1 000","1.000,5","1e3","  7 ","1.0000","12.345.678","0","",",5","5,","1.5.5","٣"].map(v=>[JSON.stringify(v),String(pq(v))]))));
 log('E2 ingreso con cantidad "-5"',await ing({prod:12,cant:"-5"})); log('E3 ingreso con "10abc"',await ing({prod:12,cant:"10abc"})); log('E4 ingreso con "0.500" (¿medio o quinientos?)',await ing({prod:12,cant:"0.500"})); log('E4b agujas 21G',await st(J,[12]));
 await J.evaluate(()=>openSheet(shProd(12))); await J.selectOption('#aj-tipo','Rotura'); await J.fill('#aj-cant','-3'); await J.fill('#aj-mot','x'); await J.evaluate(async()=>{await A.ajsave({dataset:{id:12}})}); log('E5 rotura "-3"',await toastTxt(J));
 await J.selectOption('#aj-tipo','Conteo de inventario'); await J.fill('#aj-cant','1.000'); await J.fill('#aj-mot','conteo'); await J.evaluate(async()=>{await A.ajsave({dataset:{id:12}})}); await settle(J); log('E6 conteo "1.000" agujas 21G queda en',await st(J,[12]));
 // F. fracción de estupefaciente
 log('F1 cirugía con 0,5 fentanilo',await cx([{id:291,q:0.5}],'Paciente Prueba 006')); log('F2',await st(J,[291]));
 log('F3 controlado sin paciente',await cx([{id:291,q:1}],''));
 // G. órdenes
 const mkOc=async(lines)=>{ for(const [prod,cant] of lines){ await J.evaluate(async([prod,cant])=>{ S.ped={prod,cant:String(cant),prov:"Dnfarma",esp:false}; await A.pedadd() },[prod,cant]); await settle(J) } await J.evaluate(async()=>{ await A.ocnew({dataset:{prov:"Dnfarma"}}) }); await settle(J); return J.evaluate(()=>S.mov.filter(m=>m.t==="oc").sort((a,b)=>a.ts<b.ts?1:-1)[0].id) };
 const oc1=await mkOc([[257,10]]);
 await J.evaluate(id=>openSheet(shOc(id)),oc1); log('G1 ¿se puede recibir una orden todavía NO pedida?',await J.evaluate(()=>!!document.querySelector('#rc-q-0')));
 await J.fill('#rc-q-0','100'); await J.evaluate(async id=>{await A.ocrec({dataset:{id}})},oc1); log('G2 toast al recibir 100 de 10 pedidas',await toastTxt(J)); await settle(J);
 log('G3 estado',await J.evaluate(id=>[ocEstado(ocById(id)),ocRec(ocById(id)),ocById(id).pedida||null],oc1));
 const oc2=await mkOc([[257,10]]); await sync(Pa);
 await Pa.evaluate(id=>openSheet(shOc(id)),oc2); await Pa.fill('#an-mot','duplicada'); await Pa.evaluate(async id=>{await A.anular({dataset:{id}})},oc2); await settle(Pa);
 // Johana tiene la hoja abierta desde antes (no refrescó): recibe sobre la orden anulada
 await J.evaluate(id=>openSheet(shOc(id)),oc2); const a0=await st(J,[257]); await J.fill('#rc-q-0','10'); await sync(J);
 const hay=await J.evaluate(()=>!!document.querySelector('#rc-q-0')); if(hay){ await J.fill('#rc-q-0','10') }
 await J.evaluate(async id=>{ if(!document.querySelector('#rc-q-0')){ const d=document.createElement('input'); d.id='rc-q-0'; d.value='10'; document.body.appendChild(d) } await A.ocrec({dataset:{id}}) },oc2); log('G4 toast al recibir sobre una orden ANULADA',await toastTxt(J)); await settle(J);
 log('G5 adrenalina antes/después',[a0,await st(J,[257]),await J.evaluate(id=>({anul:!!ocById(id).anul,casilleroVisible:false}),oc2)]);
 // M. precio 5 veces distinto
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R",prod:321,cant:"1",lote:"",venc:"",precio:"30.000"}; await A.ingsave() }); log('M1 precio 10x: primer toque',await toastTxt(J));
 await J.evaluate(async()=>{ await A.ingsave() }); log('M2 segundo toque',await toastTxt(J)); await settle(J); log('M3 propofol costo',await st(J,[321]));
 log('M4 Montos para revisar lo lista',await J.evaluate(()=>revMontos().map(x=>x[1])));
 // N. producto fuera de catálogo (escrito directo al servidor)
 const ck=(await ctx.cookies()).map(c=>c.name+'='+c.value).join('; ');
 const w=await (await fetch(BASE+'/api/write',{method:'POST',headers:{'Content-Type':'application/json',Cookie:ck},body:JSON.stringify({ops:[{k:'n1',op:'set',col:'mov',id:'sint-prod-nuevo',data:{t:'ing',prod:9999,cant:10,precio:1000,por:'Johana',ts:new Date().toISOString(),prov:'GF Sur',lote:'X',venc:'2028-01-01'}}]})})).status;
 await sync(J); log('N1 ingreso de producto 9999 (no está en el catálogo)',{http:w,enStock:await J.evaluate(()=>C.st[9999]===undefined?'no existe en Stock':C.st[9999]),errCalc:await J.evaluate(()=>String(errCalc)),enMovimientos:await J.evaluate(()=>{try{return movTxt(S.mov.find(m=>m.id==="sint-prod-nuevo"))}catch(e){return 'ERROR '+e.message}})});
 log('N2 ¿hay alta de producto en la app?',await J.evaluate(()=>({accionesConProd:Object.keys(A).filter(k=>/prodn|prodalta|prodnew|altaprod|catalog/i.test(k)),tiposProd:S.mov.filter(m=>m.t==="prod").length,textoIngreso:(()=>{S.view="mas";S.sub="ing";S.ing.prod=null;render();return /nuevo producto|agregar producto|no está en la lista/i.test(document.body.innerText)})()})));
 require('fs').writeFileSync('/tmp/a2stk_sim2.json',JSON.stringify(R,null,1)); await b.close() })().catch(e=>{console.error('ERROR',e);process.exit(1)});
