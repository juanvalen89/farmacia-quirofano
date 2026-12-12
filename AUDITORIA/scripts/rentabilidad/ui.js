// Lee lo que muestra la app (server local 4006) en cada pestaña de Dirección, Reportes, Insumos y Caja.
const {chromium}=require("playwright");
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
  await ctx.addInitScript(()=>{localStorage.setItem("fq_user",JSON.stringify("Juan"))});
  await p.goto("http://localhost:4006/login"); await p.fill("input[name=clave]","prueba"); await Promise.all([p.waitForNavigation(),p.press("input[name=clave]","Enter")]);
  await p.evaluate(()=>fetch("/api/dir/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clave:"dir"})}));
  await p.waitForFunction(()=>typeof S!=="undefined"&&S.synced&&S.mov.length>0,null,{timeout:20000});
  const go=async(code)=>{await p.evaluate(code); await p.waitForTimeout(700); return (await p.innerText("#main")).replace(/\n{2,}/g,"\n")};
  const tabs=(process.argv[2]||"sem,eq,apo,hora,simu,tie,ins,mod,dat").split(",");
  await go(`S.view="mas";S.sub="dir";render()`); await p.waitForTimeout(1500);
  for(const t of tabs){ if(t==="rep"||t==="liq"||t==="caja"||t==="farm")continue; console.log("\n===== DIR:"+t+" ====="); console.log(await go(`DIR.tab="${t}";render()`)); }
  if(tabs.includes("apo")){ console.log("\n===== DIR:apo nov ====="); console.log(await go(`DIR.tab="apo";DIR.amo="2026-11";render()`)); }
  if(tabs.includes("ins")){ console.log("\n===== DIR:ins dic ====="); console.log(await go(`DIR.tab="ins";DIR.per="2026-12";render()`)); }
  if(tabs.includes("rep")){ console.log("\n===== REPORTES ====="); console.log(await go(`S.view="mas";S.sub="rep";render()`)); }
  if(tabs.includes("liq")){ console.log("\n===== LIQ mes ====="); console.log(await go(`S.view="mas";S.sub="liq";S.liq={mes:"2026-12",per:"mes",sem:"2026-12-07",med:null};render()`)); }
  if(tabs.includes("farm")){ console.log("\n===== FARM ====="); console.log(await go(`S.view="mas";S.sub="farm";S.liq={mes:"2026-12",per:"mes",sem:"2026-12-07",med:null};render()`)); }
  if(tabs.includes("caja")){ console.log("\n===== CAJA cat ====="); console.log(await go(`S.view="caja";S.sub=null;cajaS().tab="cat";render()`)); }
  await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
