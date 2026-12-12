const L=require('./lib');
(async()=>{
  const b=await L.open('Johana');
  await b.waitForTimeout(6000);
  L.log('ped auto en DB:',L.sql("select count(*), count(distinct data->>'prod') from docs where data->>'t'='ped'"));
  await L.go(b,'pedidos'); L.log('COMPRAS:',(await L.mainText(b)).replace(/\n+/g,' | ').slice(0,1500));
  L.log((await L.inspect(b)).split('\n').slice(0,40).join('\n'));
  L.log('alto px:',await b.evaluate(()=>document.body.scrollHeight));
  await L.close();
})();
