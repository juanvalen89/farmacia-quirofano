const {login,w,docs}=require("./lib");
(async()=>{ const ck=await login(); const SEQ_CEL=+process.argv[2];
 const all=await docs(ck,0); console.log("base restaurada: /api/docs devuelve",all.docs.length,"(tope 5000 por página), seq máx",all.seq);
 const r=await w(ck,[{k:1,op:"set",col:"mov",id:"dat-post-restore",data:{t:"ing",prod:4,cant:10,por:"Paula"}}]); console.log("escritura nueva después de restaurar:",r[0]);
 const p=await docs(ck,SEQ_CEL); console.log("celular que ya iba por seq",SEQ_CEL,"pide since="+SEQ_CEL,"-> recibe",p.docs.length,"docs (el nuevo ingreso NO le llega)");
})();
