const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:4107';
const OUT = '/tmp/a2ux/shots/';
const VP = { cel: { width: 390, height: 844, isMobile: true, hasTouch: true }, tab: { width: 820, height: 1180, isMobile: true, hasTouch: true }, pc: { width: 1440, height: 900, isMobile: false, hasTouch: false } };
async function open(dev = 'cel', user = 'Juan', opts = {}) {
  const browser = opts.browser || await chromium.launch();
  const v = VP[dev];
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: 1, isMobile: v.isMobile, hasTouch: v.hasTouch, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto(BASE + '/login');
  await page.fill('input[name=clave]', 'prueba');
  await Promise.all([page.waitForNavigation(), page.press('input[name=clave]', 'Enter')]);
  await page.waitForTimeout(1500);
  if (user) await pick(page, user);
  return { browser, ctx, page };
}
async function pick(page, user) {
  await page.evaluate(u => { localStorage.setItem('fq_user', JSON.stringify(u)); }, user);
  await page.reload(); await page.waitForTimeout(2500);
  const b = page.locator(`button[data-a=userpick][data-n="${user}"]`);
  if (await b.count()) { await b.first().click(); await page.waitForTimeout(500); }
}
async function shot(page, name, full = false) { await page.screenshot({ path: OUT + name + '.png', fullPage: full }); }
async function metrics(page) {
  return page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, vw: innerWidth }));
}
module.exports = { open, pick, shot, metrics, BASE, OUT, chromium };
async function audit(page){
  return page.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=="hidden"&&s.display!=="none"&&!e.closest('[hidden]')};
    const inter=[...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],summary')].filter(vis);
    const small=inter.filter(e=>{const r=e.getBoundingClientRect(); if(e.type==='checkbox'||e.type==='radio'){const l=e.closest('label');const lr=l?l.getBoundingClientRect():r;return lr.height<44} return r.height<44});
    const smallTxt=small.slice(0,8).map(e=>(e.innerText||e.value||e.placeholder||e.getAttribute('aria-label')||e.tagName).trim().slice(0,30)+':'+Math.round(e.getBoundingClientRect().height));
    const fields=[...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')].filter(vis);
    const nolabel=fields.filter(e=>!(e.closest('label')||(e.id&&document.querySelector(`label[for="${e.id}"]`))||e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')));
    const tiny=fields.filter(e=>parseFloat(getComputedStyle(e).fontSize)<16);
    const prim=[...document.querySelectorAll('.btn')].filter(vis).filter(e=>!/sec|ter|ghost|danger|sm/.test(e.className)&&getComputedStyle(e).backgroundColor!=='rgb(255, 255, 255)');
    const txt=[...document.querySelectorAll('body *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&vis(e));
    const fs={}; for(const e of txt){const f=Math.round(parseFloat(getComputedStyle(e).fontSize));fs[f]=(fs[f]||0)+1}
    const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1&&vis(e)&&!e.closest('.seg,.tscroll,[style*="overflow"]')}).slice(0,5).map(e=>e.tagName+'.'+e.className+':'+Math.round(e.getBoundingClientRect().right));
    return {h:document.documentElement.scrollHeight, sw:document.documentElement.scrollWidth, vw:innerWidth, nInter:inter.length, small:small.length, smallTxt, fields:fields.length, nolabel:nolabel.length, nolabelTxt:nolabel.slice(0,5).map(e=>e.outerHTML.slice(0,90)), fontLt16:tiny.length, primarios:prim.length, fontSizes:fs, overflow:over, nodes:document.querySelectorAll('*').length};
  });
}
async function go(page,view,sub,extra){
  await page.evaluate(([v,s,x])=>{closeSheet&&closeSheet(); S.view=v;S.sub=s||null; if(x)eval(x); render(); window.scrollTo(0,0)},[view,sub,extra||""]);
  await page.waitForTimeout(700);
}
module.exports.audit=audit; module.exports.go=go;
async function btns(page){ return page.evaluate(()=>[...document.querySelectorAll('button,[data-a],input,select,textarea,summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>`${e.tagName}[${e.dataset.a||e.id||e.name||e.dataset.cx||''}${e.dataset.v?'/'+e.dataset.v:''}${e.dataset.n?'/'+e.dataset.n:''}${e.dataset.id?'/'+e.dataset.id:''}] "${(e.innerText||e.placeholder||e.value||'').trim().replace(/\s+/g,' ').slice(0,40)}" y=${Math.round(e.getBoundingClientRect().top+scrollY)} h=${Math.round(e.getBoundingClientRect().height)}`)) }
module.exports.btns=btns;
