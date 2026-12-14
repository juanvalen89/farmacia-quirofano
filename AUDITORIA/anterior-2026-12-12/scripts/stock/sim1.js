// Secuencia completa con los handlers reales de la app (A.*), un celular (Johana) + Paula/Agustina donde hace falta.
const {chromium,phone,settle,st}=require('./lib');
const IDS=[321,291,257,12];
const exp={321:{st:137,pr:2479.33},291:{st:43,pr:644},257:{st:154,pr:696.8},12:{st:411,pr:22}};
const rows=[];
async function check(page,paso){ const a=await st(page,IDS); for(const id of IDS){ rows.push([paso,id,exp[id].st,a[id].st,Math.round(exp[id].pr*100)/100,a[id].pr, (Math.abs(exp[id].st-a[id].st)<1e-6&&Math.abs(exp[id].pr-a[id].pr)<0.01)?'OK':'DIFIERE']) } }
(async()=>{ const b=await chromium.launch(); const J=(await phone(b,'Johana')).page;
 await check(J,'0 inicial (Excel 26/11)');
 // 1 ingreso manual propofol 20 u, $3025 con IVA -> 2500 sin IVA
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-0001",prod:321,cant:"20",lote:"L1",venc:"2027-06-30",precio:"3025"}; await A.ingsave(); });
 await settle(J); exp[321].st+=20; exp[321].pr=2500; await check(J,'1 ingreso manual 20 propofol a $3.025 c/IVA');
 // 2 OC de propofol 10 u (como la arma la app: precio de la línea = C.pr al armar) + pedida + recepción con lote
 const ocId=await J.evaluate(async()=>{ const id=newId(); await db.collection("mov").doc(id).set({t:"oc",nro:ocSigNro(),prov:"GF Sur",especial:false,lines:[[321,10,C.pr[321]]],paso:"armada",por:"Johana",ts:new Date().toISOString()}); await updDoc("mov",id,{pedida:{por:"Paula",ts:new Date().toISOString(),medio:"Mail",nota:""}}); return id });
 await settle(J);
 await J.evaluate(id=>openSheet(shOc(id)),ocId); await J.fill('#rc-q-0','10'); await J.fill('#rc-l-0','L2'); await J.fill('#rc-v-0','2027-09-30');
 await J.evaluate(async id=>{ await A.ocrec({dataset:{id}}) },ocId); await settle(J);
 exp[321].st+=10; await check(J,'2 recepción OC 10 propofol (línea a $2.500 sin IVA)');
 // 2b factura de esa OC a otro precio: $3.630 c/IVA = 3.000 sin IVA (no debería cambiar? -> ver costo)
 // 3 cirugía directa: propofol 3
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 001",items:[{id:321,q:3}]}; await A.cxsave({dataset:{}}) });
 await settle(J); exp[321].st-=3; await check(J,'3 cirugía directa: usa 3 propofol');
 // 4 entrega canasto: propofol 5, fentanilo 4
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"ent",cirujano:"Dr. Prueba B",pac:"Paciente Prueba 002",items:[{id:321,q:5},{id:291,q:4}]}; await A.cxsave({dataset:{}}) });
 await settle(J); exp[321].st-=5; exp[291].st-=4; await check(J,'4 canasto entregado: 5 propofol + 4 fentanilo');
 const cxId=await J.evaluate(()=>S.mov.filter(m=>m.t==="cx"&&m.estado==="entregada").sort((a,b)=>a.ts<b.ts?1:-1)[0].id);
 // 5 consumo: propofol 2, fentanilo 1, adrenalina 1 (no entregada)
 await J.evaluate(async id=>{ A.cxcons({dataset:{id}}); for(const it of S.cx.items){ if(it.id===321)it.q=2; if(it.id===291)it.q=1 } S.cx.items.push({id:257,q:1}); await A.cxsave({dataset:{}}) },cxId);
 await settle(J); exp[257].st-=1; /* propofol max(5,2)=5 sigue; fentanilo max(4,1)=4 */ await check(J,'5 consumo cargado: 2 propofol, 1 fenta, 1 adrenalina (no entregada)');
 // 6 cierre: volvió propofol 3, fentanilo 2, adrenalina 0 -> sale propofol max(2,2)=2, fenta max(2,1)=2 (falta 1)
 await J.evaluate(id=>A.cxcerrar({dataset:{id}}),cxId); await J.fill('#dev-321','3'); await J.fill('#dev-291','2'); await J.fill('#dev-257','0');
 await J.evaluate(async id=>{ await A.cierreok({dataset:{id}}) },cxId); await settle(J);
 exp[321].st+=3; exp[291].st+=2; await check(J,'6 cierre: vuelven 3 propofol y 2 fenta (falta 1 fenta)');
 const dif=await J.evaluate(id=>cxDif(S.mov.find(m=>m.id===id)),cxId); console.log('cxDif tras cierre',JSON.stringify(dif));
 // 7 corrección posterior: en realidad volvieron 3 fentanilos
 await J.evaluate(id=>A.cxcorr({dataset:{id}}),cxId); await J.fill('#cdev-291','3'); await J.fill('#corr-mot','recuento');
 await J.evaluate(async id=>{ await A.corrok({dataset:{id}}) },cxId); await settle(J);
 exp[291].st+=1; await check(J,'7 corrección: volvieron 3 fenta (no 2)');
 // 8 rotura 1 propofol
 await J.evaluate(()=>openSheet(shProd(321))); await J.selectOption('#aj-tipo','Rotura'); await J.fill('#aj-cant','1'); await J.fill('#aj-mot','se cayó');
 await J.evaluate(async()=>{ await A.ajsave({dataset:{id:321}}) }); await settle(J); exp[321].st-=1; await check(J,'8 rotura 1 propofol');
 // 9 conteo de inventario: hay 150 propofol en el estante
 await J.evaluate(()=>openSheet(shProd(321))); await J.selectOption('#aj-tipo','Conteo de inventario'); await J.fill('#aj-cant','150'); await J.fill('#aj-mot','conteo mensual');
 await J.evaluate(async()=>{ await A.ajsave({dataset:{id:321}}) }); await settle(J); exp[321].st=150; await check(J,'9 conteo: se contaron 150 propofol');
 // valorización
 const val=await J.evaluate(()=>{ compute(); const v=PL.reduce((a,p)=>a+Math.max(0,C.st[p.id])*C.pr[p.id],0); const X=stockAl(today()); let vb=0; for(const p of PL){ if(X.st[p.id]>0) vb+=X.st[p.id]*(X.pr[p.id]||0)}; return {vStock:Math.round(v*100)/100, balance:Math.round(vb*100)/100, prop:[C.st[321],C.pr[321],X.st[321],X.pr[321]], txt:(()=>{S.view="stock";render();return document.querySelector('.sec .note:last-child')?.textContent||''})()} });
 console.log('VALORIZACION',JSON.stringify(val));
 const base=await J.evaluate(()=>PL.reduce((a,p)=>a+Math.max(0,p.s0)*p.p0,0));
 let delta=0; for(const id of IDS){ const p0={321:[137,2479.33],291:[43,644],257:[154,696.8],12:[411,22]}[id]; delta+=exp[id].st*exp[id].pr-p0[0]*p0[1] }
 console.log('VAL esperada',Math.round((base+delta)*100)/100);
 console.table(rows.map(r=>({paso:r[0],prod:r[1],stockEsp:r[2],stockApp:r[3],costoEsp:r[4],costoApp:r[5],ok:r[6]})));
 require('fs').writeFileSync('sim1.json',JSON.stringify({rows,val,base,ocId,cxId},null,1));
 await b.close() })();
