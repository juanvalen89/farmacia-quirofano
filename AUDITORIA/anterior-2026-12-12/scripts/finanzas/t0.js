const { open } = require('./h');
(async () => { const { browser, page } = await open();
  console.log(await page.evaluate(() => ({ mode: S.mode, user: S.user, mov: S.mov.length, db: !!db })));
  await browser.close(); })();
