const { chromium } = require('playwright');
(async()=>{ const br=await chromium.launch(); const ctx=await br.newContext(); const pg=await ctx.newPage();
 await pg.goto('http://127.0.0.1:4008/login'); await pg.fill('input[name=clave]','prueba'); await pg.click('form button'); await pg.waitForFunction(()=>typeof S!=='undefined'&&S.synced);
 console.log(await pg.evaluate(()=>{ const out=[]; for(const med of ctaMeds()){ for(const x of ctaLineas(med)){ if(!/^\d{4}-\d\d-\d\d$/.test(x.f||'')) out.push(med+' '+JSON.stringify(x).slice(0,200)) } } return out.join('\n') }));
 await br.close(); })();
