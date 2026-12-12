const { open } = require('./h'); const fs=require('fs');
(async () => { const { browser, page } = await open();
  await page.addScriptTag({ content: fs.readFileSync(__dirname+'/lib.js','utf8') });
  const r = await page.evaluate(async () => {
    const out={};
    // ---- Escenario A: plástica, módulo I, 90 min -> salto a módulo II
    const A1=mkCx({fecha:"2026-12-01",esp:"Plástica",mod:"p1",cir:"Dr. Prueba A",pac:"Paciente Prueba 001",hIni:"08:00",hFin:"09:30",anest:"Local sin apoyo",items:[[51,1],[66,4],[87,3],[61,4],[168,3],[321,2]]});
    out.A1=A1; await addDoc("mov",A1);
    // ---- Escenario A2: plástica, cx con un producto sin costo (precio 0) fuera del módulo
    const A2=mkCx({fecha:"2026-12-02",esp:"Plástica",mod:"p1",cir:"Dr. Prueba A",pac:"Paciente Prueba 002",hIni:"10:00",hFin:"10:50",items:[[51,1],[19,3],[123,2]]});
    out.A2=A2; await addDoc("mov",A2);
    // ---- Escenario A3: producto inexistente en C.pr (undefined) -> NaN
    // ---- Escenario B: oftalmología, 3 cx en la semana 23-29/11 y 1 en 30/11
    for(const [f,p] of [["2026-11-23","Paciente Prueba 010"],["2026-11-25","Paciente Prueba 011"],["2026-11-29","Paciente Prueba 012"],["2026-11-30","Paciente Prueba 013"]])
      await addDoc("mov",mkCx({fecha:f,esp:"Oftalmología",mod:"of",cir:"Dr. Prueba B",pac:p,items:[[56,1],[66,2],[321,1]]}));
    await addDoc("mov",{t:"mcargo",med:"Dr. Prueba B",tipo:"ecg",fecha:"2026-11-25",pac:"Paciente Prueba 011",monto:ECG,nota:""});
    await addDoc("mov",{t:"mcobro",med:"Dr. Prueba B",fecha:"2026-12-03",monto:1000000,medio:"Transferencia"});
    // pago en dólares sin cotización y con cotización
    await addDoc("mov",{t:"mcobro",med:"Dr. Prueba B",fecha:"2026-12-04",usd:500,tc:0,monto:0,medio:"Efectivo"});
    await addDoc("mov",{t:"mcobro",med:"Dr. Prueba B",fecha:"2026-12-05",usd:100,tc:1450.5,monto:Math.round(100*1450.5*100)/100,medio:"Efectivo"});
    return out; });
  console.log(JSON.stringify(r,null,1));
  await page.waitForTimeout(6000);
  const r2 = await page.evaluate(() => {
    const L = n => ctaLineas(n).map(x=>[x.f,x.txt,Math.round(x.v*100)/100,Math.round(x.s*100)/100]);
    const lq = S.mov.filter(m=>m.t==="cx"&&!m.anul).map(m=>{const x=liqCx(m);return [m.fecha,m.cirujano,m.mod,x.mo&&x.mo.id,x.mod,x.ext,x.ins,x.tot,x.al.join("|")]});
    return { A: L("Dr. Prueba A"), B: L("Dr. Prueba B"), lq, venc: vencidos(), vencD:C.vencD, pend: (window.localStorage.getItem("fqs_pend")||"").length };
  });
  console.log(JSON.stringify(r2,null,1)); await browser.close(); })();
