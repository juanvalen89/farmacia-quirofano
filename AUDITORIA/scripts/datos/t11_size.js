const {chromium}=require("playwright");
(async()=>{
 const b=await chromium.launch(); const p=await (await b.newContext()).newPage();
 await p.goto("http://127.0.0.1:4009/login"); await p.fill("input[name=clave]","prueba"); await p.press("input[name=clave]","Enter"); await p.waitForTimeout(3000);
 console.log(await p.evaluate(()=>{
   const items=[...Array(15)].map((_,i)=>({id:i+1,q:1,pr:C.pr[i+1]||0}));
   const hdr={fecha:"2026-12-12",qx:"1",esp:"Plástica",mod:"p2",cirujano:"Dr. Prueba A",proc:"Procedimiento de prueba",pac:"Paciente Prueba 001",kit:"",cirMat:"12345",ayud:"Prueba B",ayudMat:"1",anest:"Prueba C",anestMat:"2",instr:"Prueba D",instrMat:"3",circ:"Johana",hIni:"08:00",hFin:"09:30",anestTipo:"Local"};
   let salto={}; try{ salto=hdrSalto(items) }catch(e){ salto={err:e.message} }
   const cx={t:"cx",...hdr,...salto,inc:1,exc:1,fac:1,rev:[],items:items.map(it=>[it.id,it.q,it.pr,0,0]),por:"Johana",ts:new Date().toISOString()};
   const cxOf={...cx,esp:"Oftalmología",mod:"of"}; let s2={}; try{s2=hdrSalto(items)}catch(e){}
   // límite real de localStorage en este Chromium
   localStorage.clear(); let lo=0,hi=20e6; while(hi-lo>10000){const m=Math.floor((lo+hi)/2); try{localStorage.setItem("x","a".repeat(m));lo=m}catch(e){hi=m}} localStorage.clear();
   return {bytes_cx_plastica_15_insumos:JSON.stringify(cx).length, claves_salto:Object.keys(salto), limite_localStorage_chars:lo};
 }));
 await b.close();
})();
