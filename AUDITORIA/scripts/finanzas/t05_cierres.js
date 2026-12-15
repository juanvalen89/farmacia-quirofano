// T05: cierre de semanas y meses (t:"cierre") y ajustes. Se usan los botones reales A.liqcerrar (dos toques) y la anulación del cierre (lo mismo que hace A.liqreabrir).
// Control aparte: "real" = suma de liqCx de todas las cirugías vivas; debe ser igual a Σ cerrado + Σ ajustes absorbidos + Σ ajustes pendientes.
const { local } = require('./h');
(async () => { const { browser, page } = await local();
  const r = await page.evaluate(async () => { const out = []; S.user = 'Agustina Piccoli'; localStorage.clear();
    const W1 = '2026-11-16', W2 = '2026-11-23', W3 = '2026-11-30', W4 = '2026-12-07';
    let n = 0; const CX = (id, fecha, cir, fac, x = {}) => ({ id, t: 'cx', fecha, qx: '1', esp: 'Oftalmología', cirujano: cir, pac: 'Paciente Prueba ' + id, mod: 'of', modP: 598000, inc: 0, exc: 0, fac, estado: 'cerrada', items: [], por: 'x', ts: fecha + 'T12:00:0' + (n++) + 'Z', ...x });
    const set = m => { S.mov = m; compute() };
    const cerrar = async (per, PK) => { S.liq = { per, sem: per === 'sem' ? PK : W1, mes: per === 'mes' ? PK : '2026-11', med: null }; dosOk = null; await A.liqcerrar(); await A.liqcerrar(); compute() };
    const reabrir = PK => { const c = cierreDe(PK); S.mov = S.mov.map(m => m.id === c.id ? { ...m, anul: { por: S.user, ts: new Date().toISOString(), motivo: 'Reabierta: prueba' } } : m); compute() };
    const edit = (id, patch) => { S.mov = S.mov.map(m => m.id === id ? { ...m, ...patch } : m); compute() };
    const real = med => S.mov.filter(m => m.t === 'cx' && !m.anul && pagaDe(m) === med).reduce((a, m) => a + liqCx(m).tot, 0);
    const cerrado = (tipo, med) => cierres(tipo).reduce((a, c) => a + ((c.tot || {})[med] || 0), 0);
    const absorb = (tipo, med) => cierres(tipo).reduce((a, c) => a + Object.values(c.aj || {}).reduce((b, o) => b + (o[med] || 0), 0), 0);
    const pend = (tipo, PK, med) => ajustesPend(tipo, PK).filter(a => a.med === med).reduce((a, x) => a + x.v, 0);
    const foto = (t, med, PKab) => out.push({ paso: t, med, real: real(med), cerradoSem: cerrado('sem', med), ajAbsorbidoSem: absorb('sem', med), ajPendienteEn: PKab, ajPendiente: pend('sem', PKab, med), ajustes: ajustesPend('sem', PKab), cierra: Math.abs(real(med) - cerrado('sem', med) - absorb('sem', med) - pend('sem', PKab, med) - S.mov.filter(m => m.t === 'cx' && !m.anul && pagaDe(m) === med && !cierreDe(semDe(m.fecha))).reduce((a, m) => a + liqCx(m).tot, 0)) < 0.5 });
    // --- A: caso básico
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000), CX('c2', '2026-11-18', 'Dr. Prueba B', 0), CX('c3', '2026-11-24', 'Dr. Prueba A', 0)]);
    await cerrar('sem', W1); foto('A1 cerrada W1 (A=608.000)', 'Dr. Prueba A', W2);
    edit('c1', { fac: 25000 }); foto('A2 c1 cambia +15.000 después del cierre', 'Dr. Prueba A', W2);
    out.push({ A2b_seVeEnVariasSemanasAbiertas: [W2, W3, W4].map(k => [k, pend('sem', k, 'Dr. Prueba A')]) });
    out.push({ A2c_cuentaCorriente_semana_W1: { cargosPDF: semDatos('Dr. Prueba A', W1).cargos, cerrado: cierreDe(W1).tot['Dr. Prueba A'] }, nota: 'la cuenta y el PDF usan lo recalculado, no lo cerrado' });
    await cerrar('sem', W2); const c2 = cierreDe(W2); out.push({ A3_cierreW2_guardado: { tot: c2.tot, aj: c2.aj }, nota: 'el total cerrado de W2 NO incluye el ajuste absorbido' });
    foto('A3 cerrada W2', 'Dr. Prueba A', W3);
    // --- B: reabrir W1 (ya absorbida en W2) y volver a cerrarla
    reabrir(W1); foto('B1 W1 reabierta', 'Dr. Prueba A', W3); await cerrar('sem', W1); foto('B2 W1 cerrada de nuevo (623.000)', 'Dr. Prueba A', W3);
    // --- C: dos cierres vivos de la misma semana (dos personas a la vez / cola sin conexión)
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000)]); await cerrar('sem', W1);
    const dup = { ...cierreDe(W1), id: 'dup1', ts: new Date(Date.now() + 1000).toISOString(), por: 'Juan' }; S.mov = [...S.mov, dup]; compute();
    edit('c1', { fac: 25000 }); out.push({ C_dosCierresMismaSemana: { cierresVivos: cierres('sem').length, ajustesW2: ajustesPend('sem', W2), esperado: '+15.000 una sola vez' } });
    // --- D: semana y mes cerrados a la vez
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000)]); await cerrar('sem', W1); await cerrar('mes', '2026-11'); edit('c1', { fac: 25000 });
    out.push({ D_semYmes: { ajusteEnProximaSemana: ajustesPend('sem', W2), ajusteEnProximoMes: ajustesPend('mes', '2026-12'), nota: 'el mismo +15.000 aparece en las dos liquidaciones (semanal y mensual)' } });
    // --- E: cirugía que cambia de médico después del cierre; alias posterior
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000)]); await cerrar('sem', W1); edit('c1', { cirujano: 'Dr. Prueba B' }); out.push({ E_cambioDeMedico: ajustesPend('sem', W2), esperado: 'A −608.000 y B +608.000' });
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000)]); await cerrar('sem', W1); S.mov = [...S.mov, { id: 'al', t: 'malias', de: 'Dr. Prueba A', a: 'Prueba A', ts: new Date().toISOString() }]; compute(); out.push({ E2_aliasDespues: ajustesPend('sem', W2), nota: 'unir nombres después del cierre genera ajustes −/+ por todo lo cerrado' });
    // --- F: en desorden: se cierra W2 antes que W1
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000), CX('c3', '2026-11-24', 'Dr. Prueba A', 0)]); await cerrar('sem', W2); await cerrar('sem', W1); edit('c1', { fac: 25000 });
    foto('F cerradas W2 y después W1; cambia c1', 'Dr. Prueba A', W3);
    // --- G: anular una cirugía de una semana cerrada; cargar tarde otra en semana cerrada
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000)]); await cerrar('sem', W1); edit('c1', { anul: { por: 'x' } }); S.mov = [...S.mov, CX('c9', '2026-11-19', 'Dr. Prueba A', 5000)]; compute(); foto('G anulada c1 (−608.000) y cargada tarde c9 (+603.000)', 'Dr. Prueba A', W2);
    // --- H: centavos y umbral de 0,50
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000)]); await cerrar('sem', W1); edit('c1', { fac: 10000.49 }); const h1 = ajustesPend('sem', W2); edit('c1', { fac: 10000.5 }); out.push({ H_umbral: { cambio049: h1, cambio050: ajustesPend('sem', W2) } });
    // --- I: cargos manuales (mcargo: ECG, etc.) no entran en el cierre
    set([CX('c1', '2026-11-17', 'Dr. Prueba A', 10000), { id: 'g1', t: 'mcargo', med: 'Dr. Prueba A', tipo: 'ecg', fecha: '2026-11-17', pac: 'P', monto: 50000, ts: '2026-11-17T15:00:00Z' }]); await cerrar('sem', W1);
    out.push({ I_cargosManuales: { cerrado: cierreDe(W1).tot, cuentaSemana: semDatos('Dr. Prueba A', W1).cargos }, nota: 'la liquidación cerrada (608.000) no incluye el ECG; la cuenta de la semana sí (658.000)' });
    return out; });
  for (const x of r) console.log(JSON.stringify(x));
  await browser.close(); })();
