// CÁLCULO INDEPENDIENTE del resultado del escenario sintético (no usa ninguna función de la app).
// Lee ../../evidencias/rentabilidad/escenario.json (lo que se sembró) y escribe verdad.json + una tabla de texto.
const fs=require("fs"), path=require("path"); const EV=path.join(__dirname,"../../evidencias/rentabilidad");
const E=JSON.parse(fs.readFileSync(path.join(EV,"escenario.json"),"utf8")), D=E.docs;
const P0={51:21950,56:16000,65:6200,321:2479.33,329:313040,54:29820}; // precio del catálogo (Excel del 26/11/2026), solo si no hubo ninguna compra antes
const TAR={of:598000,p1:598000,p2:978000,p3:1265000,p4:1438000}, TOPE={p1:60,p2:120,p3:180,p4:240}, ESC=["p1","p2","p3","p4"], T_EXC=350000, MG=50000;
// precio neto de IVA de cada compra
const compras=D.filter(d=>d.t==="ing").map(d=>({f:d.fecha,prod:d.prod,cant:d.cant,neto:d.oc?d.precio:d.precio/1.21})).sort((a,b)=>a.f<b.f?-1:1);
const costoA=(prod,f)=>{let c=null; for(const x of compras) if(x.prod===prod&&x.f<=f)c=x.neto; return c==null?P0[prod]:c};
const costoHoy=prod=>costoA(prod,"9999");
const dur=d=>{const m=x=>{const [h,mi]=x.split(":").map(Number);return h*60+mi}; return m(d.hFin)-m(d.hIni)};
function liquidado(d){ // módulo + tiempo excedido (con salto de módulo en plástica) + insumos fuera del módulo (el monto guardado en la hoja)
  let mod=TAR[d.mod], ext=0, id=d.mod; const min=dur(d);
  if(d.esp!=="Oftalmología"){ const tex=i=>min>TOPE[i]?Math.ceil((min-TOPE[i])/60)*T_EXC:0; ext=tex(id);
    if(d.esp==="Plástica") while(ext>0&&ESC.indexOf(id)<3){ const nx=ESC[ESC.indexOf(id)+1]; if(mod+ext<TAR[nx]-MG)break; id=nx; mod=TAR[nx]; ext=tex(nx) } }
  const ins=(id!==d.mod&&d.facS&&d.facS[id]!=null)?d.facS[id]:d.fac;
  const conIva=d.esp!=="Oftalmología"; // plástica y Devoto: módulo y tiempo traen IVA 21 % adentro (supuesto de la app; insumos sin IVA)
  return {mod,ext,ins,tot:mod+ext+ins,neto:(mod+ext)/(conIva?1.21:1)+ins,modFinal:id,min} }
const G=d=>/devoto/i.test(d.cirujano)?"dev":d.esp==="Oftalmología"?"of":"pl";
const meses=["2026-08","2026-09","2026-10","2026-11","2026-12"], R={}, cxDet=[];
for(const mes of meses){ const r=R[mes]={cx:{of:0,dev:0,pl:0,total:0,cerradas:0},liqBruto:0,liqNeto:0,porGrupo:{of:{n:0,bruto:0,neto:0,ins:0,insHoy:0,cobAparte:0,min:0},dev:{n:0,bruto:0,neto:0,ins:0,insHoy:0,cobAparte:0,min:0},pl:{n:0,bruto:0,neto:0,ins:0,insHoy:0,cobAparte:0,min:0}},
    insHist:0,insHoy:0,insGuardado:0,cobAparte:0,gastos:{},gastosOp:0,deuda:0,comprasNeto:0,facturasProv:0,cobrado:0,cobradoUsd:0,chequesPorAcreditar:0,aportes:0,pagProv:0,pagProvPorDebitar:0,egresos:0};
  for(const d of D){ const f=(d.fecha||"").slice(0,7); if(f!==mes)continue;
    if(d.t==="cx"){ r.cx[G(d)]++; r.cx.total++; if(d.estado==="entregada")continue; // sin consumo cargado: no hay costo ni liquidación
      const L=liquidado(d), g=r.porGrupo[G(d)]; const cH=d.items.reduce((a,[id,q])=>a+q*costoA(id,d.fecha),0), cY=d.items.reduce((a,[id,q])=>a+q*costoHoy(id),0), cG=d.items.reduce((a,it)=>a+it[1]*it[2],0);
      if(d.estado!=="consumo")r.cx.cerradas++;
      r.liqBruto+=L.tot; r.liqNeto+=L.neto; r.insHist+=cH; r.insHoy+=cY; r.insGuardado+=cG; r.cobAparte+=L.ins;
      g.n++; g.bruto+=L.tot; g.neto+=L.neto; g.ins+=cH; g.insHoy+=cY; g.cobAparte+=L.ins; g.min+=L.min;
      cxDet.push({id:d.id,fecha:d.fecha,g:G(d),cirujano:d.cirujano,estado:d.estado||"cerrada",...L,costoHist:cH,costoHoy:cY,costoGuardado:cG,margenContrib:L.neto-cH}) }
    else if(d.t==="ing"){ r.comprasNeto+=d.cant*(d.oc?d.precio:d.precio/1.21) }
    else if(d.t==="fac"){ r.facturasProv+=(d.imp&&d.imp.tipo==="Nota de crédito"?-1:1)*d.total }
    else if(d.t==="egr"){ r.egresos+=d.monto; r.gastos[d.cat]=(r.gastos[d.cat]||0)+d.monto; if(d.concepto==="Plan de pagos")r.deuda+=d.monto; else r.gastosOp+=d.monto }
    else if(d.t==="pago"){ r.pagProv+=d.monto; if(d.cheq&&d.cheq.cobro>"2026-12-14")r.pagProvPorDebitar+=d.monto }
    else if(d.t==="mcobro"){ r.cobrado+=d.monto; if(d.usd)r.cobradoUsd+=d.usd; if(d.cheq&&d.cheq.cobro>"2026-12-14")r.chequesPorAcreditar+=d.monto }
    else if(d.t==="ingr"){ r.aportes+=d.monto } }
  r.resultadoOperativo=r.liqNeto-r.insHist-r.gastosOp;            // devengado: lo liquidado neto de IVA − insumos consumidos al costo de su fecha − gastos del mes (sin el plan de pagos)
  r.resultadoConDeuda=r.resultadoOperativo-r.deuda;
  r.flujoOperativo=r.cobrado-r.pagProv-r.egresos;                 // caja: lo cobrado − lo pagado (sin aportes de socios)
  r.flujoConAportes=r.flujoOperativo+r.aportes;
  r.pesoInsumos=r.liqNeto?r.insHist/r.liqNeto:null; }
