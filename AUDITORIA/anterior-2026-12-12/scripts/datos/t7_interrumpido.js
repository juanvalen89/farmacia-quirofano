const {chromium}=require("playwright"); const {execSync}=require("child_process"); const {login,w}=require("./lib");
const q=s=>execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "${s}"`).toString().trim();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const ck=await login();
 await w(ck,[1,2,3].map(i=>({k:"p"+i,op:"set",col:"mov",id:"dat-int-ped"+i,data:{t:"ped",prod:10+i,cant:2,estado:"pendiente",por:"Paula",ts:new Date().toISOString()}})));
 const b=await chromium.launch(); const ctx=await b.newContext(); let p=await ctx.newPage();
 await p.goto("http://127.0.0.1:4009/login"); await p.fill("input[name=clave]","prueba"); await p.press("input[name=clave]","Enter");
 await p.waitForLoadState("networkidle"); await p.evaluate(()=>localStorage.setItem("fq_user",JSON.stringify("Paula"))); await p.reload(); await p.waitForTimeout(2500);
 // 1) Se corta la red después del primer envío
 let n=0; await ctx.route("**/api/write",r=>{ n++; return n===1? r.continue(): r.abort(); });
 await p.evaluate(async()=>{ const db=await window.claude.use("db");
   await db.collection("mov").doc("dat-int-oc").set({t:"oc",nro:"OC-9001",prov:"Proveedor Prueba",lines:[[11,2,100],[12,2,100],[13,2,100]],paso:"armada",por:"Paula",ts:new Date().toISOString()});
   for(const i of [1,2,3]) await db.collection("mov").doc("dat-int-ped"+i).update({estado:"pedido",oc:"dat-int-oc"}); });
 await sleep(1500);
 console.log("[corte de red] servidor:",q("select string_agg(id||'='||coalesce(data->>'estado',data->>'nro'),' ') from docs where id like 'dat-int-%'"));
 console.log("[corte de red] pendientes en el celular:",await p.evaluate(()=>JSON.parse(localStorage.getItem("fqs_pend")).length));
 // 2) Se cae el servidor; se reinicia; el celular vuelve a tener red
 execSync("kill $(cat /tmp/server_datos.pid)"); await sleep(800);
 await ctx.unroute("**/api/write");
 await p.evaluate(()=>window.dispatchEvent(new Event("online"))); await sleep(1000);
 console.log("[servidor caído] pendientes:",await p.evaluate(()=>JSON.parse(localStorage.getItem("fqs_pend")).length), "rech:",await p.evaluate(()=>localStorage.getItem("fqs_rech")));
 execSync("/home/user/audit/env/start.sh datos 4009"); await sleep(1500);
 await p.evaluate(()=>window.dispatchEvent(new Event("online"))); await sleep(2500);
 console.log("[reinicio] pendientes:",await p.evaluate(()=>JSON.parse(localStorage.getItem("fqs_pend")).length));
 console.log("[reinicio] servidor:",q("select string_agg(id||'='||coalesce(data->>'estado',data->>'nro'),' ') from docs where id like 'dat-int-%'"));
 // 3) Respuesta perdida: el servidor guarda pero el celular no recibe el OK -> reenvía
 let m=0; await ctx.route("**/api/write",async r=>{ m++; if(m===1){ await r.fetch(); return r.abort(); } return r.continue(); });
 await p.evaluate(async()=>{ const db=await window.claude.use("db"); await db.collection("mov").doc("dat-int-pago").set({t:"pago",monto:1000,por:"Agustina Piccoli",ts:new Date().toISOString()}); });
 await sleep(800); await p.evaluate(()=>window.dispatchEvent(new Event("online"))); await sleep(1500);
 console.log("[respuesta perdida] intentos:",m," docs con ese id:",q("select count(*) from docs where id='dat-int-pago'")," filas en doc_history:",q("select count(*) from doc_history where id='dat-int-pago'"));
 // 4) Faltante automático: set con id fijo pisa lo que otro celular ya actualizó
 await w(ck,[{k:"a",op:"set",col:"mov",id:"dat-auto-5-i0",data:{t:"ped",prod:5,cant:3,estado:"pendiente",auto:true,por:"Automático"}}]);
 await w(ck,[{k:"b",op:"update",col:"mov",id:"dat-auto-5-i0",data:{estado:"pedido",oc:"dat-int-oc"}}]);
 console.log("[auto] antes:",q("select data->>'estado', data->>'oc' from docs where id='dat-auto-5-i0'"));
 await w(ck,[{k:"c",op:"set",col:"mov",id:"dat-auto-5-i0",data:{t:"ped",prod:5,cant:3,estado:"pendiente",auto:true,por:"Automático"}}]);
 console.log("[auto] después del set de un celular atrasado:",q("select data->>'estado', coalesce(data->>'oc','(sin oc)') from docs where id='dat-auto-5-i0'"));
 await b.close();
})();
