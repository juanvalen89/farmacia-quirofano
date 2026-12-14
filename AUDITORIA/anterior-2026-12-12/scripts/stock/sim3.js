// Concurrencia: dos celulares (Johana y Brenda), sin conexión, doble toque.
const {chromium,phone,settle,st}=require('./lib');
const out={};
async function entregaYConsumo(P1,pac,ent,uso){ // ent/uso: {id:q}
  await P1.evaluate(async([pac,ent])=>{ S.cx={...nuevoCx(),paso:"ent",cirujano:"Dr. Prueba D",pac,items:Object.entries(ent).map(([id,q])=>({id:+id,q}))}; await A.cxsave({dataset:{}}) },[pac,ent]); await settle(P1);
  const id=await P1.evaluate(pac=>S.mov.find(m=>m.t==="cx"&&m.pac===pac&&!m.anul).id,pac);
  await P1.evaluate(async([id,uso])=>{ A.cxcons({dataset:{id}}); for(const it of S.cx.items) it.q=uso[it.id]??it.q; await A.cxsave({dataset:{}}) },[id,uso]); await settle(P1);
  return id }
(async()=>{ const b=await chromium.launch(); const J=await phone(b,'Johana'), B=await phone(b,'Brenda');
 // K1: dos celulares sin conexión cierran la misma cirugía con devoluciones distintas
 let p0=(await st(J.page,[321]))[321].st;
 const id1=await entregaYConsumo(J.page,"Paciente Prueba 010",{321:5},{321:2});
 await B.page.evaluate(()=>pull&&0).catch(()=>{}); await B.page.waitForTimeout(6000);
 const vistaB=await B.page.evaluate(id=>S.mov.find(m=>m.id===id)?.estado,id1);
 await J.ctx.setOffline(true); await B.ctx.setOffline(true);
 await J.page.evaluate(id=>A.cxcerrar({dataset:{id}}),id1); await J.page.fill('#dev-321','3'); await J.page.evaluate(async id=>A.cierreok({dataset:{id}}),id1);
 await B.page.evaluate(id=>A.cxcerrar({dataset:{id}}),id1); await B.page.fill('#dev-321','0'); await B.page.evaluate(async id=>A.cierreok({dataset:{id}}),id1);
 const offJ=await J.page.evaluate(id=>{compute();return {st:C.st[321],dev:S.mov.find(m=>m.id===id).dev}},id1), offB=await B.page.evaluate(id=>{compute();return {st:C.st[321],dev:S.mov.find(m=>m.id===id).dev}},id1);
 await J.ctx.setOffline(false); await J.page.evaluate(()=>window.dispatchEvent(new Event('online'))); await settle(J.page);
 await B.ctx.setOffline(false); await B.page.evaluate(()=>window.dispatchEvent(new Event('online'))); await settle(B.page); await J.page.waitForTimeout(6000); await settle(J.page);
 const fin=await J.page.evaluate(id=>{compute();const m=S.mov.find(m=>m.id===id);return {st:C.st[321],estado:m.estado,dev:m.dev,cierrePor:m.cierre?.por,corr:m.corr||null,dif:cxDif(m)}},id1);
 out.K1={stockAntes:p0,vistaBantes:vistaB,celularJ_offline:offJ,celularB_offline:offB,final:fin};
 // K2: Brenda tiene abierto el paso "cargar lo usado"; Johana cierra; después Brenda guarda su consumo (online)
 p0=(await st(J.page,[321]))[321].st;
 const id2=await entregaYConsumo(J.page,"Paciente Prueba 011",{321:6},{321:2});
 await B.page.waitForTimeout(6000);
 await B.page.evaluate(id=>A.cxcons({dataset:{id}}),id2); // Brenda abre el paso (queda guardado en fq_cx de su celular)
 await J.page.evaluate(id=>A.cxcerrar({dataset:{id}}),id2); await J.page.fill('#dev-321','4'); await J.page.evaluate(async id=>A.cierreok({dataset:{id}}),id2); await settle(J.page);
 const trasCierre=await J.page.evaluate(id=>{compute();return {st:C.st[321],estado:S.mov.find(m=>m.id===id).estado}},id2);
 await B.page.waitForTimeout(6000);
 await B.page.evaluate(async()=>{ for(const it of S.cx.items) it.q=3; await A.cxsave({dataset:{}}) }); await settle(B.page); await J.page.waitForTimeout(6000); await settle(J.page);
 const fin2=await J.page.evaluate(id=>{compute();const m=S.mov.find(m=>m.id===id);return {st:C.st[321],estado:m.estado,dev:m.dev,cierre:!!m.cierre,items:m.items.map(i=>[i[0],i[1]]),sale:cxSale(m)}},id2);
 // Johana la ve "para cerrar" otra vez y la cierra (doble cierre)
 await J.page.evaluate(id=>A.cxcerrar({dataset:{id}}),id2); const ph=await J.page.$eval('#dev-321',e=>e.value).catch(()=>null); await J.page.evaluate(async id=>A.cierreok({dataset:{id}}),id2); await settle(J.page);
 const fin2b=await J.page.evaluate(id=>{compute();const m=S.mov.find(m=>m.id===id);return {st:C.st[321],estado:m.estado,dev:m.dev,dif:cxDif(m)}},id2);
 out.K2={stockAntes:p0,trasCierreJohana:trasCierre,trasGuardarBrenda:fin2,valorSugeridoEnSegundoCierre:ph,trasSegundoCierre:fin2b};
 // K3: doble toque real en botones (UI)
 const P=J.page; p0=(await st(P,[257]))[257].st;
 await P.evaluate(()=>{ S.view="cx"; S.sub=null; S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba E",pac:"Paciente Prueba 012",items:[{id:257,q:1}]}; render() });
 const btn=await P.$('button[data-a="cxsave"]:not([data-rep])'); if(btn){ await btn.dblclick() } await settle(P);
 const n3=await P.evaluate(()=>S.mov.filter(m=>m.t==="cx"&&m.pac==="Paciente Prueba 012"&&!m.anul).length);
 out.K3_cxsave={encontroBoton:!!btn,cirugiasGuardadas:n3,stockAntes:p0,stockDespues:(await st(P,[257]))[257].st};
 // OC: doble toque en "Registrar recepción"
 const oc=await P.evaluate(async()=>{ const id=newId(); await db.collection("mov").doc(id).set({t:"oc",nro:ocSigNro(),prov:"Dnfarma",especial:false,lines:[[257,10,C.pr[257]]],paso:"armada",por:"Johana",ts:new Date().toISOString(),pedida:{por:"Paula",ts:new Date().toISOString(),medio:"Mail",nota:""}}); return id }); await settle(P);
 p0=(await st(P,[257]))[257].st;
 await P.evaluate(id=>openSheet(shOc(id)),oc); await P.fill('#rc-q-0','10'); await P.locator('button[data-a="ocrec"]').dblclick().catch(e=>console.log('dbl',e.message)); await settle(P);
 out.K3_ocrec={ingresos:await P.evaluate(id=>S.mov.filter(m=>m.t==="ing"&&m.oc===id&&!m.anul).length,oc),stockAntes:p0,stockDespues:(await st(P,[257]))[257].st};
 // sobre-recepción: OC de 10, se recibe 100
 const oc2=await P.evaluate(async()=>{ const id=newId(); await db.collection("mov").doc(id).set({t:"oc",nro:ocSigNro(),prov:"Dnfarma",especial:false,lines:[[257,10,C.pr[257]]],paso:"armada",por:"Johana",ts:new Date().toISOString(),pedida:{por:"Paula",ts:new Date().toISOString(),medio:"Mail",nota:""}}); return id }); await settle(P);
 await P.evaluate(id=>openSheet(shOc(id)),oc2); await P.fill('#rc-q-0','100'); await P.evaluate(async id=>A.ocrec({dataset:{id}}),oc2); await settle(P);
 out.K3_sobreRecepcion=await P.evaluate(id=>({recibido:ocRec(S.mov.find(m=>m.id===id)),estado:ocEstado(S.mov.find(m=>m.id===id))}),oc2);
 // K4: conteo con datos viejos: Johana sin señal cuenta 100 propofol mientras Brenda (con señal) carga una cirugía de 5
 await J.ctx.setOffline(true);
 await B.page.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 013",items:[{id:321,q:5}]}; await A.cxsave({dataset:{}}) }); await settle(B.page);
 await J.page.evaluate(()=>openSheet(shProd(321))); await J.page.selectOption('#aj-tipo','Conteo de inventario'); await J.page.fill('#aj-cant','100'); await J.page.fill('#aj-mot','conteo');
 await J.page.evaluate(async()=>A.ajsave({dataset:{id:321}}));
 await J.ctx.setOffline(false); await J.page.evaluate(()=>window.dispatchEvent(new Event('online'))); await settle(J.page); await J.page.waitForTimeout(6000); await settle(J.page);
 out.K4={contado:100,stockApp:(await st(J.page,[321]))[321].st,aj:await J.page.evaluate(()=>S.mov.filter(m=>m.t==="aj"&&m.prod===321).pop().delta)};
 require('fs').writeFileSync('sim3.json',JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1));
 await b.close() })();
