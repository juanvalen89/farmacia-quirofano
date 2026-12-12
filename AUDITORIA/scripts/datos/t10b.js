const {chromium}=require("playwright");
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
 p.on("console",m=>{ if(m.type()==="error") console.log("console:",m.text().slice(0,200)) });
 p.on("response",r=>{ if(r.url().includes("/api/docs")) console.log("resp",r.status(),r.url().slice(-30)) });
 await p.goto("http://127.0.0.1:4009/login"); await p.fill("input[name=clave]","prueba"); await p.press("input[name=clave]","Enter");
 await p.waitForTimeout(8000);
 console.log(await p.evaluate(async()=>{ const r=await (await fetch("/api/docs?since=0")).json(); return {n:r.docs.length, seq:r.seq, mov:S.mov.length, ls:Object.keys(localStorage)} }));
 await b.close();
})();
