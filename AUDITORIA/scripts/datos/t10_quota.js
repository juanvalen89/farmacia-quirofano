const {chromium}=require("playwright"); const {execSync}=require("child_process"); const {login,w}=require("./lib");
const q=s=>execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "${s}"`).toString().trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
 await p.goto("http://127.0.0.1:4009/login"); await p.fill("input[name=clave]","prueba"); await p.press("input[name=clave]","Enter");
 await p.waitForLoadState("networkidle"); await p.evaluate(()=>localStorage.setItem("fq_user",JSON.stringify("Paula"))); await p.reload(); await p.waitForTimeout(5000);
 const st=()=>p.evaluate(()=>({cache_chars:(localStorage.getItem("fqs_cache")||"").length, seq:localStorage.getItem("fqs_seq"), mov:S.mov.length}));
 console.log("base: docs mov =",q("select count(*) from docs where col='mov'"),"tamaño total =",q("select pg_size_pretty(sum(length(data::text))::bigint) from docs"));
 console.log("1ª carga:",await st());
 const ck=await login(); await w(ck,[{k:1,op:"set",col:"mov",id:"dat-quota-"+Date.now(),data:{t:"ing",prod:6,cant:4,por:"Paula"}}]); await p.waitForTimeout(6500);
 console.log("tras un registro nuevo:",await st());
 await p.reload(); await p.waitForTimeout(6000);
 console.log("tras recargar la app:",await st());
 await p.context().setOffline(true); await p.reload().catch(()=>{}); await p.waitForTimeout(3000);
 console.log("recarga sin conexión (SW):",await p.evaluate(()=>({mov:typeof S!=="undefined"?S.mov.length:"sin app"})).catch(e=>"error "+e.message));
 await b.close();
})();
