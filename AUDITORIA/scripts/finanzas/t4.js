const { open } = require('./h');
(async () => { const { browser, page } = await open();
  const log = [];
  page.on('console', m => { if (m.type()==='error') log.push(m.text()); });
  const toastTxt = () => page.evaluate(() => document.getElementById('toast').textContent);
  // ---------- CAJA ----------
  await page.evaluate(async () => {
    S.view="caja"; render(); const K=cajaS();
    // arqueos iniciales al 30/11
    K.ctaSel="ARS"; K.tab="usd"; render(); document.getElementById("aq-f").value="2026-11-30"; document.getElementById("aq-v").value="500.000"; await A.arqueo({dataset:{c:"ARS"}});
    K.ctaSel="GAL"; render(); document.getElementById("aq-f").value="2026-11-30"; document.getElementById("aq-v").value="2.000.000"; await A.arqueo({dataset:{c:"GAL"}});
    K.ctaSel="USD"; render(); document.getElementById("aq-f").value="2026-11-30"; document.getElementById("aq-v").value="1.000"; await A.arqueo({dataset:{c:"USD"}});
    // E1 egreso ARS efectivo 85.430
    S.caja.e={...cajaNuevaE(),fecha:"2026-12-02",monto:"85.430",aquien:"Proveedor Prueba 1",concepto:"Arreglo",cat:"Mantenimiento",medio:"Efectivo",fact:"A"}; await A.cajaegr();
    // E2 egreso USD 200 sin cotización
    S.caja.e={...cajaNuevaE(),fecha:"2026-12-02",monto:"200",moneda:"USD",tc:"",aquien:"Proveedor Prueba 2",concepto:"Repuesto",cat:"Mantenimiento",medio:"Efectivo"}; await A.cajaegr();
    // E3 ingreso ARS transferencia 1.000.000
    S.caja.i={...cajaNuevaI(),tipo:"otro",fecha:"2026-12-03",de:"Socio Prueba",monto:"1.000.000",medio:"Transferencia",nota:"Aporte"}; await A.cajaing();
    // E3b cobro a médico en caja (mismo registro que la cuenta corriente)
    S.caja.i={...cajaNuevaI(),tipo:"med",fecha:"2026-12-03",med:"Dr. Prueba C",monto:"300.000",medio:"Efectivo"}; await A.cajaing();
    // E4 pases
    K.tr={de:"ARS",a:"GAL",monto:"50.000",montoA:"",fecha:"2026-12-04",nota:"Depósito"}; await A.transf();
    K.tr={de:"USD",a:"ARS",monto:"100",montoA:"145.000",fecha:"2026-12-04",nota:"Cambio"}; await A.transf();
    // E5 egreso ARS 1.500 en efectivo fechado el 30/11 (mismo día del arqueo), cargado después
    S.caja.e={...cajaNuevaE(),fecha:"2026-11-30",monto:"1.500",aquien:"Kiosco Prueba",concepto:"Café",cat:"Cafetería",medio:"Efectivo"}; await A.cajaegr();
  });
  await page.waitForTimeout(3000);
  const caja = await page.evaluate(() => { const r={}; for(const c of ["ARS","GAL","USD"]){ const x=ctaSaldo(c); r[c]={s:x.s,n:x.l.length} }
    const mes=cajaMes("2026-12").filter(x=>!x.m.anul).map(x=>[x.f,x.m.t,x.sal,x.ars,x.usd,x.txt]); const nov=cajaMes("2026-11").filter(x=>!x.m.anul).map(x=>[x.f,x.m.t,x.sal,x.ars,x.usd,x.txt]);
    const egr=S.mov.filter(m=>m.t==="egr").map(m=>({f:m.fecha,monto:m.monto,usd:m.usd,tc:m.tc}));
    return {r,mes,nov,egr,cta:ctaLineas("Dr. Prueba C").map(x=>[x.f,x.v,x.s])}; });
  console.log("CAJA", JSON.stringify(caja));
  // ---------- FACTURAS ----------
  await page.evaluate(async () => {
    S.fac={prov:PROVS[0],nro:"0001-00000001",fecha:"2026-12-01",total:"",oc:"",i_n21:"100.000",i_iva21:"21.000",i_piibb:"3.000"}; await A.facsave();
    S.fac={prov:PROVS[0],nro:"0001-00000002",fecha:"2026-12-02",total:"50.000",oc:""}; await A.facsave();
    S.fac={prov:PROVS[0],nro:"0001-00000002",fecha:"2026-12-02",total:"50.000",oc:""}; await A.facsave(); // misma factura otra vez
    S.fac={prov:PROVS[1],nro:"0002-00000010",fecha:"2026-12-03",total:"80.000",oc:"",i_n21:"60.000",i_iva21:"12.600"}; await A.facsave(); // detalle no suma
  });
  await page.waitForTimeout(2500);
  let f = await page.evaluate(() => vivos("fac").map(x=>({id:x.id,prov:x.prov,nro:x.nro,total:x.total,imp:x.imp})));
  console.log("FAC", JSON.stringify(f), await toastTxt());
  // pago parcial de la 1 por 30.000 con medio "Cuenta corriente"; sobrepago de la 2 por 70.000
  await page.evaluate(async (f) => {
    openSheet(shFac(f[0].id)); document.getElementById("pg-monto").value="30.000"; document.getElementById("pg-medio").value="Cuenta corriente"; document.getElementById("pg-fecha").value="2026-12-05"; await A.pagosave({dataset:{id:f[0].id}}); closeSheet();
    openSheet(shFac(f[1].id)); document.getElementById("pg-monto").value="70.000"; document.getElementById("pg-fecha").value="2026-12-05"; await A.pagosave({dataset:{id:f[1].id}}); closeSheet();
  }, f);
  await page.waitForTimeout(2500);
  // pagar varias facturas desde caja (las pendientes): la 1 (saldo) y la duplicada
  await page.evaluate(async () => { const K=cajaS(); K.pf={...pfNuevo(),fecha:"2026-12-06",medio:"E-cheq",chB:"Banco Prueba",chN:"123",chF:"2027-01-15"}; for(const x of provPend()) K.pf.sel[x.f.id]=1; await A.cajapf(); });
  await page.waitForTimeout(2500);
  // anular la factura 2 (que tiene un pago de 70.000)
  await page.evaluate(async (f) => { openSheet(shFac(f[1].id)); document.getElementById("an-mot").value="Prueba anulación"; await A.anular({dataset:{id:f[1].id}}); }, f);
  await page.waitForTimeout(2500);
  const fac2 = await page.evaluate(() => ({ pend: provPend().map(x=>[x.f.nro,x.s]), pagos: vivos("pago").map(p=>[p.fac,(S.mov.find(m=>m.id===p.fac)||{}).anul?"FAC ANULADA":"", p.monto,p.medio,p.fecha,p.cheq,p.grp?1:0]), facs: S.mov.filter(m=>m.t==="fac").map(x=>[x.nro,x.total,facPagado(x),!!x.anul]), saldos: ["ARS","GAL","USD"].map(c=>[c,ctaSaldo(c).s]), cajaDic: (()=>{let e=0,s=0; for(const x of cajaMes("2026-12")) if(!x.m.anul){ if(x.sal) s+=x.ars; else e+=x.ars } return {entro:e,salio:s}})() }));
  console.log("FAC2", JSON.stringify(fac2));
  console.log("errors", log.slice(0,5));
  await browser.close(); })();
