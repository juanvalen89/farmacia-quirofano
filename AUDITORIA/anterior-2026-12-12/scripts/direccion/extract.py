import re,glob,json,sys
out=[]
for f in sorted(glob.glob('/home/user/audit/AUDITORIA/AUDITORIA_*.md')):
    txt=open(f).read()
    parts=re.split(r'\n### ',txt)
    for p in parts[1:]:
        m=re.match(r'([A-Z]+-\d+)\s*[—-]\s*(.*)',p)
        if not m: continue
        d={'id':m.group(1),'titulo':m.group(2).strip(),'archivo':f.split('/')[-1]}
        for campo in ['Gravedad','Probabilidad','Tipo','Módulo','Complejidad']:
            mm=re.search(r'\|\s*\**'+campo+r'\**\s*\|\s*(.*?)\s*\|\n',p)
            d[campo]=mm.group(1) if mm else ''
        out.append(d)
json.dump(out,open('/home/user/audit/work/hallazgos.json','w'),ensure_ascii=False,indent=0)
print(len(out))
from collections import Counter
print(Counter(re.match(r'P\d',x['Gravedad']).group(0) if re.match(r'P\d',x['Gravedad']) else '?'+x['Gravedad'][:15] for x in out))
for x in out:
  if not re.match(r'P\d',x['Gravedad']) or not x['Probabilidad']: print(x['id'],x['Gravedad'][:30],x['Probabilidad'][:20])
