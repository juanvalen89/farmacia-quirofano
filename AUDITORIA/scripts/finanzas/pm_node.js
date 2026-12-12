// Copia literal de pm() y pf() de app.html:1545-1551 para probar casos borde en Node
function pf(v){const n=parseFloat(String(v).replace(",","."));return isFinite(n)?n:NaN}
function pm(v){ let s=String(v==null?"":v).trim().replace(/u\$s|usd|ars/gi,"").replace(/[\s$]/g,""); if(!s)return NaN;
  if(s.includes(",")) s=s.replace(/\./g,"").replace(",",".");
  else if(/^-?\d{1,3}(\.\d{3})+$/.test(s)) s=s.replace(/\./g,"");
  if(!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN; const n=parseFloat(s); return isFinite(n)?n:NaN }
for (const c of ["800,000","50,000","1,500,000","1,234.56","800.000","800.000,00","0.5","1.050","1.05","−500","-500","85.430,5","U$S 1.200,50","1 500"," 850.000"]) console.log(JSON.stringify(c).padEnd(16), "pm=", pm(c), " pf=", pf(c));
