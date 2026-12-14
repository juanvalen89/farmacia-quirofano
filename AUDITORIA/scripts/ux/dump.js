// Lista los controles visibles de una pantalla (para armar los flujos). node dump.js <usuario> <vista> <sub|-> <extra|-> [selector a tocar antes]
const L=require('./lib');
(async()=>{const [u,v,s,x,pre]=process.argv.slice(2); const {browser,page}=await L.open('cel',u);
await L.go(page,v,s==='-'?null:s,x==='-'?'':x); if(pre){ for(const p of pre.split('>>')){ await page.locator(p).first().click(); await page.waitForTimeout(700);} }
console.log((await L.btns(page)).filter(l=>!/go\/(inicio|cx|stock|pedidos|caja|mas)\b/.test(l)).join('\n')); await browser.close();})();
