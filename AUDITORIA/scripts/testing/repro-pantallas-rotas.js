// Reproducción mínima: UNA cirugía sin la lista "items" (el servidor la acepta con 200 y sin aviso de validación), cargada por una circulante.
process.env.BASE_URL="http://127.0.0.1:4108"; process.env.DATABASE_URL="postgres://postgres@127.0.0.1:5433/a2_tst_p5";
const h=require("/home/user/farmacia-quirofano/pruebas/lib/h.js"); const {chromium}=require("playwright");
(async()=>{
  const F=new Date().toISOString().slice(0,10); const circ2=await h.usuario("circ2"), jefa=await h.usuario("jefa");
  const id=h.uid("cx");
  const r=await h.write(circ2.cookie,[{id,data:{t:"cx",cirujano:"Dr. Prueba A",pac:"Paciente Prueba 1",fecha:F,estado:"cerrada",por:"x",ts:new Date().toISOString()}}]);
  const av=(await h.db().query("select count(*)::int n from doc_history where col='validacion' and id=$1",[id])).rows[0].n;
  console.log("'Otra circulante' guarda una cirugía cerrada sin 'items' ni 'ent': respuesta", r.status, "| avisos de validación:", av);
  const br=await chromium.launch(); const pg=await (await br.newContext({viewport:{width:420,height:900}})).newPage();
  pg.on("console",m=>{ if(m.type()==="error"&&/^pantalla|^compute/.test(m.text())) console.log("   error:", m.text().split("\n").slice(0,2).join(" ").replace(/http:\/\/127.0.0.1:4108\//g,"app.html").slice(0,200)) });
  await pg.goto(h.BASE+"/login"); await pg.fill("input[name=usuario]",jefa.nombre); await pg.fill("input[name=clave]",jefa.clave); await pg.click("form button"); await pg.waitForURL(h.BASE+"/");
  await pg.waitForFunction(()=>typeof S!=="undefined"&&S.synced);
  const rota=()=>pg.evaluate(()=>[...document.querySelectorAll("h2")].some(h=>/No se pudo mostrar/.test(h.textContent)));
  const tabs=await pg.evaluate(()=>[...document.querySelectorAll("nav [data-a=go]")].map(x=>x.dataset.v));
  for(const t of tabs){ await pg.click(`nav [data-a=go][data-v="${t}"]`); if(await rota()) console.log("ROTA (jefa): pestaña",t);
    if(t!=="mas")continue; const subs=await pg.evaluate(()=>[...document.querySelectorAll("[data-a=go][data-s]")].filter(x=>!x.closest("nav")).map(x=>x.dataset.s));
    for(const s of subs){ await pg.click('nav [data-a=go][data-v="mas"]'); await pg.click(`[data-a=go][data-s="${s}"]`); if(await rota()) console.log("ROTA (jefa): Más ›",s) } }
  console.log("aviso de totales incompletos (errCalc):", await pg.evaluate(()=>!!errCalc));
  await br.close(); await h.closeDb();
})().catch(e=>{console.error(e);process.exit(1)});
