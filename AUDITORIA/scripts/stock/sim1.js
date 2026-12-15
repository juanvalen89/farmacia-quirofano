// SIM 1 — Secuencia completa con los handlers reales de la app. El stock y el costo esperados se llevan APARTE (objeto exp)
// y se comparan unidad por unidad después de cada paso. Productos: 321 Propofol, 291 Fentanilo, 257 Adrenalina, 12 Aguja 21 G.
const {chromium,phone,settle,sync,st,toastTxt}=require('./lib');
const IDS=[321,291,257,12];
const exp={321:{st:137,pr:2479.33},291:{st:43,pr:644},257:{st:154,pr:696.8},12:{st:411,pr:22}};
const rows=[]; const notas=[];
async function check(page,paso){ const a=await st(page,IDS); for(const id of IDS){ rows.push({paso,prod:id,stockEsp:exp[id].st,stockApp:a[id].st,costoEsp:Math.round(exp[id].pr*100)/100,costoApp:a[id].pr,ok:(Math.abs(exp[id].st-a[id].st)<1e-6&&Math.abs(exp[id].pr-a[id].pr)<0.01)?'OK':'DIFIERE'}) } }
(async()=>{ const b=await chromium.launch(); const J=(await phone(b,'Johana')).page; const Pa=(await phone(b,'Paula')).page;
 await check(J,'0 inicial (Excel 26/11)');
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-0001",prod:321,cant:"20",lote:"L1",venc:"2027-06-30",precio:"3.025"}; await A.ingsave(); });
 notas.push(['1 toast',await toastTxt(J)]); await settle(J); exp[321].st+=20; exp[321].pr=2500; await check(J,'1 ingreso manual 20 propofol a $ 3.025 c/IVA (lote L1)');
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-0002",prod:321,cant:"5",lote:"L1b",venc:"2027-07-31",precio:""}; await A.ingsave(); });
 await settle(J); exp[321].st+=5; await check(J,'2 ingreso SIN precio (estimado) 5 propofol');
 notas.push(['2 est',await J.evaluate(()=>{const m=S.mov.filter(m=>m.t==="ing").sort((a,b)=>a.ts<b.ts?1:-1)[0];return JSON.stringify({precio:m.precio,est:m.est,iva:m.iva,prF:C.prF[321],prH:C.prH[321]})})]);
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-0003",prod:12,cant:"1.000",lote:"AG1",venc:"2029-01-31",precio:"26,62"}; await A.ingsave(); });
 notas.push(['3 toast',await toastTxt(J)]); await settle(J); exp[12].st+=1000; exp[12].pr=22; await check(J,'3 ingreso de "1.000" agujas a $ 26,62 c/IVA');
 // 4 lista de compras -> orden -> pedida (Paula)
 for(const [prod,cant] of [[321,"10"],[257,"20"],[12,"100"]]){ await J.evaluate(async([prod,cant])=>{ S.ped={prod,cant,prov:"GF Sur",esp:false}; await A.pedadd() },[prod,cant]); await settle(J) }
 await J.evaluate(async()=>{ await A.ocnew({dataset:{prov:"GF Sur"}}) }); await settle(J);
 const oc=await J.evaluate(()=>{const o=S.mov.filter(m=>m.t==="oc").sort((a,b)=>a.ts<b.ts?1:-1)[0];return {id:o.id,nro:o.nro,lines:o.lines,paso:o.paso,est:ocEstado(o)}}); notas.push(['4 OC',JSON.stringify(oc)]);
 await sync(Pa); await Pa.evaluate(id=>openSheet(shOc(id)),oc.id); await Pa.selectOption('#oc-medio','Mail'); await Pa.evaluate(async id=>{await A.ocped({dataset:{id}})},oc.id); await settle(Pa); await sync(J);
 await check(J,'4 orden armada y pedida (no mueve stock)');
 // 5 recepción parcial: propofol 4 con precio de factura 3.000 sin IVA; adrenalina vacío; agujas 100 sin precio
 const idx=Object.fromEntries(oc.lines.map((l,i)=>[l[0],i]));
 await J.evaluate(id=>openSheet(shOc(id)),oc.id); await J.fill('#rc-rem','R-0100');
 await J.fill('#rc-q-'+idx[321],'4'); await J.fill('#rc-l-'+idx[321],'L2'); await J.fill('#rc-v-'+idx[321],'2027-09-30'); await J.fill('#rc-p-'+idx[321],'3.000');
 await J.fill('#rc-q-'+idx[12],'100'); await J.fill('#rc-l-'+idx[12],'AG2');
 await J.evaluate(async id=>{ await A.ocrec({dataset:{id}}) },oc.id); notas.push(['5 toast',await toastTxt(J)]); await settle(J);
 exp[321].st+=4; exp[321].pr=3000; exp[12].st+=100; await check(J,'5 recepción parcial: 4 propofol (factura $ 3.000 s/IVA), adrenalina vacía, 100 agujas sin precio');
 notas.push(['5 estado OC',await J.evaluate(id=>JSON.stringify([ocEstado(ocById(id)),ocRec(ocById(id))]),oc.id)]);
 // 6 segunda recepción: "Llegó todo lo pedido" y adrenalina de más (25 en vez de 20)
 await J.evaluate(id=>openSheet(shOc(id)),oc.id); await J.evaluate(()=>A.rctodo());
 notas.push(['6 llegó todo rellena',await J.evaluate(()=>JSON.stringify([...document.querySelectorAll('[data-rcq]')].map(i=>[i.id,i.value])))]);
 await J.fill('#rc-q-'+idx[257],'25');
 await J.evaluate(async id=>{ await A.ocrec({dataset:{id}}) },oc.id); notas.push(['6 toast (25 de 20 pedidas)',await toastTxt(J)]); await settle(J);
 exp[321].st+=6; exp[257].st+=25; await check(J,'6 "llegó todo": 6 propofol + 25 adrenalinas (pedidas 20), sin precio');
 notas.push(['6 estado OC',await J.evaluate(id=>JSON.stringify([ocEstado(ocById(id)),ocRec(ocById(id))]),oc.id)]);
 // 7 cirugía directa
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 001",items:[{id:321,q:3}]}; await A.cxsave({dataset:{}}) });
 notas.push(['7 toast',await toastTxt(J)]); console.log(notas.slice(-1)); await settle(J); exp[321].st-=3; await check(J,'7 cirugía directa: usa 3 propofol');
 const cxDir=await J.evaluate(()=>S.mov.filter(m=>m.t==="cx").sort((a,b)=>a.ts<b.ts?1:-1)[0].id);
 // 8 canasto
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"ent",cirujano:"Dra. Ficticia Dos",pac:"Paciente Prueba 002",items:[{id:321,q:5},{id:291,q:4}]}; await A.cxsave({dataset:{}}) });
 await settle(J); exp[321].st-=5; exp[291].st-=4; await check(J,'8 canasto entregado: 5 propofol + 4 fentanilo');
 const cxId=await J.evaluate(()=>S.mov.filter(m=>m.t==="cx"&&m.estado==="entregada").sort((a,b)=>a.ts<b.ts?1:-1)[0].id);
 await J.evaluate(async id=>{ A.cxcons({dataset:{id}}); for(const it of S.cx.items){ if(it.id===321)it.q=2; if(it.id===291)it.q=1 } S.cx.items.push({id:257,q:1}); await A.cxsave({dataset:{}}) },cxId);
 await settle(J); exp[257].st-=1; await check(J,'9 consumo: 2 propofol, 1 fenta, 1 adrenalina no entregada');
 await J.evaluate(id=>A.cxcerrar({dataset:{id}}),cxId); await J.fill('#dev-321','3'); await J.fill('#dev-291','2'); await J.fill('#dev-257','0');
 await J.evaluate(async id=>{ await A.cierreok({dataset:{id}}) },cxId); await settle(J);
 exp[321].st+=3; exp[291].st+=2; await check(J,'10 cierre: vuelven 3 propofol y 2 fenta (falta 1 fenta)');
 notas.push(['10 cxDif',await J.evaluate(id=>JSON.stringify(cxDif(S.mov.find(m=>m.id===id))),cxId)]);
 await J.evaluate(id=>A.cxcorr({dataset:{id}}),cxId); await J.fill('#cdev-291','3'); await J.fill('#corr-mot','recuento');
 await J.evaluate(async id=>{ await A.corrok({dataset:{id}}) },cxId); await settle(J);
 exp[291].st+=1; await check(J,'11 corrección: volvieron 3 fenta (no 2)');
 await J.evaluate(()=>openSheet(shProd(321))); await J.selectOption('#aj-tipo','Rotura'); await J.fill('#aj-cant','1'); await J.fill('#aj-mot','se cayó');
 await J.evaluate(async()=>{ await A.ajsave({dataset:{id:321}}) }); await settle(J); exp[321].st-=1; await check(J,'12 rotura 1 propofol');
 await J.evaluate(()=>openSheet(shProd(321))); await J.selectOption('#aj-tipo','Conteo de inventario'); await J.fill('#aj-cant','150'); await J.fill('#aj-mot','conteo mensual');
 await J.evaluate(async()=>{ await A.ajsave({dataset:{id:321}}) }); await settle(J); exp[321].st=150; await check(J,'13 conteo: se contaron 150 propofol');
 // 14 anular la cirugía directa (ya consumida y posterior conteo)
 await J.evaluate(id=>openSheet(shMov(id)),cxDir); await J.fill('#an-mot','cargada por error'); await J.evaluate(async id=>{await A.anular({dataset:{id}})},cxDir); await settle(J);
 exp[321].st+=3; await check(J,'14 se anula la cirugía directa del paso 7 (vuelven 3)');
 const val=await J.evaluate(()=>{ compute(); const v=PL.reduce((a,p)=>a+Math.max(0,C.st[p.id])*C.pr[p.id],0); const X=stockAl("2099-12-31"); let vb=0; for(const p of PL){ if(X.st[p.id]>0) vb+=X.st[p.id]*(X.pr[p.id]||0)}; return {vStock:Math.round(v*100)/100, balance:Math.round(vb*100)/100, propC:[C.st[321],C.pr[321],C.prF[321]], propBal:[X.st[321],X.pr[321],X.prF[321]], agC:[C.st[12],C.pr[12],C.prF[12]], agBal:[X.st[12],X.pr[12],X.prF[12]]} });
 const base=await J.evaluate(()=>PL.reduce((a,p)=>a+Math.max(0,p.s0)*p.p0,0));
 const p0={321:[137,2479.33],291:[43,644],257:[154,696.8],12:[411,22]}; let delta=0; for(const id of IDS) delta+=exp[id].st*exp[id].pr-p0[id][0]*p0[id][1];
 val.esperada=Math.round((base+delta)*100)/100;
 console.table(rows); for(const n of notas) console.log('NOTA',n[0],'=>',n[1]); console.log('VALORIZACION',JSON.stringify(val));
 console.log('RESUMEN',rows.filter(r=>r.ok==='OK').length,'de',rows.length,'comparaciones OK');
 require('fs').writeFileSync('/tmp/a2stk_sim1.json',JSON.stringify({rows,notas,val,oc,cxId,cxDir},null,1));
 await b.close() })().catch(e=>{console.error('ERROR',e);process.exit(1)});
