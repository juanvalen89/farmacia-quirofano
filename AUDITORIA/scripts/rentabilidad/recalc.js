// Recalculo INDEPENDIENTE (fórmulas escritas a mano a partir de la definición, no copiadas del código) con los datos sintéticos cargados.
const r=x=>Math.round(x);
const F=2*1e6+5e5+3e5+4e5+2*2.5e5+1e5+2e5, Fdeu=F+6e5, cob=0.9, ester=10000;
const ivaOut=1/1.21;
const G={
 of:{ing:718000*cob, mat:134491, h:1},
 pl:{ing:(598000+978000)/2*ivaOut*cob, mat:(108841+195805)/2, h:(1+2)/2},
 dev:{ing:(598000+978000)/2*ivaOut*cob, mat:(108841+195805)/2-28500+21950, h:(1+2)/2}};
for(const g in G){G[g].v=G[g].mat+ester; G[g].m=G[g].ing-G[g].v}
const meses=[...Array(12).keys()].map(i=>({of:30+i,dev:20,pl:10}));
const avg={of:meses.reduce((a,x)=>a+x.of,0)/12,dev:20,pl:10}, N=avg.of+avg.dev+avg.pl;
const contrib=q=>Object.keys(G).reduce((a,g)=>a+q[g]*G[g].m,0);
const mProm=contrib(avg)/N, res=contrib(avg)-F, Neq=F/mProm;
console.log("F",F,"margen of/dev/pl",r(G.of.m),r(G.dev.m),r(G.pl.m),"N",N,"mProm",r(mProm),"res",r(res),"Neq",Neq.toFixed(2),"->",Math.ceil(Neq),"NeqConDeu",Math.ceil(Fdeu/mProm));
const hMes=Object.keys(G).reduce((a,g)=>a+avg[g]*G[g].h,0); console.log("horas/mes",hMes,"F/h",r(F/hMes));
// tendencia: pendiente de y=60+i
console.log("pendiente",1);
// semáforo dic-26: estacionalidad dic of .86 dev .55 pl .85 (pl sin agenda -> est)
const qd={of:avg.of*0.86,dev:avg.dev*0.55,pl:avg.pl*0.85}, cd=contrib(qd);
console.log("SEM dic q",qd,"N",(qd.of+qd.dev+qd.pl).toFixed(2),"contrib",r(cd),"res",r(cd-F),"cobertura %",(cd/F*100).toFixed(1));
// costo por hora nov-26
const qn=meses[11], hn=qn.of*1+qn.dev*1.5+qn.pl*1.5, vn=Object.keys(G).reduce((a,g)=>a+qn[g]*G[g].v,0), ingn=Object.keys(G).reduce((a,g)=>a+qn[g]*G[g].ing,0), cap=5*(21-7)*20;
console.log("HORA nov h",hn,"fijo/h",r(F/hn),"total/h",r((F+vn)/hn),"ing/h",r(ingn/hn),"uso%",(hn/cap*100).toFixed(1));
console.log("APORTES nov resultado",r(contrib(qn)-F),"(ganancia), no socio Dr. Prueba C: real 1 cx nov ->",1e5);
console.log("APORTES dic: Dr. Prueba C tiene 1 cirugía en dic -> aporte esperado 100000");
// precio mínimo
const vol=Math.round(N), den=vol*Object.keys(G).reduce((a,g)=>a+avg[g]/N*G[g].h,0), fx=g=>F*G[g].h/den;
console.log("PMIN of",r((144491+fx("of"))/cob),"pl I",r((108841+ester+fx("pl")*1/1.5)/cob*1.21),"pl II",r((195805+ester+fx("pl")*2/1.5)/cob*1.21));
// insumos (todo el período) con precios cargados en cada cx
const costo={cxa1:21950+6200+2*2479.33,cxa2:0.2*313040+2479.33+8*320,cxa3:21950,cxa4:313040,cxa5:100*6200};
const T=Object.values(costo).reduce((a,b)=>a+b,0), ins=6248+78886+394430, mods=598000+978000+350000+598000+598000+598000;
console.log("INS todo costo",r(T),"cobrado aparte",ins,"absorbe",r(T-ins),"% de modulos",((T-ins)/mods*100).toFixed(1),"neg: cxa5 620000>598000 =>1");
console.log("INS despues de subir guantes a 12400: costo",r(T+6200+100*6200),"(Reportes deberia seguir en",r(T),"porque usa precio guardado)");
console.log("LIQ dic Dr. Prueba C",978000+350000+78886,"REPORTES (sin tiempo excedido)",978000+78886);
console.log("CAJA dic entradas",500000,"salidas",1500000+800000,"diferencia",500000-2300000);
