// Siembra el ESCENARIO SINTÉTICO de 3 meses (sep, oct y nov de 2026) en la base local a2_bi (puerto 4106).
// Agosto y diciembre quedan SIN datos a propósito. Todo es inventado: "Dr. Prueba A", "Paciente Prueba 1", etc.
// Uso: node sembrar.js            (cirugías, compras, caja; deja el escenario en ../../evidencias/rentabilidad/escenario.json)
//      node sembrar.js dir        (carga además los datos de Dirección, como los cargaría Juan)
const fs=require("fs"), path=require("path"); const {cookies,post,abrir}=require("./lib.js");
const EV=path.join(__dirname,"../../evidencias/rentabilidad"); const ts=(d,h="15:00")=>d+"T"+h+":00.000Z";
// ---- compras con precios que suben (precio NETO de IVA, salvo guantes de agosto que se cargó con IVA y sin orden) ----
const COMPRAS=[ // [fecha, producto, cantidad, precio, conOrden]
 ["2026-08-28",56,20,12000,1],["2026-08-28",321,60,1900,1],["2026-08-28",329,2,240000,1],["2026-08-28",54,6,22000,1],["2026-08-28",65,10,5808,0],
 ["2026-10-01",56,20,13800,1],["2026-10-01",321,60,2200,1],["2026-10-01",54,6,25500,1],
 ["2026-10-15",329,2,280000,1],
 ["2026-11-02",56,20,15500,1],["2026-11-02",321,60,2450,1],["2026-11-02",54,6,29000,1],["2026-11-02",65,10,6000,1],
 ["2026-11-10",329,2,310000,1]];
// ---- cirugías: [fecha, grupo, cirujano, módulo, minutos, estado, fechaDeCarga] ----
const CX=[
 ["2026-09-03","of","Dr. Prueba A","of",40],["2026-09-10","of","Dr. Prueba A","of",45],["2026-09-17","of","Dr. Prueba B","of",50],["2026-09-24","of","Dr. Prueba B","of",35],
 ["2026-09-28","of","Dr. Prueba A","of",40,"cerrada","2026-11-05"], // cargada tarde, el 5 de noviembre
 ["2026-09-08","pl","Dr. Prueba C","p2",110],["2026-09-22","pl","Dra. Prueba D","p2",150],["2026-09-15","dev","Dr. Devoto Prueba","p1",50],
 ["2026-10-02","of","Dr. Prueba A","of",40],["2026-10-08","of","Dr. Prueba A","of",45],["2026-10-15","of","Dr. Prueba B","of",50],["2026-10-22","of","Dr. Prueba B","of",35],["2026-10-29","of","Dr. Prueba A","of",70],
 ["2026-10-06","pl","Dr. Prueba C","p2",100],["2026-10-20","pl","Dra. Prueba D","p1",55],["2026-10-13","dev","Dr. Devoto Prueba","p1",45],
 ["2026-11-04","of","Dr. Prueba A","of",40],["2026-11-11","of","Dr. Prueba A","of",45],["2026-11-18","of","Dr. Prueba B","of",50],["2026-11-25","of","Dr. Prueba B","of",95],
 ["2026-11-03","pl","Dr. Prueba C","p2",115],["2026-11-12","pl","Dra. Prueba D","p3",200],["2026-11-24","pl","Dr. Prueba C","p2",120],["2026-11-17","dev","Dr. Devoto Prueba","p1",60],
 ["2026-11-26","of","Dr. Prueba A","of",40,"consumo"],["2026-11-27","of","Dr. Prueba B","of",40,"entregada"]];
