// Retoma (agente 6): reproduce las pruebas cuya salida estaba guardada pero cuyo script se perdió en el corte
// (escenarios_validez.txt, iva_balance.txt punto 3 y 4, usuarios_direccion.txt parte de API, cuentas_proveedores.txt 1ª línea) y agrega pruebas nuevas.
// Parte 1: en la memoria del navegador (no escribe). Parte 2 (argumento "api"): usuarios personales y /api/dir/write (escribe SOLO claves zz:* en dir_log de la base local).
// Uso: node extras.js > ../../evidencias/rentabilidad/extras_retoma.txt ; node extras.js api >> ../../evidencias/rentabilidad/extras_retoma.txt
const {abrir,cookies,post,B}=require("./lib.js");
const sem=t=>{const l=t.split("\n"); const i=l.findIndex(x=>/^(Sin color|Verde|Amarillo|Rojo)/.test(x)); return l.slice(i,i+5).join(" | ").slice(0,330)};
async function mem(){ const {b,p,go,ev}=await abrir(); await p.waitForFunction(()=>S.mov.length>20,null,{timeout:20000});
  await go(`S.view="mas";S.sub="dir";render()`); await p.waitForFunction(()=>DIR.st==="ok",null,{timeout:15000});
  const real=await ev(`JSON.stringify(DIR.cfg)`); const reset=()=>ev(`DIR.cfg=${real};DIR.mes=null;DIR.tl=null;1`);
  console.log("1) VALORES INVÁLIDOS (en memoria) → lo que muestra el Semáforo de dic-26");
  for(const [k,v] of [["cobr","abc"],["cobr",0],["cobr",900],["g:of:precio",-5],["fijo:circ",{n:"Circulantes",cant:-2,monto:1950000}]]){ await reset(); await ev(`DIR.cfg[${JSON.stringify(k)}]=${JSON.stringify(v)};1`); console.log("  ",k,"=",JSON.stringify(v),"→",sem(await go(`DIR.tab="sem";DIR.mes="2026-12";render()`,300)),"| F =",await ev(`dTotFijos()`)) }
  await reset();
  console.log("\n2) IMPUESTO PAREJO (clave imp). margen por cirugía sin imp:",await ev(`JSON.stringify(DG.map(([g])=>Math.round(dGrupo(g).m)))`));
  const mod1=async()=>{const l=(await go(`DIR.tab="mod";render()`,300)).split("\n"); const i=l.findIndex(x=>/^Plástica · Módulo I /.test(x)); return l.slice(i,i+4).join(" | ")};
  console.log("   precio mínimo sin imp:",await mod1()); await ev(`DIR.cfg.imp=3;1`); console.log("   con imp 3 %: margen",await ev(`JSON.stringify(DG.map(([g])=>Math.round(dGrupo(g).m)))`),"| precio mínimo:",await mod1()); await reset();
  console.log("\n3) BREAK-EVEN, texto de tendencia:",((await go(`DIR.tab="eq";render()`,300)).split("\n").filter(x=>/tendencia|Cuándo se llega|Ya está|no se llega|En unos/.test(x)).join(" | ")).slice(0,400));
  console.log("\n4) INSUMOS sep-26, bases del %:",await ev(`JSON.stringify(dInsumos("2026-09").reduce((a,x)=>({costo:a.costo+x.costo,ins:a.ins+x.ins,mod:a.mod+x.mod}),{costo:0,ins:0,mod:0}))`),"→ (costo−ins)/mod =",await ev(`(t=>((t.costo-t.ins)/t.mod*100).toFixed(2))(dInsumos("2026-09").reduce((a,x)=>({costo:a.costo+x.costo,ins:a.ins+x.ins,mod:a.mod+x.mod}),{costo:0,ins:0,mod:0}))`),"%");
  console.log("\n5) APORTES con datos faltantes: nov-26 faltan",await ev(`dFaltan().length`),"dato(s) → aporte de cada socio:",await ev(`JSON.stringify(dAportes("2026-11").soc.map(x=>[x.n,Math.round(x.ap)]))`),"| ¿la pantalla de Aportes lleva '≈'?",/≈/.test(await go(`DIR.tab="apo";DIR.amo="2026-11";render()`,300)));
  console.log("   Break-even con datos faltantes ¿lleva '≈'?",/≈/.test(await go(`DIR.tab="eq";render()`,300)),"| Costo por hora:",/≈/.test(await go(`DIR.tab="hora";render()`,300)),"| Simulador:",/≈/.test(await go(`DIR.tab="simu";render()`,300)),"| Precio de módulos:",/≈/.test(await go(`DIR.tab="mod";render()`,300)),"| Semáforo:",/≈/.test(await go(`DIR.tab="sem";DIR.mes="2026-12";render()`,300)));
  console.log("\n6) MES PASADO SIN CIRUGÍAS CARGADAS (oct-26): Aportes dice →",((await go(`DIR.tab="apo";DIR.amo="2026-10";render()`,300)).split("\n").filter(x=>/ganancia|pérdida de|no da pérdida|nada para cubrir/i.test(x)).join(" | ")).slice(0,300),"| cirugías reales en la app ese mes:",await ev(`dCx("2026-10").length`));
  console.log("   ago-26 (sin ninguna cirugía en la app):",await ev(`JSON.stringify((r=>({resultado:Math.round(-r.perd),de:r.de}))(dResMes("2026-08")))`));
  console.log("\n7) INFLACIÓN: apariciones en app.html de 'inflaci' =",await ev(`(document.documentElement.innerHTML.match(/inflaci/gi)||[]).length`),"| 'IPC' =",await ev(`(document.documentElement.innerHTML.match(/\\bIPC\\b/g)||[]).length`),"| 'centro de costo' =",await ev(`(document.documentElement.innerHTML.match(/centro de costo/gi)||[]).length`),"| 'moneda constante|pesos constantes' =",await ev(`(document.documentElement.innerHTML.match(/moneda constante|pesos constantes/gi)||[]).length`));
  console.log("\n8) APORTES REALES DE CAJA vs APORTES CALCULADOS: entradas de caja con categoría de aportes por mes:",await ev(`JSON.stringify(S.mov.filter(m=>m.t==="ingr"&&/aporte/i.test((m.cat||"")+(m.det||"")+(m.concepto||""))).map(m=>[(m.fecha||"").slice(0,7),m.monto]))`),"| ¿alguna función de Dirección lee 'ingr' o 'mcobro' o 'egr'?",await ev(`/"ingr"|"mcobro"|"egr"|"pago"|S\.caja|cajaMov/.test([dResMes,dAportes,dProy,dHoraMes,dGrupo,dTotFijos,vDirApo,vDirSem,vDirEq].map(String).join(""))`));
  await b.close() }
