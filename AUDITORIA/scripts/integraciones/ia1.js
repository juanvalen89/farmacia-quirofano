// Lectura de facturas con IA contra una API SIMULADA local: qué sale, permisos, errores, validación de lo leído.
const { h, IA, out } = require("./comun");
const JPG = Buffer.concat([Buffer.from("ffd8ffe000104a46494600", "hex"), Buffer.alloc(3000, 7)]);
const leer = (ck, body = JPG, ct = "image/jpeg") => h.req("/api/factura/leer", { method: "POST", cookie: ck, body, headers: { "Content-Type": ct }, xff: "10.6.6." + (1 + Math.floor(Math.random() * 250)) });
(async () => {
  const C = (await h.login()).cookie, db = h.db(); await IA.modo({ reset: true });
  out("== I1 lectura normal: qué sale hacia el tercero =="); let r = await leer(C); out(r.status, JSON.stringify(r.data).slice(0, 200));
  let L = await IA.log(); out("pedido recibido por la IA simulada:", L.log[0]);
  out("¿quedó registro en la base (historial) de la lectura?", (await db.query("select count(*)::int n from doc_history where col not in ('mov','kits','usuario','mail','validacion')")).rows[0].n);
  out("\n== I5 permisos: quién puede gastar lecturas ==");
  for (const rol of ["circ2", "dirv", "circ", "adm"]) { const u = await h.usuario(rol); r = await leer(u.cookie); out(rol.padEnd(6), "→", r.status); }
  out("\n== I4 la IA devuelve disparates: ¿el servidor valida? ==");
  await IA.modo({ respuesta: { es_comprobante: true, tipo: "Factura", letra: "A", proveedor: "<img src=x onerror=alert(1)>", cuit: "30-11111111-1", punto_venta: "3", numero: "1234", fecha: "2099-13-45", vencimiento: "", moneda: "PES", total: -5, n21: 1e15, n105: 0, n27: 0, iva21: 0, iva105: 0, iva27: 0, exe: 0, piva: 0, piibb: 0, otros: 0, dudas: "" } });
  r = await leer(C); out(r.status, JSON.stringify(r.data).slice(0, 260));
  out("\n== I7 respuesta cortada (max_tokens) =="); await IA.modo({ textoCrudo: '{"es_comprobante": true, "tipo": "Fac', stop: "max_tokens" }); r = await leer(C); out(r.status, r.data);
  out("\n== I2 la IA devuelve 529 (saturada): reintentos y tiempo =="); await IA.modo({ error: 529, reset: true }); let t0 = Date.now(); r = await leer(C);
  out(r.status, r.data, "tardó", ((Date.now() - t0) / 1000).toFixed(1), "s · pedidos hechos a la IA:", (await IA.log()).log.length);
  out("\n== I3 la IA tarda 20 s: el servidor espera (límite del código: 120 s por intento, 3 intentos) =="); await IA.modo({ lento: 20000 }); t0 = Date.now(); r = await leer(C); out(r.status, "tardó", ((Date.now() - t0) / 1000).toFixed(1), "s"); await IA.modo({});
  out("\n== I6 tipos de archivo =="); out("pdf falso:", (await leer(C, Buffer.from("no soy pdf"), "application/pdf")).status, "· svg:", (await leer(C, Buffer.from("<svg/>"), "image/svg+xml")).status, "· heic:", (await leer(C, JPG, "image/heic")).status);
  await h.closeDb();
})().catch(e => { console.error(e); process.exit(1); });
