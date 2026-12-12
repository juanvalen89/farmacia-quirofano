const {login,w}=require("./lib"); const {execSync}=require("child_process");
const q=s=>execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "${s}"`).toString().trim();
(async()=>{ const ck=await login();
 const r=await w(ck,[{k:"a",op:"set",col:"mov",id:"dat-lote-A",data:{t:"ing",prod:7,cant:1}},{k:"b",op:"borrar",col:"mov",id:"dat-lote-B",data:{t:"x"}},{k:"c",op:"set",col:"mov",id:"dat-lote-C",data:{t:"ing",prod:7,cant:1}}]);
 console.log("lote A(ok) B(op inválida) C(ok):",r); console.log("en base:",q("select count(*) from docs where id like 'dat-lote-%'"),"historial:",q("select count(*) from doc_history where id like 'dat-lote-%'"));
 // 413
 const big=[{k:"z",op:"set",col:"mov",id:"dat-big",data:{t:"x",s:"y".repeat(2100000)}}];
 const r2=await fetch("http://127.0.0.1:4009/api/write",{method:"POST",headers:{cookie:ck,"content-type":"application/json"},body:JSON.stringify({ops:big})}).then(x=>x.status).catch(e=>"conexión cortada: "+e.cause?.code);
 console.log("lote > 2 MB:",r2);
})();
