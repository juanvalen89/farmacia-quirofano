const L=require('./lib');
(async()=>{
  const id=L.sql("select id from docs where data->>'t'='cx' and data->>'estado'='entregada' order by seq desc limit 1");
  const p=await L.open('Otra circulante');
  await L.go(p,'cx');
  await L.a(p,'cxcons',`[data-id="${id}"]`);
  const t=await L.mainText(p); L.log('OTRA cons view has $ ?', /\$/.test(t)); L.log(t.slice(0,1500).replace(/\n+/g,' | '));
  L.log(await L.inspect(p));
  await L.shot(p,'03-otra-carga-usado',true);
  await L.close();
})();
