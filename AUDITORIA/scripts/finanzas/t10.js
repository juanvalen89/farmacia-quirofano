const { chromium } = require('playwright');
(async () => { const b = await chromium.launch();
  for (const tz of ['America/Argentina/Buenos_Aires','UTC','Europe/Madrid']) {
    const ctx = await b.newContext({ timezoneId: tz }); const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-12-13T23:30:00-03:00')); // domingo 23:30 en Buenos Aires
    await p.goto('http://127.0.0.1:4004/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(), p.press('input[name=clave]','Enter')]);
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ today: today(), sem: semDe(today()), semFija: semDe("2026-12-13"), nuevoSueldoPeriodo: sueNuevo().periodo }));
    console.log(tz.padEnd(32), JSON.stringify(r)); await ctx.close(); }
  await b.close(); })();
