import sys,re
pat=re.compile(sys.argv[1]); w=int(sys.argv[2]) if len(sys.argv)>2 else 80
for i,l in enumerate(open('/home/user/farmacia-quirofano/public/app.html',encoding='utf8'),1):
    for m in pat.finditer(l):
        print(f"{i}:{m.start()}: ...{l[max(0,m.start()-w):m.end()+w].rstrip()}...")
