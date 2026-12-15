const {chromium}=require("playwright"); const {execSync}=require("child_process");
const q=s=>execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "${s}"`).toString().trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
 await p.goto("http://127.0.0.1:4009/login"); await p.fill("input[name=clave]","prueba"); await p.press("input[name=clave]","Enter");
 await p.waitForLoadState("networkidle"); await p.evaluate(()=>localStorage.setItem("fq_user",JSON.stringify("Paula"))); await p.reload(); await p.waitForTimeout(2500);
 await ctx.route("**/api/write",r=>r.abort());   // sin red para escribir
 await p.evaluate(async()=>{ const db=await window.claude.use("db");
   await db.collection("mov").doc("dat-shim-1").set({t:"ing",prod:8,cant:3,por:"Paula",fecha:"2026-12-12"});
   await db.collection("mov").doc("dat shim 2 invalido").set({t:"ing",prod:8,cant:1,por:"Paula",fecha:"2026-12-12"});
   await db.collection("mov").doc("dat-shim-3").set({t:"ing",prod:8,cant:2,por:"Paula",fecha:"2026-12-12"}); });
 await p.waitForTimeout(500);
 console.log("pendientes en el celular:",await p.evaluate(()=>JSON.parse(localStorage.getItem("fqs_pend")).map(o=>o.id)));
 await ctx.unroute("**/api/write");
 for(let i=0;i<4;i++){ await p.evaluate(()=>window.dispatchEvent(new Event("online"))); await p.waitForTimeout(1500); }
 console.log("pendientes:",await p.evaluate(()=>JSON.parse(localStorage.getItem("fqs_pend")||"[]").map(o=>o.id)));
 console.log("rechazados (rech):",await p.evaluate(()=>JSON.parse(localStorage.getItem("fqs_rech")||"[]").map(o=>o.id)));
 console.log("en el servidor:",q("select coalesce(string_agg(id,','),'(ninguno)') from docs where id like 'dat%shim%'"));
 console.log("franja:",await p.evaluate(()=>document.getElementById("syncbar")?.textContent));
 await p.click("#syncbar"); await p.waitForTimeout(300); console.log("franja tras 1 toque:",await p.evaluate(()=>document.getElementById("syncbar")?.textContent));
 await p.click("#syncbar"); await p.waitForTimeout(300); console.log("rech tras 2º toque:",await p.evaluate(()=>localStorage.getItem("fqs_rech")));
 await b.close();
})();
