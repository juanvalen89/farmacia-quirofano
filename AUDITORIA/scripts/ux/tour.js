// Recorrido de todas las pantallas por perfil y por dispositivo. Guarda capturas en /tmp/a2ux/shots y medidas en /tmp/a2ux/metrics-<dev>.json
const L=require('./lib'); const fs=require('fs');
const dev=process.argv[2]||'cel';
const CJ=t=>["caja",null,`cajaS().tab='${t}'`];
const PLAN={
 "Brenda":[["inicio"],["cx"],["stock"],["pedidos"],["pedidos",null,"S.pedTab='oc'"],["mas"],["mas","ing"],["mas","venc"],["mas","min"],["mas","kits"],["mas","libro"],["mas","mov"]],
 "Otra circulante":[["inicio"],["cx"]],
 "Paula":[["inicio"],["pedidos"],["mas"],["mas","control"],["mas","mov"],["mas","users"],["mas","prov"]],
 "Agustina Piccoli":[["inicio"],CJ('egr'),CJ('ing'),CJ('pfac'),CJ('imp'),CJ('sue'),CJ('mov'),CJ('usd'),CJ('cat'),CJ('fij'),["pedidos",null,"S.pedTab='fac'"],["mas"],["mas","cta"],["mas","liq"],["mas","farm"],["mas","bal"],["mas","revm"],["mas","rep"],["mas","prov"],["mas","control"]],
 "Juan":[["inicio"],["mas"],["mas","users"],["mas","dir"]],
 "Directores (solo ver)":[["inicio"],["caja"],CJ('usd'),["mas"]],
};
(async()=>{const browser=await L.chromium.launch(); const res=[];
for(const u in PLAN){ const {ctx,page}=await L.open(dev,u,{browser});
  for(const [v,s,x] of PLAN[u]){ await L.go(page,v,s,x); const name=`${dev}-${u.split(' ')[0]}-${v}${s?'-'+s:''}${x?'-'+(x.match(/'(\w+)'/)||[])[1]:''}`;
    await L.shot(page,name);
    const a=await L.audit(page); a.name=name; res.push(a); console.log(name,'h',a.h,'sw',a.sw,'small',a.small,a.smallTxt.join('|'),'nolabel',a.nolabel,'f<16',a.fontLt16,'prim',a.primarios); }
  if(u==="Juan"){ // Dirección con clave
    await page.fill('#dir-clave','dir').catch(()=>{}); await page.click('[data-a=dirlogin]').catch(()=>{}); await page.waitForTimeout(2500);
    for(const t of ["sem","eq","apo","hora","simu","tie","ins","mod","dat"]){ await page.evaluate(t=>{DIR.tab=t;render();scrollTo(0,0)},t); await page.waitForTimeout(600); const name=`${dev}-Juan-dir-${t}`; await L.shot(page,name); const a=await L.audit(page); a.name=name; res.push(a); console.log(name,'h',a.h,'sw',a.sw,'small',a.small,a.smallTxt.join('|'),'nolabel',a.nolabel,'prim',a.primarios); } }
  await ctx.close(); }
fs.writeFileSync(`/tmp/a2ux/metrics-${dev}.json`,JSON.stringify(res,null,1)); await browser.close();})();
