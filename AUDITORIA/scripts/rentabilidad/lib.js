// Utilidades comunes de la auditoría de rentabilidad (agente 6, segunda auditoría). Solo 127.0.0.1 y datos sintéticos.
const {chromium}=require("playwright");
const PORT=process.env.PORT||4106, B="http://127.0.0.1:"+PORT;
async function cookies(){ // clave común + clave de Dirección
  const r=await fetch(B+"/login",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","X-Forwarded-For":"10.6."+Math.floor(Math.random()*250)+".7"},body:"clave=prueba",redirect:"manual"});
  const fq=(r.headers.getSetCookie().find(x=>x.startsWith("fq="))||"").split(";")[0];
  const d=await fetch(B+"/api/dir/login",{method:"POST",headers:{"Content-Type":"application/json",Cookie:fq},body:JSON.stringify({clave:"dir"})});
  const fqd=(d.headers.getSetCookie().find(x=>x.startsWith("fqd="))||"").split(";")[0];
  return fq+"; "+fqd }
async function post(ck,p,b){ const r=await fetch(B+p,{method:"POST",headers:{"Content-Type":"application/json",Cookie:ck},body:JSON.stringify(b)}); return {s:r.status,t:(await r.text()).slice(0,300)} }
async function abrir(user="Juan"){ // navegador con la app abierta como Juan y Dirección habilitada
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1100,height:900}}); const p=await ctx.newPage();
  await ctx.addInitScript(u=>{localStorage.setItem("fq_user",JSON.stringify(u))},user);
  await p.goto(B+"/login"); await p.fill("input[name=clave]","prueba"); await Promise.all([p.waitForNavigation(),p.press("input[name=clave]","Enter")]);
  await p.evaluate(()=>fetch("/api/dir/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clave:"dir"})}));
  await p.waitForFunction(()=>typeof S!=="undefined"&&S.synced,null,{timeout:30000});
  const go=async(code,ms=600)=>{await p.evaluate(code); await p.waitForTimeout(ms); return (await p.innerText("#main")).replace(/\n{2,}/g,"\n")};
  return {b,p,go,ev:x=>p.evaluate(x)} }
module.exports={B,cookies,post,abrir};
