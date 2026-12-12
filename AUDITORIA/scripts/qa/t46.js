const L=require('./lib');
(async()=>{
  for(const u of ['Agustina Piccoli','Juan','Paula','Johana']){
  const p=await L.open(u,{vp:{width:1280,height:900}}); await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{ try{ S.view='inicio'; S.sub=null; render(); return 'ok' }catch(e){ return 'ERROR: '+e.message+' | '+(e.stack||'').split('\n').slice(1,4).join(' / ') } });
  L.log(u,'render inicio ->',r.slice(0,300)); L.log('  se ve:',(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,200));
  await L.shot(p,'28-inicio-'+u.split(' ')[0].toLowerCase()+'-con-cirugia-sin-fecha');
  for(const v of ['cx','stock','pedidos','caja']){ const r2=await p.evaluate(v=>{ try{ S.view=v; render(); return 'ok' }catch(e){ return 'ERROR '+e.message } },v); if(r2!=='ok') L.log('  ',v,r2); }
  await p.context().close(); }
  await L.close();
})();
