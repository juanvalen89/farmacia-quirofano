const {chromium}=require("playwright");
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
 const errs=[]; p.on("pageerror",e=>errs.push(e.message));
 await p.goto("http://127.0.0.1:4009/login"); await p.fill("input[name=clave]","prueba"); await p.press("input[name=clave]","Enter");
 await p.waitForLoadState("networkidle"); await p.evaluate(()=>localStorage.setItem("fq_user",JSON.stringify("Paula"))); await p.reload(); await p.waitForTimeout(4000);
 const r=await p.evaluate(`({n1:P[1]&&P[1].n, s0_1:P[1]&&P[1].s0, st1:String(C.st[1]), t1:typeof C.st[1], cx_items_x:String(C.st[1]), st2:C.st&&C.st[2], movs:S.mov.length, user:S.user})`);
 console.log(JSON.stringify(r)); 
 await p.screenshot({path:"/home/user/audit/work/datos/ui_stock.png"});
 console.log("errores JS:",errs);
 await b.close();
})();
