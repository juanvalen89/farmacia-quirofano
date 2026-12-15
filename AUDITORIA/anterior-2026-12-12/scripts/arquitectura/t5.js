const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage(); await p.goto('http://localhost:4003/login');
 const r=await p.evaluate(()=>{let lo=0,hi=20e6;while(hi-lo>10000){const m=Math.floor((lo+hi)/2);try{localStorage.setItem('x','a'.repeat(m));lo=m}catch(e){hi=m}localStorage.removeItem('x')}return lo});
 console.log('máximo de caracteres en un valor de localStorage (Chromium headless):',r); await b.close()})();
