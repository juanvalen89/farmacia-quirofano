// Demuestra pérdida en la lectura incremental por seq cuando dos transacciones confirman fuera de orden.
const {login,w,docs}=require("./lib"); const {spawn,execSync}=require("child_process");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const ck=await login();
 const base=(await docs(ck,0)); let s=+base.seq; console.log("seq inicial del celular:",s);
 // Transacción lenta (simula un lote grande o un servidor cargado): toma su seq y tarda 3 s en confirmar
 const slow=spawn("psql",["-h","127.0.0.1","-p","5433","-U","postgres","-d","audit_datos","-c",
  "BEGIN; INSERT INTO docs(col,id,data) VALUES ('mov','dat-seq-LENTA','{\"t\":\"ing\",\"prod\":2,\"cant\":10,\"por\":\"Paula\"}'); SELECT pg_sleep(3); COMMIT;"]);
 await sleep(500);
 console.log("escritura rápida por /api/write:",(await w(ck,[{k:"r",op:"set",col:"mov",id:"dat-seq-RAPIDA",data:{t:"ing",prod:3,cant:5,por:"Johana"}}]))[0]);
 let r=await docs(ck,s); console.log("poll 1 (since="+s+") ->",r.docs.map(d=>d.id),"nuevo seq",r.seq); s=+r.seq;
 await new Promise(ok=>slow.on("exit",ok));
 r=await docs(ck,s); console.log("poll 2 tras confirmar la lenta (since="+s+") ->",r.docs.map(d=>d.id),"nuevo seq",r.seq);
 console.log("en la base:",execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "select id, seq from docs where id like 'dat-seq-%' order by seq"`).toString());
})();
