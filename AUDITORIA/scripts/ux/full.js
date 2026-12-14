// Captura de página completa de una vista: node full.js <dev> <usuario> <vista> [sub] [extra] [nombre]. Parte la imagen en tramos de 1600 px para poder leerla.
const L=require('./lib');
(async()=>{const [dev,u,v,s,x,name]=process.argv.slice(2); const {browser,page}=await L.open(dev,u);
await L.go(page,v,s==='-'?null:s,x==='-'?'':x); await page.waitForTimeout(600);
const h=await page.evaluate(()=>document.documentElement.scrollHeight); const vp=page.viewportSize(); const n=name||`${dev}-${v}-${s}`;
await page.setViewportSize({width:vp.width,height:Math.min(h,9000)}); await page.waitForTimeout(400);
for(let y=0,i=0;y<Math.min(h,9000);y+=1500,i++){ await page.screenshot({path:`${L.OUT}${n}-p${i}.png`,clip:{x:0,y,width:vp.width,height:Math.min(1500,Math.min(h,9000)-y)}}); }
console.log(n,'alto',h); await browser.close();})();
