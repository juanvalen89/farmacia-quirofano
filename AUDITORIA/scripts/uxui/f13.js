const L=require('./lib');
(async()=>{const {browser,page}=await L.open('cel','Agustina Piccoli');
await L.go(page,'caja',null,"cajaS().tab='egr'");
const r=await page.evaluate(()=>{
 const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number); const lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]};
 const cr=(f,b)=>{const L1=lum(rgb(f)),L2=lum(rgb(b));return Math.round(((Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05))*100)/100};
 const bg=e=>{while(e){const c=getComputedStyle(e).backgroundColor;if(c&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c))return c;e=e.parentElement}return 'rgb(255,255,255)'};
 const out={}; const q=(n,sel,prop='color')=>{const e=document.querySelector(sel); if(!e)return; out[n]={fg:getComputedStyle(e)[prop],bg:bg(e.parentElement&&prop!=='color'?e.parentElement:e),cr:cr(getComputedStyle(e)[prop],bg(prop!=='color'?e.parentElement:e)),fs:getComputedStyle(e).fontSize}};
 q('note','.note'); q('pill.warn','.pill.warn'); q('label','label.f'); q('tab inactiva','nav.tabs button:not([aria-current])'); q('seg inactivo','.seg button[aria-pressed=false]'); q('borde campo','input[data-caja]','borderTopColor'); q('modo header','#modo'); q('kpi span','.kpi span');
 const i=document.querySelector('input[data-caja="e.aquien"]'); out.placeholder=getComputedStyle(i,'::placeholder').color;
 return out});
console.log(JSON.stringify(r,null,1)); await browser.close();})();
