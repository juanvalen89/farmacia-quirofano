const {chromium,phone,settle,st}=require('./lib');
(async()=>{ const b=await chromium.launch(); const P=(await phone(b,'Johana')).page;
 const lib=()=>P.evaluate(()=>{ S.view="mas"; S.sub="libro"; S.libro=291; render(); const rows=[...document.querySelectorAll('main .list .row')].map(r=>r.innerText.replace(/\s+/g,' ').slice(0,140)); return {saldo:C.st[291],rows} });
 const l1=await lib();
 const cid=await P.evaluate(()=>S.mov.find(m=>m.t==="cx"&&m.pac==="Paciente Prueba 003").id);
 await P.evaluate(id=>openSheet(shMov(id)),cid); await P.fill('#an-mot','cargada de más'); await P.evaluate(async id=>A.anular({dataset:{id}}),cid); await settle(P);
 const l2=await lib();
 // Johana (circulante) hace un "Conteo de inventario" de fentanilo y deja el saldo como quiere
 await P.evaluate(()=>openSheet(shProd(291))); await P.selectOption('#aj-tipo','Conteo de inventario'); await P.fill('#aj-cant','30'); await P.fill('#aj-mot','conteo');
 await P.evaluate(async()=>A.ajsave({dataset:{id:291}})); await settle(P); const l3=await lib();
 console.log(JSON.stringify({antes:l1,trasAnularCx:l2,trasConteoCirculante:{saldo:l3.saldo,ult:l3.rows.slice(-2)}},null,1));
 await b.close() })();
