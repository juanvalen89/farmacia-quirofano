// SIM 6 — Costo tras recibir una orden (con y sin precio de factura), costo viejo, devolución mayor que lo entregado,
// "Devolución a stock" repetida, Stock contra Balance, y capturas de pantalla.
const {chromium,phone,settle,sync,st,toastTxt}=require('./lib'); const EV='/home/user/farmacia-quirofano/AUDITORIA/evidencias/stock/';
const R={}; const log=(k,v)=>{R[k]=v; console.log(k,'=>',typeof v==='string'?v:JSON.stringify(v))};
(async()=>{ const b=await chromium.launch(); const j=await phone(b,'Johana'), ag=await phone(b,'Agustina Piccoli'); const J=j.page, Ag=ag.page;
 const oc=async(prov,prod,cant)=>{ await J.evaluate(async([prov,prod,cant])=>{ S.ped={prod,cant:String(cant),prov,esp:false}; await A.pedadd() },[prov,prod,cant]); await settle(J); await J.evaluate(async prov=>{ await A.ocnew({dataset:{prov}}) },prov); await settle(J); return J.evaluate(()=>S.mov.filter(m=>m.t==="oc").sort((a,b)=>a.ts<b.ts?1:-1)[0].id) };
 // C1: orden de 100 agujas 18G (costo 22). Se recibe SIN precio. Después llega la factura a $ 30 sin IVA.
 const o1=await oc('GF Sur',10,100); await J.evaluate(id=>openSheet(shOc(id)),o1); await J.evaluate(()=>A.rctodo()); await J.evaluate(async id=>{await A.ocrec({dataset:{id}})},o1); await settle(J);
 log('C1 recepción sin precio: costo, fecha del costo, ¿"costo viejo" al 01/03/2027?',await J.evaluate(()=>({pr:C.pr[10],prF:C.prF[10]||'(Excel 26/11)',viejoHoy:prViejo(10),viejoMarzo:prViejo(10,"2027-03-01")})));
 await sync(Ag); await Ag.evaluate(async id=>{ await addDoc("mov",{t:"fac",prov:"GF Sur",nro:"00001-00000001",fecha:today(),total:3630,oc:id}) },o1); await settle(Ag); await sync(J);
 log('C2 se carga la factura de esa orden por $ 3.630 (= $ 30 sin IVA c/u): costo',await J.evaluate(id=>({pr:C.pr[10],control:(()=>{try{return facControl(S.mov.find(m=>m.t==="fac"))}catch(e){return String(e)}})()}),o1));
 log('C3 ¿la app avisa en algún lado que quedó una recepción con precio estimado?',await Ag.evaluate(()=>{const out={};for(const [v,s] of [["mas","control"],["mas","revm"],["pedidos",null],["inicio",null]]){S.view=v;S.sub=s;if(v==="pedidos")S.pedTab="oc";render();out[v+":"+s]=/estimad/i.test(document.body.innerText)} S.user="Paula";S.view="mas";S.sub="control";render();out["control (Paula)"]=/estimad/i.test(document.body.innerText);S.user="Agustina Piccoli";return out}));
 // C4: segunda orden, ahora con precio de factura en el renglón
 const o2=await oc('GF Sur',10,50); await J.evaluate(id=>openSheet(shOc(id)),o2); await J.fill('#rc-q-0','50'); await J.fill('#rc-p-0','30'); await J.evaluate(async id=>{await A.ocrec({dataset:{id}})},o2); log('C4 toast',await toastTxt(J)); await settle(J);
 log('C4 recepción con precio de factura $ 30: costo',await J.evaluate(()=>({pr:C.pr[10],prF:C.prF[10]})));
 const o3=await oc('GF Sur',10,50); await J.evaluate(id=>openSheet(shOc(id)),o3); await J.fill('#rc-q-0','50'); await J.fill('#rc-p-0','36,30'); await J.evaluate(async id=>{await A.ocrec({dataset:{id}})},o3); log('C5 si en el renglón se escribe el precio CON IVA ($ 36,30) por costumbre del ingreso manual: toast',await toastTxt(J)); await settle(J);
 log('C5 costo resultante (el real sin IVA es 30)',await J.evaluate(()=>({pr:C.pr[10],etiquetaOrden:'Precio de la factura, sin IVA',etiquetaIngresoManual:'Precio unitario con IVA'})));
 // C6: una orden vieja (armada a 22) recibida SIN precio después de la compra a 36,30 -> Stock y Balance
 const o4=await oc('GF Sur',10,10); await J.evaluate(async id=>{ await updDoc("mov",id,{lines:[[10,10,22]]}) },o4); await settle(J);
 await J.evaluate(id=>openSheet(shOc(id)),o4); await J.evaluate(()=>A.rctodo()); await J.evaluate(async id=>{await A.ocrec({dataset:{id}})},o4); await settle(J); await sync(Ag);
 const cmp=await Ag.evaluate(()=>{compute();const X=stockAl(today());const val=PL.reduce((a,p)=>a+Math.max(0,C.st[p.id])*C.pr[p.id],0);let vb=0;for(const p of PL)if(X.st[p.id]>0)vb+=X.st[p.id]*(X.pr[p.id]||0);return {stock:C.st[10],costoStock:C.pr[10],costoBalance:X.pr[10],valStock:Math.round(val*100)/100,valBalance:Math.round(vb*100)/100,dif:Math.round((val-vb)*100)/100}});
 log('C6 misma fecha, dos pantallas: Stock contra "Stock para el balance"',cmp);
 await Ag.evaluate(()=>{S.view="stock";S.qStock="aguja 18";render()}); await Ag.evaluate(()=>window.scrollTo(0,0)); await Ag.screenshot({path:EV+'01_stock_aguja18_costo.png',clip:{x:0,y:0,width:390,height:420}});
 await Ag.evaluate(()=>{S.view="mas";S.sub="bal";balS().q="aguja 18";render()}); await Ag.waitForTimeout(200); await Ag.screenshot({path:EV+'02_balance_aguja18_costo.png',fullPage:false});
 // D: devolución mayor que lo entregado
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"ent",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 070",items:[{id:321,q:5}]}; await A.cxsave({dataset:{}}) }); await settle(J); const cx=await J.evaluate(()=>S.mov.filter(m=>m.t==="cx").pop().id);
 await J.evaluate(async id=>{ A.cxcons({dataset:{id}}); S.cx.items[0].q=2; await A.cxsave({dataset:{}}) },cx); await settle(J);
 await J.evaluate(id=>A.cxcerrar({dataset:{id}}),cx); await J.fill('#dev-321','50'); await J.evaluate(async id=>{await A.cierreok({dataset:{id}})},cx); log('D1 cierre con "volvieron 50" (entregados 5, usados 2)',await toastTxt(J)); await settle(J);
 log('D2 stock propofol (esperado 135) y diferencia',await J.evaluate(id=>({st:C.st[321],dif:cxDif(S.mov.find(m=>m.id===id))}),cx));
 // E: "Devolución a stock" a mano además de la devolución del cierre
 await J.evaluate(()=>openSheet(shProd(321))); await J.selectOption('#aj-tipo','Devolución a stock'); await J.fill('#aj-cant','3'); await J.fill('#aj-mot','volvieron del quirófano'); await J.evaluate(async()=>{await A.ajsave({dataset:{id:321}})}); log('E1 ajuste "Devolución a stock" de 3 propofol ya devueltos en el cierre',await toastTxt(J)); await settle(J);
 log('E2 stock propofol (físico real 135)',(await st(J,[321]))[321].st);
 // capturas: stock negativo y libro
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 071",items:[{id:291,q:50}]}; await A.cxsave({dataset:{}}) }); log('N1 cirugía con 50 fentanilos (hay 43)',await toastTxt(J)); await settle(J);
 await J.evaluate(()=>{S.view="stock";S.qStock="fentanil";render();window.scrollTo(0,0)}); await J.screenshot({path:EV+'03_stock_negativo_fentanilo.png',clip:{x:0,y:0,width:390,height:330}});
 await J.evaluate(()=>{S.libro=291;S.view="mas";S.sub="libro";render();window.scrollTo(0,300)}); await J.screenshot({path:EV+'04_libro_antes_de_anular.png',clip:{x:0,y:0,width:390,height:520}});
 const cxf=await J.evaluate(()=>S.mov.filter(m=>m.t==="cx").pop().id); await J.evaluate(id=>openSheet(shMov(id)),cxf); await J.fill('#an-mot','error de carga'); await J.evaluate(async id=>{await A.anular({dataset:{id}})},cxf); await settle(J);
 await J.evaluate(()=>{S.libro=291;S.view="mas";S.sub="libro";render();window.scrollTo(0,300)}); await J.screenshot({path:EV+'05_libro_despues_de_anular.png',clip:{x:0,y:0,width:390,height:520}});
 // orden anulada que ofrece recibir
 const o5=await oc('Icom',12,10); await J.evaluate(id=>openSheet(shOc(id)),o5); await J.fill('#an-mot','error'); await J.evaluate(async id=>{await A.anular({dataset:{id}})},o5); await settle(J); await J.evaluate(id=>openSheet(shOc(id)),o5); await J.waitForTimeout(200); await J.screenshot({path:EV+'06_orden_anulada_ofrece_recibir.png',clip:{x:0,y:0,width:390,height:620}});
 require('fs').writeFileSync('/tmp/a2stk_sim6.json',JSON.stringify(R,null,1)); await b.close() })().catch(e=>{console.error('ERROR',e);process.exit(1)});
