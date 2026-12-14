// Funciones que se inyectan en la página: arman registros igual que A.cxsave (app.html:1644-1656)
window.mkCx = function(o){
  const d={fecha:o.fecha,qx:"1",esp:o.esp,cirujano:o.cir,proc:o.proc||"Proc prueba",pac:o.pac,mod:o.mod,hIni:o.hIni||"",hFin:o.hFin||"",anestTipo:o.anest||"",items:o.items.map(([id,q])=>({id,q}))};
  const hdr={fecha:d.fecha,qx:d.qx,esp:d.esp,cirujano:d.cirujano,proc:d.proc,pac:d.pac,mod:d.mod||""};
  const moS=modById(d.mod); if(moS){hdr.modP=modPrecio(d.esp,moS.id); if(d.esp==="Plástica")hdr.ivaPl=ivaPlPct()}
  for(const k of HDR2) hdr[k]=String(d[k]||"").trim();
  const c=calcMod(d.items.map(it=>({id:it.id,q:it.q,pr:C.pr[it.id]})),d.mod);
  return {t:"cx",...hdr,...saltoHdr(d.esp,d.mod,d.items.map(it=>({id:it.id,q:it.q,pr:C.pr[it.id]||0}))),inc:Math.round(c.inc),exc:Math.round(c.exc),fac:Math.round(c.fac),rev:c.cob.filter(id=>prViejo(id,d.fecha)),items:d.items.map(it=>[it.id,it.q,C.pr[it.id],0,0])};
};
