const {chromium,phone,settle,st}=require('./lib');
(async()=>{ const b=await chromium.launch(); const P=(await phone(b,'Johana')).page;
 const r0=await P.evaluate(()=>({pr:C.pr[10],prF:C.prF[10]||null,viejo:prViejo(10,today())}));
 const oc=await P.evaluate(async()=>{ const id=newId(); await db.collection("mov").doc(id).set({t:"oc",nro:ocSigNro(),prov:"GF Sur",especial:false,lines:[[10,100,C.pr[10]]],paso:"armada",por:"Johana",ts:new Date().toISOString(),pedida:{por:"Paula",ts:new Date().toISOString(),medio:"Mail",nota:""}}); return id }); await settle(P);
 await P.evaluate(id=>openSheet(shOc(id)),oc); await P.fill('#rc-q-0','100'); await P.evaluate(async id=>A.ocrec({dataset:{id}}),oc); await settle(P);
 // factura real del proveedor: 100 agujas a $36,30 c/IVA = $3.630 (sin IVA $30, +36 % sobre el costo del Excel)
 await P.evaluate(async id=>{ await addDoc("mov",{t:"fac",prov:"GF Sur",nro:"A-0001-00000001",fecha:today(),total:3630,oc:id}) },oc); await settle(P);
 const r1=await P.evaluate(id=>({pr:C.pr[10],prF:C.prF[10],viejo:prViejo(10,today()),ctrlFac:(()=>{const f=S.mov.find(m=>m.t==="fac"&&m.oc===id);return facControl(f)})(),ocRecVal:Math.round(ocRecVal(S.mov.find(m=>m.id===id))*100)/100}),oc);
 console.log(JSON.stringify({antes:r0,despues:r1}));
 await b.close() })();
