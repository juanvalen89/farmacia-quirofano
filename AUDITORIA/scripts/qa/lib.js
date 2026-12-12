// Helpers de QA (agente qa, puerto 4001, base audit_qa). Datos sintéticos solamente.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const BASE = 'http://localhost:4001';
const EV = '/home/user/audit/AUDITORIA/evidencias/qa/';
const LOG = [];
function log(...a) { const s = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); LOG.push(s); console.log(s); }
function sql(q) { return execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d audit_qa -At -F '|' -c ${JSON.stringify(q)}`).toString().trim(); }
let browser;
async function open(user, opts = {}) {
  browser = browser || await chromium.launch();
  const ctx = await browser.newContext({ viewport: opts.vp || { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires', ...(opts.ctx || {}) });
  const page = await ctx.newPage();
  page.on('pageerror', e => log('PAGEERROR', user, e.message));
  page.on('dialog', d => { log('DIALOG', d.type(), d.message()); d.accept(); });
  await page.goto(BASE + '/login');
  await page.fill('input[name=clave]', 'prueba');
  await Promise.all([page.waitForNavigation(), page.click('button')]);
  await page.waitForFunction(() => typeof S!=="undefined" && S.synced, null, { timeout: 15000 }).catch(() => log('no synced'));
  if (user) await pick(page, user);
  return page;
}
async function pick(page, user) {
  await page.evaluate(() => { S.user = ''; render(); });
  await page.click(`button[data-a=userpick][data-n="${user}"]`);
  await page.waitForTimeout(300);
}
async function a(page, act, extra = '', opts = {}) { // click en data-a
  const sel = `[data-a="${act}"]${extra}`;
  const loc = opts.text ? page.locator(sel, { hasText: opts.text }) : page.locator(sel);
  await loc.first().click(opts.click || {});
  await page.waitForTimeout(opts.wait ?? 250);
}
async function txt(page, t, opts = {}) { await page.getByText(t, opts).first().click(); await page.waitForTimeout(250); }
async function toast(page) { return page.evaluate(() => { const e = document.querySelector('#toast'); return e && !e.hidden ? e.textContent : ''; }); }
async function settle(page, ms = 8000) { // espera a que no haya pendientes
  await page.waitForFunction(() => !/Enviando|sin enviar/.test(document.querySelector('#modo')?.textContent || ''), null, { timeout: ms }).catch(() => log('settle timeout'));
  await page.waitForTimeout(400);
}
async function shot(page, name, full = false) { await page.screenshot({ path: EV + name + '.png', fullPage: full }); }
async function go(page, v, s) { await page.evaluate(([v, s]) => { S.view = v; S.sub = s || null; render(); scrollTo(0, 0); }, [v, s]); await page.waitForTimeout(200); }
async function mainText(page) { return page.locator('#main').innerText(); }
async function sheetText(page) { return page.evaluate(() => { const s = document.querySelector('#sheet'); return s && !s.hidden ? s.innerText : ''; }); }
function last(t, n = 3) { return sql(`select id, data::text from docs where col='mov' and data->>'t'='${t}' order by seq desc limit ${n}`); }
async function close() { if (browser) await browser.close(); }
module.exports = { open, pick, a, txt, toast, settle, shot, go, mainText, sheetText, sql, last, log, close, BASE, EV };
async function inspect(page, root = '#main') {
  return page.evaluate(r => { const el = document.querySelector(r); if (!el) return 'no ' + r;
    const out = [];
    el.querySelectorAll('input,select,textarea,button').forEach(x => { if (x.offsetParent === null && x.type !== 'hidden') return;
      const ds = Object.entries(x.dataset).map(([k, v]) => k + '=' + v).join(',');
      out.push(`${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}[${ds}]${x.type && x.tagName !== 'BUTTON' ? ' type=' + x.type : ''}${x.placeholder ? ' ph=' + x.placeholder : ''}${x.value && x.tagName !== 'BUTTON' ? ' val=' + x.value : ''} ${x.tagName === 'BUTTON' ? '"' + x.innerText.replace(/\s+/g, ' ').slice(0, 60) + '"' : ''}`); });
    return out.join('\n'); }, root);
}
module.exports.inspect = inspect;
async function entrega(page, cir, pac, prods) { // prods: [[busqueda,id,q]]
  await go(page, 'cx'); await a(page, 'cxent');
  await page.fill('#cx-cir', cir); await page.fill('#cx-proc', 'Catarata'); await page.fill('#cx-pac', pac);
  for (const [q, id, n] of prods) { await page.fill('#pk-cx', q); await page.waitForTimeout(250); await a(page, 'pick', `[data-id="${id}"]`); if (n) { await page.fill('#cxq-' + id, String(n)); await page.locator('#cxq-' + id).blur(); } }
  await a(page, 'cxsave', ':not([data-rep])'); const t = await toast(page); await settle(page);
  return [t, sql(`select id from docs where data->>'t'='cx' order by seq desc limit 1`)];
}
module.exports.entrega = entrega;
