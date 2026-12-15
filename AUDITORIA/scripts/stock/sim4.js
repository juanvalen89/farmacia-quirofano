// SIM 4 — Libro de psicotrópicos, cirugía anulada en cada estado, canasto compartido, kits, conteo del día, control de stock,
// mínimos y faltantes automáticos, último proveedor, proveedor nuevo del padrón, IVA, corte por fecha, historia de costo, costo $ 0.
const {chromium,phone,settle,sync,st,toastTxt,rech,BASE}=require('./lib');
const R={}; const log=(k,v)=>{R[k]=v; console.log(k,'=>',typeof v==='string'?v:JSON.stringify(v))};
(async()=>{ const b=await chromium.launch(); const j=await phone(b,'Johana'), pa=await phone(b,'Paula'), ag=await phone(b,'Agustina Piccoli'), br=await phone(b,'Brenda'); const J=j.page,Pa=pa.page,Ag=ag.page,B=br.page;
 const ck=(await j.ctx.cookies()).map(c=>c.name+'='+c.value).join('; ');
 const post=ops=>fetch(BASE+'/api/write',{method:'POST',headers:{'Content-Type':'application/json',Cookie:ck},body:JSON.stringify({ops})}).then(async r=>[r.status,(await r.text()).slice(0,160)]);
 const libro=async(P,id)=>P.evaluate(id=>{ S.libro=id; S.view="mas"; S.sub="libro"; render(); return [...document.querySelectorAll('.sec .list .row')].map(r=>r.innerText.replace(/\s*\n\s*/g,' | ')) },id);
 const canasto=async(pac,items)=>{ await J.evaluate(async([pac,items])=>{ S.cx={...nuevoCx(),paso:"ent",cirujano:"Dr. Prueba A",pac,items}; await A.cxsave({dataset:{}}) },[pac,items]); await settle(J); return J.evaluate(()=>S.mov.filter(m=>m.t==="cx"&&m.estado==="entregada").sort((a,b)=>a.ts<b.ts?1:-1)[0].id) };
 const consumo=async(P,id,q)=>{ await P.evaluate(async([id,q])=>{ A.cxcons({dataset:{id}}); for(const it of S.cx.items) if(q[it.id]!=null) it.q=q[it.id]; await A.cxsave({dataset:{}}) },[id,q]); await settle(P) };
 const cerrar=async(P,id,dev)=>{ await P.evaluate(id=>A.cxcerrar({dataset:{id}}),id); for(const k in dev) await P.fill('#dev-'+k,String(dev[k])); await P.evaluate(async id=>{await A.cierreok({dataset:{id}})},id); await settle(P) };
 const anular=async(P,id,mot)=>{ await P.evaluate(id=>openSheet(shMov(id)),id); const hay=await P.evaluate(()=>!!document.querySelector('#an-mot')); if(!hay) return 'sin botón de anular: '+await P.evaluate(()=>document.querySelector('#sheet .note:last-of-type')?.innerText||''); await P.fill('#an-mot',mot); await P.evaluate(async id=>{await A.anular({dataset:{id}})},id); const t=await toastTxt(P); await settle(P); return t };
 // ---- L: cirugía anulada en cada estado (fentanilo 291, inicial 43) ----
 const f=async()=>(await st(J,[291]))[291].st;
 let a=await canasto('Paciente Prueba 020',[{id:291,q:4}]); log('L1 entregada: stock',await f()); log('L1 anular en "entregada"',await anular(J,a,'no se operó')); log('L1 stock (esperado 43)',await f());
 let c=await canasto('Paciente Prueba 021',[{id:291,q:4}]); await consumo(J,c,{291:1}); log('L2 consumo cargado: stock (esperado 39)',await f()); log('L2 anular en "falta cerrar"',await anular(J,c,'suspendida')); log('L2 stock (esperado 43)',await f());
 let d=await canasto('Paciente Prueba 022',[{id:291,q:4}]); await consumo(J,d,{291:1}); await cerrar(J,d,{291:2}); log('L3 cerrada con falta 1: stock (esperado 41)',await f());
 log('L3 libro ANTES de anular',await libro(J,291));
 log('L3 anular cerrada',await anular(J,d,'cargada en otro paciente')); log('L3 stock (esperado 43)',await f());
 log('L3 libro DESPUÉS de anular (¿queda rastro?)',await libro(J,291));
 // ---- libro: movimientos varios y marca "pasado al libro" ----
 let e=await canasto('Paciente Prueba 023',[{id:291,q:4}]); await consumo(J,e,{291:1}); await cerrar(J,e,{291:3});
 await J.evaluate(async()=>{ await A.libromark({dataset:{id:291}}) }); await settle(J);
 log('L4 libro tras marcar "pasado al libro"',await libro(J,291));
 // corrección posterior a la marca: la línea ya "pasada" cambia de valor
 await J.evaluate(id=>A.cxcorr({dataset:{id}}),e); await J.fill('#cdev-291','1'); await J.fill('#corr-mot','recuento'); await J.evaluate(async id=>{await A.corrok({dataset:{id}})},e); await settle(J);
 log('L5 libro tras CORREGIR una cirugía ya pasada al libro',await libro(J,291));
 // conteo de un estupefaciente por una circulante
 await J.evaluate(()=>openSheet(shProd(291))); await J.selectOption('#aj-tipo','Conteo de inventario'); await J.fill('#aj-cant','30'); await J.fill('#aj-mot','conteo'); await J.evaluate(async()=>{await A.ajsave({dataset:{id:291}})}); log('L6 circulante ajusta fentanilo a 30 por conteo',await toastTxt(J)); await settle(J);
 log('L6 libro',(await libro(J,291)).slice(-2)); log('L7 ¿firma del director médico en la app?',await J.evaluate(()=>({textoLibro:document.body.innerText.match(/[^.]*director m[ée]dico[^.]*\./i)?.[0]||'',permisosLibro:Object.entries(PERM).filter(([r,p])=>p.includes("libro")).map(x=>x[0]),drogasPorDefecto:Object.keys(CTRL0).map(i=>P[i].n),benzoEnCatalogo:PL.filter(p=>/midazol|diazep|lorazep|clonazep|alprazol|tramadol|nalbuf|efedrin|meperid/i.test(p.n)).map(p=>p.n+(C.ctrl[p.id]?' [controlado]':' [NO va al libro]'))})));
 // ---- canasto compartido ----
 await J.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"cce",nota:"Quirófano 2 mañana",items:[{id:321,q:10},{id:325,q:2},{id:12,q:20}]}; await A.cxsave({dataset:{}}) }); await settle(J);
 const cc=await J.evaluate(()=>S.mov.filter(m=>m.t==="cxc").pop().id); const s0=await st(J,[321,325,12]); log('CC1 tras entregar canasto compartido (10 propofol, 2 remi, 20 agujas)',s0);
 for(const [pac,its] of [['Paciente Prueba 030',[{id:321,q:2},{id:12,q:5}]],['Paciente Prueba 031',[{id:321,q:3},{id:12,q:4}]],['Paciente Prueba 032',[{id:321,q:1},{id:257,q:1}]]]){
   await J.evaluate(async([cc,pac,its])=>{ A.ccnew({dataset:{id:cc}}); S.cx.cirujano="Dr. Prueba A"; S.cx.pac=pac; S.cx.items=its; await A.cxsave({dataset:{}}) },[cc,pac,its]); await settle(J) }
 log('CC2 tras 3 cirugías (propofol 6 usados, agujas 9, adrenalina 1 no entregada): stock no debe cambiar salvo adrenalina −1',await st(J,[321,325,12,257]));
 await J.evaluate(id=>openSheet(shComp(id)),cc); await J.selectOption('#comp-prod','325'); await J.fill('#comp-q','1'); await J.evaluate(()=>{document.querySelectorAll('[data-compcx]').forEach(i=>i.checked=true)}); await J.evaluate(async id=>{await A.compok({dataset:{id}})},cc); log('CC3 repartir 1 remifentanilo entre 3',await toastTxt(J)); await settle(J);
 log('CC3 suma repartida y stock',await J.evaluate(id=>({partes:ccHijas(id).map(h=>h.items.find(i=>i[0]===325)?.[1]),suma:ccUsado(id)[325],stockRemi:C.st[325]}),cc));
 await J.evaluate(id=>openSheet(shCCCierre(id)),cc); log('CC4 casilleros propuestos al cerrar',await J.evaluate(()=>[...document.querySelectorAll('[data-dev]')].map(i=>[i.dataset.dev,i.value])));
 await J.fill('#dev-321','3'); await J.evaluate(async id=>{await A.ccok({dataset:{id}})},cc); log('CC5 cierre con 3 propofol devueltos (debían volver 4)',await toastTxt(J)); await settle(J);
 log('CC6 stock final: propofol 137−10+3=130 (6 usados+1 falta), remi 31−2+1=30 (1 usado; app propone 1,0001), agujas 411−20+11=402, adrenalina 153',await st(J,[321,325,12,257]));
 log('CC7 diferencias del canasto',await J.evaluate(id=>cxDif(S.mov.find(m=>m.id===id)),cc));
 log('CC8 libro remifentanilo',await libro(J,325));
 log('CC9 anular canasto con cirugías',await anular(J,cc,'prueba'));
 // ---- kits ----
 await J.evaluate(async()=>{ S.view="cx"; S.cx={...nuevoCx(),paso:"dir",items:[{id:321,q:1},{id:12,q:2}]}; render(); openSheet(shKit) }); await J.fill('#k-name','Kit Prueba Sintético'); await J.evaluate(async()=>{await A.kitok()}); await settle(J);
 await J.evaluate(async()=>{ const k=kitsAll().find(k=>k.nombre==="Kit Prueba Sintético"); S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 040"}; A.kit({dataset:{id:k.id}}); await A.cxsave({dataset:{}}) }); const k0=await st(J,[321,12]); await settle(J);
 log('K kit de 1 propofol + 2 agujas usado en una cirugía: propofol 129, agujas 400',await st(J,[321,12]));
 log('K2 kits base (¿descuentan el contenido?)',await J.evaluate(()=>KITS_BASE.map(k=>k.nombre+': '+k.items.map(i=>i[1]+' × '+P[i[0]].n).join(', '))));
 // ---- conteo del día ----
 const hoy=await J.evaluate(()=>conteoHoy().map(x=>[x.id,P[x.id].n,C.st[x.id]])); log('CD1 productos del conteo de hoy',hoy.map(x=>x[1]+' ('+x[2]+')'));
 log('CD2 "Conteo del día": ¿está en el menú Más y se puede abrir?',await J.evaluate(()=>{S.view="mas";S.sub=null;render();const enMenu=[...document.querySelectorAll('[data-a="go"][data-s="conteo"]')].length;S.sub="conteo";render();return {CONTEO_CIEGO,enMenu,abreLaPantalla:!!document.querySelector('[data-cnt]'),titulo:document.querySelector('h2')?.innerText}}));
 log('CD3 único conteo disponible','Ficha del producto › "Conteo de inventario" (ajusta el stock en el acto, mostrando antes cuánto dice el sistema)');
 // ---- control de stock: faltante sin explicar ----
 log('CT1 Control de stock (Paula)',await Pa.evaluate(()=>{S.view="mas";S.sub="control";render();return {kpis:[...document.querySelectorAll('.kpi')].map(k=>k.innerText.replace(/\n/g,' ')),conc:[...document.querySelectorAll('.sec')].find(s=>/Lo que entró/.test(s.innerText))?.innerText.split('\n').slice(0,8)}}));
 // ---- mínimos y faltantes automáticos ----
 log('M1 faltantes automáticos al abrir (base nueva)',await J.evaluate(()=>({auto:S.mov.filter(m=>m.t==="ped"&&m.auto&&!m.anul).length,repetidosPorProducto:Object.entries(S.mov.filter(m=>m.t==="ped"&&m.auto&&!m.anul).reduce((a,m)=>(a[m.prod]=(a[m.prod]||0)+1,a),{})).filter(x=>x[1]>1).length})));
 // dos celulares ven a la vez que un producto cae bajo el mínimo: Paula aprueba mínimo 500 de agujas 21G
 await Pa.evaluate(async()=>{ await addDoc("mov",{t:"min",mins:{12:500},motivo:"Cargado a mano"}) }); await settle(Pa); await Promise.all([sync(J),sync(B),sync(Ag)]); await J.waitForTimeout(6500); await Promise.all([sync(J),sync(B)]);
 log('M2 agujas bajo mínimo 500 vistas por 4 celulares a la vez',await J.evaluate(()=>S.mov.filter(m=>m.t==="ped"&&m.prod===12).map(m=>({id:m.id,auto:!!m.auto,estado:m.estado,cant:m.cant,vio:m.vio,anul:!!m.anul}))));
 // quitar la alerta y ver si vuelve; después un ingreso que no alcanza
 const au=await J.evaluate(()=>S.mov.find(m=>m.t==="ped"&&m.prod===12&&m.auto&&!m.anul).id); await J.evaluate(async id=>{await A.anular({dataset:{id}})},au); await settle(J); await J.waitForTimeout(6000); await sync(J);
 log('M3 tras quitar la alerta: ¿se vuelve a anotar sola?',await J.evaluate(()=>S.mov.filter(m=>m.t==="ped"&&m.prod===12&&!m.anul).length));
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R",prod:12,cant:"10",lote:"",venc:"",precio:""}; await A.ingsave() }); await settle(J); await J.waitForTimeout(6000); await sync(J);
 log('M4 tras un ingreso de 10 (sigue bajo el mínimo): vuelve la alerta',await J.evaluate(()=>S.mov.filter(m=>m.t==="ped"&&m.prod===12&&!m.anul).map(m=>({id:m.id,cant:m.cant,motivo:m.motivo}))));
 // ---- último proveedor y proveedor nuevo del padrón ----
 log('P1 último proveedor de agujas 21G (ingreso de GF Sur)',await J.evaluate(()=>provDe(12)));
 await Ag.evaluate(()=>{S.view="mas";S.sub="prov";render()}); const hayProv=await Ag.evaluate(()=>!!document.querySelector('#pv-n')); 
 if(hayProv){ await Ag.fill('#pv-n','Droguería Sintética SA'); await Ag.fill('#pv-c','30-12345678-9'); await Ag.evaluate(async()=>{await A.provsave()}); log('P2 alta con CUIT inválido',await toastTxt(Ag)); await Ag.fill('#pv-c','30-71234567-1'); await Ag.evaluate(async()=>{await A.provsave()}); log('P2b alta con otro CUIT',await toastTxt(Ag));
   const okc=await Ag.evaluate(()=>{ for(let i=0;i<10;i++){ const c="3071234567"+i; if(cuitOk(c)) return c } }); await Ag.fill('#pv-c',okc); await Ag.evaluate(async()=>{await A.provsave()}); log('P2c alta con CUIT válido '+okc,await toastTxt(Ag)); await settle(Ag) } else log('P2 pantalla de proveedores','no se abrió con Agustina');
 await sync(J); log('P3 Johana ve el proveedor nuevo en Ingreso y en la lista',await J.evaluate(()=>({enLista:provsL().includes("Droguería Sintética SA"),selectIngreso:(()=>{S.view="mas";S.sub="ing";render();return [...document.querySelectorAll('#ing-prov option')].map(o=>o.value).includes("Droguería Sintética SA")})()})));
 await J.evaluate(async()=>{ S.ing={prov:"Droguería Sintética SA",remito:"R-9",prod:257,cant:"5",lote:"",venc:"",precio:""}; await A.ingsave() }); await settle(J);
 log('P4 último proveedor de adrenalina tras ingresar con el proveedor nuevo',await J.evaluate(()=>provDe(257)));
 await J.evaluate(async()=>{ S.ped={prod:257,cant:"10",prov:provDe(257),esp:false}; await A.pedadd() }); await settle(J); await J.evaluate(async()=>{ await A.ocnew({dataset:{prov:"Droguería Sintética SA"}}) }); await settle(J);
 log('P5 orden al proveedor nuevo',await J.evaluate(()=>{const o=S.mov.filter(m=>m.t==="oc").pop();return {nro:o.nro,prov:o.prov,lines:o.lines}}));
 log('P6 la pantalla Lista sugiere "el de la última vez"',await J.evaluate(async()=>{ await addDoc("mov",{t:"ped",prod:257,cant:3,prov:"",estado:"pendiente"}); S.view="pedidos";S.pedTab="lista";render(); return [...document.querySelectorAll('select[data-pedprov] option')].map(o=>o.textContent).filter(t=>/última/.test(t)).slice(0,3) })); await settle(J);
 // ---- IVA: cambio de alícuota y costo de compras pasadas ----
 await J.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-IVA",prod:10,cant:"10",lote:"",venc:"",precio:"36,30"}; await A.ingsave() }); await settle(J); const c1=await J.evaluate(()=>[C.pr[10],stockAl("2099-01-01").pr[10]]);
 await sync(Ag); await Ag.evaluate(async()=>{ await addDoc("mov",{t:"iva",prod:10,v:"10.5"}) }); await settle(Ag); await sync(J);
 log('I1 aguja 18G comprada a $ 36,30 con IVA 21 % (= $ 30): costo [Stock, Balance] antes y después de pasar el producto a 10,5 %',[c1,await J.evaluate(()=>[Math.round(C.pr[10]*100)/100,Math.round(stockAl("2099-01-01").pr[10]*100)/100])]);
 // ---- corte por fecha (hora argentina) ----
 log('F0',await post([{k:'f1',op:'set',col:'mov',id:'sint-utc-1',data:{t:'ing',prod:5,cant:30,precio:1790.8,iva:21,por:'Johana',ts:'2026-12-01T01:30:00.000Z',prov:'GF Sur',remito:'R-22:30',lote:'',venc:''}}])); await sync(J);
 log('F1 ingreso cargado el 30/11 a las 22:30 de Argentina: stock al 30/11 y al 01/12 (inicial 133)',await J.evaluate(()=>[stockAl("2026-11-30").st[5],stockAl("2026-12-01").st[5],'fecha que muestra Movimientos: '+fdate(S.mov.find(m=>m.id==="sint-utc-1").ts)]));
 // ---- historia de costo (costoAl) ----
 log('H0',await post([{k:'h1',op:'set',col:'mov',id:'sint-costo-1',data:{t:'ing',prod:6,cant:10,precio:2420,iva:21,por:'Johana',ts:'2026-12-05T15:00:00.000Z',prov:'GF Sur',remito:'R',lote:'',venc:''}},{k:'h2',op:'set',col:'mov',id:'sint-costo-2',data:{t:'ing',prod:6,cant:10,precio:3630,iva:21,por:'Johana',ts:'2026-12-10T15:00:00.000Z',prov:'GF Sur',remito:'R',lote:'',venc:''}},{k:'h3',op:'set',col:'mov',id:'sint-costo-3',data:{t:'ing',prod:6,cant:10,precio:9999,est:1,iva:21,por:'Johana',ts:'2026-12-11T15:00:00.000Z',prov:'GF Sur',remito:'R',lote:'',venc:''}}])); await sync(J);
 log('H1 Abbocath 24 (Excel $ 1.480): compras a $ 2.000 el 05/12 y $ 3.000 el 10/12, estimado el 11/12. costoAl por fecha',await J.evaluate(()=>({'01/12':costoAl(6,"2026-12-01"),'05/12':costoAl(6,"2026-12-05"),'07/12':costoAl(6,"2026-12-07"),'10/12':costoAl(6,"2026-12-10"),'12/12':costoAl(6,"2026-12-12"),vigente:C.pr[6],prF:C.prF[6],balance:stockAl("2099-01-01").pr[6]})));
 log('H2 ¿dónde se usa costoAl?',await J.evaluate(()=>{const src=document.documentElement.innerHTML; return (src.match(/costoAl\(/g)||[]).length+' apariciones en el código'}));
 // ---- costo $ 0 ----
 log('Z1 productos con costo $ 0',await Pa.evaluate(()=>{compute();const z=PL.filter(p=>!(C.pr[p.id]>0));return {total:z.length,conStockOConsumo:z.filter(p=>C.st[p.id]>0||p.cd>0).length,ejemplos:z.slice(0,5).map(p=>p.n+' (stock '+C.st[p.id]+')'),tarjetaControl:(()=>{S.view="mas";S.sub="control";render();return document.querySelector('.card h3')?.parentElement.innerText.split('\n').slice(0,3)})()}}));
 const z=await J.evaluate(()=>PL.find(p=>!(p.p0>0)&&p.s0>0)?.id||PL.find(p=>!(p.p0>0)).id);
 await J.evaluate(async z=>{ S.cx={...nuevoCx(),paso:"dir",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 050",items:[{id:z,q:2}]}; await A.cxsave({dataset:{}}) },z); log('Z2 cirugía que usa un producto de costo $ 0: aviso',await toastTxt(J)); await settle(J);
 log('Z3 cómo quedó',await J.evaluate(z=>{const m=S.mov.filter(m=>m.t==="cx").pop();return {prod:P[z].n,itemCosto:m.items[0][2],exc:m.exc,fac:m.fac,rev:m.rev}},z));
 require('fs').writeFileSync('/tmp/a2stk_sim4.json',JSON.stringify(R,null,1)); await b.close() })().catch(e=>{console.error('ERROR',e);process.exit(1)});
