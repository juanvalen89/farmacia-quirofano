// Compara, indicador por indicador, lo que calcula la app contra verdad.json (cálculo independiente).
// Uso: node comparar.js > ../../evidencias/rentabilidad/comparacion.txt
const fs=require("fs"), path=require("path"); const {abrir}=require("./lib.js");
const V=JSON.parse(fs.readFileSync(path.join(__dirname,"../../evidencias/rentabilidad/verdad.json"),"utf8")).R;
(async()=>{ const {b,p,go,ev}=await abrir(); await p.waitForFunction(()=>S.mov.length>20); await go(`S.view="mas";S.sub="dir";render()`); await p.waitForFunction(()=>DIR.st==="ok");
  const $=v=>v==null?"—":"$ "+Math.round(v).toLocaleString("es-AR"); let ok=0,no=0;
  const fila=(t,app,mio)=>{ const c=app!=null&&mio!=null&&Math.abs(app-mio)<1; c?ok++:no++; console.log((t+" ".repeat(70)).slice(0,70)+$(app).padStart(16)+$(mio).padStart(16)+"   "+(c?"COINCIDE":"NO COINCIDE ("+(mio?((app-mio)/Math.abs(mio)*100).toFixed(0)+" %":"")+")")) };
  console.log(("Indicador"+" ".repeat(70)).slice(0,70)+"App".padStart(16)+"Cálculo propio".padStart(16));
  for(const m of ["2026-09","2026-10","2026-11"]){ const r=V[m]; console.log("--- "+m+" ---");
    fila("Liquidación: total liquidado (bruto)",await ev(`liqData("${m}").reduce((a,x)=>a+x.tot,0)`),r.liqBruto);
    fila("Caja: entró (pesos + dólares a su cotización)",await ev(`cajaMes("${m}").filter(x=>!x.m.anul&&!x.sal).reduce((a,x)=>a+(x.m.monto||0),0)`),r.cobrado+r.aportes);
    fila("Caja: 'entró en pesos' (lo que muestra el indicador)",await ev(`cajaMes("${m}").filter(x=>!x.m.anul&&!x.sal).reduce((a,x)=>a+x.ars,0)`),r.cobrado+r.aportes);
    fila("Caja: salió en pesos",await ev(`cajaMes("${m}").filter(x=>!x.m.anul&&x.sal).reduce((a,x)=>a+x.ars,0)`),r.pagProv+r.egresos);
    fila("Caja 'diferencia en pesos' vs flujo operativo sin aportes",await ev(`(l=>l.filter(x=>!x.sal).reduce((a,x)=>a+x.ars,0)-l.filter(x=>x.sal).reduce((a,x)=>a+x.ars,0))(cajaMes("${m}").filter(x=>!x.m.anul))`),r.flujoOperativo);
    fila("Farmacia: salió de farmacia vs consumo al costo de su fecha",await ev(`liqData("${m}").reduce((a,x)=>a+cxTotal(x.m),0)`),r.insHist);
    fila("Dirección › Insumos: salió de farmacia (solo cerradas)",await ev(`dInsumos("${m}").reduce((a,x)=>a+x.costo,0)`),V[m].insHist-(m==="2026-11"?26400:0));
    fila("Dirección › Insumos: cobrado aparte (solo cerradas)",await ev(`dInsumos("${m}").reduce((a,x)=>a+x.ins,0)`),r.cobAparte-(m==="2026-11"?6174:0));
    fila("Dirección: resultado del mes (dResMes) vs resultado operativo",await ev(`-dResMes("${m}").perd`),r.resultadoOperativo);
    fila("Dirección: resultado del mes vs flujo de caja operativo",await ev(`-dResMes("${m}").perd`),r.flujoOperativo);
    fila("Dirección: cirugías del mes que usa",await ev(`DG.reduce((a,[g])=>a+(dMesCnt("${m}",g)||0),0)`),r.cx.total);
    fila("Dirección: gastos fijos que usa vs gastos operativos del mes",await ev(`dTotFijos(false)`),r.gastosOp) }
  console.log("--- todo el período ---"); const T=k=>["2026-09","2026-10","2026-11"].reduce((a,m)=>a+V[m][k],0);
  fila("Reportes: 'N cirugías · $' vs consumo al costo de su fecha",await ev(`S.mov.filter(m=>m.t==="cx"&&!m.anul&&m.estado!=="entregada").reduce((a,m)=>a+cxTotal(m),0)`),T("insHist"));
  fila("Reportes: 'Total a facturar por médico' vs liquidado",await ev(`S.mov.filter(m=>m.t==="cx"&&!m.anul&&m.estado!=="entregada").reduce((a,m)=>a+((m.modP??(modById(m.mod)||{}).precio)||0)+((m.fac??m.exc)||0),0)`),T("liqBruto"));
  fila("Cuentas: falta cobrar a los médicos",await ev(`ctaMeds().reduce((a,n)=>{const l=ctaLineas(n);return a+(l.length?l[l.length-1].s:0)},0)`),T("liqBruto")-T("cobrado"));
  fila("Proveedores: saldo sin pagar",await ev(`provPend().reduce((a,x)=>a+x.s,0)`),1226940+T("facturasProv")-T("pagProv"));
  fila("Dirección › Semáforo dic-26 vs resultado operativo promedio real",await ev(`dProy("2026-12").res`),T("resultadoOperativo")/3);
  fila("Dirección › Break-even 'resultado por mes' vs promedio real",await ev(`dEquilibrio().res`),T("resultadoOperativo")/3);
  console.log(`\n${ok} coinciden, ${no} no coinciden.`); await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
