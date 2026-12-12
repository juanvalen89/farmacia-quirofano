const { open } = require('./h');
(async () => { const { browser, page } = await open();
  const r = await page.evaluate(() => {
    const f = kw => PL.filter(p=>p.k.includes(kw)).slice(0,3).map(p=>[p.id,p.n,p.r,C.pr[p.id],ivaDe(p.id)]);
    return { eq: f("equipo"), gu: f("guantes"), je: f("jeringa"), su: PL.filter(p=>p.r==="S").slice(0,3).map(p=>[p.id,p.n,C.pr[p.id]]), pro: f("propofol"), gasa: f("gasa"), sinPrecio: PL.filter(p=>!(C.pr[p.id]>0)).length, nPL: PL.length, sinPrecioEj: PL.filter(p=>!(C.pr[p.id]>0)).slice(0,5).map(p=>[p.id,p.n,C.pr[p.id]]) };
  });
  console.log(JSON.stringify(r,null,1)); await browser.close(); })();
