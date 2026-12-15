// Retoma (agente 6): reproduce iva_balance.txt punto 1 (Stock para el balance contra costo de la app). En memoria, no escribe.
// Uso: node extras_balance.js >> ../../evidencias/rentabilidad/extras_retoma.txt
const {abrir}=require("./lib.js");
(async()=>{ const {b,p,ev}=await abrir(); await p.waitForFunction(()=>S.mov.length>20,null,{timeout:20000});
  console.log("\n11) STOCK PARA EL BALANCE contra COSTO (producto 56). Antes: costo C.pr[56] =",await ev(`C.pr[56]`),"| balance usa",await ev(`stockAl("2026-12-14").pr[56]`));
  await ev(`S.mov=[...S.mov,{id:"x-est",t:"ing",prod:56,cant:1,precio:99999,est:true,oc:"x",fecha:"2026-12-12",ts:"2026-12-12T09:00:00Z",por:"Brenda"}];compute();1`);
  console.log("   ingreso con precio ESTIMADO (est:true) de $ 99.999 → costo C.pr[56] =",await ev(`C.pr[56]`),"| costoAl hoy =",await ev(`costoAl(56,"2026-12-14")`),"| balance usa",await ev(`stockAl("2026-12-14").pr[56]`));
  await ev(`S.mov=S.mov.filter(m=>m.id!=="x-est");S.mov=[...S.mov,{id:"x-iva",t:"ing",prod:56,cant:1,precio:12100,iva:10.5,fecha:"2026-12-12",ts:"2026-12-12T09:00:00Z",por:"Brenda"}];compute();1`);
  console.log("   ingreso SIN orden a $ 12.100 con IVA 10,5 % guardado en el ingreso → costo C.pr[56] =",await ev(`C.pr[56]`),"| balance usa",await ev(`stockAl("2026-12-14").pr[56]`),"(IVA del catálogo:",await ev(`ivaDe(56)`),"%)");
  await b.close() })().catch(e=>{console.error(e);process.exit(1)});
