// Reconstruye la historia completa de 3 productos leyendo los registros del SERVIDOR (no la pantalla) y revisa, movimiento por
// movimiento, si tiene: producto, cantidad, lote, vencimiento, fecha, tipo, usuario y motivo. Recalcula el stock aparte.
const BASE=process.env.BASE_URL||'http://127.0.0.1:4105';
const IDS=(process.argv[2]||'321,291,12').split(',').map(Number); const S0={321:137,291:43,257:154,12:411}; const N={321:'Propofol',291:'Fentanilo',257:'Adrenalina',12:'Aguja 21 G'};
(async()=>{ const r=await fetch(BASE+'/login',{method:'POST',body:new URLSearchParams({clave:'prueba'}),redirect:'manual'}); const ck=r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 const docs=(await (await fetch(BASE+'/api/docs?since=0',{headers:{Cookie:ck}})).json()).docs.filter(d=>d.col==='mov').map(d=>({id:d.id,...d.data})).sort((a,b)=>a.ts<b.ts?-1:1);
 const map=a=>{const o={};for(const x of a||[])o[x[0]]=(o[x[0]]||0)+x[1];return o};
 const sale=m=>{const u=map(m.items); if(!m.ent)return u; const e=map(m.ent),d=map(m.dev),o={}; for(const id of new Set([...Object.keys(e),...Object.keys(u)])) o[id]=Math.max(m.estado==='cerrada'?(e[id]||0)-(d[id]||0):(e[id]||0),u[id]||0); return o};
 for(const id of IDS){ let st=S0[id]; const out=[]; const falt={lote:0,venc:0,motivo:0,fecha:0,usuario:0,n:0};
  out.push({fecha:'2026-11-26',tipo:'Stock inicial (Excel)',cant:st,saldo:st,lote:'—',venc:'—',usuario:'(código)',motivo:'—'});
  for(const m of docs){ let d=null,tipo='',lote='—',venc='—',motivo='';
   if(m.t==='ing'&&m.prod===id){ d=m.cant; tipo='Ingreso'+(m.oc?' por orden':' manual')+(m.est?' (precio estimado)':''); lote=m.lote||'FALTA'; venc=m.venc||'FALTA'; motivo=(m.prov||'')+' '+(m.remito||'s/remito') }
   else if(m.t==='aj'&&m.prod===id){ d=m.delta; tipo='Ajuste: '+m.tipo; lote='NO SE GUARDA'; venc='NO SE GUARDA'; motivo=m.motivo||'FALTA' }
   else if(m.t==='cx'){ const o=sale(m); if(o[id]){ d=-o[id]; tipo='Cirugía ('+(m.estado||'directa')+')'; lote='NO SE GUARDA'; venc='NO SE GUARDA'; motivo=(m.pac||'sin paciente')+' / '+m.cirujano } else if(map(m.ent)[id]||map(m.items)[id]){ d=0; tipo='Cirugía ('+(m.estado||'directa')+')'; lote='NO SE GUARDA'; venc='NO SE GUARDA'; motivo=(m.pac||'')+' / '+m.cirujano } }
   if(d===null) continue; const an=!!m.anul; if(!an) st=Math.round((st+d)*100)/100;
   falt.n++; if(/FALTA|NO SE/.test(lote))falt.lote++; if(/FALTA|NO SE/.test(venc))falt.venc++; if(!m.por)falt.usuario++; if(!(m.fecha||m.ts))falt.fecha++; if(!motivo||motivo==='FALTA')falt.motivo++;
   out.push({fecha:(m.fecha||m.ts).slice(0,10)+(m.fecha?'':' (UTC)'),tipo:tipo+(an?' — ANULADO: '+m.anul.motivo+' ('+m.anul.por+')':''),cant:an?'('+d+')':d,saldo:st,lote,venc,usuario:m.por||'FALTA',motivo:motivo.slice(0,40)+(m.dev?' | volvió '+JSON.stringify(map(m.dev)[id]||0):'')+(m.corr?' | corregido '+m.corr.length+'x':'')}) }
  console.log('\n=== Historia de '+N[id]+' (id '+id+') — saldo final recalculado: '+st+' ==='); console.table(out); console.log('Movimientos:',falt.n,'| sin lote:',falt.lote,'| sin vencimiento:',falt.venc,'| sin usuario:',falt.usuario,'| sin fecha:',falt.fecha,'| sin motivo/referencia:',falt.motivo); }
})();
