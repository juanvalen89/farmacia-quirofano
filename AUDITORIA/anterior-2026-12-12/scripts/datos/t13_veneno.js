const {chromium}=require("playwright"); const {execSync}=require("child_process");
const q=s=>execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "${s}"`).toString().trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
 await p.goto("http://127.0.0.1:4009/login"); await p.fill("input[name=clave]","prueba"); await p.press("input[name=clave]","Enter");
 await p.waitForLoadState("networkidle"); await p.evaluate(()=>localStorage.setItem("fq_user",JSON.stringify("Johana"))); await p.reload(); await p.waitForTimeout(3000);
 await p.evaluate(async()=>{ const db=await window.claude.use("db");
   await db.collection("mov").doc("dat-ven-1").set({t:"cx",pac:"Paciente Prueba 003",nota:"pegado de otro sistema \u0000",items:[[1,1,0,0,0]],por:"Johana",fecha:"2026-12-12"});
   await db.collection("mov").doc("dat-ven-2").set({t:"cx",pac:"Paciente Prueba 004",items:[[2,1,0,0,0]],por:"Johana",fecha:"2026-12-12"}); });
 await p.waitForTimeout(12000);
 console.log("tras 12 s: pendientes",await p.evaluate(()=>JSON.parse(localStorage.getItem("fqs_pend")).map(o=>o.id)),"rech",await p.evaluate(()=>localStorage.getItem("fqs_rech")));
 console.log("en el servidor:",q("select count(*) from docs where id like 'dat-ven-%'"),"| encabezado:",await p.evaluate(()=>document.getElementById("modo")?.textContent),"| franja:",await p.evaluate(()=>document.getElementById("syncbar")?.textContent||"(sin franja)"));
 console.log("errores 500 en el log del server:",execSync("grep -c 'unsupported Unicode escape' /tmp/server_datos.log || true").toString().trim());
 await b.close();
})();
