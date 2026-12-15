const L=require('./lib');
(async()=>{const {browser,page}=await L.open('cel','Brenda');
await L.go(page,'pedidos'); 
console.log(await page.evaluate(()=>[...document.querySelectorAll('.btn')].filter(e=>e.offsetParent&&!/sec|ter|ghost|danger|sm/.test(e.className)&&getComputedStyle(e).backgroundColor!=='rgb(255, 255, 255)').map(e=>e.innerText.trim()+' y='+Math.round(e.getBoundingClientRect().top+scrollY))));
console.log(await page.evaluate(()=>[...document.querySelectorAll('h3')].map(e=>e.innerText+' y='+Math.round(e.getBoundingClientRect().top+scrollY))));
await L.go(page,'mas','min'); console.log(await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<44).slice(0,3).map(b=>b.outerHTML.slice(0,160))));
await L.go(page,'mas','venc'); console.log('venc filas',await page.evaluate(()=>document.querySelectorAll('.row').length), 'ver mas', await page.locator('text=Ver más').count());
await browser.close();})();
