import json
def P(tag): return '"><img src=x onerror=__x("%s")>' % tag
recs=[]
def add(id,d): recs.append({"k":id,"op":"set","col":"mov","id":"xss-"+id,"data":d})
ts="2026-12-10T10:00:00Z"
add("cx",{"t":"cx","fecha":"2026-12-10","qx":"1","esp":"Oftalmología","mod":"of","cirujano":"Dr. Prueba A","proc":P("cx.proc"),"pac":P("cx.pac"),"kit":P("cx.kit"),"items":[[1,1]],"estado":"cerrada","nota":P("cx.nota"),"por":P("cx.por"),"ts":ts})
add("cx2",{"t":"cx","fecha":"2026-12-10","qx":"2","esp":"Oftalmología","mod":"of","cirujano":P("cx.cirujano"),"proc":"Faco","pac":"Paciente Prueba 003","items":[[1,1]],"estado":"entregada","por":"Johana","ts":ts})
add("mcargo",{"t":"mcargo","med":"Dr. Prueba A","tipo":P("mcargo.tipo"),"fecha":"2026-12-10","pac":P("mcargo.pac"),"monto":1000,"nota":P("mcargo.nota"),"por":"Agustina Piccoli","ts":ts})
add("mcobro",{"t":"mcobro","med":"Dr. Prueba A","fecha":"2026-12-10","monto":500,"medio":P("mcobro.medio"),"nota":P("mcobro.nota"),"pac":P("mcobro.pac"),"por":"Agustina Piccoli","ts":ts})
add("mhist",{"t":"mhist","med":"Dr. Prueba A","fecha":"2026-12-10","pac":P("mhist.pac"),"proc":P("mhist.proc"),"esp":"Oftalmología","qx":"1","mod":1,"ext":0,"ins":0,"nota":P("mhist.nota"),"origen":"x","por":"Agustina Piccoli","ts":ts})
add("mficha",{"t":"mficha","med":"Dr. Prueba A","campo":"mat","v":P("mficha.v"),"blob":"","venc":"","por":"x","ts":ts})
add("medraro",{"t":"mcargo","med":P("mcargo.med"),"tipo":"Módulo","fecha":"2026-12-10","pac":"Paciente Prueba 004","monto":10,"nota":"","por":"Agustina Piccoli","ts":ts})
add("egr",{"t":"egr","fecha":"2026-12-10","aquien":P("egr.aquien"),"concepto":P("egr.concepto"),"cat":P("egr.cat"),"medio":"Efectivo","monto":100,"nota":P("egr.nota"),"por":"Agustina Piccoli","ts":ts})
add("ingr",{"t":"ingr","fecha":"2026-12-10","de":P("ingr.de"),"concepto":P("ingr.concepto"),"medio":"Efectivo","monto":100,"por":"Agustina Piccoli","ts":ts})
add("fac",{"t":"fac","prov":P("fac.prov"),"nro":P("fac.nro"),"fecha":"2026-12-10","total":1000,"por":"Agustina Piccoli","ts":ts})
add("pago",{"t":"pago","fac":"xss-fac","prov":P("pago.prov"),"monto":100,"fecha":"2026-12-10","medio":P("pago.medio"),"por":"Agustina Piccoli","ts":ts})
add("ing",{"t":"ing","prov":P("ing.prov"),"remito":P("ing.remito"),"prod":1,"cant":1,"lote":P("ing.lote"),"venc":"2027-01-01","precio":10,"por":"Johana","ts":ts})
add("ped",{"t":"ped","prod":1,"cant":1,"prov":P("ped.prov"),"estado":"pendiente","motivo":P("ped.motivo"),"por":"Johana","ts":ts})
add("aj",{"t":"aj","prod":1,"delta":-1,"tipo":P("aj.tipo"),"motivo":P("aj.motivo"),"por":"Johana","ts":ts})
add("oc",{"t":"oc","nro":P("oc.nro"),"prov":P("oc.prov"),"lines":[[1,1,10]],"paso":"armada","por":"Paula","ts":ts})
add("malias",{"t":"malias","de":P("malias.de"),"a":"Dr. Prueba A","motivo":P("malias.motivo"),"por":"Juan","ts":ts})
add("sueliq",{"t":"sueliq","periodo":"2026-11","persona":P("sueliq.persona"),"neto":1,"sobre":0,"total":1,"det":P("sueliq.det"),"archivo":P("sueliq.archivo"),"por":"Juan","ts":ts})
add("transf",{"t":"transf","de":"Efectivo","a":"Banco","monto":1,"fecha":"2026-12-10","nota":P("transf.nota"),"por":"Agustina Piccoli","ts":ts})
add("cnt",{"t":"cnt","prod":1,"cont":1,"sis":2,"fecha":"2026-12-10","por":P("cnt.por"),"ts":ts})
ops=recs+[{"k":"kit","op":"set","col":"kits","id":"xss-kit","data":{"nombre":P("kits.nombre"),"esp":"Oftalmología","items":[[1,1]],"por":"Paula","ts":ts}}]
json.dump({"ops":ops},open("xss_seed.json","w"))
print(len(ops))
