const L=require('./lib');
(async()=>{
  const p=await L.open('Brenda');
  const pid=349; // xilocaina
  const st=async()=>p.evaluate(id=>C.st[id],pid);
  L.log('stock xilo',await st());
  await p.evaluate(id=>openSheet(shProd(id)),pid); await p.waitForTimeout(300);
  L.log(await L.inspect(p,'#sheet'));
  const aj=async(tipo,cant,mot)=>{ await p.evaluate(id=>openSheet(shProd(id)),pid); await p.waitForTimeout(200); await p.selectOption('#aj-tipo',tipo); await p.fill('#aj-cant',cant); await p.fill('#aj-mot',mot); await L.a(p,'ajsave'); const t=await L.toast(p); await L.settle(p); L.log('AJ',tipo,JSON.stringify(cant),JSON.stringify(mot),'->',t,'| stock',await st()); };
  await aj('Rotura','2','');
  await aj('Rotura','-2','Prueba QA');
  await aj('Rotura','1,5','Prueba QA ampolla rota');
  await aj('Rotura','1000','Prueba QA rotura mayor al stock');
  await aj('Conteo de inventario','30','Prueba QA conteo');
  await aj('Conteo de inventario','0','Prueba QA conteo en cero');
  await aj('Devolución a stock','3','Prueba QA');
  L.log('DB aj:',L.sql("select data->>'tipo',data->>'delta' from docs where data->>'t'='aj' order by seq"));
  await L.go(p,'stock'); await p.fill('input[type=search]','xilo').catch(()=>{}); await p.waitForTimeout(300); await L.shot(p,'13-stock-tras-ajustes');
  await L.close();
})();
