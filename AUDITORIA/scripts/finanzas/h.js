// Harness: abre la app real en el server local (puerto 4004) como un usuario y devuelve page.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:4004';
async function open(user = 'Agustina Piccoli', opts = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ timezoneId: opts.tz || 'America/Argentina/Buenos_Aires' });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto(BASE + '/login');
  await page.fill('input[name=clave]', 'prueba');
  await Promise.all([page.waitForNavigation(), page.press('input[name=clave]', 'Enter')]);
  await page.evaluate(u => { localStorage.setItem('fq_user', JSON.stringify(u)); }, user);
  await page.goto(BASE + '/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.mode === 'db', null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return { browser, ctx, page };
}
async function write(ops, cookie) {
  const r = await fetch(BASE + '/api/write', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ ops }) });
  return [r.status, await r.text()];
}
async function cookie() {
  const r = await fetch(BASE + '/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'clave=prueba', redirect: 'manual' });
  return (r.headers.get('set-cookie') || '').split(';')[0];
}
module.exports = { open, write, cookie, BASE };
