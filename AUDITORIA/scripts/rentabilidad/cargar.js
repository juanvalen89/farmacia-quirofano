// Carga datos SINTÉTICOS en el server local de la auditoría (puerto 4006). Nada de producción.
const B="http://localhost:4006"; const fs=require("fs");
const ck=fs.readFileSync(__dirname+"/c.txt","utf8").split("\n").filter(l=>/\tfq/.test(l)).map(l=>{const p=l.split("\t");return p[5]+"="+p[6]}).join("; ");
const post=async(p,b)=>{const r=await fetch(B+p,{method:"POST",headers:{"Content-Type":"application/json",Cookie:ck},body:JSON.stringify(b)});return r.status+" "+(await r.text()).slice(0,120)};
const items=[];
const fijo=(id,n,cant,monto,deu)=>items.push({k:"fijo:"+id,v:{n,cant,monto,...(deu?{deu:true}:{})}});
fijo("circ","Circulantes (sueldo + cargas, cada una)",2,1000000); fijo("card","Cardiólogos (cada uno)",1,500000);
fijo("limp","Limpieza (1 por turno)",1,300000); fijo("enf","Enfermera de plástica",1,400000); fijo("rec","Recepción (cada una)",2,250000);
fijo("est","Esterilización externa (abono fijo, si lo hay)",1,100000); fijo("otr","Otros gastos fijos del quirófano",1,200000);
fijo("deu1","Plan de pagos prueba",1,600000,true);
const meses=["2025-12","2026-01","2026-02","2026-03","2026-04","2026-05","2026-06","2026-07","2026-08","2026-09","2026-10","2026-11"];
meses.forEach((m,i)=>{items.push({k:`mes:${m}:of`,v:30+i},{k:`mes:${m}:dev`,v:20},{k:`mes:${m}:pl`,v:10})});
items.push({k:"pm:p1:mix",v:50},{k:"pm:p2:mix",v:50},{k:"cobr",v:90});
for(const g of ["of","dev","pl"]) items.push({k:`g:${g}:ester`,v:10000});
items.push({k:"g:of:horas",v:1},{k:"cap:d",v:20});
items.push({k:"soc:s1",v:{n:"Socio Prueba A",pct:60}},{k:"soc:s2",v:{n:"Socio Prueba B",pct:30}},{k:"ns:n1",v:{n:"Dr. Prueba C"}},{k:"apCx",v:100000});
const ts=(d)=>d+"T12:00:00.000Z";
const cx=[
 {id:"cxa1",t:"cx",fecha:"2026-12-03",esp:"Oftalmología",mod:"of",modP:598000,cirujano:"Dr. Prueba A",pac:"Paciente Prueba 001",proc:"Facoemulsificación",hIni:"08:00",hFin:"09:30",items:[[51,1,21950,0,0],[65,1,6200,0,0],[321,2,2479.33,0,0]],inc:28150,exc:4959,fac:6248,rev:[],ts:ts("2026-12-03"),por:"Johana"},
 {id:"cxa2",t:"cx",fecha:"2026-12-05",esp:"Plástica",mod:"p2",modP:978000,ivaPl:100,cirujano:"Dr. Prueba C",pac:"Paciente Prueba 002",proc:"Lipoescultura",hIni:"08:00",hFin:"11:00",items:[[329,0.2,313040,0,0],[321,1,2479.33,0,0],[61,8,320,0,0]],inc:5039,exc:62608,fac:78886,rev:[],ts:ts("2026-12-05"),por:"Johana"},
 {id:"cxa3",t:"cx",fecha:"2026-12-06",esp:"Oculoplástica",mod:"p1",modP:598000,cirujano:"Dr. Devoto Prueba",pac:"Paciente Prueba 003",proc:"Blefaroplastia",hIni:"09:00",hFin:"09:45",items:[[51,1,21950,0,0]],inc:21950,exc:0,fac:0,rev:[],ts:ts("2026-12-06"),por:"Brenda"},
 {id:"cxa4",t:"cx",fecha:"2026-12-07",esp:"Plástica",mod:"p1",modP:598000,ivaPl:100,cirujano:"Alejandro Pruebas",pac:"Paciente Prueba 004",proc:"Dermolipectomía",hIni:"10:00",hFin:"10:50",items:[[329,1,313040,0,0]],inc:0,exc:313040,fac:394430,rev:[],ts:ts("2026-12-07"),por:"Brenda"},
 {id:"cxa5",t:"cx",fecha:"2026-11-20",esp:"Oftalmología",mod:"of",modP:598000,cirujano:"Dr. Prueba A",pac:"Paciente Prueba 005",proc:"Vitrectomía",hIni:"08:00",hFin:"10:10",items:[[65,100,6200,0,0]],inc:620000,exc:0,fac:0,rev:[],ts:ts("2026-11-20"),por:"Johana"},
];
const caja=[
 {id:"egr1",t:"egr",fecha:"2026-11-02",monto:1200000,cat:"Sueldos",aquien:"Personal Prueba",concepto:"Sueldo",medio:"Transferencia",fijo:true,ts:ts("2026-11-02"),por:"Agustina Piccoli"},
 {id:"egr2",t:"egr",fecha:"2026-12-02",monto:1500000,cat:"Sueldos",aquien:"Personal Prueba",concepto:"Sueldo",medio:"Transferencia",fijo:true,ts:ts("2026-12-02"),por:"Agustina Piccoli"},
 {id:"egr3",t:"egr",fecha:"2026-12-03",monto:800000,cat:"Mantenimiento",aquien:"Proveedor Prueba",concepto:"Arreglo",medio:"Efectivo",ts:ts("2026-12-03"),por:"Agustina Piccoli"},
 {id:"cob1",t:"mcobro",med:"Dr. Prueba A",monto:500000,fecha:"2026-12-04",medio:"Transferencia",ts:ts("2026-12-04"),por:"Agustina Piccoli"},
];
(async()=>{
  if(process.argv[2]==="dir") console.log("dir",await post("/api/dir/write",{items}));
  if(process.argv[2]==="ops") console.log("ops",await post("/api/write",{ops:[...cx,...caja].map(({id,...d})=>({k:id,op:"set",col:"mov",id,data:d}))}));
  if(process.argv[2]==="precio") console.log("ing",await post("/api/write",{ops:[{k:"ing1",op:"set",col:"mov",id:"ing1",data:{t:"ing",prod:65,cant:10,precio:12400,oc:"x",fecha:"2026-12-10",ts:ts("2026-12-10"),por:"Paula"}}]}));
})();
