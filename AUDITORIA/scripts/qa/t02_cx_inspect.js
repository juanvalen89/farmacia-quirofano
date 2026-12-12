const L=require('./lib');
(async()=>{
  const p=await L.open('Brenda');
  await L.go(p,'cx'); console.log(await L.inspect(p));
  await L.a(p,'cxent','',{wait:400}).catch(e=>console.log('no cxnu', e.message));
  console.log('---- after'); console.log((await L.mainText(p)).slice(0,1500)); console.log(await L.inspect(p));
  await L.shot(p,'tmp-cx',true);
  await L.close();
})();
