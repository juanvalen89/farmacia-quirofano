import json,re
d=json.load(open('hallazgos.json'))
G={
'C-01 Acceso sin identidad ni permisos en el servidor':'SEG-01 ARQ-02 TST-02 FUN-06 SEG-14 SEG-06 UX-01 TST-11 SEG-09 DAT-16 ARQ-16',
'C-02 Archivos SVG que ejecutan código':'SEG-02 TST-04 SEG-17 SEG-10',
'C-03 Copia local llena: la app abre casi vacía y pisa datos':'DAT-01 ARQ-01 RND-01 RND-02 RND-10 INT-14',
'C-04 Backups y restauración':'DAT-02 DAT-07 DAT-08 SEG-12 RND-12 RND-08',
'C-05 Dirección: resultado modelado que decide aportes':'BI-01 BI-03 BI-05 BI-10 BI-11 BI-12 BI-16 FIN-22 BI-13',
'C-06 Sincronización: registros que un celular nunca recibe':'INT-01 DAT-03',
'C-07 Cola sin conexión que descarta o traba registros':'DAT-04 TST-06 INT-04 FIN-02 TST-05 DAT-09 TST-09 TST-10',
'C-08 El servidor acepta datos inválidos; uno malo traba la app':'DAT-05 INT-05 ARQ-03 FUN-01 TST-12 UX-02 DAT-15 FUN-17 ARQ-11',
'C-09 Escrituras concurrentes que se pisan; "nada se borra" no protegido':'DAT-06 INT-09 ARQ-12 STK-01 STK-02 FUN-02 TST-07 DAT-10 STK-10 DAT-18',
'C-10 Sesiones y login':'SEG-04 SEG-05 TST-03 TST-14 SEG-15 SEG-16 SEG-18',
'C-11 Mails a cualquier destino desde la cuenta de la clínica':'SEG-03 INT-10',
'C-12 Datos sensibles en los celulares y Ley 25.326':'SEG-07 SEG-13 INT-11 SEG-11',
'C-13 Facturas y pagos a proveedores':'FIN-03 FIN-04 FUN-03 FUN-05 FUN-08 INT-06 DAT-14 FIN-14',
'C-14 Plata registrada dos veces o descartada':'FIN-01 INT-02 INT-03 FIN-20 FIN-12 FIN-21',
'C-15 Médicos y proveedores identificados por nombre escrito':'FIN-05 FUN-21 DAT-11 BI-04 BI-15 INT-07 FUN-22 FIN-23',
'C-16 Caja: arqueos, pases, cheques y dólares':'FUN-04 FIN-07 FIN-08 FIN-09 FIN-10 BI-17',
'C-17 Cantidades y montos mal leídos o sin control':'STK-03 FUN-07 FUN-10 FUN-11 FUN-15 STK-07 STK-08 STK-11 FUN-12 FIN-16 TST-13 FUN-14',
'C-18 Lotes, vencimientos, trazabilidad ANMAT y libro de psicotrópicos':'STK-04 STK-06 STK-12 FUN-13 STK-09',
'C-19 Costo de los insumos (base del costo + 26 %)':'STK-05 FUN-09 FIN-13 BI-06 STK-15 STK-16',
'C-20 Precios de módulos y reglas de cobro desalineadas':'BI-02 FIN-06 FIN-15 FIN-19 BI-07 BI-08 BI-09 BI-14',
'C-21 Períodos que no se cierran':'ARQ-06 FIN-11',
'C-22 Lentitud creciente y descarga completa':'RND-03 RND-06 ARQ-04 ARQ-14 ARQ-15 RND-13 RND-09',
'C-23 Caídas del servidor':'RND-04 RND-05 RND-11 SEG-15',
'C-24 Disco de 1 GB y archivos dentro de la base':'RND-07 SEG-08 DAT-13',
'C-25 Sin pruebas automáticas; código difícil de mantener':'TST-01 TST-16 ARQ-07 ARQ-08 ARQ-18 ARQ-19 ARQ-05 DAT-17',
'C-26 Facturación electrónica, Xubio y QR de ARCA':'INT-08 INT-12 INT-13 ARQ-13',
'C-27 Números de orden de compra calculados en el celular':'ARQ-09 DAT-12 FUN-16 TST-08',
'C-28 Fechas, husos horarios y medianoche':'ARQ-17 FIN-17 STK-13 FIN-18 TST-15',
'C-29 Catálogo y datos maestros fijos en el código':'FUN-20 STK-14 ARQ-10 INT-15',
'C-30 Experiencia de uso de los módulos nuevos':'UX-03 UX-04 UX-05 UX-06 UX-07 UX-08 UX-09 UX-10 UX-11 UX-12 UX-13 UX-14 FUN-18 FUN-19',
}
idx={}
for g,ids in G.items():
  for i in ids.split(): idx.setdefault(i,[]).append(g.split()[0])
byid={x['id']:x for x in d}
miss=[i for i in byid if i not in idx]; print('sin grupo',miss)
bad=[i for i in idx if i not in byid]; print('inexistentes',bad)
def sev(x): m=re.match(r'P\d',x['Gravedad']); return m.group(0) if m else '?'
def prob(x):
  p=x['Probabilidad'].lower()
  return 'Alta' if p.startswith('alta') else 'Media' if p.startswith('media') else 'Baja' if p.startswith('baja') else x['Probabilidad'][:10]
def tipo(x):
  t=x['Tipo'].lower()
  for k,v in [('vulnerab','Vulnerabilidad confirmada'),('error','Error comprobado'),('riesgo','Riesgo potencial'),('pendiente','Funcionalidad pendiente'),('recomend','Recomendación de mejora')]:
    if k in t: return v
  return x['Tipo'][:25]
json.dump({'G':G,'idx':idx},open('grupos.json','w'),ensure_ascii=False)
rows=[]
for x in d:
  rows.append(f"| {x['id']} | {x['titulo'].replace('|','/')} | {x['archivo'].replace('.md','')} | {tipo(x)} | {sev(x)} | {prob(x)} | {', '.join(idx.get(x['id'],['—']))} |")
order={'P0':0,'P1':1,'P2':2,'P3':3}
rows_sorted=sorted(zip(d,rows),key=lambda z:(order.get(sev(z[0]),9),z[0]['id']))
open('tabla_completa.md','w').write("| ID | Hallazgo | Informe | Tipo | Gravedad | Probabilidad | Grupo |\n|---|---|---|---|---|---|---|\n"+"\n".join(r for _,r in rows_sorted)+"\n")
# grupo stats
for g,ids in G.items():
  L=[byid[i] for i in ids.split()]
  s=min((sev(x) for x in L),key=lambda v:order.get(v,9))
  print(g.split()[0],s,len(L),sorted(set(prob(x) for x in L)))
from collections import Counter
print(Counter(tipo(x) for x in d))
print(Counter(sev(x) for x in d))
