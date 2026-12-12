const {login,w}=require("./lib"); const {execSync}=require("child_process");
const q=s=>execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "${s.replace(/"/g,'\\"')}"`).toString().trim();
(async()=>{ const ck=await login(); const id="dat-upd-1";
 await w(ck,[{k:1,op:"set",col:"mov",id,data:{t:"egr",monto:50000,concepto:"Prueba",por:"Agustina Piccoli"}}]);
 await w(ck,[{k:2,op:"update",col:"mov",id,data:{anul:{por:"Agustina Piccoli",motivo:"error"}}}]);
 console.log("1) anulado:",q(`select data from docs where id='${id}'`));
 await w(ck,[{k:3,op:"update",col:"mov",id,data:{anul:null,monto:1}}]);
 console.log("2) update {anul:null, monto:1}:",q(`select data from docs where id='${id}'`), "| server lo ve anulado? data->'anul' IS NULL =",q(`select (data->'anul') IS NULL from docs where id='${id}'`));
 await w(ck,[{k:4,op:"set",col:"mov",id,data:{}}]);
 console.log("3) set {} :",q(`select data from docs where id='${id}'`));
 console.log("4) doc_history:"); console.log(q(`select op, body from doc_history where id='${id}' order by hid`));
 // concurrencia en listas: dos celulares agregan un cambio a 'camb' partiendo de la misma copia
 await w(ck,[{k:5,op:"set",col:"mov",id:"dat-upd-2",data:{t:"ped",prod:9,cant:1,camb:[]}}]);
 await Promise.all([w(ck,[{k:6,op:"update",col:"mov",id:"dat-upd-2",data:{cant:2,camb:[{por:"Paula",de:1,a:2}]}}]), w(ck,[{k:7,op:"update",col:"mov",id:"dat-upd-2",data:{cant:5,camb:[{por:"Johana",de:1,a:5}]}}])]);
 console.log("5) dos ediciones simultáneas:",q(`select data from docs where id='dat-upd-2'`));
})();
