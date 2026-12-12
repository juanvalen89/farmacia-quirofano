// Helpers para manejar la app local (puerto 4005, base audit_stock) con Playwright. Datos sintéticos.
const { chromium } = require('playwright');
const BASE = 'http://localhost:4005';

async function phone(browser, user) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const r = await ctx.request.post(BASE + '/login', { form: { clave: 'prueba' }, maxRedirects: 0 });
  await ctx.addInitScript(u => { try { localStorage.setItem('fq_user', JSON.stringify(u)); } catch (e) {} }, user);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('[pageerror]', user, e.message));
  await page.goto(BASE + '/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.synced === true, null, { timeout: 20000 });
  return { ctx, page };
}
// espera a que la cola offline del celular quede vacía y vuelva a leer
async function settle(page) {
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('fqs_pend') || '[]')).length === 0, null, { timeout: 20000 });
  await page.waitForTimeout(300);
  await page.evaluate(() => { compute(); });
}
async function st(page, ids) {
  return page.evaluate(ids => { compute(); const o = {}; for (const id of ids) o[id] = { st: C.st[id], pr: Math.round(C.pr[id] * 100) / 100 }; return o; }, ids);
}
module.exports = { chromium, BASE, phone, settle, st };
