const { open } = require('./h');
(async () => { const { browser, page } = await open();
  const r = await page.evaluate(() => {
    const out = {};
    const casos = ["85.430","85430","85.430,50","1.234.567","1.234.567,89","1,5","1.5","1.50","12.34","0,99","$ 85.430","U$S 1.200","1.000","1,234.56","85 430","-500","1.2345","12.345.6","","abc","2e3","Infinity",".5","1.234,5.6"];
    out.pm = casos.map(c => [c, pm(c)]);
    out.pf = casos.map(c => [c, pf(c)]);
    out.modPrecio = { p1_100: modPrecio("Plástica","p1"), ivaPl: C.ivaPl };
    out.modPrecio50 = Math.round(598000/1.21*(1+0.21*0.5));
    out.semDe = ["2026-12-07","2026-12-13","2026-12-14","2026-01-01","2025-12-29","2026-03-01","2028-02-29"].map(f=>[f,semDe(f),semFin(semDe(f))]);
    out.tExc = [[60,"p1"],[61,"p1"],[120,"p1"],[121,"p1"],[0,"p1"]].map(([d,id])=>[d,id,tExc(d,modById(id))]);
    out.cxDur = [cxDur({hIni:"23:30",hFin:"00:40"}), cxDur({hIni:"8:5",hFin:"9:05"}), cxDur({hIni:"08:00",hFin:"8.30"})];
    out.T_EXC = T_EXC; out.SALTO = [SALTO_IDS, saltoMg()];
    out.prViejo = [prViejo(1,"2026-04-30"), prViejo(1,"2027-01-25"), prViejo(1,"2027-01-27")];
    // calcMod: módulo cubre primero lo más barato
    return out; });
  console.log(JSON.stringify(r, null, 0).replace(/\],\[/g,"],\n["));
  await browser.close(); })();
