const L=require('./lib');
(async()=>{
  const users=["Paula","Johana","Brenda","Otra circulante","Agustina Piccoli","Juan","Directores (solo ver)"];
  for(const u of users){
    const p=await L.open(u);
    const tabs=await p.locator('#tabs button').allInnerTexts();
    const mt=(await L.mainText(p)).slice(0,500).replace(/\n+/g,' | ');
    L.log('USER',u,'TABS',tabs.join(','),'\n  MAIN:',mt);
    await L.go(p,'mas'); const mas=(await L.mainText(p)).replace(/\n+/g,' | ').slice(0,900); L.log('  MAS:',mas);
    await L.shot(p,'01-inicio-'+u.split(' ')[0].toLowerCase());
    await p.context().close();
  }
  await L.close();
})();
