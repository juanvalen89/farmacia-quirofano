const L=require('./lib');
(async()=>{const {browser,page}=await L.open('cel','Brenda');
await L.go(page,'cx'); await page.click('text=Entregar un canasto'); await page.waitForTimeout(600);
console.log((await L.btns(page)).join('\n'));
await browser.close();})();
