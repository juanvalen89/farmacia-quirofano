// T09: con usuarios personales, ¿quién puede cambiar por la API los datos que definen plata? (server local 4104, base a2_fin_v)
process.env.BASE_URL = 'http://127.0.0.1:4104'; process.env.DATABASE_URL = 'postgres://postgres@127.0.0.1:5433/a2_fin_v';
const h = require('../../../pruebas/lib/h');
(async () => { const out = {}; const now = () => new Date().toISOString();
  const adm = await h.usuario('adm', 'Adm Prueba'), circ = await h.usuario('circ', 'Circ Prueba'), dirv = await h.usuario('dirv', 'Dirv Prueba'), jefa = await h.usuario('jefa', 'Jefa Prueba');
  const w = async (u, ops) => { const r = await h.write(u.cookie, ops); return r.status + ' ' + JSON.stringify(r.data).slice(0, 110) };
  out.adm_egreso = await w(adm, [{ id: 'p-egr1', data: { t: 'egr', fecha: '2026-12-01', monto: 1000, aquien: 'Proveedor Prueba', concepto: 'x', medio: 'Efectivo', por: 'Otro Nombre', ts: now() } }]);
  out.por_guardado = (await h.doc(adm.cookie, 'p-egr1'))?.data?.por;
  out.circ_egreso = await w(circ, [{ id: 'p-egr2', data: { t: 'egr', fecha: '2026-12-01', monto: 1000, aquien: 'P', concepto: 'x', medio: 'Efectivo', ts: now() } }]);
  out.circ_cobroMedico = await w(circ, [{ id: 'p-mc1', data: { t: 'mcobro', med: 'Dr. Prueba B', fecha: '2026-12-01', monto: 999999, medio: 'Efectivo', ts: now() } }]);
  out.circ_cierre = await w(circ, [{ id: 'p-ci1', data: { t: 'cierre', tipo: 'sem', per: '2026-11-23', tot: {}, c: {}, ts: now() } }]);
  out.dirv_egreso = await w(dirv, [{ id: 'p-egr3', data: { t: 'egr', fecha: '2026-12-01', monto: 1000, aquien: 'P', concepto: 'x', medio: 'Efectivo', ts: now() } }]);
  // cirugía: la carga una circulante; después cambia por API lo que se cobra (modP, fac) y a quién (cobra)
  out.circ_cx = await w(circ, [{ id: 'p-cx1', data: { t: 'cx', fecha: '2026-12-01', qx: '1', esp: 'Oftalmología', cirujano: 'Dr. Prueba B', pac: 'Paciente Prueba 1', mod: 'of', modP: 598000, fac: 50000, inc: 0, exc: 0, estado: 'cerrada', items: [], ts: now() } }]);
  out.circ_cambiaLoQueSeCobra = await w(circ, [{ id: 'p-cx1', op: 'update', data: { modP: 1, fac: 0, cobra: 'Fusavi' } }]);
  out.cx_quedo = (({ modP, fac, cobra }) => ({ modP, fac, cobra }))((await h.doc(adm.cookie, 'p-cx1')).data);
  // ingreso con precio (cambia el costo y, con eso, lo que se cobra + 26 %): lo puede cargar cualquier perfil
  out.circ2_ingresoConPrecio = await w(await h.usuario('circ2', 'Circ2 Prueba'), [{ id: 'p-ing1', data: { t: 'ing', prod: 89, cant: 1, precio: 9999999, iva: 21, ts: now() } }]);
  // valores de módulos: solo Dirección
  out.adm_valorModulo = await w(adm, [{ id: 'p-mp1', data: { t: 'modpr', esp: 'Oftalmología', mod: 'of', precio: 1, ts: now() } }]);
  // montos inválidos (VALIDACION=registrar por defecto): ¿se guardan?
  out.adm_pagoNegativo = await w(adm, [{ id: 'p-pg1', data: { t: 'pago', fac: 'x', prov: 'P', monto: -500000, fecha: '2026-12-01', medio: 'Transferencia', ts: now() } }]);
  out.adm_arqueoSinContado = await w(adm, [{ id: 'p-aq1', data: { t: 'arqueo', cta: 'GAL', fecha: '2026-12-01', contado: 'mucho', ts: now() } }]);
  out.adm_cierreDuplicado = [await w(adm, [{ id: 'p-ci2', data: { t: 'cierre', tipo: 'sem', per: '2026-11-23', tot: { 'Dr. Prueba B': 1 }, c: {}, ts: now() } }]), await w(adm, [{ id: 'p-ci3', data: { t: 'cierre', tipo: 'sem', per: '2026-11-23', tot: { 'Dr. Prueba B': 2 }, c: {}, ts: now() } }])];
  // jefa (sin permiso de caja) anula un movimiento de caja de otra persona
  out.jefa_anulaEgresoDeAdm = await w(jefa, [{ id: 'p-egr1', op: 'update', data: { anul: { por: 'Jefa Prueba', ts: now(), motivo: 'prueba' } } }]);
  const hist = await h.db().query("select op, usuario, antes is not null as con_antes from doc_history where id in ('p-cx1','p-egr1') order by hid"); out.historial = hist.rows;
  const val = await h.db().query("select column_name from information_schema.columns where table_name='doc_history' or table_name='docs'"); out.columnas = [...new Set(val.rows.map(r => r.column_name))];
  await h.closeDb(); console.log(JSON.stringify(out, null, 1)); })();
