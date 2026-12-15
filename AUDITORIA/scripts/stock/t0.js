const {chromium,phone,st}=require('./lib');
(async()=>{const b=await chromium.launch();const J=(await phone(b,'Johana')).page;
console.log(JSON.stringify(await st(J,[321,291,257,12,256,10])));
console.log(await J.evaluate(()=>JSON.stringify({n:PL.length,user:S.user,mode:S.mode,prov:provsL(),tabs:[...document.querySelectorAll('[data-a="go"]')].map(x=>x.dataset.v+":"+(x.dataset.s||"")).join(" "),val:PL.reduce((a,p)=>a+Math.max(0,p.s0)*p.p0,0), p0cero:PL.filter(p=>!(p.p0>0)).length, neg:PL.filter(p=>p.s0<0).length, frac:PL.filter(p=>p.s0%1).length})));
await b.close()})();
