// Lista los usuarios y genera claves personales (solo base de pruebas). Guarda las claves en /tmp/a2ux/claves.json (no se copian al informe).
const B='http://127.0.0.1:4107'; const fs=require('fs');
const ck=(r,n)=>(r.headers.getSetCookie().find(x=>x.startsWith(n+'='))||'').split(';')[0];
(async()=>{
 let r=await fetch(B+'/login',{method:'POST',body:new URLSearchParams({clave:'prueba'}),redirect:'manual',headers:{'X-Forwarded-For':'10.9.9.1'}}); const fq=ck(r,'fq');
 r=await fetch(B+'/api/dir/login',{method:'POST',headers:{Cookie:fq,'Content-Type':'application/json'},body:JSON.stringify({clave:'dir'})}); const C=fq+'; '+ck(r,'fqd');
 const post=b=>fetch(B+'/api/dir/usuario',{method:'POST',headers:{Cookie:C,'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
 let l=await (await fetch(B+'/api/dir/usuarios',{headers:{Cookie:C}})).json(); console.log(JSON.stringify(l).slice(0,900));
 const out={};
 for(const u of l.usuarios){ const j=await post({accion:'clave',nombre:u.nombre}); out[u.nombre]=j.clave; }
 fs.writeFileSync('/tmp/a2ux/claves.json',JSON.stringify(out)); console.log(Object.keys(out), Object.values(out).map(x=>String(x).length));
})();
