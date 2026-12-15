// Carga datos SINTÉTICOS en la base audit_uxui usando las funciones de la propia app (addDoc, calcMod) en el navegador.
const L=require('./lib');
(async()=>{const {browser,page}=await L.open('pc','Juan');
const r=await page.evaluate(async()=>{
  let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646}; const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)); const pick=a=>a[ri(0,a.length-1)];
  const hoy=new Date('2026-12-14T12:00:00-03:00'); const dia=n=>{const d=new Date(hoy);d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
  const cnt={};const add=async(d)=>{cnt[d.t]=(cnt[d.t]||0)+1; return addDoc("mov",d)};
  const provs=PROVS0.filter(p=>p!=="Otro");
  // 1) Ingresos: 220 productos con lote y vencimiento
  const prods=PL.slice(0,220);
  for(const p of prods){ const v=ri(0,100); const venc=v<5?dia(-ri(-40,-1)):v<12?dia(-ri(5,60)):dia(-ri(120,700));
    await add({t:"ing",prov:pick(provs),remito:"R-"+ri(1000,9999),prod:p.id,cant:ri(2,40),lote:"L"+ri(10000,99999),venc,precio:Math.round((p.p0||1000)*1.21*100)/100}); }
  // 2) Cirugías: 110
  const cirO=["Dr. Prueba A","Dr. Prueba B","Dra. Prueba C","Dr. Prueba D","Dra. Prueba E","Dr. Prueba F","Dr. Prueba G","Dra. Prueba H"];
  const cirP=["Dr. Prueba Plástica I","Dra. Prueba Plástica J","Dr. Prueba Plástica K"];
  const procO=["Facoemulsificación + LIO","Vitrectomía","Pterigión","Trabeculectomía","Inyección intravítrea"];
  const procP=["Blefaroplastia","Lipoaspiración","Rinoplastia","Mamoplastia"];
  const usados=PL.filter(p=>p.s0>0).slice(0,120);
  for(let i=0;i<110;i++){ const pl=rnd()<0.25; const esp=pl?(rnd()<0.3?"Oculoplástica":"Plástica"):"Oftalmología"; const mod=pl?pick(["p1","p2","p3"]):"of";
    const its=[];const n=ri(4,9);for(let k=0;k<n;k++){const p=pick(usados); if(!its.find(x=>x.id===p.id))its.push({id:p.id,q:ri(1,3)})}
    const c=calcMod(its.map(it=>({id:it.id,q:it.q,pr:C.pr[it.id]})),mod);
    const daysAgo=i<8?0:ri(1,75); const fecha=dia(daysAgo);
    const hdr={fecha,qx:String(ri(1,4)),esp,cirujano:pl?pick(cirP):pick(cirO),proc:pl?pick(procP):pick(procO),pac:"Paciente Prueba "+String(i+1).padStart(3,"0"),mod};
    const mo=modById(mod); if(mo){hdr.modP=modPrecio(esp,mo.id); if(esp!=="Oftalmología")hdr.ivaPl=ivaPlPct()}
    for(const k of HDR2) hdr[k]="";
    const items=its.map(it=>[it.id,it.q,C.pr[it.id],0,0]);
    let estado = daysAgo===0? pick(["entregada","entregada","consumo","consumo","cerrada"]) : (daysAgo<4&&rnd()<0.3?"consumo":"cerrada");
    if(estado==="entregada") await add({t:"cx",...hdr,estado,ent:its.map(it=>[it.id,it.q+1]),items:[]});
    else await add({t:"cx",...hdr,inc:Math.round(c.inc),exc:Math.round(c.exc),fac:Math.round(c.fac),rev:[],items,estado,ent:its.map(it=>[it.id,it.q+1]),...(estado==="cerrada"?{dev:its.map(it=>[it.id,1]),cierre:{por:"Brenda",ts:new Date().toISOString()}}:{})});
  }
  // 3) Faltantes y órdenes
  for(let i=0;i<35;i++){ const p=pick(PL); await add({t:"ped",prod:p.id,cant:ri(1,20),prov:rnd()<0.3?"":pick(provs),especial:false,estado:"pendiente"}) }
  for(let i=0;i<10;i++){ const prov=pick(provs); const lines=[];for(let k=0;k<ri(2,7);k++){const p=pick(PL);lines.push([p.id,ri(2,20),C.pr[p.id]])}
    await add({t:"oc",nro:"OC-"+String(i+1).padStart(4,"0"),prov,especial:false,lines,paso:pick(["armada","pedida","pedida","recibida"])}) }
  // 4) Facturas y pagos
  const facs=[];
  for(let i=0;i<45;i++){ const total=ri(80,2500)*1000; await add({t:"fac",prov:pick(provs),nro:"0001-"+String(ri(1000,99999)).padStart(8,"0"),fecha:dia(ri(1,90)),total,oc:"",foto:""}); }
  // 5) Caja
  const CAT=CAT_EGR; const quien=["Proveedor Prueba Limpieza","Edenor Prueba","Empleado Prueba 01","Empleado Prueba 02","Técnico Prueba","Estudio Contable Prueba","Cafetería Prueba"];
  for(let i=0;i<170;i++){ await add({t:"egr",fecha:dia(ri(0,95)),monto:ri(5,900)*1000,aquien:pick(quien),concepto:pick(["Insumos limpieza","Luz","Service equipo","Honorarios","Café","Sistema","Gasto varios"]),cat:pick(CAT),medio:pick(["Efectivo","Transferencia","Cheque","E-cheq"]),fact:pick(["A","B"]),fijo:rnd()<0.15,nota:""}) }
  for(let i=0;i<30;i++){ await add({t:"ingr",de:pick(["Socio Prueba 1","Socio Prueba 2","Reintegro prepaga prueba"]),concepto:"Aporte",fecha:dia(ri(0,95)),medio:pick(["Efectivo","Transferencia"]),fact:"B",monto:ri(100,3000)*1000}) }
  const meds=[...cirO,...cirP];
  for(let i=0;i<60;i++){ await add({t:"mcobro",med:pick(meds),fecha:dia(ri(0,95)),monto:ri(200,4000)*1000,medio:pick(["Transferencia","Efectivo","E-cheq"])}) }
  for(let i=0;i<25;i++){ await add({t:"mcargo",med:pick(meds),tipo:"otro",fecha:dia(ri(0,95)),pac:"Paciente Prueba "+ri(200,300),monto:ri(50,900)*1000,nota:"Cargo de prueba"}) }
  await add({t:"arqueo",cta:"ARS",fecha:dia(30),contado:1500000,esperado:0,dif:0,ini:true,nota:"Inicial prueba"});
  await add({t:"arqueo",cta:"GAL",fecha:dia(30),contado:25000000,esperado:0,dif:0,ini:true,nota:"Inicial prueba"});
  await add({t:"arqueo",cta:"USD",mon:"USD",fecha:dia(30),contado:3000,esperado:0,dif:0,ini:true,nota:"Inicial prueba"});
  await add({t:"transf",de:"ARS",a:"GAL",monto:500000,montoA:500000,fecha:dia(10),nota:"Depósito prueba"});
  for(let i=1;i<=16;i++){ const neto=ri(600,1600)*1000, sobre=ri(100,600)*1000; await add({t:"sueliq",periodo:"2026-11",persona:"Empleado Prueba "+String(i).padStart(2,"0"),neto,sobre,total:neto+sobre,det:{pres:ri(10,50)*1000},archivo:"sueldos-prueba.xlsx",hoja:"11-26"}) }
  for(const m of meds.slice(0,4)) await add({t:"mficha",med:m,campo:"mail",v:"prueba"+meds.indexOf(m)+"@example.com"});
  return cnt; });
console.log(r);
for(let i=0;i<60;i++){ const n=await page.evaluate(()=>JSON.parse(localStorage.getItem('fqs_pend')||'[]').length); if(!n)break; await page.waitForTimeout(2000); if(i%5==0)console.log('pend',n)}
await browser.close();})();
