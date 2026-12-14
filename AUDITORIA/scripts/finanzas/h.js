// Ayuda común (auditoría 2, finanzas): abre la app REAL del server local de pruebas (puerto 4104) con Chromium.
// Uso: const {open}=require('./h'); const {browser,page}=await open('Agustina Piccoli');
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4104';
async function open(user = 'Agustina Piccoli', opts = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ timezoneId: opts.tz || 'America/Argentina/Buenos_Aires' });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  page.on('dialog', d => d.accept());
  await page.goto(BASE + '/login');
  await page.fill('input[name=clave]', 'prueba');
  await Promise.all([page.waitForNavigation(), page.press('input[name=clave]', 'Enter')]);
  await page.evaluate(u => { localStorage.setItem('fq_user', JSON.stringify(u)); }, user);
  await page.goto(BASE + '/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.mode === 'db', null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return { browser, ctx, page };
}
// App sola, sin servidor (file://): para evaluar funciones puras con un estado sintético (S.mov) y compute().
async function local() {
  const path = require('path');
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ timezoneId: 'America/Argentina/Buenos_Aires' })).newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto('file://' + path.join(__dirname, '..', '..', '..', 'public', 'app.html'));
  await page.waitForFunction(() => typeof compute === 'function' && typeof S !== 'undefined' && S.mode === 'local');
  return { browser, page };
}
async function cookie() {
  const r = await fetch(BASE + '/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'clave=prueba', redirect: 'manual' });
  return (r.headers.getSetCookie().find(x => x.startsWith('fq=')) || '').split(';')[0];
}
async function write(ops, ck) {
  const r = await fetch(BASE + '/api/write', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ck }, body: JSON.stringify({ ops }) });
  return [r.status, await r.text()];
}
const ars = n => (n < 0 ? '-' : '') + '$ ' + Math.abs(n).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
module.exports = { open, local, cookie, write, BASE, ars };
