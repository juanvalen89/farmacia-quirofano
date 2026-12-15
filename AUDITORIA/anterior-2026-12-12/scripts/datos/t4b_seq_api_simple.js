// Solo tráfico de la app: 3 "celulares" escriben lotes en paralelo y un lector hace lo mismo que shim.js (since=seq).
const {login,w,docs}=require("./lib"); const {execSync}=require("child_process");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const ck=await login(); let s=+(await docs(ck,0)).seq; const visto=new Set(); let stop=false;
 const lector=(async()=>{ while(!stop){ const r=await docs(ck,s); r.docs.forEach(d=>visto.add(d.id)); s=+r.seq; await sleep(5);} const r=await docs(ck,s); r.docs.forEach(d=>visto.add(d.id)); })();
 const pad="x".repeat(20000); let n=0;
 const cel=async(c,lote,rondas)=>{ for(let i=0;i<rondas;i++){ const ops=[]; for(let j=0;j<lote;j++) ops.push({k:"k"+j,op:"set",col:"mov",id:`dat-rac2-${c}-${i}-${j}`,data:{t:"aj",prod:5,cant:0,nota:lote>1?pad:"",por:"Prueba"}}); await w(ck,ops); n+=lote; } };
 await Promise.all([cel("D",1,300),cel("E",1,300),cel("F",1,300),cel("G",1,300)]);
 await sleep(300); stop=true; await lector;
 const enBase=execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "select id from docs where id like 'dat-rac2-%'"`).toString().trim().split("\n");
 const faltan=enBase.filter(id=>!visto.has(id));
 console.log("escritos",n,"en base",enBase.length,"vistos por el lector",enBase.length-faltan.length,"NUNCA vistos",faltan.length, faltan.slice(0,8));
})();
