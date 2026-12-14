// Código de acceso del médico (FUN-22), portal /medico (qué ve, qué puede tocar), alias de cuentas (solo Juan) y pestañas de Dirección.
const Q = require('./lib2'); const { L, T, flat } = Q;
(async () => {
  const j = await Q.per('Juan'); const errs = []; j.on('pageerror', e => errs.push(e.message.slice(0, 150)));
  // sin clave de Dirección
  await j.evaluate(() => { S.cta = { med: 'Dr. Prueba A' } }); await L.go(j, 'mas', 'cta'); await L.a(j, 'medcod', ':not([data-q])', { wait: 700 }); L.log('Generar código SIN clave de Dirección ->', await T(j));
  await L.go(j, 'mas', 'dir'); await j.waitForTimeout(300); L.log('Dirección pide clave:', await j.locator('#dir-clave').count()); await j.fill('#dir-clave', 'dir'); await L.a(j, 'dirlogin', '', { wait: 900 });
  const cod = async dbl => { await j.evaluate(() => { S.cta = { med: 'Dr. Prueba A' } }); await L.go(j, 'mas', 'cta'); const b = j.locator('[data-a=medcod]:not([data-q])'); if (dbl) await b.dblclick(); else await b.click(); await j.waitForTimeout(900); const s = await L.sheetText(j); const m = s.match(/Código\s+([A-Z0-9-]{6,14})/); await j.evaluate(() => closeSheet()); return [m && m[1], flat(s, 0, 200).replace(m ? m[1] : '###', '<CÓDIGO>'), await T(j)]; };
  const [c1, h1] = await cod(false); L.log('Generar código ->', h1);
  const [c2, h2, t2] = await cod(false); L.log('FUN-22 generar de nuevo (1 toque, ya tenía código): ¿pide confirmar? aviso:', t2, '| hoja:', h2.slice(0, 60), '| ¿cambió el código?', c1 !== c2);
  const [c3] = await cod(true); L.log('doble toque -> ¿otro código más?', c3 !== c2, '| filas en medicos:', L.sql("select count(*) from medicos").replace(/\n/g, ' ; '));
  // portal
  const m = await Q.L.open(null, { vp: { width: 390, height: 844 }, ctx: { extraHTTPHeaders: Q.xff() } }); const me = []; m.on('pageerror', e => me.push(e.message.slice(0, 150)));
  const entrar = async c => { await m.goto(L.BASE + '/medico'); await m.fill('input[name=codigo]', c); await m.locator('button').first().click(); await m.waitForTimeout(1500); return m.url().replace(L.BASE, '') + ' | ' + flat(await m.locator('body').innerText(), 0, 160); };
  L.log('PORTAL con el código viejo ->', await entrar(c1)); L.log('PORTAL con código inventado ->', (await entrar('ZZZZZ-ZZZZZ')).slice(0, 120));
  L.log('PORTAL con el código vigente (en minúsculas y sin guion) ->', await entrar(c3.toLowerCase().replace('-', '')));
  await m.waitForFunction(() => typeof S !== 'undefined' && S.synced, null, { timeout: 10000 }).catch(() => L.log('portal no sincronizó')); await m.waitForTimeout(800);
  L.log('PORTAL pantalla:', flat(await L.mainText(m), 0, 1100));
  L.log('PORTAL datos que recibe: tipos', await m.evaluate(() => [...new Set(S.mov.map(x => x.t))].sort().join(' ')), '| médicos presentes en sus datos:', await m.evaluate(() => [...new Set(S.mov.map(x => x.cirujano || x.med || x.cobra).filter(Boolean))].join(' / ')), '| registros:', await m.evaluate(() => S.mov.length));
  L.log('PORTAL botones:', (await L.inspect(m, 'body')).split('\n').filter(x => /^button/.test(x)).map(x => x.split('"')[1]).filter(Boolean).slice(0, 25).join(' / '));
  L.log('PORTAL ¿trae el catálogo con costos? productos:', await m.evaluate(() => typeof P !== 'undefined' ? Object.keys(P).length : 0), '| ejemplo de costo visible en memoria:', await m.evaluate(() => typeof P !== 'undefined' && P[68] ? JSON.stringify({ n: P[68].n, costo: P[68].c ?? P[68].p ?? null }) : 'no'));
  // el saldo del portal coincide con el de administración
  L.log('saldo portal vs administración:', await m.evaluate(() => { const l = ctaLineas(MED.nombre); return l.length ? l[l.length - 1].s : 0 }), 'vs', await j.evaluate(() => { const l = ctaLineas('Dr. Prueba A'); return l.length ? l[l.length - 1].s : 0 }));
  // el médico toca "Medicación" y el resumen semanal
  const med = m.locator('#main button', { hasText: 'Medicación' }); if (await med.count()) { await med.first().click(); await m.waitForTimeout(400); L.log('PORTAL detalle de medicación:', flat(await L.sheetText(m), 0, 400)); await m.evaluate(() => closeSheet()); }
  // ficha del médico (la puede editar él)
  const fe = m.locator('[data-a=fichaed]'); L.log('PORTAL campos de ficha editables:', await fe.count()); if (await fe.count()) { await fe.first().click(); await m.waitForTimeout(300); L.log('  hoja ficha:', flat(await L.sheetText(m), 0, 300)); const inp = m.locator('#sheet input, #sheet textarea').first(); if (await inp.count()) { await inp.fill('correo-de-prueba@example.com'); await m.locator('#sheet [data-a=fichasave]').dblclick(); await m.waitForTimeout(900); L.log('  guardar ficha (doble toque) ->', await T(m), '| mficha en base:', L.sql("select count(*), max(data::text) from docs where data->>'t'='mficha'").slice(0, 300)); } }
  // intenta escribir otra cosa desde la consola del portal
  const r = await m.evaluate(async () => { try { return JSON.stringify(await addDoc('mov', { t: 'mcobro', med: MED.nombre, fecha: '2026-12-12', monto: 999999, medio: 'Efectivo' })) } catch (e) { return 'EXC ' + e.message } }); await m.waitForTimeout(2500);
  L.log('PORTAL fuerza un pago propio ->', r, '| en base:', L.sql("select count(*) from docs where data->>'t'='mcobro' and data->>'monto'='999999'"), '| franja:', await m.evaluate(() => document.querySelector('#syncbar')?.textContent || '(oculta)'));
  // quitar el acceso
  await j.evaluate(() => { S.cta = { med: 'Dr. Prueba A' } }); await L.go(j, 'mas', 'cta'); await L.a(j, 'medcod', '[data-q]', { wait: 700 }); L.log('Quitar el acceso (1 toque) ->', await T(j)); await m.reload(); await m.waitForTimeout(1200); L.log('  portal tras quitar el acceso:', m.url().replace(L.BASE, ''), flat(await m.locator('body').innerText(), 0, 100));
  // ALIAS (solo Juan)
  await j.evaluate(() => { S.cta = { med: null } }); await L.go(j, 'mas', 'cta'); L.log('PARES parecidos:', flat(((await L.mainText(j)).match(/Cuentas que pueden ser el mismo[\s\S]{0,500}/) || [''])[0], 0, 500));
  const sal = n => j.evaluate(n => { const l = ctaLineas(n); return l.length ? l[l.length - 1].s : 0 }, n);
  const s0 = [await sal('Dr. Prueba A'), await sal('Dr Prueva A')];
  await j.evaluate(() => openSheet(shAlias('Dr. Prueba A', 'Dr Prueva A'))); await j.waitForTimeout(300); L.log('HOJA unir:', flat(await L.sheetText(j), 0, 500));
  await j.locator('#sheet [data-a=aliasok]').dblclick(); await j.waitForTimeout(800); L.log('unir (doble toque) ->', await T(j), '| malias en base:', L.sql("select data->>'de', data->>'a', data->>'por' from docs where data->>'t'='malias'").replace(/\n/g, ' ; ')); await L.settle(j);
  L.log('  saldos antes', JSON.stringify(s0), 'suma', s0[0] + s0[1], '| después:', await sal('Dr. Prueba A'), await sal('Dr Prueva A'), '| cuentas:', (await j.evaluate(() => ctaMeds())).join(' / '));
  // cargar una cirugía con el nombre unido: ¿a qué cuenta va?, ¿pide confirmar?
  const jo = await Q.per('Johana', false); await jo.waitForTimeout(500); const rr = await Q.cxDir(jo, { fecha: '2026-12-12', cir: 'Dr Prueva A', pac: 'Paciente Prueba 51', prods: [[68, 1]] }); L.log('cirugía nueva a nombre del alias ->', rr.t, '| nuevos', rr.nuevos); await j.waitForTimeout(6000); L.log('  saldo cuenta unida:', await sal('Dr. Prueba A'));
  // separar
  await j.evaluate(() => { S.cta = { med: 'Dr. Prueba A' } }); await L.go(j, 'mas', 'cta'); if (await j.locator('[data-a=aliasoff]').count()) { await L.a(j, 'aliasoff'); L.log('separar (1 toque, sin confirmar) ->', await T(j)); await L.settle(j); L.log('  saldos:', await sal('Dr. Prueba A'), await sal('Dr Prueva A')); }
  // unir en cadena / en círculo
  await j.evaluate(() => openSheet(shAlias('Dr. Prueba A', 'Dr Prueva A'))); await j.waitForTimeout(200); await L.a(j, 'aliasok'); await L.settle(j); await j.evaluate(() => openSheet(shAlias('Dr Prueva A', 'Dr. Prueba A'))); await j.waitForTimeout(200); await j.locator('#sheet [data-a=aliasok]').click().catch(() => { }); L.log('unir al revés (círculo) ->', await T(j), '| cuentas:', (await j.evaluate(() => ctaMeds())).join(' / '));
  // DIRECCIÓN: pestañas
  await L.go(j, 'mas', 'dir'); await j.waitForTimeout(700); const tabs = await j.evaluate(() => [...document.querySelectorAll('[data-a=dirtab]')].map(b => b.dataset.t + ':' + b.innerText));
  for (const t of tabs) { await j.locator(`[data-a=dirtab][data-t="${t.split(':')[0]}"]`).click(); await j.waitForTimeout(500); const tx = await L.mainText(j); L.log('DIR', t, '->', flat(tx, 330, 700), /NaN|undefined|Infinity|Invalid/.test(tx) ? ' <<< TEXTO SOSPECHOSO: ' + tx.match(/.{0,60}(NaN|undefined|Infinity|Invalid).{0,30}/)[0].replace(/\n/g, ' | ') : ''); }
  L.log('errores de página (Juan):', errs.join(' ; ') || 'ninguno', '| portal:', me.join(' ; ') || 'ninguno');
  await L.close();
})();
