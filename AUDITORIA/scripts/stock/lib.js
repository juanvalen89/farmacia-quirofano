// Ayudas de la auditoría 2 de stock. App local (puerto 4105 por defecto), datos sintéticos. Nunca producción.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4105';

// Celular con la clave común y un usuario elegido en pantalla (Johana, Brenda, Paula, Agustina Piccoli, Juan, Otra circulante)
async function phone(browser, user, base) {
  base = base || BASE;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: base });
  await ctx.request.post(base + '/login', { form: { clave: 'prueba' }, maxRedirects: 0 });
  await ctx.addInitScript(u => { try { localStorage.setItem('fq_user', JSON.stringify(u)); } catch (e) {} }, user);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('[pageerror]', user, e.message));
  await page.goto(base + '/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.synced === true, null, { timeout: 20000 });
  return { ctx, page };
}
// Celular con usuario y clave propios (cookie fqu)
async function phoneU(browser, nombre, clave, base) {
  base = base || BASE;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: base });
  await ctx.request.post(base + '/login', { form: { usuario: nombre, clave }, maxRedirects: 0 });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('[pageerror]', nombre, e.message));
  await page.goto(base + '/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.synced === true, null, { timeout: 20000 });
  return { ctx, page };
}
async function settle(page) {
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('fqs_pend') || '[]')).length === 0, null, { timeout: 20000 });
  await page.waitForTimeout(350);
  await page.evaluate(() => { compute(); });
}
// fuerza una lectura del servidor (el sondeo normal es cada 5 s)
async function sync(page) { await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); }); await page.waitForTimeout(900); await page.evaluate(() => compute()); }
async function st(page, ids) {
  return page.evaluate(ids => { compute(); const o = {}; for (const id of ids) o[id] = { st: Math.round(C.st[id] * 10000) / 10000, pr: Math.round(C.pr[id] * 100) / 100 }; return o; }, ids);
}
const toastTxt = page => page.evaluate(() => { const e = document.querySelector('#toast'); return e && !e.hidden ? e.textContent : ''; });
const rech = page => page.evaluate(() => JSON.parse(localStorage.getItem('fqs_rech') || '[]').map(r => ({ status: r.status, t: r.data && r.data.t, op: r.op, keys: Object.keys(r.data || {}) })));
module.exports = { chromium, BASE, phone, phoneU, settle, sync, st, toastTxt, rech };
