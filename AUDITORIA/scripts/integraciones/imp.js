const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4010/login'); await p.fill('input[name=clave]', 'prueba'); await Promise.all([p.waitForNavigation(), p.press('input[name=clave]', 'Enter')]);
  await p.evaluate(() => localStorage.setItem('fq_user', JSON.stringify('Agustina Piccoli'))); await p.reload(); await p.waitForTimeout(2500);
  async function importar(label, ctxp = p) {
    await ctxp.evaluate(() => { S.view = 'caja'; cajaS().tab = 'imp'; render(); });
    await ctxp.setInputFiles('#imp-file', 'caja.csv'); await ctxp.click('[data-a=impleer]'); await ctxp.waitForTimeout(800);
    const r = await ctxp.evaluate(() => { const I = cajaS().imp; return I.rows.map(x => ({ fila: x.fila, t: x.doc.t, quien: x.doc.aquien || x.doc.med || x.doc.de, monto: x.doc.monto, errs: x.errs, dup: x.dup })); });
    console.log(label, 'previa:', JSON.stringify(r));
    const btn = await ctxp.$('[data-a=impok]'); if (btn) { await btn.click(); await ctxp.waitForTimeout(1500); console.log(label, 'toast:', await ctxp.evaluate(() => document.querySelector('.toast, #toast')?.textContent || '')); } else console.log(label, 'sin botón Cargar');
  }
  await importar('IMPORT 1');
  await p.waitForTimeout(6000);
  await importar('IMPORT 2 (mismo archivo)');
  // Concurrencia: dos dispositivos, el segundo sin haber sincronizado (offline) importa lo mismo
  const ctx2 = await b.newContext(); const p2 = await ctx2.newPage();
  await p2.goto('http://localhost:4010/login'); await p2.fill('input[name=clave]', 'prueba'); await Promise.all([p2.waitForNavigation(), p2.press('input[name=clave]', 'Enter')]);
  await p2.evaluate(() => localStorage.setItem('fq_user', JSON.stringify('Agustina Piccoli'))); await p2.reload(); await p2.waitForTimeout(2500);
  const ctx3 = await b.newContext(); const p3 = await ctx3.newPage();
  await p3.goto('http://localhost:4010/login'); await p3.fill('input[name=clave]', 'prueba'); await Promise.all([p3.waitForNavigation(), p3.press('input[name=clave]', 'Enter')]);
  await p3.evaluate(() => localStorage.setItem('fq_user', JSON.stringify('Agustina Piccoli'))); await p3.reload(); await p3.waitForTimeout(2500);
  await b.close();
})();
