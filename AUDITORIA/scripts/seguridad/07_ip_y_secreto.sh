#!/bin/bash
# SEC2: de dónde sale la IP del freno (sin proxy / TRUST_PROXY / RENDER), cookie Secure, secreto por defecto, y
# qué pasa si se apaga la clave común sin que Dirección tenga usuario propio con clave. Bases a2_sec_ip y a2_sec_lock.
cd "$(dirname "$0")"; B=http://127.0.0.1:4102
intentos() { for i in $(seq 1 12); do curl -s -o /dev/null -w "%{http_code} " "$@" -X POST $B/login -d clave=mala$i; done; echo; }
echo "== A) SIN proxy (ni RENDER ni TRUST_PROXY): X-Forwarded-For se ignora"
./srv.sh a2_sec_ip TRUST_PROXY= >/dev/null
echo -n "12 intentos rotando XFF: "; for i in $(seq 1 12); do curl -s -o /dev/null -w "%{http_code} " -H "X-Forwarded-For: 10.9.9.$i" -X POST $B/login -d clave=mala; done; echo
grep "freno de intentos" /tmp/audit2/srv-4102.log
echo "== B) TRUST_PROXY=1 y el pedido llega DIRECTO (sin proxy real delante): el último XFF lo escribe el atacante"
./srv.sh a2_sec_ip >/dev/null
echo -n "12 intentos rotando XFF: "; for i in $(seq 1 12); do curl -s -o /dev/null -w "%{http_code} " -H "X-Forwarded-For: 10.9.9.$i" -X POST $B/login -d clave=mala; done; echo
echo -n "simulando el proxy (agrega la IP real al final; el atacante cambia el primero): "; for i in $(seq 1 12); do curl -s -o /dev/null -w "%{http_code} " -H "X-Forwarded-For: 10.9.9.$i, 200.1.1.1" -X POST $B/login -d clave=mala; done; echo
echo "== C) RENDER=1: cabecera cf-connecting-ip (si el pedido llegara sin pasar por Cloudflare, se puede inventar)"
./srv.sh a2_sec_ip TRUST_PROXY= RENDER=1 >/dev/null
echo -n "12 intentos rotando cf-connecting-ip, mismo XFF final: "; for i in $(seq 1 12); do curl -s -o /dev/null -w "%{http_code} " -H "CF-Connecting-IP: 10.8.8.$i" -H "X-Forwarded-For: 200.1.1.1" -X POST $B/login -d clave=mala; done; echo
echo -n "bloquear a la clínica: 10 fallos con cf-connecting-ip=IP de la clínica; después la clave correcta desde esa IP -> "; for i in $(seq 1 10); do curl -s -o /dev/null -H "CF-Connecting-IP: 190.2.2.2" -X POST $B/login -d clave=x; done; curl -s -o /dev/null -w "%{http_code}\n" -H "CF-Connecting-IP: 190.2.2.2" -X POST $B/login -d clave=prueba
echo "cookies con RENDER=1:"; curl -s -D - -o /dev/null -H "CF-Connecting-IP: 10.7.7.7" -X POST $B/login -d clave=prueba | grep -i "set-cookie" | sed 's/fq=[^;]*/fq=<...>/'
curl -s -D - -o /dev/null -b "$(curl -s -D - -o /dev/null -H 'CF-Connecting-IP: 10.7.7.8' -X POST $B/login -d clave=prueba | grep -i set-cookie | sed 's/.*\(fq=[^;]*\).*/\1/')" $B/ | grep -i "strict-transport"
grep "freno de intentos" /tmp/audit2/srv-4102.log
echo "== D) Sin SESSION_SECRET: quien conoce la clave común fabrica una cookie con vencimiento en el año 2100"
./srv.sh a2_sec_ip SESSION_SECRET= >/dev/null
EXP=4102444800000; SIG=$(node -e "const c=require('crypto');const sha=v=>c.createHash('sha256').update(v).digest('hex');const s=sha('fq:prueba');console.log(c.createHmac('sha256',s).update('fq:'+sha('prueba')+':$EXP').digest('hex'))")
echo "cookie fabricada (vence 2100) -> $(curl -s -o /dev/null -w '%{http_code}' -b "fq=$EXP.$SIG" "$B/api/docs?since=0")"
echo "== E) Cambiar APP_PASSWORD corta las cookies comunes ya emitidas"
./srv.sh a2_sec_ip >/dev/null; CK=$(curl -s -D - -o /dev/null -X POST $B/login -d clave=prueba | grep -i set-cookie | sed 's/.*\(fq=[^;]*\).*/\1/')
KEEP=1 ./srv.sh a2_sec_ip APP_PASSWORD=nueva >/dev/null; echo "cookie vieja tras cambiar la clave -> $(curl -s -o /dev/null -w '%{http_code}' -b "$CK" "$B/api/docs?since=0")"
echo "== F) Apagar la clave común cuando NADIE de Dirección tiene usuario con clave"
./srv.sh a2_sec_lock >/dev/null
CK=$(curl -s -D - -o /dev/null -X POST $B/login -d clave=prueba | grep -i set-cookie | sed 's/.*\(fq=[^;]*\).*/\1/')
CD=$(curl -s -D - -o /dev/null -b "$CK" -H 'Content-Type: application/json' -X POST $B/api/dir/login -d '{"clave":"dir"}' | grep -i set-cookie | sed 's/.*\(fqd=[^;]*\).*/\1/')
echo "usuarios con clave antes: $(psql -Atc "select count(*) from usuarios where clave_hash is not null" postgres://postgres@127.0.0.1:5433/a2_sec_lock)"
echo "apagar -> $(curl -s -b "$CK; $CD" -H 'Content-Type: application/json' -X POST $B/api/dir/usuario -d '{"accion":"clave-comun","activa":false}')"
echo "volver a encender con las mismas cookies -> $(curl -s -w ' %{http_code}' -b "$CK; $CD" -H 'Content-Type: application/json' -X POST $B/api/dir/usuario -d '{"accion":"clave-comun","activa":true}')"
echo "login con clave común -> $(curl -s -o /dev/null -w '%{http_code}' -X POST $B/login -d clave=prueba) ; login usuario Juan sin clave asignada -> $(curl -s -o /dev/null -w '%{http_code}' -X POST $B/login -d 'usuario=Juan&clave=x')"
echo "resultado: nadie puede entrar ni revertirlo desde la app; solo se arregla tocando la base (DELETE FROM ajustes WHERE k='clave_comun')"
