// Helpers de QA, segunda auditoría (agente qa, puerto 4101, base a2_qa). Solo datos sintéticos y solo 127.0.0.1.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const PORT = process.env.QA_PORT || '4101', DB = process.env.QA_DB || 'a2_qa';
const BASE = process.env.QA_BASE || 'http://127.0.0.1:' + PORT;   // QA_BASE=http://localhost:4101 para probar el service worker (solo se registra en https o localhost)
const EV = '/home/user/farmacia-quirofano/AUDITORIA/evidencias/qa/';
function log(...a) { console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); }
function sql(q, db = DB) { try { return sqlRaw(q, db) } catch (e) { return 'SQLERR ' + String(e.stderr || e.message).split('\n')[0] } }
function sqlRaw(q, db = DB) { return execSync(`psql -h 127.0.0.1 -p 5433 -U postgres -d ${db} -At -F '|' -c ${JSON.stringify(q)}`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); }
let browser;
// user: nombre de la lista (clave común) o {usuario, clave} (usuario personal)
async function open(user, opts = {}) {
  browser = browser || await chromium.launch();
  const ctx = await browser.newContext({ viewport: opts.vp || { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires', ...(opts.ctx || {}) });
  const page = await ctx.newPage();
  const tag = typeof user === 'string' ? user : (user && user.usuario) || '';
  page.on('pageerror', e => log('PAGEERROR', tag, e.message.slice(0, 300)));
  page.on('dialog', d => { log('DIALOG', d.type(), d.message().slice(0, 200)); d.accept(); });
  await page.goto(BASE + '/login');
  if (user && typeof user === 'object') {
    await page.evaluate(() => { const l = [...document.querySelectorAll('a,button')].find(x => /usuario/i.test(x.textContent) && x.offsetParent); if (l && !document.querySelector('input[name=usuario]')?.offsetParent) l.click(); });
    await page.fill('input[name=usuario]', user.usuario); await page.fill('input[name=clave]', user.clave);
  } else await page.fill('input[name=clave]', opts.clave || 'prueba');
  await Promise.all([page.waitForNavigation(), page.locator('button[type=submit],form button').first().click()]);
  await page.waitForFunction(() => typeof S !== 'undefined' && S.synced, null, { timeout: 15000 }).catch(() => log('no synced', page.url()));
  if (user && typeof user === 'string') await pick(page, user);
  return page;
}
async function pick(page, user) {
  await page.evaluate(() => { S.user = ''; render(); });
  await page.click(`button[data-a=userpick][data-n="${user}"]`);
  await page.waitForTimeout(300);
}
async function a(page, act, extra = '', opts = {}) {
  const sel = `[data-a="${act}"]${extra}`;
  const loc = opts.text ? page.locator(sel, { hasText: opts.text }) : page.locator(sel);
  if (await loc.first().isDisabled().catch(() => false)) { log('   [botón ' + act + ' deshabilitado]'); return 'DISABLED'; }
  await loc.first().click({ timeout: 5000, ...(opts.click || {}) });
  await page.waitForTimeout(opts.wait ?? 250);
}
async function toast(page) { return page.evaluate(() => { const e = document.querySelector('#toast'); return e && !e.hidden ? e.textContent : ''; }); }
async function settle(page, ms = 8000) {
  await page.waitForFunction(() => !/Enviando|sin enviar/.test(document.querySelector('#modo')?.textContent || ''), null, { timeout: ms }).catch(() => log('settle timeout'));
  await page.waitForTimeout(500);
}
async function shot(page, name, full = false) { await page.screenshot({ path: EV + name + '.png', fullPage: full }); }
async function go(page, v, s) { await page.evaluate(([v, s]) => { closeSheet(); S.view = v; S.sub = s || null; render(); scrollTo(0, 0); }, [v, s]); await page.waitForTimeout(200); }
async function mainText(page) { return page.locator('#main').innerText(); }
async function sheetText(page) { return page.evaluate(() => { const s = document.querySelector('#sheet'); return s && !s.hidden ? s.innerText : ''; }); }
function last(t, n = 1) { return sql(`select id, data::text from docs where col='mov' and data->>'t'='${t}' order by seq desc limit ${n}`); }
function count(t) { return +sql(`select count(*) from docs where col='mov' and data->>'t'='${t}'`); }
async function close() { if (browser) await browser.close(); browser = null; }
async function inspect(page, root = '#main') {
  return page.evaluate(r => { const el = document.querySelector(r); if (!el) return 'no ' + r;
    const out = [];
    el.querySelectorAll('input,select,textarea,button').forEach(x => { if (x.offsetParent === null && x.type !== 'hidden') return;
      const ds = Object.entries(x.dataset).map(([k, v]) => k + '=' + v).join(',');
      out.push(`${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}[${ds}]${x.type && x.tagName !== 'BUTTON' ? ' type=' + x.type : ''}${x.placeholder ? ' ph=' + x.placeholder : ''}${x.value && x.tagName !== 'BUTTON' ? ' val=' + String(x.value).slice(0,30) : ''} ${x.tagName === 'BUTTON' ? '"' + x.innerText.replace(/\s+/g, ' ').slice(0, 60) + '"' : ''}`); });
    return out.join('\n'); }, root);
}
// escribe en un campo y dispara input/change como una persona
async function fill(page, sel, v) { await page.fill(sel, String(v)); await page.locator(sel).first().dispatchEvent('change'); await page.waitForTimeout(80); }
async function entrega(page, cir, pac, prods, extra = {}) {
  await go(page, 'cx'); await a(page, 'cxent');
  if (extra.fecha) await fill(page, '#cx-fecha', extra.fecha);
  await fill(page, '#cx-cir', cir); await fill(page, '#cx-proc', extra.proc || 'Catarata'); await fill(page, '#cx-pac', pac);
  for (const [q, id, n] of prods) { await page.fill('#pk-cx', q); await page.waitForTimeout(250); await a(page, 'pick', `[data-id="${id}"]`); if (n) { await page.fill('#cxq-' + id, String(n)); await page.locator('#cxq-' + id).blur(); } }
  await a(page, 'cxsave', ':not([data-rep])'); let t = await toast(page);
  if (/se parece a/.test(t)) { await a(page, 'cxsave', ':not([data-rep])'); t = 'CONFIRMÓ PARECIDO | ' + await toast(page); }
  await settle(page);
  return [t, sql(`select id from docs where data->>'t'='cx' order by seq desc limit 1`)];
}
// API directa (para sembrar/verificar): cookie de clave común
async function api(path, { method = 'GET', body, cookie = '' } = {}) {
  const r = await fetch(BASE + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Cookie: cookie }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const t = await r.text(); let j = t; try { j = JSON.parse(t); } catch { } return { status: r.status, data: j, sc: r.headers.getSetCookie() };
}
async function loginApi(form) { const r = await fetch(BASE + '/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form), redirect: 'manual' }); return r.headers.getSetCookie().map(c => c.split(';')[0]).join('; '); }
module.exports = { open, pick, a, toast, settle, shot, go, mainText, sheetText, sql, last, count, log, close, inspect, fill, entrega, api, loginApi, BASE, EV, DB, PORT };
