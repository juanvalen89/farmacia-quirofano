// Escenarios en el navegador SIN escribir en el server: se cambia DIR.cfg en memoria y se lee lo que muestra la app.
const {chromium}=require("playwright");
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
  await ctx.addInitScript(()=>{localStorage.setItem("fq_user",JSON.stringify("Juan"))});
  await p.goto("http://localhost:4006/login"); await p.fill("input[name=clave]","prueba"); await Promise.all([p.waitForNavigation(),p.press("input[name=clave]","Enter")]);
  await p.evaluate(()=>fetch("/api/dir/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clave:"dir"})}));
  await p.waitForFunction(()=>typeof S!=="undefined"&&S.synced&&S.mov.length>0,null,{timeout:20000});
  await p.evaluate(`S.view="mas";S.sub="dir";render()`); await p.waitForFunction(()=>DIR.st==="ok",null,{timeout:10000});
  const kpi=async(tab)=>{await p.evaluate(`DIR.tab="${tab}";render()`); await p.waitForTimeout(300); return (await p.innerText("#main")).split("\n").filter(Boolean).slice(11,24).join(" | ")};
  const ev=x=>p.evaluate(x);
  console.log("A) precio oftalmo: Dirección dn('g:of:precio') =",await ev(`dn("g:of:precio")`),"| liquidación modPrecio =",await ev(`modPrecio("Oftalmología","of")`),"| fuente en DIR.cfg?",await ev(`"g:of:precio" in DIR.cfg`));
  console.log("   material oftalmo usado:",await ev(`dn("g:of:mat")`),"en cfg?",await ev(`"g:of:mat" in DIR.cfg`),"| quirófanos:",await ev(`dn("cap:q")`),"en cfg?",await ev(`"cap:q" in DIR.cfg`));
  const real=await ev(`JSON.stringify(DIR.cfg)`);
  // B) sin ningún dato cargado
  await ev(`DIR.cfg={};DIR.mes=null`); console.log("\nB) SIN DATOS faltan:",await ev(`JSON.stringify(dFaltan())`)); console.log("   SEM:",await kpi("sem")); console.log("   EQ :",await kpi("eq"));
  // C) solo 1 gasto fijo cargado (circulantes 2 x 1.000.000), resto vacío
  await ev(`DIR.cfg={"fijo:circ":{n:"Circulantes",cant:2,monto:1000000}};DIR.mes=null`); console.log("\nC) UN SOLO FIJO faltan:",await ev(`dFaltan().length`)); console.log("   SEM:",await kpi("sem")); console.log("   EQ :",await kpi("eq"));
  // D) impuesto parejo 3 %: break-even vs precio mínimo
  await ev(`DIR.cfg=${real}`); const m0=await ev(`JSON.stringify(DG.map(([g])=>Math.round(dGrupo(g).m)))`); const pmin0=await ev(`(()=>{DIR.tab="mod";render();return [...document.querySelectorAll("#main .row .q")].map(x=>x.innerText.split("\\n")[0]).slice(5,7)})()`);
  await ev(`DIR.cfg["imp"]=3`); const m1=await ev(`JSON.stringify(DG.map(([g])=>Math.round(dGrupo(g).m)))`); const pmin1=await ev(`(()=>{render();return [...document.querySelectorAll("#main .row .q")].map(x=>x.innerText.split("\\n")[0]).slice(5,7)})()`);
  console.log("\nD) margen por cx [of,dev,pl] sin imp:",m0,"con imp 3 %:",m1,"| precio mínimo Of y Plástica I sin imp:",pmin0,"con imp 3 %:",pmin1);
  // E) cambiar un gasto fijo hoy recalcula el resultado de noviembre (mes cerrado)
  await ev(`DIR.cfg=${real}`); const r0=await ev(`Math.round(dResMes("2026-11").perd)`); await ev(`DIR.cfg["fijo:circ"]={...DIR.cfg["fijo:circ"],monto:3000000}`); const r1=await ev(`Math.round(dResMes("2026-11").perd)`);
  console.log("\nE) resultado nov-26 (perd, negativo=ganancia) antes:",r0,"después de subir sueldos HOY:",r1);
  // F) dEsDe: a quién atribuye 'Dr. Prueba C'
  await ev(`DIR.cfg=${real}`); console.log("\nF) cirugías atribuidas a 'Dr. Prueba C':",await ev(`JSON.stringify(dCx("").filter(m=>dEsDe(m,"Dr. Prueba C")).map(m=>m.cirujano))`), "| 'Dr. Gómez' vs 'Alejandro Gómez Pérez':",await ev(`dEsDe({cirujano:"Alejandro Gómez Pérez"},"Dr. Gómez")`));
  // G) semáforo del mes en curso vs lo que la app ya registró
  console.log("\nG) cirugías registradas en la app en dic-26:",await ev(`dCx("2026-12").length`),"| semáforo proyecta:",await ev(`Math.round(dProy("2026-12").N)`),"| caja dic entradas/salidas:",await ev(`JSON.stringify((()=>{const l=cajaMes("2026-12").filter(x=>!x.m.anul);return [l.filter(x=>!x.sal).reduce((a,x)=>a+x.ars,0),l.filter(x=>x.sal).reduce((a,x)=>a+x.ars,0)]})())`),"| semáforo res:",await ev(`Math.round(dProy("2026-12").res)`));
  // H) cobranza: cuánto se liquidó vs cuánto se cobró en la app (dic) y qué % usa Dirección
  console.log("\nH) liquidado dic:",await ev(`Math.round(liqData("2026-12").reduce((a,x)=>a+x.tot,0))`),"| cobrado (mcobro) dic:",await ev(`S.mov.filter(m=>m.t==="mcobro"&&!m.anul&&(m.fecha||"").startsWith("2026-12")).reduce((a,m)=>a+m.monto,0)`),"| cobranza que usa Dirección:",await ev(`dn("cobr")`));
  await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
