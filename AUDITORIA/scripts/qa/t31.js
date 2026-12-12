const L=require('./lib');
(async()=>{
  const p=await L.open('Brenda'); await L.go(p,'stock');
  const t=await L.mainText(p); L.log('FINAL STOCK:',t.slice(-400).replace(/\n+/g,' | '));
  L.log((await L.inspect(p)).split('\n').slice(-4).join('\n'));
  L.log('insulina en catálogo:',await p.evaluate(()=>PL.filter(x=>/insul/i.test(x.n)).map(x=>x.n)));
  L.log('suturas en catálogo:',await p.evaluate(()=>PL.filter(x=>x.r==='S').length));
  await L.close();
})();
