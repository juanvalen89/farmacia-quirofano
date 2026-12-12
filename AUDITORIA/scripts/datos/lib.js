const B="http://127.0.0.1:4009";
async function login(){ const r=await fetch(B+"/login",{method:"POST",body:"clave=prueba",headers:{"content-type":"application/x-www-form-urlencoded"},redirect:"manual"}); return r.headers.get("set-cookie").split(";")[0]; }
async function w(ck,ops){ const r=await fetch(B+"/api/write",{method:"POST",headers:{cookie:ck,"content-type":"application/json"},body:JSON.stringify({ops})}); return [r.status, await r.text()]; }
async function docs(ck,since=0){ const r=await fetch(B+"/api/docs?since="+since,{headers:{cookie:ck}}); return r.json(); }
module.exports={B,login,w,docs};
