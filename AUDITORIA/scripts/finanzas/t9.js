const { open } = require('./h');
(async () => { const { browser, page } = await open();
  const r = await page.evaluate(async () => { const antes={pr:C.pr[321],prF:C.prF[321]||null, viejoEnFeb:prViejo(321,"2027-02-15")};
    S.ing={prov:"",remito:"R-1",prod:321,cant:"10",lote:"L1",venc:"2027-12-31",precio:""}; await A.ingsave();
    await new Promise(r=>setTimeout(r,2500)); return {antes, despues:{pr:C.pr[321],prF:C.prF[321], viejoEnFeb:prViejo(321,"2027-02-15")}, ing:S.mov.filter(m=>m.t==="ing"&&m.prod===321).map(m=>[m.precio,m.oc||""]) } });
  console.log(JSON.stringify(r)); await browser.close(); })();
