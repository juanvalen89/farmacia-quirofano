const L=require('./lib');
(async()=>{
  const p=await L.open('Brenda');
  await L.go(p,'cx'); await L.a(p,'cxent');
  await p.fill('#cx-cir','Dr. Prueba A'); await p.fill('#cx-proc','Catarata'); await p.fill('#cx-pac','Paciente Prueba 001');
  await L.a(p,'cxqx','[data-v="2"]');
  await L.a(p,'kit','[data-id="k-oft"]');
  await p.fill('#pk-cx','guantes'); await p.waitForTimeout(400);
  console.log((await L.inspect(p)).split('\n').filter(l=>/pick|cxq|qty/.test(l)).join('\n'));
  await L.shot(p,'tmp-cx2',true);
  await L.close();
})();