const ITEMS={of:[[56,1],[65,1],[321,2]], pl:[[54,1],[329,0.2],[321,3]], dev:[[51,1],[321,1]]};
const ESP={of:"Oftalmología",pl:"Plástica",dev:"Oculoplástica"};
(async()=>{
  const ck=await cookies(), ops=[], add=(id,d)=>ops.push({k:id,op:"set",col:"mov",id,data:d});
  COMPRAS.forEach(([f,prod,cant,precio,oc],i)=>add("s-ing-"+i,{t:"ing",prod,cant,precio,...(oc?{oc:"s-oc"}:{iva:21}),fecha:f,ts:ts(f,"09:00"),por:"Brenda"}));
  let r=await post(ck,"/api/write",{ops}); console.log("compras",r.s,r.t.slice(0,80));
  // Las cirugías se arman con las funciones de la propia app (precio vigente al momento de cargar, calcMod, salto de módulo), igual que al guardar en pantalla.
  const {b,p,ev}=await abrir(); await p.waitForFunction(n=>S.mov.filter(m=>m.t==="ing").length>=n,COMPRAS.length,{timeout:20000});
  const cxs=[]; let n=0;
  for(const [fecha,g,cirujano,mod,min,estado="cerrada",carga] of CX){ n++;
    const d=await p.evaluate(({fecha,g,cirujano,mod,min,estado,carga,items,esp,n})=>{
      const al=carga||fecha, its=items.map(([id,q])=>({id,q,pr:costoAl(id,al)}));  // precio que tendría C.pr el día de la carga
      const c=calcMod(its,mod), hdr={fecha,qx:"1",esp,cirujano,proc:esp==="Oftalmología"?"Facoemulsificación":esp==="Plástica"?"Lipoescultura":"Blefaroplastia",pac:"Paciente Prueba "+n,mod,modP:modPrecio(esp,mod),...(esp==="Plástica"?{ivaPl:ivaPlPct()}:{}),hIni:"08:00",hFin:String(8+Math.floor(min/60)).padStart(2,"0")+":"+String(min%60).padStart(2,"0"),anestTipo:esp==="Oftalmología"?"":mod==="p1"?"Local sin apoyo":mod==="p2"?"Sedación asistida":"General"};
      if(estado==="entregada") return {t:"cx",...hdr,estado:"entregada",ent:items.map(([id,q])=>[id,q]),items:[]};
      return {t:"cx",...hdr,...saltoHdr(esp,mod,its),inc:Math.round(c.inc),exc:Math.round(c.exc),fac:Math.round(c.fac),rev:[],items:its.map(it=>[it.id,it.q,it.pr,0,0]),...(estado==="consumo"?{estado:"consumo",ent:items.map(([id,q])=>[id,q])}:{})};
    },{fecha,g,cirujano,mod,min,estado,carga,items:ITEMS[g],esp:ESP[g],n});
    d.ts=ts(carga||fecha); d.por="Johana"; cxs.push({id:"s-cx-"+String(n).padStart(2,"0"),g,min,carga:carga||null,...d}) }
  // lo liquidado de cada cirugía según la app (para armar los cobros como los cargaría administración)
  const liq=await p.evaluate(l=>l.map(m=>m.estado==="entregada"?null:(x=>({mod:x.mod,ext:x.ext,ins:x.ins,tot:x.tot,mo:x.mo&&x.mo.id}))(liqCx(m))),cxs);
  await b.close();
  const ops2=[], add2=(id,d)=>ops2.push({k:id,op:"set",col:"mov",id,data:d});
  cxs.forEach(c=>{const {id,g,min,carga,...d}=c; add2(id,d)});
  // ---- facturas de proveedores (con IVA 21 %), una en dólares, una nota de crédito, y sus pagos ----
  const FAC=[["s-fac-1","2026-08-28",1226940],["s-fac-2","2026-10-01",678810],["s-fac-3","2026-10-15",677600,{usd:484,tc:1400}],["s-fac-4","2026-11-02",836110],["s-fac-5","2026-11-10",750200]];
  FAC.forEach(([id,f,total,x],i)=>add2(id,{t:"fac",prov:"Proveedor Prueba Uno",nro:"A-0001-0000010"+i,fecha:f,total,...(x||{}),oc:"",foto:"",ts:ts(f,"10:00"),por:"Agustina Piccoli"}));
  add2("s-nc-1",{t:"fac",prov:"Proveedor Prueba Uno",nro:"A-0001-00000201",fecha:"2026-11-20",total:75020,oc:"",foto:"",imp:{tipo:"Nota de crédito"},ts:ts("2026-11-20","10:00"),por:"Agustina Piccoli"});
  const PAGOS=[["s-fac-1","2026-09-25",1226940,"Transferencia"],["s-fac-2","2026-10-30",678810,"Transferencia"],["s-fac-3","2026-11-14",677600,"Transferencia"],["s-fac-5","2026-11-28",300000,"E-cheq",{cheq:{banco:"Banco Prueba",nro:"900",cobro:"2026-12-18"}}]];
  PAGOS.forEach(([fac,f,monto,medio,x],i)=>add2("s-pago-"+i,{t:"pago",fac,prov:"Proveedor Prueba Uno",monto,fecha:f,medio,...(x||{}),ts:ts(f,"11:00"),por:"Agustina Piccoli"}));
  // ---- sueldos, gastos fijos, un gasto no fijo y un plan de pagos (deuda) ----
  const EGR=[["2026-09-30",3000000,"Sueldos","Personal Prueba","Sueldos",1],["2026-10-30",3450000,"Sueldos","Personal Prueba","Sueldos",1],["2026-11-30",3900000,"Sueldos","Personal Prueba","Sueldos",1],
   ["2026-09-05",800000,"Alquiler","Inmobiliaria Prueba","Alquiler",1],["2026-10-05",800000,"Alquiler","Inmobiliaria Prueba","Alquiler",1],["2026-11-05",1000000,"Alquiler","Inmobiliaria Prueba","Alquiler",1],
   ["2026-09-12",250000,"Servicios","Luz Prueba","Luz",1],["2026-10-12",300000,"Servicios","Luz Prueba","Luz",1],["2026-11-12",340000,"Servicios","Luz Prueba","Luz",1],
   ["2026-09-29",1500000,"Honorarios","Cardiólogo Prueba","Honorarios cardiología",1],["2026-10-29",1700000,"Honorarios","Cardiólogo Prueba","Honorarios cardiología",1],["2026-11-27",1950000,"Honorarios","Cardiólogo Prueba","Honorarios cardiología",1],
   ["2026-10-19",600000,"Mantenimiento","Técnico Prueba","Arreglo del microscopio",0],
   ["2026-09-20",400000,"Impuestos","ARCA Prueba","Plan de pagos",1],["2026-10-20",400000,"Impuestos","ARCA Prueba","Plan de pagos",1],["2026-11-20",400000,"Impuestos","ARCA Prueba","Plan de pagos",1]];
  EGR.forEach(([f,monto,cat,aquien,concepto,fijo],i)=>add2("s-egr-"+i,{t:"egr",fecha:f,monto,aquien,concepto,cat,medio:"Transferencia",fact:"",fijo:!!fijo,nota:"",ts:ts(f,"12:00"),por:"Agustina Piccoli"}));
  // ---- cobros: plástica paga el día que opera; oftalmología y Devoto pagan el mes siguiente; un e-cheq por acreditar y un pago en dólares ----
  const tot=(mes,med)=>cxs.reduce((a,c,i)=>a+(liq[i]&&c.fecha.slice(0,7)===mes&&c.cirujano===med&&c.estado!=="consumo"?liq[i].tot:0),0); let k=0;
  const cob=(med,f,monto,medio,x)=>add2("s-cob-"+(k++),{t:"mcobro",med,pac:"",fecha:f,monto,medio,fact:"",nota:"",...(x||{}),ts:ts(f,"16:00"),por:"Agustina Piccoli"});
  cxs.forEach((c,i)=>{ if(c.g!=="pl")return; if(c.id==="s-cx-21"){ cob(c.cirujano,c.fecha,725000,"Efectivo",{usd:500,tc:1450}); cob(c.cirujano,c.fecha,liq[i].tot-725000,"Transferencia") } else cob(c.cirujano,c.fecha,liq[i].tot,"Transferencia") });
  cob("Dr. Prueba A","2026-10-10",tot("2026-09","Dr. Prueba A"),"Transferencia"); cob("Dr. Prueba B","2026-10-10",tot("2026-09","Dr. Prueba B"),"Transferencia"); cob("Dr. Devoto Prueba","2026-10-12",tot("2026-09","Dr. Devoto Prueba"),"Transferencia");
  cob("Dr. Prueba A","2026-11-10",tot("2026-10","Dr. Prueba A"),"Transferencia"); cob("Dr. Prueba B","2026-11-20",tot("2026-10","Dr. Prueba B"),"E-cheq",{cheq:{banco:"Banco Prueba",nro:"123",cobro:"2026-12-20"}}); cob("Dr. Devoto Prueba","2026-11-12",tot("2026-10","Dr. Devoto Prueba"),"Transferencia");
  // ---- aportes de los socios, cargados en Caja como "otra entrada" ----
  [["2026-09-30",2000000],["2026-10-30",2500000],["2026-11-28",3000000]].forEach(([f,monto],i)=>add2("s-apo-"+i,{t:"ingr",de:"Socio Prueba A",concepto:"Aporte de socios",fecha:f,monto,medio:"Transferencia",fact:"",ts:ts(f,"17:00"),por:"Agustina Piccoli"}));
  r=await post(ck,"/api/write",{ops:ops2}); console.log("cirugías y caja",r.s,r.t.slice(0,120));
  fs.writeFileSync(path.join(EV,"escenario.json"),JSON.stringify({COMPRAS,docs:[...ops,...ops2].map(o=>({id:o.id,...o.data})),liqApp:Object.fromEntries(cxs.map((c,i)=>[c.id,liq[i]]))},null,1));
  if(process.argv[2]==="dir"){ // Dirección: lo que cargaría Juan con los datos de noviembre (gastos fijos de hoy) y las cirugías contadas de sep y nov. Octubre NO se carga.
    const it=[], F=(id,n,cant,monto,deu)=>it.push({k:"fijo:"+id,v:{n,cant,monto,...(deu?{deu:true}:{})}});
    F("circ","Circulantes (sueldo + cargas, cada una)",2,1950000); F("card","Cardiólogos (cada uno)",1,1950000); F("otr","Otros gastos fijos del quirófano",1,340000); F("falq","Alquiler",1,1000000); F("fdeu","Plan de pagos ARCA",1,400000,1);
    for(const id of ["limp","enf","rec","est"]) it.push({k:"fijo:"+id,v:{n:"",cant:null,monto:null}}); // los que no existen en el escenario se quitan
    it.push({k:"mes:2026-09:of",v:5},{k:"mes:2026-09:dev",v:1},{k:"mes:2026-09:pl",v:2},{k:"mes:2026-11:of",v:6},{k:"mes:2026-11:dev",v:1},{k:"mes:2026-11:pl",v:3});
    it.push({k:"soc:s1",v:{n:"Socio Prueba A",pct:50}},{k:"soc:s2",v:{n:"Socio Prueba B",pct:30}},{k:"ns:n1",v:{n:"Dr. Prueba C"}},{k:"ns:n2",v:{n:"Dra. Prueba D"}},{k:"apCx",v:100000});
    r=await post(ck,"/api/dir/write",{items:it}); console.log("dirección",r.s,r.t) }
})().catch(e=>{console.error(e);process.exit(1)});
