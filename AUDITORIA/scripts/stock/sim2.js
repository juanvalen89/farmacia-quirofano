// Casos borde con los handlers reales. Continúa sobre la base de sim1.
const {chromium,phone,settle,st}=require('./lib');
const out={};
(async()=>{ const b=await chromium.launch(); const J=(await phone(b,'Johana')).page; const toasts=[];
 await J.exposeFunction('__t',t=>toasts.push(t)); await J.evaluate(()=>{ const o=toast; window.toast=function(t,...r){ window.__t(String(t)); return o(t,...r) } });
 const lastToast=()=>toasts[toasts.length-1];
 // A. stock negativo: cirugía directa con 100 fentanilos (hay 42)
 let s0=(await st(J,[291]))[291].st;
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba C",pac:"Paciente Prueba 003",items:[{id:291,q:100}]}; await A.cxsave({dataset:{}}) }); await settle(J);
 let s1=await J.evaluate(()=>({st:C.st[291],est:estado(P[291]),val:Math.max(0,C.st[291])*C.pr[291]}));
 out.A={antes:s0,despues:s1,toast:lastToast()};
 // B. vencido + lotes que no se descuentan: Adenosina (256, s0=7)
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-V1",prod:256,cant:"10",lote:"ADV-1",venc:"2026-01-15",precio:""}; await A.ingsave() }); await settle(J);
 const tIngV=lastToast();
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 004",items:[{id:256,q:2}]}; await A.cxsave({dataset:{}}) }); await settle(J);
 const tCxV=lastToast();
 const b1=await J.evaluate(()=>({st:C.st[256],vp:vencProd(256),lots:(C.lots[256]||[]).map(l=>[l.lote,l.venc,l.cant])}));
 // consumir todo y volver a ingresar lote nuevo bueno
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 005",items:[{id:256,q:C.st[256]}]}; await A.cxsave({dataset:{}}) }); await settle(J);
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-V2",prod:256,cant:"5",lote:"ADV-2",venc:"2028-05-31",precio:""}; await A.ingsave() }); await settle(J);
 const b2=await J.evaluate(()=>({st:C.st[256],vp:vencProd(256),venc60:vencen(60).filter(l=>l.prod===256).map(l=>[l.lote,l.venc,l.cant]),banner:(()=>{openSheet(shProd(256));const t=document.querySelector('#sheet .banner')?.textContent||'';closeSheet();return t})()}));
 out.B={toastIngresoVencido:tIngV,toastCxConVencido:tCxV,trasIngreso:b1,trasConsumirTodoYNuevoLote:b2};
 // C. mismo lote, distinto vencimiento (propofol L1 ya ingresó con 2027-06-30)
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-0009",prod:321,cant:"4",lote:"L1",venc:"2026-12-31",precio:""}; await A.ingsave() }); await settle(J);
 out.C={toast:lastToast(),lots:await J.evaluate(()=>(C.lots[321]||[]).map(l=>[l.lote,l.venc,l.cant]))};
 // D. anular un ingreso ya consumido: aguja 21G (12)
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-0010",prod:12,cant:"50",lote:"AG1",venc:"2029-01-01",precio:""}; await A.ingsave() }); await settle(J);
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 006",items:[{id:12,q:455}]}; await A.cxsave({dataset:{}}) }); await settle(J);
 const d0=(await st(J,[12]))[12].st;
 const ingId=await J.evaluate(()=>S.mov.filter(m=>m.t==="ing"&&m.prod===12&&!m.anul).pop().id);
 await J.evaluate(id=>openSheet(shMov(id)),ingId); const hasAnul=await J.$('#an-mot'); if(hasAnul) await J.fill('#an-mot','cargado por error');
 await J.evaluate(async id=>{ await A.anular({dataset:{id}}) },ingId); await settle(J);
 out.D={antesAnular:d0,despues:(await st(J,[12]))[12].st,toast:lastToast(),habiaCampoMotivo:!!hasAnul};
 // F. decimales y separador de miles en cantidades
 const f0=(await st(J,[12]))[12].st;
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-0011",prod:12,cant:"1.000",lote:"AG2",venc:"2029-02-01",precio:""}; await A.ingsave() }); await settle(J);
 const f1=(await st(J,[12]))[12].st;
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 007",items:[{id:291,q:0.5},{id:321,q:1.25}]}; await A.cxsave({dataset:{}}) }); await settle(J);
 out.F={ingreso_1000:{antes:f0,despues:f1,sumo:Math.round((f1-f0)*1000)/1000,toast:lastToast()},medioFenta:(await st(J,[291,321]))};
 // F2. precio con miles en ingreso: "3.025" (pm) y cantidad "2,5" cajas
 // H. corte del balance por fecha UTC: ingreso cargado el 30/11 a las 22:30 hora argentina
 await J.evaluate(async()=>{ await db.collection("mov").doc("hbal1").set({t:"ing",prov:"GF Sur",remito:"R-BAL",prod:257,cant:30,lote:"AD9",venc:"2028-01-01",precio:843.13,por:"Johana",ts:"2026-12-01T01:30:00.000Z"}) }); await settle(J);
 out.H=await J.evaluate(()=>({al30nov:stockAl("2026-11-30").st[257],al1dic:stockAl("2026-12-01").st[257],s0:P[257].s0,movFecha:movFecha(S.mov.find(m=>m.id==="hbal1")),horaLocalArg:new Date("2026-12-01T01:30:00.000Z").toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires"})}));
 require('fs').writeFileSync('sim2.json',JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1)); console.log('TOASTS',toasts);
 await b.close() })();
