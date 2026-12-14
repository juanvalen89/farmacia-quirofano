// SIM 3 — Dos celulares, sin conexión, doble toque y reenvío de la cola.
const {chromium,phone,settle,sync,st,toastTxt,rech,BASE}=require('./lib');
const R={}; const log=(k,v)=>{R[k]=v; console.log(k,'=>',typeof v==='string'?v:JSON.stringify(v))};
const hist=async(id)=>{ const {Pool}=require('/home/user/farmacia-quirofano/node_modules/pg'); const p=new Pool({connectionString:'postgres://postgres@127.0.0.1:5433/'+(process.env.DB||'a2_stk')}); const r=await p.query("select op,usuario,body->'dev' dev,body->>'estado' est from doc_history where id=$1 order by hid",[id]); await p.end(); return r.rows };
(async()=>{ const b=await chromium.launch(); const j=await phone(b,'Johana'), br=await phone(b,'Brenda'); const J=j.page,B=br.page;
 const canasto=async(pac,items)=>{ await J.evaluate(async([pac,items])=>{ S.cx={...nuevoCx(),paso:"ent",cirujano:"Dr. Prueba A",pac,items}; await A.cxsave({dataset:{}}) },[pac,items]); await settle(J); return J.evaluate(()=>S.mov.filter(m=>m.t==="cx"&&m.estado==="entregada").sort((a,b)=>a.ts<b.ts?1:-1)[0].id) };
 const consumo=async(P,id,q)=>{ await P.evaluate(async([id,q])=>{ A.cxcons({dataset:{id}}); for(const it of S.cx.items) if(q[it.id]!=null) it.q=q[it.id]; await A.cxsave({dataset:{}}) },[id,q]); const t=await toastTxt(P); return t };
 const cerrar=async(P,id,dev)=>{ await P.evaluate(id=>A.cxcerrar({dataset:{id}}),id); for(const k in dev) await P.fill('#dev-'+k,String(dev[k])); await P.evaluate(async id=>{await A.cierreok({dataset:{id}})},id); return toastTxt(P) };
 // K1: dos celulares sin señal cierran la misma cirugía con devoluciones distintas
 let id=await canasto('Paciente Prueba 010',[{id:321,q:5}]); await consumo(J,id,{321:2}); await settle(J); await sync(B);
 log('K1.0 propofol con canasto abierto (137-5)',await st(J,[321]));
 await j.ctx.setOffline(true); await br.ctx.setOffline(true);
 log('K1.1 Johana cierra: volvieron 3',await cerrar(J,id,{321:3})); await B.waitForTimeout(300); log('K1.2 Brenda cierra: volvieron 0',await cerrar(B,id,{321:0}));
 await j.ctx.setOffline(false); await sync(J); await settle(J); await br.ctx.setOffline(false); await sync(B); await B.waitForTimeout(2500); await sync(B); await sync(J);
 log('K1.3 resultado',await J.evaluate(id=>{const m=S.mov.find(x=>x.id===id);return {estado:m.estado,dev:m.dev,cierrePor:m.cierre?.por,stock:C.st[321],dif:cxDif(m)}},id));
 log('K1.4 aviso en el celular de Brenda',{rech:await rech(B),barra:await B.evaluate(()=>document.querySelector('#syncbar')?.textContent||'')});
 log('K1.5 historial del servidor',await hist(id));
 // K2a: Brenda tiene abierto "cargar lo usado", Johana cierra, Brenda (CON señal y ya sincronizada) guarda
 id=await canasto('Paciente Prueba 011',[{id:321,q:6}]); await consumo(J,id,{321:2}); await settle(J); await sync(B);
 await B.evaluate(id=>{ A.cxcons({dataset:{id}}); for(const it of S.cx.items) it.q=3 },id); // formulario abierto, queda en fq_cx
 log('K2.1 Johana cierra: volvieron 4',await cerrar(J,id,{321:4})); await settle(J); log('K2.2 stock tras el cierre',await st(J,[321]));
 await sync(B); log('K2.3 Brenda ya ve la cirugía como',await B.evaluate(id=>S.mov.find(x=>x.id===id).estado,id));
 await B.evaluate(async()=>{ await A.cxsave({dataset:{}}) }); log('K2.4 toast de Brenda al guardar lo usado después del cierre',await toastTxt(B)); await B.waitForTimeout(1500); await sync(B); await sync(J);
 log('K2.5 resultado',await J.evaluate(id=>{const m=S.mov.find(x=>x.id===id);return {estado:m.estado,dev:m.dev,items:m.items.map(i=>[i[0],i[1]]),stock:C.st[321],sale:cxSale(m)}},id));
 log('K2.6 rechazos en Brenda',await rech(B));
 // K2b: lo mismo pero Brenda SIN señal al momento del cierre (su copia dice "consumo")
 id=await canasto('Paciente Prueba 012',[{id:257,q:6}]); await consumo(J,id,{257:2}); await settle(J); await sync(B);
 await br.ctx.setOffline(true); await B.evaluate(id=>{ A.cxcons({dataset:{id}}); for(const it of S.cx.items) it.q=3 },id);
 await cerrar(J,id,{257:4}); await settle(J);
 await B.evaluate(async()=>{ await A.cxsave({dataset:{}}) }); await br.ctx.setOffline(false); await sync(B); await B.waitForTimeout(2500); await sync(B); await sync(J);
 log('K2b resultado (Brenda sin señal)',await J.evaluate(id=>{const m=S.mov.find(x=>x.id===id);return {estado:m.estado,dev:m.dev,items:m.items.map(i=>[i[0],i[1]]),stock:C.st[257]}},id)); log('K2b rechazos en Brenda',await rech(B));
 await B.evaluate(()=>{localStorage.setItem('fqs_rech','[]')});
 // K3: doble toque real (clics) en Guardar cirugía e ingreso
 await J.evaluate(()=>{ S.view="cx"; S.sub=null; S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 013",items:[{id:12,q:2}]}; render() });
 const n0=await J.evaluate(()=>S.mov.filter(m=>m.t==="cx").length); const btn=J.locator('[data-a="cxsave"]').first(); await btn.dblclick({delay:10}).catch(e=>log('K3 dblclick',String(e).slice(0,80))); await settle(J);
 log('K3.1 cirugías nuevas tras doble toque en Guardar',await J.evaluate(n0=>S.mov.filter(m=>m.t==="cx").length-n0,n0));
 await J.evaluate(()=>{ S.view="mas"; S.sub="ing"; S.ing={prov:"GF Sur",remito:"R-DT",prod:12,cant:"7",lote:"",venc:"",precio:""}; render() });
 const i0=await J.evaluate(()=>S.mov.filter(m=>m.t==="ing").length); await J.locator('[data-a="ingsave"]').first().dblclick({delay:10}).catch(()=>{}); await settle(J);
 log('K3.2 ingresos nuevos tras doble toque en Guardar ingreso',await J.evaluate(i0=>S.mov.filter(m=>m.t==="ing").length-i0,i0));
 await J.evaluate(()=>{ S.ing={prov:"GF Sur",remito:"R-DT",prod:12,cant:"7",lote:"",venc:"",precio:""}; render() }); await J.locator('[data-a="ingsave"]').first().click(); await J.waitForTimeout(700); 
 await J.evaluate(()=>{ S.ing={prov:"GF Sur",remito:"R-DT",prod:12,cant:"7",lote:"",venc:"",precio:""}; render() }); await J.locator('[data-a="ingsave"]').first().click(); await settle(J);
 log('K3.3 mismo remito, producto y cantidad cargado 2 veces con 1 s de diferencia: ¿avisa?',{ingresosNuevos:await J.evaluate(i0=>S.mov.filter(m=>m.t==="ing").length-i0,i0),toast:await toastTxt(J)});
 // K4: conteo con datos viejos
 await sync(B); const s0=(await st(J,[291]))[291].st; await j.ctx.setOffline(true);
 await B.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 014",items:[{id:291,q:5}]}; await A.cxsave({dataset:{}}) }); await settle(B);
 await J.evaluate(()=>openSheet(shProd(291))); await J.selectOption('#aj-tipo','Conteo de inventario'); await J.fill('#aj-cant','30'); await J.fill('#aj-mot','conteo'); await J.evaluate(async()=>{await A.ajsave({dataset:{id:291}})});
 await j.ctx.setOffline(false); await sync(J); await settle(J); await sync(J);
 log('K4 conteo sin señal: se contaron 30 fentanilos (había '+s0+'), otro celular cargó una cirugía de 5',await st(J,[291]));
 // K5: reenvío de la cola (la misma tanda llega 2 veces al servidor)
 const ck=(await j.ctx.cookies()).map(c=>c.name+'='+c.value).join('; ');
 const post=ops=>fetch(BASE+'/api/write',{method:'POST',headers:{'Content-Type':'application/json',Cookie:ck},body:JSON.stringify({ops})}).then(async r=>[r.status,(await r.text()).slice(0,120)]);
 const ts=new Date().toISOString(); const ops=[{k:'r1',op:'set',col:'mov',id:'sint-reenvio-1',data:{t:'ing',prod:12,cant:10,precio:22,est:1,por:'Johana',ts,prov:'GF Sur',remito:'R-RE',lote:'',venc:''}}];
 const a1=(await st(J,[12]))[12].st; log('K5.1 primer envío',await post(ops)); log('K5.2 reenvío idéntico',await post(ops)); await sync(J);
 log('K5.3 agujas: antes, después (esperado +10 una sola vez)',[a1,(await st(J,[12]))[12].st]);
 // K7: dos celulares reciben la misma orden completa (sin señal)
 for(const [prod,cant] of [[257,"10"]]){ await J.evaluate(async([prod,cant])=>{ S.ped={prod,cant,prov:"Dnfarma",esp:false}; await A.pedadd() },[prod,cant]); await settle(J) }
 await J.evaluate(async()=>{ await A.ocnew({dataset:{prov:"Dnfarma"}}) }); await settle(J); const oc=await J.evaluate(()=>S.mov.filter(m=>m.t==="oc").sort((a,b)=>a.ts<b.ts?1:-1)[0].id); await sync(B);
 const ad0=(await st(J,[257]))[257].st; await j.ctx.setOffline(true); await br.ctx.setOffline(true);
 for(const P of [J,B]){ await P.evaluate(id=>openSheet(shOc(id)),oc); await P.evaluate(()=>A.rctodo()); await P.evaluate(async id=>{await A.ocrec({dataset:{id}})},oc) }
 await j.ctx.setOffline(false); await br.ctx.setOffline(false); await sync(J); await sync(B); await settle(J); await settle(B); await sync(J);
 log('K7 dos celulares reciben la misma orden de 10 adrenalinas',{antes:ad0,despues:(await st(J,[257]))[257].st,recibido:await J.evaluate(id=>ocRec(ocById(id)),oc),estado:await J.evaluate(id=>ocEstado(ocById(id)),oc),rechJ:await rech(J),rechB:await rech(B)});
 // K8: orden anulada: ¿la hoja sigue ofreciendo recibir?
 await J.evaluate(async()=>{ S.ped={prod:12,cant:"10",prov:"Icom",esp:false}; await A.pedadd() }); await settle(J); await J.evaluate(async()=>{ await A.ocnew({dataset:{prov:"Icom"}}) }); await settle(J);
 const oc3=await J.evaluate(()=>S.mov.filter(m=>m.t==="oc").sort((a,b)=>a.ts<b.ts?1:-1)[0].id);
 await J.evaluate(id=>openSheet(shOc(id)),oc3); await J.fill('#an-mot','error'); await J.evaluate(async id=>{await A.anular({dataset:{id}})},oc3); await settle(J);
 await J.evaluate(id=>openSheet(shOc(id)),oc3); log('K8 orden ANULADA abierta de nuevo',await J.evaluate(id=>({anulada:!!ocById(id).anul,ofreceRecibir:!!document.querySelector('#rc-q-0'),botonRecepcion:!!document.querySelector('[data-a="ocrec"]'),estadoMostrado:ocEstado(ocById(id)),figuraEnEsperan:ocEsperan().some(o=>o.id===id)}),oc3));
 require('fs').writeFileSync('/tmp/a2stk_sim3.json',JSON.stringify(R,null,1)); await b.close() })().catch(e=>{console.error('ERROR',e);process.exit(1)});
