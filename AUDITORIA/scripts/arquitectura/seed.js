// ARQ2 · Datos SINTÉTICOS para medir escala (inserta directo en la base a2_arq). Uso: node seed.js <años> [sufijo]
const {Pool}=require('/home/user/farmacia-quirofano/node_modules/pg');
const pool=new Pool({connectionString:'postgres://postgres@127.0.0.1:5433/a2_arq'});
const Y=+process.argv[2]||1; let k=0; const R=n=>Math.floor(Math.random()*n);
const d0=new Date('2026-12-12');
const fecha=()=>{const d=new Date(d0-R(365*Y)*864e5);return d.toISOString().slice(0,10)};
const docs=[];
const meds=['Dr. Prueba A','Dr. Prueba B','Dra. Prueba C','Dr. Prueba D','Dra. Prueba E','Dr. Prueba F'];
const push=(d)=>{const f=d.fecha||fecha(); docs.push(['mov','syn'+(process.argv[3]||'')+(k++),{...d,fecha:f,por:'Johana',ts:f+'T12:00:00.000Z'}])};
for(let i=0;i<1200*Y;i++){const esp=['Oftalmología','Plástica','Oculoplástica'][R(3)];push({t:'cx',qx:'1',esp,mod:esp==='Oftalmología'?'of':'p'+(1+R(4)),cirujano:meds[R(6)],proc:'Procedimiento prueba',pac:'Paciente Prueba '+String(i).padStart(3,'0'),items:Array.from({length:12+R(8)},()=>[1+R(300),1+R(3),100+R(5000),0,0]),inc:500000,exc:20000,fac:25000,hIni:'08:00',hFin:'09:30',estado:'cerrada'})}
for(let i=0;i<3000*Y;i++)push({t:'ing',prov:'GF Sur',remito:'R-'+i,prod:1+R(300),cant:1+R(50),lote:'L'+i,venc:'2028-01-01',precio:100+R(9000)});
for(let i=0;i<500*Y;i++)push({t:'aj',prod:1+R(300),delta:-1,tipo:'Rotura',motivo:'prueba'});
for(let i=0;i<300*Y;i++)push({t:'oc',nro:'OC-'+String(i+10).padStart(4,'0'),prov:'Dnfarma',lines:[[1+R(300),5,100],[1+R(300),3,200]],paso:'armada',pedida:{por:'Paula'}});
for(let i=0;i<600*Y;i++)push({t:'ped',prod:1+R(300),cant:3,prov:'',estado:'pedido'});
for(let i=0;i<400*Y;i++)push({t:'fac',prov:'Dnfarma',nro:'0001-'+i,total:100000+R(900000)});
for(let i=0;i<400*Y;i++)push({t:'pago',fac:'syn1',prov:'Dnfarma',monto:50000,medio:'Transferencia'});
for(let i=0;i<2000*Y;i++)push({t:'egr',aquien:'Proveedor Prueba',concepto:'Gasto prueba',cat:'Otro',monto:10000+R(90000),medio:'Efectivo'});
for(let i=0;i<1000*Y;i++)push({t:'mcobro',med:meds[R(6)],monto:100000,medio:'Transferencia'});
for(let i=0;i<50*Y;i++)push({t:'cierre',tipo:'sem',per:'2026-W'+String(1+i%52).padStart(2,'0'),tot:{'Dr. Prueba A':100000,'Dr. Prueba B':200000},c:{}});
for(let i=0;i<20;i++)push({t:'prov',nombre:'Proveedor Prueba '+i,cuit:'30-1234567'+(i%10)+'-9',otros:[]});
for(let i=0;i<500*Y;i++)push({t:'mcargo',med:meds[R(6)],tipo:'otro',monto:5000,nota:'Cargo prueba'});
(async()=>{const c=await pool.connect(); await c.query('BEGIN');
 for(let i=0;i<docs.length;i+=500){const ch=docs.slice(i,i+500); const v=[],p=[]; ch.forEach((d,j)=>{v.push(`($${3*j+1},$${3*j+2},$${3*j+3})`);p.push(...d)}); await c.query('INSERT INTO docs(col,id,data) VALUES '+v.join(',')+' ON CONFLICT DO NOTHING',p)}
 await c.query('COMMIT'); c.release(); const r=await pool.query("select count(*), pg_size_pretty(sum(pg_column_size(data))::bigint) s from docs"); console.log(docs.length,'insertados',r.rows[0]); await pool.end()})();
