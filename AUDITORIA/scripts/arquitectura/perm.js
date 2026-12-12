const fs=require('fs');const src=fs.readFileSync('/home/user/farmacia-quirofano/public/app.html','utf8').split('\n');
const {USERS,PERM_TXT,PERM}=eval('(()=>{'+src[449]+';'+src[450]+';'+src[451]+';'+src[455]+';return {USERS,PERM_TXT,PERM}})()');
const roles=USERS.map(u=>u.rol);
console.log('| Permiso | '+USERS.map(u=>u.n+' ('+u.rol+')').join(' | ')+' |');
console.log('|---|'+USERS.map(()=>'---').join('|')+'|');
for(const [k,t] of PERM_TXT) console.log('| `'+k+'` '+t+' | '+USERS.map(u=>PERM[u.rol].includes(k)?'Sí':'—').join(' | ')+' |');
