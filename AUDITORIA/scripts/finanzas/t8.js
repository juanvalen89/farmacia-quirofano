const { open } = require('./h');
(async () => { const { browser, page } = await open();
  // A) reintento tras respuesta perdida: el server guarda, el cliente no recibe respuesta
  let cortadas = 0;
  await page.route('**/api/write', async route => { if (cortadas < 2) { cortadas++; const resp = await route.fetch(); await route.abort('connectionreset'); return; } await route.continue(); });
  await page.evaluate(async () => { cajaS(); S.caja.e={...cajaNuevaE(),fecha:"2026-12-11",monto:"77.777",aquien:"Proveedor Reintento",concepto:"Reintento",cat:"Otro",medio:"Efectivo"}; await A.cajaegr(); });
  await page.waitForTimeout(12000);
  await page.unroute('**/api/write');
  const a = await page.evaluate(() => ({ recs: S.mov.filter(m=>m.aquien==="Proveedor Reintento").length, pend: JSON.parse(localStorage.getItem("fqs_pend")||"[]").length }));
  console.log("REINTENTO", JSON.stringify(a), "respuestas cortadas:", cortadas);
  // B) un registro con caracter nulo en la nota, seguido de un pago válido
  await page.evaluate(async () => {
    S.caja.e={...cajaNuevaE(),fecha:"2026-12-11",monto:"1.111",aquien:"Proveedor Nulo",concepto:"Texto pegado",cat:"Otro",medio:"Efectivo",nota:"pegado\u0000de un pdf"}; await A.cajaegr();
    S.caja.e={...cajaNuevaE(),fecha:"2026-12-11",monto:"2.222",aquien:"Proveedor Valido",concepto:"Pago válido",cat:"Otro",medio:"Efectivo"}; await A.cajaegr();
  });
  await page.waitForTimeout(16000);
  const b = await page.evaluate(() => ({ pend: JSON.parse(localStorage.getItem("fqs_pend")||"[]").map(o=>o.data.aquien), rech: JSON.parse(localStorage.getItem("fqs_rech")||"[]").length, badge: document.getElementById("modo").textContent }));
  console.log("NULO", JSON.stringify(b));
  await browser.close(); })();
