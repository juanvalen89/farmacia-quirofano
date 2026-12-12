const { open } = require('./h');
(async () => { const { browser, page } = await open();
  const toastTxt = () => page.evaluate(() => document.getElementById('toast').textContent);
  // ---- SUELDOS ----
  await page.evaluate(async () => { S.view="caja"; const K=cajaS(); K.tab="sue"; K.mes="2026-11"; render();
    K.s={...sueNuevo(),persona:"Empleada Prueba 1",tipo:"Sueldo",periodo:"2026-11",fecha:"2026-12-05",dir:"800.000",sobre:"200.000",medio:"Transferencia"}; await A.suesave();
    K.s={...sueNuevo(),persona:"Empleada Prueba 1",tipo:"Adelanto",periodo:"2026-12",fecha:"2026-12-06",dir:"300.000",cuotas:"3",medio:"Efectivo"}; await A.suesave();
  });
  await page.waitForTimeout(1500);
  // Bug: cargar Sueldo con sobre, cambiar a Adelanto sin borrar el sobre (el campo se oculta)
  const adel = await page.evaluate(async () => { const K=cajaS();
    K.s={...sueNuevo(),persona:"Empleado Prueba 2",tipo:"Adelanto",periodo:"2026-12",fecha:"2026-12-06",dir:"100.000",sobre:"50.000",cuotas:"2",medio:"Efectivo"};
    await A.suesave(); const t1=document.getElementById('toast').textContent; const n1=S.mov.filter(m=>m.t==="egr"&&m.aquien==="Empleado Prueba 2").length + (JSON.parse(localStorage.getItem("fqs_pend")||"[]").filter(o=>o.data.aquien==="Empleado Prueba 2").length);
    await A.suesave(); const t2=document.getElementById('toast').textContent;
    return {t1,t2,formQuedo:K.s.dir}; });
  await page.waitForTimeout(2500);
  const sue = await page.evaluate(() => ({ adelEP2: S.mov.filter(m=>m.t==="egr"&&m.aquien==="Empleado Prueba 2").map(m=>[m.monto,m.cat,m.sue.tipo]),
     nov: suePer("2026-11"), adel: adelDe("Empleada Prueba 1"), cuotaDic: adelCuota("Empleada Prueba 1","2026-12"), cuotaEne: adelCuota("Empleada Prueba 1","2027-01") }));
  console.log("ADEL", JSON.stringify(adel)); console.log("SUE", JSON.stringify(sue));
  // Sueldo solo con sobre + descuento de adelanto: el descuento se pierde
  const sd = await page.evaluate(async () => { const K=cajaS();
    K.s={...sueNuevo(),persona:"Empleada Prueba 1",tipo:"Sueldo",periodo:"2026-12",fecha:"2027-01-05",dir:"",sobre:"900.000",desc:"100.000",medio:"Efectivo"}; await A.suesave(); await A.suesave();
    await new Promise(r=>setTimeout(r,2500)); return {adel:adelDe("Empleada Prueba 1"), recs:sueDocs().filter(m=>m.sue.periodo==="2026-12"&&m.sue.tipo==="Sueldo").map(m=>[m.monto,m.sue.parte,m.sue.descAdel])} });
  console.log("SOLO SOBRE + DESC", JSON.stringify(sd));
  // ---- Import Excel: ida y vuelta de un cobro en dólares con cotización ----
  const imp = await page.evaluate(() => { const rows=[["Fecha","Entrada o salida","Categoría","Concepto","A quién / de quién","Forma de pago","Factura","Pesos","Dólares","Cotización","Gasto fijo","Comprobante","Nota","Cargó","Anulado"],["05/12/26","Entrada","Cobros a médicos","Pago del médico","Dr. Prueba B","Efectivo","","145050","100","1450.5","","","","Agustina Piccoli",""],["02/12/26","Salida","Cafetería","Café","Kiosco Prueba","Efectivo","","1.500","","","","","","",""],["02/12/26","Salida","Cafetería","Café","Kiosco Prueba","Efectivo","","1.500","","","","","","",""]];
     return impParse(rows).rows.map(x=>({doc:x.doc,errs:x.errs,dup:x.dup,cta:ctaDe(x.doc)})) });
  console.log("IMP", JSON.stringify(imp));
  await browser.close(); })();