async function api(){ const ck=await cookies(); const H=(c,x={})=>({headers:{"Content-Type":"application/json",Cookie:c,...x}});
  console.log("\n9) /api/dir/write SIN VALIDAR (claves zz:* que el tablero no usa)");
  for(const v of ["texto libre",{a:{b:[1,2,3]}},-1e15,null]) console.log("   valor",JSON.stringify(v),"→",JSON.stringify(await post(ck,"/api/dir/write",{items:[{k:"zz:basura",v}]})));
  console.log("\n10) USUARIOS PERSONALES Y EL TABLERO (la clave común sigue encendida; solo se prueba qué rol puede leer y escribir dir_log si conoce la clave de Dirección)");
  for(const [n,rol] of [["Director Prueba Dos","dir"],["Socio Prueba Ver","dirv"],["Admin Prueba","adm"],["Circulante Prueba","circ"]]){
    await post(ck,"/api/dir/usuario",{accion:"crear",nombre:n,rol}); const c=JSON.parse((await post(ck,"/api/dir/usuario",{accion:"clave",nombre:n})).t).clave;
    const r=await fetch(B+"/login",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","X-Forwarded-For":"10.9."+Math.floor(Math.random()*250)+".9"},body:new URLSearchParams({usuario:n,clave:c}),redirect:"manual"});
    const fqu=(r.headers.getSetCookie().find(x=>x.startsWith("fqu="))||"").split(";")[0];
    const a=await fetch(B+"/api/dir",H(fqu)); const d=await fetch(B+"/api/dir/login",{method:"POST",...H(fqu),body:JSON.stringify({clave:"dir"})}); const fqd=(d.headers.getSetCookie().find(x=>x.startsWith("fqd="))||"").split(";")[0];
    const g=await fetch(B+"/api/dir",H(fqu+"; "+fqd)); const gj=await g.json(); const w=await post(fqu+"; "+fqd,"/api/dir/write",{items:[{k:"zz:rol:"+rol,v:1}]});
    console.log("  ",n,"/",rol,"| login app:",r.status,fqu?"con sesión":"SIN sesión","| /api/dir sin clave de Dirección:",(await a.text()).slice(0,40),"| login Dirección:",d.status,"| lee dir_log:",gj.ok,"renglones:",(gj.log||[]).length,"| escribe dir_log:",w.s,w.t) } }
(process.argv[2]==="api"?api():mem()).catch(e=>{console.error(e);process.exit(1)});
