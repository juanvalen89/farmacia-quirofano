import sys,re
src=open('/home/user/farmacia-quirofano/public/app.html',encoding='utf-8').read()
pat=sys.argv[1]; w=int(sys.argv[2]) if len(sys.argv)>2 else 150; lim=int(sys.argv[3]) if len(sys.argv)>3 else 6
for i,m in enumerate(re.finditer(pat,src)):
    if i>=lim: break
    line=src.count('\n',0,m.start())+1
    print(f"--- L{line}: ...{src[max(0,m.start()-w):m.end()+w]}...")
