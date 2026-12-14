// INT-12: qué acepta el lector del QR de ARCA (función qrAfip sacada de public/app.html, sin tocarla).
const fs = require("fs"); const src = fs.readFileSync(__dirname + "/../../../public/app.html", "utf8");
const pick = re => { const m = re.exec(src); if (!m) throw new Error("no encontré " + re); return m[0]; };
const code = pick(/const QR_LETRA=.*\n/) + pick(/const QR_NC=.*\n/) + pick(/function qrAfip\(txt\)\{[\s\S]*?\n(?=function cuitFmt)/) + pick(/function cuitOk\(c\)\{.*\n/);
const f = new Function("TextDecoder", "atob", code + "; return {qrAfip,cuitOk};")(TextDecoder, s => Buffer.from(s, "base64").toString("latin1"));
const mk = (o, dom = "https://www.afip.gob.ar") => dom + "/fe/qr/?p=" + Buffer.from(JSON.stringify(o)).toString("base64");
const base = { ver: 1, fecha: "2026-12-01", cuit: 30111111118, ptoVta: 3, tipoCmp: 1, nroCmp: 1234, importe: 121000, moneda: "PES", ctz: 1, tipoDocRec: 80, nroDocRec: 30999999995, tipoCodAut: "E", codAut: 70417054367476 };
const casos = { valido: mk(base), cuit_digito_malo: mk({ ...base, cuit: 30111111110 }), cuit_corto: mk({ ...base, cuit: 123 }), recibo_A_tipo4: mk({ ...base, tipoCmp: 4 }), tipo_inexistente_999: mk({ ...base, tipoCmp: 999 }), factura_E_tipo19: mk({ ...base, tipoCmp: 19 }),
  importe_negativo: mk({ ...base, importe: -5 }), fecha_invalida: mk({ ...base, fecha: "2026-13-45" }), receptor_otro_cuit: mk({ ...base, nroDocRec: 20111111112 }), sin_CAE: mk({ ...base, codAut: undefined }), dominio_falso: mk(base, "https://sitio-falso.invalid"), dolares: mk({ ...base, moneda: "DOL", ctz: 1455.5, importe: 1000.33 }) };
for (const [k, v] of Object.entries(casos)) { const r = f.qrAfip(v); console.log(k.padEnd(22), r ? JSON.stringify(r) + "  cuitOk=" + f.cuitOk(r.cuit) : "null (no lo toma)"); }
console.log("¿el resultado conserva CAE o CUIT del receptor?", /codAut|nroDocRec|cae/i.test(JSON.stringify(f.qrAfip(casos.valido))));