const rd=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v==="number"?Math.round(v*100)/100:v));
fs.writeFileSync(path.join(EV,"verdad.json"),JSON.stringify(rd({R,cxDet}),null,1));
const $=v=>v==null?"—":"$ "+Math.round(v).toLocaleString("es-AR"), L=[];
L.push("CÁLCULO INDEPENDIENTE (escenario sintético)  ·  mes: "+meses.join(" | "));
const fila=(t,f)=>L.push((t+"                                                  ").slice(0,52)+meses.map(m=>String(f(R[m])).padStart(15)).join(""));
fila("Cirugías hechas (of/dev/pl)",r=>r.cx.of+"/"+r.cx.dev+"/"+r.cx.pl); fila("Cirugías cerradas",r=>r.cx.cerradas);
fila("Liquidado a médicos, bruto (con IVA donde lleva)",r=>$(r.liqBruto)); fila("Liquidado neto de IVA (ingreso devengado)",r=>$(r.liqNeto));
fila("  de eso, insumos cobrados aparte",r=>$(r.cobAparte));
fila("Insumos consumidos, costo de su fecha",r=>$(r.insHist)); fila("Insumos consumidos, al costo de HOY",r=>$(r.insHoy)); fila("Insumos, precio guardado en la hoja",r=>$(r.insGuardado));
fila("Compras del mes (neto de IVA)",r=>$(r.comprasNeto)); fila("Facturas de proveedores − NC (con IVA)",r=>$(r.facturasProv));
fila("Gastos operativos del mes (sin plan de pagos)",r=>$(r.gastosOp)); fila("Plan de pagos (deuda)",r=>$(r.deuda));
fila("RESULTADO OPERATIVO devengado",r=>$(r.resultadoOperativo)); fila("Resultado con el plan de pagos",r=>$(r.resultadoConDeuda));
fila("Cobrado a médicos (fecha del cobro)",r=>$(r.cobrado)); fila("  de eso, e-cheq sin acreditar al 14/12",r=>$(r.chequesPorAcreditar)); fila("  de eso, en dólares (U$S)",r=>r.cobradoUsd);
fila("Pagado a proveedores",r=>$(r.pagProv)); fila("Otras salidas de caja (sueldos, fijos, deuda)",r=>$(r.egresos));
fila("FLUJO DE CAJA operativo (sin aportes)",r=>$(r.flujoOperativo)); fila("Aportes de socios",r=>$(r.aportes)); fila("Flujo de caja con aportes",r=>$(r.flujoConAportes));
fila("Peso de insumos sobre el ingreso neto",r=>r.pesoInsumos==null?"—":(r.pesoInsumos*100).toFixed(1)+" %");
L.push(""); L.push("Por grupo y mes: n · ingreso neto · insumos (costo de su fecha) · margen de contribución por cirugía · minutos");
for(const m of meses) for(const g of ["of","dev","pl"]){ const x=R[m].porGrupo[g]; if(x.n) L.push(m+" "+g.padEnd(4)+String(x.n).padStart(3)+$(x.neto).padStart(15)+$(x.ins).padStart(13)+$((x.neto-x.ins)/x.n).padStart(13)+String(x.min).padStart(6)) }
L.push(""); L.push("Por cirugía: id fecha grupo módulo-final min | liquidado bruto | neto | costo de su fecha | costo hoy | costo guardado");
for(const c of cxDet) L.push([c.id,c.fecha,c.g,c.modFinal,c.min,c.estado].join(" ").padEnd(46)+[c.tot,c.neto,c.costoHist,c.costoHoy,c.costoGuardado].map(v=>$(v).padStart(13)).join(""));
fs.writeFileSync(path.join(EV,"verdad.txt"),L.join("\n")+"\n"); console.log(L.join("\n"));
