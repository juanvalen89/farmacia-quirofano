// Prueba: un solo registro mal formado (aceptado por el servidor) rompe la app para todos
const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext(); const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,150))});
  const B='http://localhost:4003';
  await p.goto(B+'/login'); await p.fill('input[name=clave]','prueba'); await Promise.all([p.waitForNavigation(),p.press('input[name=clave]','Enter')]);
  await p.evaluate(()=>localStorage.setItem('fq_user',JSON.stringify('Paula')));
  const st=await p.evaluate(async()=>{const x=await fetch('/api/write',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ops:[{k:'z',op:'set',col:'mov',id:'arq-malo',data:{t:'cx',fecha:'2026-12-12',items:5,estado:'cerrada'}}]})});return x.status+' '+await x.text()});
  console.log('servidor respondió:',st);
  await p.goto(B+'/'); await p.waitForTimeout(20000);
  const txt=(await p.textContent('#main')).slice(0,200).replace(/\s+/g,' ');
  console.log('main:',txt); console.log('errores JS:',errs.slice(0,3));
  await p.screenshot({path:'/home/user/audit/work/arquitectura/registro_malo.png'});
  await b.close();
})();
