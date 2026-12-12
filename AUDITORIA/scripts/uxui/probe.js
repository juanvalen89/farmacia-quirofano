const L=require('./lib');
(async()=>{const {browser,page}=await L.open('cel',null);
await L.shot(page,'00-probe');
console.log(await page.evaluate(()=>({user:localStorage.getItem('fq_user'),txt:document.body.innerText.slice(0,500), hasS: typeof S, hasAdd: typeof addDoc})));
await browser.close();})();
