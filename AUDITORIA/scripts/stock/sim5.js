// SIM 5 — Usuarios personales por perfil (clave común apagada), permisos del servidor sobre el stock, validación del servidor,
// control de stock con números esperados, y registros inválidos por API.
const {chromium,phoneU,settle,sync,st,toastTxt,rech,BASE}=require('./lib');
const R={}; const log=(k,v)=>{R[k]=v; console.log(k,'=>',typeof v==='string'?v:JSON.stringify(v))};
const ckOf=r=>r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
const J=(p,o={})=>fetch(BASE+p,{redirect:'manual',...o,headers:{'Content-Type':'application/json',...(o.headers||{})},body:o.body?JSON.stringify(o.body):undefined});
(async()=>{
 log('MODO VALIDACION del servidor',process.env.MODO||'registrar (por defecto)');
 const c0=ckOf(await fetch(BASE+'/login',{method:'POST',body:new URLSearchParams({clave:'prueba'}),redirect:'manual'}));
 const cd=c0+'; '+ckOf(await J('/api/dir/login',{method:'POST',headers:{Cookie:c0},body:{clave:'dir'}}));
 const U={}; for(const [n,rol] of [['Circulante Prueba','circ'],['Circulante Dos Prueba','circ2'],['Jefa Prueba','jefa'],['Admin Prueba','adm'],['Director Ver Prueba','dirv'],['Otra Circ Prueba','circ']]){
   await J('/api/dir/usuario',{method:'POST',headers:{Cookie:cd},body:{accion:'crear',nombre:n,rol}}); const k=(await (await J('/api/dir/usuario',{method:'POST',headers:{Cookie:cd},body:{accion:'clave',nombre:n}})).json()).clave;
   const r=await fetch(BASE+'/login',{method:'POST',body:new URLSearchParams({usuario:n,clave:k}),redirect:'manual'}); U[rol+(n.startsWith('Otra')?'b':'')]={n,k,ck:ckOf(r)} }
 log('U0 apagar la clave común',(await J('/api/dir/usuario',{method:'POST',headers:{Cookie:cd},body:{accion:'clave-comun',activa:false}})).status);
 log('U0b la clave común ya no lee datos',(await fetch(BASE+'/api/docs?since=0',{headers:{Cookie:c0},redirect:'manual'})).status);
 const w=async(u,ops)=>{const r=await J('/api/write',{method:'POST',headers:{Cookie:U[u].ck},body:{ops:ops.map((o,i)=>({k:'k'+i+Math.random(),col:'mov',op:'set',...o}))}}); return r.status+' '+(await r.text()).slice(0,110)};
 const ts=()=>new Date().toISOString(); let n=0; const id=()=>'sint5-'+(++n)+'-'+Date.now().toString(36);
 // ---- permisos del servidor sobre registros de stock ----
 const ajId=id();
 log('S1 "Otra circulante" (solo carga consumo) manda por API un AJUSTE de −20 fentanilos',await w('circ2',[{id:ajId,data:{t:'aj',prod:291,delta:-20,tipo:'Conteo de inventario',motivo:'prueba de permisos',por:'x',ts:ts()}}]));
 log('S2 "Otra circulante" manda por API un INGRESO de 500 agujas',await w('circ2',[{id:id(),data:{t:'ing',prod:12,cant:500,precio:1,por:'x',ts:ts(),prov:'GF Sur'}}]));
 log('S3 Administración manda por API una cirugía con 5 fentanilos',await w('adm',[{id:id(),data:{t:'cx',fecha:'2026-12-14',cirujano:'Dr. Prueba A',pac:'Paciente Prueba 060',qx:'1',esp:'Oftalmología',items:[[291,5,644,0,0]],por:'x',ts:ts()}}]));
 log('S4 "Otra circulante" marca fentanilo como NO controlado (lo saca del libro)',await w('circ2',[{id:id(),data:{t:'ctrl',prod:291,v:'',por:'x',ts:ts()}}]));
 log('S5 "Otra circulante" baja el stock mínimo de un producto a 0',await w('circ2',[{id:id(),data:{t:'min',mins:{12:0},motivo:'prueba',por:'x',ts:ts()}}]));
 log('S6 "Otra circulante" marca el libro como pasado',await w('circ2',[{id:id(),data:{t:'libro',prod:291,hasta:'2099-01-01',por:'x',ts:ts()}}]));
 log('S7 Director de solo lectura manda un ajuste',await w('dirv',[{id:id(),data:{t:'aj',prod:291,delta:-1,tipo:'Rotura',motivo:'x',por:'x',ts:ts()}}]));
 log('S8 otra circulante de farmacia ANULA el ajuste que cargó la primera',await w('circb',[{op:'update',id:ajId,data:{anul:{por:'x',ts:ts(),motivo:'prueba'}}}]));
 log('S9 "Otra circulante" cambia la devolución de una cirugía ajena (update)',await w('circ2',[{op:'update',id:ajId,data:{delta:-40}}]));
 // ---- registros inválidos ----
 log('V1 ingreso con cantidad en TEXTO ("10")',await w('circ',[{id:id(),data:{t:'ing',prod:5,cant:'10',precio:10,por:'x',ts:ts(),prov:'GF Sur'}}]));
 log('V2 ingreso con cantidad NEGATIVA (−50)',await w('circ',[{id:id(),data:{t:'ing',prod:4,cant:-50,precio:10,por:'x',ts:ts(),prov:'GF Sur'}}]));
 log('V3 ajuste normal de la app (lleva "delta", no "cant")',await w('circ',[{id:id(),data:{t:'aj',prod:3,delta:-1,tipo:'Rotura',motivo:'se cayó',por:'x',ts:ts()}}]));
 log('V4 ajuste con delta en texto',await w('circ',[{id:id(),data:{t:'aj',prod:2,delta:'-5',tipo:'Rotura',motivo:'x',por:'x',ts:ts()}}]));
 log('V5 cirugía con cantidad negativa (−10 propofol)',await w('circ',[{id:id(),data:{t:'cx',fecha:'2026-12-14',cirujano:'Dr. Prueba A',pac:'P',qx:'1',esp:'Oftalmología',items:[[321,-10,2479.33,0,0]],por:'x',ts:ts()}}]));
 // ---- la app con usuario personal: flujo real ----
 const b=await chromium.launch(); const c=await phoneU(b,U.circ.n,U.circ.k), jf=await phoneU(b,U.jefa.n,U.jefa.k), c2=await phoneU(b,U.circ2.n,U.circ2.k); const C1=c.page,JF=jf.page,C2=c2.page;
 log('A0 la app ve',await C1.evaluate(()=>compute()||{user:S.user,rol:rolDe?.(),errCalc:String(errCalc),st:{fenta:C.st[291],abbo22:C.st[5],abbo20:C.st[4],abbo18:C.st[3],abbo16:C.st[2],propofol:C.st[321],agujas:C.st[12]},tipos:{fenta:typeof C.st[291],abbo22:typeof C.st[5]},ctrlFenta:C.ctrl[291]||'NO controlado',min12:C.mins[12]}));
 log('A0b pantalla Stock: Abbocath 22 (133 + "10")',await C1.evaluate(()=>{S.view="stock";S.qStock="abbocath";render();return [...document.querySelectorAll('#stock-list .row')].map(r=>r.innerText.replace(/\n/g,' | ')).slice(0,6)}));
 log('A0c validaciones anotadas por el servidor',await (async()=>{const {Pool}=require('/home/user/farmacia-quirofano/node_modules/pg');const p=new Pool({connectionString:'postgres://postgres@127.0.0.1:5433/'+process.env.DB});const r=await p.query("select body from doc_history where col='validacion' order by hid");await p.end();return r.rows.map(x=>x.body.tipo+': '+x.body.problemas.join('; '))})());
 // flujo con la app (circulante de farmacia): ingreso, canasto, consumo por circ2, cierre, ajuste
 await C1.evaluate(async()=>{ S.ing={prov:"GF Sur",remito:"R-U1",prod:257,cant:"10",lote:"LU",venc:"2027-12-31",precio:""}; await A.ingsave() }); log('A1 ingreso (circulante)',await toastTxt(C1)); await settle(C1);
 await C1.evaluate(async()=>{ S.cx={...nuevoCx(),paso:"ent",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 061",items:[{id:257,q:4}]}; await A.cxsave({dataset:{}}) }); await settle(C1);
 const cid=await C1.evaluate(()=>S.mov.filter(m=>m.t==="cx"&&m.estado==="entregada").pop().id); await sync(C2);
 await C2.evaluate(async id=>{ A.cxcons({dataset:{id}}); S.cx.items[0].q=1; await A.cxsave({dataset:{}}) },cid); log('A2 "otra circulante" carga lo usado',await toastTxt(C2)); await settle(C2); await sync(C1);
 await C1.evaluate(id=>A.cxcerrar({dataset:{id}}),cid); await C1.fill('#dev-257','3'); await C1.evaluate(async id=>{await A.cierreok({dataset:{id}})},cid); log('A3 cierre',await toastTxt(C1)); await settle(C1);
 await C1.evaluate(()=>openSheet(shProd(257))); await C1.selectOption('#aj-tipo','Rotura'); await C1.fill('#aj-cant','1'); await C1.fill('#aj-mot','se cayó'); await C1.evaluate(async()=>{await A.ajsave({dataset:{id:257}})}); log('A4 rotura cargada desde la app',await toastTxt(C1)); await C1.waitForTimeout(2500); await sync(C1);
 log('A5 adrenalina: 154 +10 −1 usada −1 rota = 162',{st:(await st(C1,[257]))[257].st,rechazados:await rech(C1),barra:await C1.evaluate(()=>document.querySelector('#syncbar')?.textContent||'')});
 await C1.evaluate(()=>openSheet(shProd(257))); await C1.selectOption('#aj-tipo','Conteo de inventario'); await C1.fill('#aj-cant','150'); await C1.fill('#aj-mot','conteo'); await C1.evaluate(async()=>{await A.ajsave({dataset:{id:257}})}); await C1.waitForTimeout(2500); await sync(C1);
 log('A6 conteo: se contaron 150 adrenalinas',{st:(await st(C1,[257]))[257].st,rechazados:(await rech(C1)).length,firmas:await C1.evaluate(()=>S.mov.filter(m=>["ing","aj","cx"].includes(m.t)&&/^m/.test(m.id)).map(m=>m.t+':'+m.por+(m.cons?'/usó '+m.cons.por:'')+(m.cierre?'/cerró '+m.cierre.por:'')))});
 // control de stock visto por la jefa, con el faltante esperado calculado aparte
 await sync(JF); log('A7 Control de stock (jefa)',await JF.evaluate(()=>{compute();S.view="mas";S.sub="control";render();return {kpis:[...document.querySelectorAll('.kpi')].map(k=>k.innerText.replace(/\n/g,' ')),conc:[...document.querySelectorAll('.sec')].find(s=>/Lo que entró/.test(s.innerText))?.innerText.split('\n').filter(Boolean).slice(1,9),difCx:[...document.querySelectorAll('.sec')].find(s=>/Diferencias al cerrar/.test(s.innerText))?.innerText.split('\n').filter(Boolean).slice(0,6)}}));
 log('A8 pantalla "otra circulante": ¿ve Stock, ajustes o ingreso?',await C2.evaluate(()=>({tabs:[...document.querySelectorAll('nav [data-a="go"],.tabs [data-a="go"]')].map(x=>x.innerText.trim()),puedeAj:can("aj"),puedeIng:can("ing")})));
 require('fs').writeFileSync('/tmp/a2stk_sim5_'+(process.env.MODO||'registrar')+'.json',JSON.stringify(R,null,1)); await b.close() })().catch(e=>{console.error('ERROR',e);process.exit(1)});
