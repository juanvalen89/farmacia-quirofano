const L=require('./lib'); const fs=require('fs');
const dev=process.argv[2]||'cel';
const PLAN={
 "Brenda":[["inicio"],["cx"],["stock"],["pedidos"],["mas"],["mas","ing"],["mas","venc"],["mas","min"],["mas","control"]],
 "Otra circulante":[["inicio"],["cx"]],
 "Paula":[["inicio"],["pedidos"],["mas"],["mas","control"],["mas","mov"],["mas","kits"]],
 "Agustina Piccoli":[["inicio"],["caja"],["caja",null,"cajaS().tab='egr'"],["caja",null,"cajaS().tab='ing'"],["caja",null,"cajaS().tab='pfac'"],["caja",null,"cajaS().tab='imp'"],["caja",null,"cajaS().tab='sue'"],["caja",null,"cajaS().tab='mov'"],["caja",null,"cajaS().tab='usd'"],["caja",null,"cajaS().tab='cat'"],["caja",null,"cajaS().tab='fij'"],["pedidos"],["pedidos",null,"S.pedTab='fac'"],["mas"],["mas","cta"],["mas","liq"],["mas","farm"],["mas","bal"],["mas","revm"],["mas","rep"]],
 "Juan":[["inicio"],["mas"],["mas","dir"]],
 "Directores (solo ver)":[["inicio"],["caja"]],
};
(async()=>{const browser=await L.chromium.launch(); const res=[];
for(const u in PLAN){ const {ctx,page}=await L.open(dev,u,{browser});
  for(const [v,s,x] of PLAN[u]){ await L.go(page,v,s,x); const name=`${dev}-${u.split(' ')[0]}-${v}${s?'-'+s:''}${x?'-'+(x.match(/'(\w+)'/)||[])[1]:''}`;
    await L.shot(page,name); if(['inicio','cx','caja','mas'].includes(v)||s) await L.shot(page,name+'-full',true).catch(()=>{});
    const a=await L.audit(page); a.name=name; res.push(a); console.log(name,'h',a.h,'sw',a.sw,'small',a.small,'nolabel',a.nolabel,'f<16',a.fontLt16,'prim',a.primarios); }
  await ctx.close(); }
fs.writeFileSync(`metrics-${dev}.json`,JSON.stringify(res,null,1)); await browser.close();})();
