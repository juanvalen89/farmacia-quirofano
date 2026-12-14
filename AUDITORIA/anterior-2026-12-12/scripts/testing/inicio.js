const { chromium } = require('playwright');
const B='http://127.0.0.1:4008';
(async()=>{
  const br=await chromium.launch();
  for (const u of ["Agustina Piccoli","Juan","Directores (solo ver)","Paula","Brenda"]) {
    const ctx=await br.newContext({viewport:{width:420,height:900}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
    await pg.goto(B+'/login'); await pg.fill('input[name=clave]','prueba'); await pg.click('form button'); await pg.waitForLoadState('networkidle');
    await pg.click(`[data-a=userpick][data-n="${u}"]`); await pg.waitForTimeout(1500);
    const t=(await pg.textContent('main')).replace(/\s+/g,' ');
    console.log(u,'| errores:',errs.join(';')||'-','| main:',t.slice(0,90));
    await pg.screenshot({path:`/home/user/audit/work/testing/shots/inicio-${u.split(' ')[0]}.png`});
    await ctx.close();
  }
  await br.close();
})();
