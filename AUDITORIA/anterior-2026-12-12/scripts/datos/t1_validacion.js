const {login,w,docs}=require("./lib");
const PSQL=(q)=>require("child_process").execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_datos -At -c "${q}"`).toString().trim();
(async()=>{
 const ck=await login();
 const ts=new Date().toISOString();
 const casos={
  "ing sin cantidad": {t:"ing",prod:1,prov:"Proveedor Prueba",fecha:"2026-12-12",por:"Paula",ts},
  "ing cantidad texto": {t:"ing",prod:1,cant:"muchas",prov:"Proveedor Prueba",fecha:"2026-12-12",por:"Paula",ts},
  "ing cantidad negativa": {t:"ing",prod:1,cant:-500,prov:"Proveedor Prueba",por:"Paula",ts},
  "cx fecha invalida": {t:"cx",fecha:"2026-13-45",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 001",items:[[1,"x"]],por:"Johana",ts},
  "pago sin monto ni factura": {t:"pago",por:"Agustina Piccoli",ts},
  "producto inexistente": {t:"ing",prod:999999,cant:5,por:"Paula",ts},
  "tipo inventado": {t:"zzz",foo:1},
  "usuario inventado": {t:"aj",prod:1,cant:3,por:"Hacker",ts:"1999-01-01T00:00:00Z"},
 };
 let i=0; for(const [k,d] of Object.entries(casos)){ const id="dat-val-"+(++i); const r=await w(ck,[{k:"k"+i,op:"set",col:"mov",id,data:d}]); console.log(k.padEnd(28),r[0],r[1]); }
 // update sobre id inexistente
 console.log("update id inexistente      ", ...(await w(ck,[{k:"u1",op:"update",col:"mov",id:"dat-no-existe",data:{anul:{por:"X"}}}])));
 console.log("DB:",PSQL("SELECT id, data FROM docs WHERE id LIKE 'dat-%' ORDER BY seq"));
 // NUL en texto
 console.log("texto con NUL              ", ...(await w(ck,[{k:"n1",op:"set",col:"mov",id:"dat-nul",data:{t:"ped",motivo:"a\u0000b"}}])));
 // col no permitida / array / body no JSON
 console.log("col no permitida           ", ...(await w(ck,[{k:"c1",op:"set",col:"medicos",id:"x",data:{}}])));
 const r=await fetch("http://127.0.0.1:4009/api/write",{method:"POST",headers:{cookie:ck,"content-type":"application/json"},body:"{no json"}); console.log("body no JSON               ",r.status,await r.text());
})();
