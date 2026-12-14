const L=require('./lib');
(async()=>{
  const users=["Paula","Johana","Otra circulante","Agustina Piccoli","Juan","Directores (solo ver)"];
  const subs=["ing","conteo","kits","libro","control","min","venc","mov","cta","liq","farm","revm","rep","bal","users","dir"];
  const ctabs=["egr","ing","pfac","imp","sue","mov","usd","cat","fij"];
  for(const u of users){ const p=await L.open(u,{vp:{width:1280,height:900}}); const errs=[]; const seen=[];
    p.on('pageerror',e=>errs.push(e.message));
    const chk=async(lbl)=>{ const t=await L.mainText(p); const m=t.match(/.{0,40}\b(NaN|undefined|Infinity|null|false|true|\[object Object\])\b.{0,40}/); if(m) L.log('  ',u,lbl,'TEXTO RARO:',m[0].replace(/\n/g,' ')); seen.push(lbl) };
    for(const v of ["inicio","cx","stock"]) { await L.go(p,v); await chk(v); }
    for(const t of ["lista","oc","fac"]){ await p.evaluate(t=>{S.view='pedidos';S.sub=null;S.pedTab=t;render()},t); await p.waitForTimeout(150); await chk('pedidos/'+t); }
    for(const t of ctabs){ await p.evaluate(t=>{S.view='caja';cajaS().tab=t;render()},t).catch(()=>{}); await p.waitForTimeout(150); await chk('caja/'+t); }
    for(const s of subs){ await p.evaluate(s=>{S.view='mas';S.sub=s;S.cta={med:null};render()},s).catch(e=>errs.push(s+':'+e.message)); await p.waitForTimeout(150); await chk('mas/'+s); }
    L.log(u,'pantallas',seen.length,'errores JS',errs.length,errs.slice(0,3).join(' || '));
    // botones de escritura visibles para Directores
    if(u.startsWith('Directores')){ await p.evaluate(()=>{S.view='caja';cajaS().tab='egr';render()}); L.log('  Directores en Caja/egr botones:',(await L.inspect(p)).split('\n').filter(x=>/^button/.test(x)&&!/cajatab/.test(x)).join(' ; ')); }
    await p.context().close(); }
  await L.close();
})();
