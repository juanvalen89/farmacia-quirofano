const L=require('./lib');
(async()=>{
  const p=await L.open('Agustina Piccoli'); await p.waitForTimeout(500);
  L.log('tabs visibles:',(await p.locator('#tabs button').allInnerTexts()).join(','),'| main:',(await L.mainText(p)).slice(0,40).replace(/\n/g,' '));
  await L.shot(p,'29-agustina-bloqueada-por-cirugia-sin-fecha');
  const t=p.locator('#tabs button[data-v="caja"]'); if(await t.count()){ await t.click(); await p.waitForTimeout(400); L.log('tras tocar Caja:',(await L.mainText(p)).slice(0,80).replace(/\n/g,' ')); }
  // Paula anula la cirugía sin fecha
  const q=await L.open('Paula'); const id=L.sql("select id from docs where data->>'t'='cx' and data->>'fecha'='' limit 1");
  await q.evaluate(id=>openSheet(shMov(id)),id); await q.waitForTimeout(300); await q.fill('#an-mot','QA: cirugía cargada sin fecha'); await L.a(q,'anular'); L.log('Paula anula ->',await L.toast(q)); await L.settle(q);
  await p.waitForTimeout(6000); const r=await p.evaluate(()=>{ try{ S.view='inicio'; render(); return 'ok' }catch(e){ return 'ERROR '+e.message } }); L.log('Agustina tras anular ->',r);
  await L.close();
})();
