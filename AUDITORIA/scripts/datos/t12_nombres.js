const {B,login,w}=require("./lib");
(async()=>{ const ck=await login();
 const r=await fetch(B+"/medico",{method:"POST",body:"codigo=2ARB8-HNXP5",headers:{"content-type":"application/x-www-form-urlencoded"},redirect:"manual"}); const mk=r.headers.get("set-cookie").split(";")[0];
 const ver=async()=>{ const j=await (await fetch(B+"/m/api/docs?since=0",{headers:{cookie:mk}})).json(); return j.docs.filter(d=>d.id.startsWith("dat-nom")).map(d=>d.id+":"+d.data.t) };
 await w(ck,[{k:1,op:"set",col:"mov",id:"dat-nom-cx",data:{t:"cx",cirujano:"Dr. Prueba A",fecha:"2026-12-12",pac:"Paciente Prueba 002",items:[]}},
             {k:2,op:"set",col:"mov",id:"dat-nom-cargo",data:{t:"mcargo",med:"Dr Prueba A",monto:150000,fecha:"2026-12-12",pac:"Paciente Prueba 002"}}]);
 console.log("portal de 'Dr. Prueba A' ve:",await ver(),"(el cargo cargado como 'Dr Prueba A' no aparece)");
 await w(ck,[{k:3,op:"set",col:"mov",id:"dat-nom-alias",data:{t:"malias",de:"Dr Prueba A",a:"Dr. Prueba A"}}]);
 console.log("con alias:",await ver());
 await w(ck,[{k:4,op:"update",col:"mov",id:"dat-nom-alias",data:{anul:null}}]);
 console.log("alias con anul:null (para la app sigue vigente porque !null es true):",await ver());
})();
