const fs=require('fs'); const src=fs.readFileSync('/home/user/farmacia-quirofano/public/app.html','utf8').split('\n');
const code=src.slice(824,830).join('\n'); // l.825-830
const f=new Function('TextDecoder','atob', code+'; return {qrAfip,cuitFmt};')(TextDecoder, s=>Buffer.from(s,'base64').toString('latin1'));
const mk=o=>'https://www.afip.gob.ar/fe/qr/?p='+Buffer.from(JSON.stringify(o)).toString('base64');
const base={ver:1,fecha:'2026-12-01',cuit:30712345678,ptoVta:3,tipoCmp:1,nroCmp:1234,importe:121000,moneda:'PES',ctz:1,tipoDocRec:80,nroDocRec:30999999999,tipoCodAut:'E',codAut:70417054367476};
const casos={valido:base, cuit_digito_malo:{...base,cuit:30712345670}, cuit_corto:{...base,cuit:123}, recibo_A_tipo4:{...base,tipoCmp:4}, tipo_inexistente_999:{...base,tipoCmp:999}, importe_negativo:{...base,importe:-5}, fecha_invalida:{...base,fecha:'2026-13-45'}, receptor_otro_cuit:{...base,nroDocRec:20111111112}, dominio_falso:'https://evil.example/fe/qr/?p='+Buffer.from(JSON.stringify(base)).toString('base64')};
for(const [k,v] of Object.entries(casos)) console.log(k.padEnd(22), JSON.stringify(f.qrAfip(typeof v==='string'?v:mk(v))));
