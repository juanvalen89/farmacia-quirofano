// Lee lo que MUESTRA la app (texto de cada pantalla) y los números internos de Dirección, para comparar con verdad.js.
// Uso: node capturar.js > ../../evidencias/rentabilidad/app.txt
const {abrir}=require("./lib.js");
(async()=>{ const {b,p,go,ev}=await abrir(); await p.waitForFunction(()=>S.mov.length>20,null,{timeout:20000});
  const H=t=>console.log("\n===== "+t+" =====");
  await go(`S.view="mas";S.sub="dir";render()`); await p.waitForFunction(()=>DIR.st==="ok",null,{timeout:15000});
  for(const [t,pre] of [["sem",`DIR.mes="2026-12"`],["sem",`DIR.mes="2027-01"`],["eq",""],["apo",`DIR.amo="2026-11"`],["apo",`DIR.amo="2026-12"`],["hora",""],["simu",""],["tie",`DIR.per=""`],["tie",`DIR.per="2026-11"`],["ins",`DIR.per=""`],["ins",`DIR.per="2026-09"`],["ins",`DIR.per="2026-10"`],["ins",`DIR.per="2026-11"`],["mod",""],["dat",""]]){
    H("DIRECCIÓN › "+t+" "+pre); const x=await go(`DIR.tab="${t}";${pre};render()`); console.log(t==="dat"?x.split("\n").slice(0,60).join("\n"):x) }
  H("NÚMEROS INTERNOS DE DIRECCIÓN");
  console.log("precio oftalmo Dirección:",await ev(`dn("g:of:precio")`),"| en dir_log:",await ev(`"g:of:precio" in DIR.cfg`),"| liquidación:",await ev(`modPrecio("Oftalmología","of")`));
  console.log("material oftalmo Dirección:",await ev(`dn("g:of:mat")`),"| en dir_log:",await ev(`"g:of:mat" in DIR.cfg`),"| material real app (dMatApp):",await ev(`JSON.stringify(["of","dev","pl"].map(g=>dMatApp(g)))`));
  console.log("faltan:",await ev(`JSON.stringify(dFaltan())`));
  console.log("grupos (ing, mat, otros, m, h):",await ev(`JSON.stringify(DG.map(([g])=>{const G=dGrupo(g);return [g,Math.round(G.ing),Math.round(G.mat),G.otros,Math.round(G.m),G.h]}))`));
  console.log("mix pl/dev:",await ev(`JSON.stringify([dMix("pl"),dMix("dev")])`));
  for(const m of ["2026-08","2026-09","2026-10","2026-11","2026-12"]) console.log(m,"cx según Dirección:",await ev(`JSON.stringify(DG.map(([g])=>dMesCnt("${m}",g)))`),"| cx en la app:",await ev(`dCx("${m}").length`),"| dResMes:",await ev(`JSON.stringify((r=>({perd:Math.round(r.perd),de:r.de}))(dResMes("${m}")))`),"| insumos:",await ev(`JSON.stringify((t=>t.reduce((a,x)=>({q:a.q+x.q,costo:a.costo+x.costo,ins:a.ins+x.ins,mod:a.mod+x.mod}),{q:0,costo:0,ins:0,mod:0}))(dInsumos("${m}")))`),"| hora:",await ev(`JSON.stringify(dHoraMes("${m}"))`));
  console.log("promedio 12 meses:",await ev(`JSON.stringify(DG.map(([g])=>dProm(g,12)))`),"| meses completos:",await ev(`JSON.stringify(dCompletos())`),"| F:",await ev(`dTotFijos(false)+" / "+dTotFijos(true)`));
  H("REPORTES"); console.log(await go(`S.view="mas";S.sub="rep";render()`));
  for(const m of ["2026-09","2026-10","2026-11"]){ H("LIQUIDACIÓN "+m); console.log(await go(`S.view="mas";S.sub="liq";S.liq={mes:"${m}",per:"mes",sem:"2026-12-07",med:null};render()`));
    H("FARMACIA "+m); console.log(await go(`S.view="mas";S.sub="farm";S.liq={mes:"${m}",per:"mes",sem:"2026-12-07",med:null};render()`)) }
  for(const m of ["2026-09","2026-10","2026-11","2026-12"]){ H("CAJA "+m+" por categoría"); console.log(await go(`S.view="caja";S.sub=null;cajaS().mes="${m}";cajaS().tab="cat";render()`)) }
  H("CAJA saldos"); for(const c of ["ARS","GAL","USD"]) console.log((await go(`cajaS().tab="usd";cajaS().ctaSel="${c}";render()`)).split("\n").slice(4,40).join("\n"),"\n--");
  H("CAJA gastos fijos"); console.log(await go(`cajaS().mes="2026-12";cajaS().tab="fij";render()`));
  for(const f of ["2026-09-30","2026-10-31","2026-11-30","2026-12-14"]){ H("STOCK PARA EL BALANCE al "+f); console.log((await go(`S.view="mas";S.sub="bal";balS().f="${f}";render()`)).split("\n").slice(0,14).join("\n"));
    console.log("productos del escenario:",await ev(`JSON.stringify(balFilas().filter(x=>[56,321,329,54,65,51].includes(x.p.id)).map(x=>[x.p.id,x.q,x.pu,Math.round(x.vu)]))`)) }
  H("CUENTA de Dr. Prueba B"); console.log((await go(`S.view="mas";S.sub="cta";S.cta={med:"Dr. Prueba B"};render()`)).split("\n").slice(0,40).join("\n"));
  await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
