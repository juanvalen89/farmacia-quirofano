const { open } = require('./h'); const fs=require('fs');
(async () => { const { browser, page } = await open();
  await page.addScriptTag({ content: fs.readFileSync(__dirname+'/lib.js','utf8') });
  const r = await page.evaluate(async () => { const out={};
    // 1) Cobro desde Caja con el nombre escrito distinto
    cajaS(); const antes=ctaLineas("Dr. Prueba B").slice(-1)[0].s;
    S.caja.i={...cajaNuevaI(),tipo:"med",fecha:"2026-12-10",med:"dr prueba b",monto:"100.000",medio:"Efectivo"}; await A.cajaing();
    await new Promise(r=>setTimeout(r,2500));
    out.nombreDistinto={antes, despues:ctaLineas("Dr. Prueba B").slice(-1)[0].s, cuentaNueva:ctaLineas("dr prueba b").map(x=>[x.f,x.v,x.s]), meds:ctaMeds()};
    // 2) Plástica pagada al instante y después pasada a otra cuenta
    const cx=mkCx({fecha:"2026-12-09",esp:"Plástica",mod:"p1",cir:"Dr. Prueba D",pac:"Paciente Prueba 020",hIni:"08:00",hFin:"08:50",items:[[51,1]]}); await addDoc("mov",cx);
    await new Promise(r=>setTimeout(r,2000)); const m=S.mov.find(x=>x.t==="cx"&&x.pac==="Paciente Prueba 020");
    await addDoc("mov",{t:"mcobro",med:"Dr. Prueba D",fecha:"2026-12-09",monto:598000,medio:"Transferencia"});
    openSheet(shCobra(m.id)); document.getElementById("cb-a").value="Fusavi"; document.getElementById("cb-mot").value="Paciente de la fundación (prueba)"; await A.cobrasave({dataset:{id:m.id}});
    await new Promise(r=>setTimeout(r,2500));
    out.pasarCobro={D:ctaLineas("Dr. Prueba D").map(x=>[x.txt,x.v,x.s]), Fusavi:ctaLineas("Fusavi").map(x=>[x.txt,x.v,x.s])};
    // 3) Pago importado del historial (origen planilla) en la caja del mes
    await db.collection("mov").doc("h-pago-prueba-1").set({t:"mcobro",med:"Dr. Prueba E",fecha:"2025-06-10",monto:700000,medio:"Transferencia",origen:"Planilla diaria",por:"Juan",ts:new Date().toISOString()});
    await new Promise(r=>setTimeout(r,2500));
    out.hist={caja:cajaMes("2025-06").map(x=>[x.f,x.m.t,x.sal,x.ars]), cta:ctaDe(S.mov.find(x=>x.id==="h-pago-prueba-1"))};
    // 4) Anular una cirugía de oftalmología ya pagada: la cuenta queda a favor del médico y no hay registro de devolución
    return out; });
  console.log(JSON.stringify(r,null,1)); await browser.close(); })();
